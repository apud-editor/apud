// Trocar uma obra por outra no trabalho inteiro (R6j, "Juntar obras"; pendência 13 da etapa 6).
//
// Quando duas obras da biblioteca viram uma ("Juntar"), um trabalho que usava as duas passa a usar só a
// que ficou: as citações que apontavam para a que saiu passam a apontar para a que ficou, e a que saiu
// deixa de existir também nele (decisão do Claude no Projeto, 16/12/2026, pela regra 3: "cada obra existe
// uma vez só"). Este arquivo é só conta: recebe o documento (ou um pedaço dele) e devolve outro, sem mudar
// o que recebeu.
//
// O código de uma obra (`Referencia.id`) mora em muitos lugares do documento, e a troca tem de alcançar
// todos (um teste confere que não sobra nenhum):
//   - nas citações (`ObraCitada.referencia`, entre parênteses, na frase e no apud; `referenciaOriginal` do
//     apud), onde quer que elas estejam: no texto, nas notas de rodapé, na Abertura, nas tabelas, nas
//     figuras e nos textos guardados da Abertura. A troca anda pelo documento inteiro procurando o jeito de
//     uma citação, em vez de seguir uma lista de lugares: um lugar novo não fica de fora;
//   - no bloco "Referência da obra" (`obra`);
//   - na lista de referências (as escritas à mão, `aMao`, pelo código; as movidas, `movidas`);
//   - nas marcas do trabalho (`obrasSemCitacao`, `foraDaLista`).
//
// Os três casos decididos no Projeto (Claude, 17/12/2026):
//   (a) uma citação que tinha as duas obras passa a ter uma só se a página e os textos antes e depois forem
//       iguais, ou se só uma delas os tiver; se forem diferentes, ficam as duas entradas da mesma obra, e
//       nada se perde;
//   (b) num trabalho ou numa obra travada, nada é trocado até destravar (quem decide é ligarAoAbrir);
//   (c) a cópia de segurança antes de gravar (quem cuida é a tela que abre o trabalho).
// A citação escrita à mão continua com o texto da pessoa: só a obra por baixo dela muda.

import type { Citacao, Documento, ListaDeReferencias, ObraCitada, ObraSemCitacao } from "../documento/modelo";

/** As trocas: o código da obra que sai (no trabalho) e o da obra que fica no lugar dela. */
export type TrocasDeObra = Readonly<Record<string, string>>;

const TIPOS_DE_CITACAO_COM_OBRA = new Set(["parenteses", "narrativa", "apud"]);

/** O valor tem o jeito de uma citação com obra (entre parênteses, na frase ou apud). */
function ehCitacaoComObra(v: Record<string, unknown>): boolean {
  if (typeof v.tipo !== "string" || !TIPOS_DE_CITACAO_COM_OBRA.has(v.tipo)) return false;
  return Array.isArray(v.obras) || (typeof v.obra === "object" && v.obra !== null);
}

const ehLista = (v: Record<string, unknown>): boolean => v.tipo === "referencias";
const ehReferenciaDaObra = (v: Record<string, unknown>): boolean => v.tipo === "referenciaDaObra" && typeof v.obra === "string";

/** O que acompanha a obra na citação, além do código: a página, os textos antes e depois, o grifo e a tradução. */
function oQueAcompanha(o: ObraCitada): string {
  const { referencia: _codigo, ...resto } = o;
  const limpo = Object.fromEntries(Object.entries(resto).filter(([, v]) => v !== undefined && v !== "" && v !== false));
  return Object.keys(limpo).length ? JSON.stringify(Object.keys(limpo).sort().map((k) => [k, limpo[k]])) : "";
}

/**
 * As obras de uma citação entre parênteses, já com os códigos trocados: duas entradas da mesma obra viram uma
 * quando o que acompanha cada uma é igual, ou quando só uma delas tem alguma coisa (fica a que tem). Com coisas
 * diferentes nas duas, ficam as duas, para nada se perder.
 */
function juntarAsRepetidas(obras: ObraCitada[]): ObraCitada[] {
  const saida: ObraCitada[] = [];
  for (const o of obras) {
    const mesma = saida.findIndex((x) => {
      if (x.referencia !== o.referencia) return false;
      const a = oQueAcompanha(x);
      const b = oQueAcompanha(o);
      return a === b || !a || !b;
    });
    if (mesma < 0) saida.push(o);
    else if (!oQueAcompanha(saida[mesma])) saida[mesma] = o;
  }
  return saida;
}

const trocarNaObra = (o: ObraCitada, trocas: TrocasDeObra): ObraCitada => (trocas[o.referencia] ? { ...o, referencia: trocas[o.referencia] } : o);

/** A citação com os códigos trocados (o mesmo objeto, se nenhum código dela sai). */
export function trocarNaCitacao(c: Citacao, trocas: TrocasDeObra): Citacao {
  switch (c.tipo) {
    case "parenteses": {
      if (!c.obras.some((o) => trocas[o.referencia])) return c;
      return { ...c, obras: juntarAsRepetidas(c.obras.map((o) => trocarNaObra(o, trocas))) };
    }
    case "narrativa":
      return trocas[c.obra.referencia] ? { ...c, obra: trocarNaObra(c.obra, trocas) } : c;
    case "apud": {
      const original = c.referenciaOriginal && trocas[c.referenciaOriginal];
      if (!trocas[c.obra.referencia] && !original) return c;
      return { ...c, obra: trocarNaObra(c.obra, trocas), ...(original ? { referenciaOriginal: original } : {}) };
    }
    default:
      return c;
  }
}

/**
 * A lista de referências com os códigos trocados: a referência escrita à mão da obra que sai passa para a que
 * fica, se a que fica não tem uma (a da que fica vale); as movidas seguem a obra, sem repetir.
 */
export function trocarNaLista<T extends Pick<ListaDeReferencias, "aMao" | "movidas">>(bloco: T, trocas: TrocasDeObra): T {
  let saida = bloco;
  if (bloco.aMao && Object.keys(bloco.aMao).some((k) => trocas[k])) {
    const aMao: NonNullable<ListaDeReferencias["aMao"]> = {};
    // Primeiro as que não saem (a da obra que fica vale), depois as que saem, se o lugar estiver livre.
    for (const [k, v] of Object.entries(bloco.aMao)) if (!trocas[k]) aMao[k] = v;
    for (const [k, v] of Object.entries(bloco.aMao)) if (trocas[k] && !aMao[trocas[k]]) aMao[trocas[k]] = v;
    saida = { ...saida, aMao };
  }
  if (bloco.movidas?.some((m) => trocas[m.referencia] || (m.depoisDe && trocas[m.depoisDe]))) {
    const vistas = new Set<string>();
    const movidas = bloco.movidas
      .map((m) => ({ referencia: trocas[m.referencia] ?? m.referencia, depoisDe: m.depoisDe && (trocas[m.depoisDe] ?? m.depoisDe) }))
      .filter((m) => {
        if (m.referencia === m.depoisDe || vistas.has(m.referencia)) return false;
        vistas.add(m.referencia);
        return true;
      });
    saida = { ...saida, movidas };
  }
  return saida;
}

/**
 * Um valor qualquer do documento (um bloco, a Abertura, a nota de rodapé, os dados de um nó do editor), com os
 * códigos trocados onde houver uma citação, um bloco "Referência da obra" ou uma lista de referências. Devolve o
 * mesmo objeto quando nada muda dentro dele.
 */
export function trocarNoValor<T>(v: T, trocas: TrocasDeObra): T {
  if (Array.isArray(v)) {
    let mudou = false;
    const novo = v.map((x) => {
      const y = trocarNoValor(x, trocas);
      if (y !== x) mudou = true;
      return y;
    });
    return (mudou ? novo : v) as T;
  }
  if (typeof v !== "object" || v === null || v instanceof Uint8Array) return v;
  const o = v as Record<string, unknown>;
  if (ehCitacaoComObra(o)) return trocarNaCitacao(o as unknown as Citacao, trocas) as unknown as T;
  let atual: Record<string, unknown> = o;
  if (ehReferenciaDaObra(o) && trocas[o.obra as string]) atual = { ...atual, obra: trocas[o.obra as string] };
  if (ehLista(o)) atual = trocarNaLista(atual as Pick<ListaDeReferencias, "aMao" | "movidas">, trocas) as Record<string, unknown>;
  let mudou = atual !== o;
  const novo: Record<string, unknown> = { ...atual };
  for (const [k, x] of Object.entries(atual)) {
    // Na lista, as escritas à mão e as movidas já foram trocadas (as chaves são códigos, e não lugares de citação).
    if (ehLista(o) && (k === "aMao" || k === "movidas")) continue;
    const y = trocarNoValor(x, trocas);
    if (y !== x) {
      novo[k] = y;
      mudou = true;
    }
  }
  return (mudou ? novo : v) as T;
}

/** As marcas "nas referências" e "consultada": a da obra que fica vale; a da que sai passa para ela se ela não tem. */
function trocarNasMarcas(marcas: Record<string, ObraSemCitacao> | undefined, trocas: TrocasDeObra): Record<string, ObraSemCitacao> | undefined {
  if (!marcas || !Object.keys(marcas).some((k) => trocas[k])) return marcas;
  const saida: Record<string, ObraSemCitacao> = {};
  for (const [k, v] of Object.entries(marcas)) if (!trocas[k]) saida[k] = v;
  for (const [k, v] of Object.entries(marcas)) if (trocas[k] && !saida[trocas[k]]) saida[trocas[k]] = v;
  return saida;
}

/**
 * A marca "fora da lista": a obra que sai deixa de existir, e a marca dela sai junto. A que fica já estava no
 * trabalho e continua como estava (as citações da que saiu passam a ser dela, e ela decide se vai para a lista).
 */
function trocarForaDaLista(fora: string[] | undefined, trocas: TrocasDeObra): string[] | undefined {
  if (!fora?.some((k) => trocas[k])) return fora;
  const saida = fora.filter((k) => !trocas[k]);
  return saida.length ? saida : undefined;
}

/**
 * O documento com as obras trocadas: as citações (onde estiverem), os blocos da obra, as listas e as marcas passam
 * a apontar para a obra que fica, e a obra que sai deixa as referências do trabalho. A obra que fica já tem de
 * estar entre as referências (quem chama cuida disso). Sem trocas, o mesmo documento.
 */
export function trocarObrasNoDocumento(doc: Documento, trocas: TrocasDeObra): Documento {
  const validas = Object.fromEntries(Object.entries(trocas).filter(([sai, fica]) => sai !== fica && doc.referencias.some((r) => r.id === fica)));
  if (!Object.keys(validas).length) return doc;
  const { referencias, obrasSemCitacao, foraDaLista, ...resto } = doc;
  const trocado = trocarNoValor(resto, validas);
  const marcas = trocarNasMarcas(obrasSemCitacao, validas);
  const fora = trocarForaDaLista(foraDaLista, validas);
  return {
    ...trocado,
    referencias: referencias.filter((r) => !validas[r.id]),
    ...(marcas && Object.keys(marcas).length ? { obrasSemCitacao: marcas } : {}),
    ...(fora ? { foraDaLista: fora } : {}),
  } as Documento;
}

/** As marcas do trabalho com as trocas (para a tela, que guarda as marcas fora do documento). */
export function trocarAsMarcasDoTrabalho(
  marcas: { obrasSemCitacao?: Record<string, ObraSemCitacao>; foraDaLista?: string[] },
  trocas: TrocasDeObra,
): { obrasSemCitacao?: Record<string, ObraSemCitacao>; foraDaLista?: string[] } {
  const m = trocarNasMarcas(marcas.obrasSemCitacao, trocas);
  const f = trocarForaDaLista(marcas.foraDaLista, trocas);
  return { ...(m && Object.keys(m).length ? { obrasSemCitacao: m } : {}), ...(f ? { foraDaLista: f } : {}) };
}
