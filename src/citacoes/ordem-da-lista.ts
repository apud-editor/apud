// A ordem das referências na lista (parte 5d-3, pedido do Francisco, 02/12/2026).
//
// O processador (citeproc-js) devolve a lista na ordem do estilo CSL. Por cima
// dela, o modelo pode pedir outra ordem (Lista de referências › ordem):
//   - "como o estilo manda": a de antes;
//   - "alfabética": pelo texto da referência, como ele sai (o sobrenome do
//     primeiro autor, e depois o que o estilo escreve: o título na ABNT, o ano
//     na APA);
//   - "pelo ano, da mais antiga" e "pelo ano, da mais nova": pelo ano da
//     publicação; no mesmo ano, a ordem do estilo; sem ano, no fim.
//
// Em qualquer ordem, as obras do mesmo autor e ano seguem as letras 2020a e
// 2020b das citações (o Apud calcula as letras, citacoes/preparar.ts): a lista
// e o texto nunca se desencontram.
//
// Só conta, sem tela: roda no worker, no Node e na tela.

import type { OrdemDasReferencias } from "../modelos/elementos";
import type { ItemCsl } from "./csl-json";
import { textoDaReferencia, type ListaPronta, type ReferenciaPronta } from "./lista";
import { estiloNumerado, numeroNaLista } from "./numerico";
import { compararComLetra, type LetraDaObra } from "./preparar";

/** O que o plano das listas leva para ordenar (citacoes/dados-da-lista.ts). */
export interface OrdemPedida {
  regra: OrdemDasReferencias;
  /** As obras com a letra do ano, pelo código (só nos estilos do Apud). */
  letras: Record<string, LetraDaObra>;
  /**
   * No sistema numérico do Apud (14a), o número de cada obra da lista e a forma
   * dele ("1", "1.", "(1)", "[1]"): a lista sai na ordem dos números, seja qual
   * for a regra da ordem, com o número na frente (citacoes/numerico.ts).
   */
  numeros?: { porObra: Record<string, number>; forma: string };
}

/** O que a lista leva para as mudanças à mão (citacoes/lista-a-mao.ts). */
export interface OrdemDasListas {
  /** A lista segue o texto das referências: a escrita à mão entra no lugar pelo próprio texto. */
  peloTexto: boolean;
  /** O ano com a letra de cada obra que tem letra ("2020a"), para o aviso da referência escrita à mão. */
  letras: Record<string, string>;
  /**
   * A lista é numerada: no sistema numérico do Apud (14a) e num estilo de
   * revista que numera as obras (o Vancouver, o IEEE; 14b-1). A referência
   * escrita à mão fica depois do número, que o Apud mantém.
   */
  numerica?: true;
}

/** A comparação de textos da lista: sem diferença de maiúsculas e acentos, sem a pontuação, e com os números pelo valor. */
export const compararTextos = new Intl.Collator("pt-BR", { sensitivity: "base", ignorePunctuation: true, numeric: true }).compare;

/**
 * O estilo ordena a lista pelo autor (os de autor e data): a bibliografia tem
 * uma ordem (<sort>) e ela não começa pelo número da citação. Sem <sort>, a
 * lista sai na ordem das citações (os numéricos, como o Vancouver).
 */
export function estiloOrdenaPeloAutor(csl: string): boolean {
  const bibliografia = /<bibliography\b[\s\S]*?<\/bibliography>/.exec(csl)?.[0];
  if (!bibliografia) return false;
  const ordem = /<sort>([\s\S]*?)<\/sort>/.exec(bibliografia)?.[1];
  if (!ordem) return false;
  const primeira = /<key\b[^>]*>/.exec(ordem.replace(/<!--[\s\S]*?-->/g, ""))?.[0] ?? "";
  return !!primeira && !/variable="citation-number"/.test(primeira);
}

/**
 * A ordem que vale para o estilo. Num estilo importado que numera as obras (o
 * Vancouver, o IEEE; 14a-2), a do próprio estilo, seja qual for a regra: a
 * lista "alfabética" deixava os números fora de sequência. O estilo manda.
 */
export function ordemNoEstilo(csl: string, pedida: OrdemPedida): OrdemPedida {
  return !pedida.numeros && pedida.regra !== "como o estilo manda" && estiloNumerado(csl) ? { ...pedida, regra: "como o estilo manda" } : pedida;
}

/** O que a lista leva para as mudanças à mão, pela regra e pelo estilo. */
export function ordemDasListas(csl: string, pedida: OrdemPedida): OrdemDasListas {
  const letras = Object.fromEntries(Object.entries(pedida.letras).map(([id, l]) => [id, l.ano]));
  // Num estilo de revista numerado, a ordem é a do estilo (ordemNoEstilo): pelos números, e não pelo texto.
  if (pedida.numeros || estiloNumerado(csl)) return { peloTexto: false, letras, numerica: true };
  const peloTexto = pedida.regra === "alfabética" || (pedida.regra === "como o estilo manda" && estiloOrdenaPeloAutor(csl));
  return { peloTexto, letras };
}

/** O ano da publicação da obra (o primeiro número da data), ou undefined. */
function anoDaObra(item: ItemCsl | undefined): number | undefined {
  const ano = (item?.issued as { "date-parts"?: unknown[][] } | undefined)?.["date-parts"]?.[0]?.[0];
  const n = Number(ano);
  return ano === undefined || ano === null || ano === "" || Number.isNaN(n) ? undefined : n;
}

/** As obras do mesmo autor e ano, na ordem das letras, nos lugares que o grupo ocupa na lista. */
export function nasLetras<T extends { id: string }>(lista: T[], letras: Record<string, LetraDaObra>): T[] {
  const grupos = new Map<string, number[]>();
  lista.forEach((r, i) => {
    const l = letras[r.id];
    if (l) grupos.set(l.grupo, [...(grupos.get(l.grupo) ?? []), i]);
  });
  let nova: T[] | undefined;
  for (const lugares of grupos.values()) {
    if (lugares.length < 2) continue;
    const membros = lugares.map((i) => lista[i]).sort((a, b) => compararComLetra(letras[a.id].ano, letras[b.id].ano));
    if (membros.every((m, k) => m === lista[lugares[k]])) continue;
    nova ??= [...lista];
    lugares.forEach((i, k) => (nova![i] = membros[k]));
  }
  return nova ?? lista;
}

/** As referências na ordem da regra (sem as letras). */
function pelaRegra(referencias: ReferenciaPronta[], itens: Map<string, ItemCsl>, regra: OrdemDasReferencias): ReferenciaPronta[] {
  if (regra === "alfabética") {
    const textos = new Map(referencias.map((r) => [r.id, textoDaReferencia(r)]));
    return [...referencias].sort((a, b) => compararTextos(textos.get(a.id)!, textos.get(b.id)!));
  }
  if (regra === "pelo ano, da mais antiga" || regra === "pelo ano, da mais nova") {
    const sinal = regra === "pelo ano, da mais antiga" ? 1 : -1;
    return [...referencias].sort((a, b) => {
      const x = anoDaObra(itens.get(a.id));
      const y = anoDaObra(itens.get(b.id));
      if (x === undefined || y === undefined) return x === y ? 0 : x === undefined ? 1 : -1;
      return (x - y) * sinal;
    });
  }
  return referencias;
}

/**
 * A lista na ordem que o modelo pede (5d-3): a da regra e, dentro do mesmo
 * autor e ano, a das letras. Devolve a mesma lista quando nada muda.
 */
export function naOrdemPedida(lista: ListaPronta, itens: ItemCsl[], pedida: OrdemPedida): ListaPronta {
  if (pedida.numeros) return numerada(lista, pedida.numeros);
  const porId = new Map(itens.map((i) => [i.id, i]));
  const ordenadas = nasLetras(pelaRegra(lista.referencias, porId, pedida.regra), pedida.letras);
  return ordenadas.every((r, i) => r === lista.referencias[i]) ? lista : { ...lista, referencias: ordenadas };
}

/**
 * A lista do sistema numérico do Apud (14a): na ordem dos números, com o
 * número na frente de cada referência, na forma da regra, e um espaço. O
 * número é a margem da esquerda (ReferenciaPronta.margem), como num estilo
 * numérico importado: o bloco "Referência da obra" a tira. As obras sem número
 * (as consultadas à parte) ficam como estão, no fim.
 */
function numerada(lista: ListaPronta, numeros: NonNullable<OrdemPedida["numeros"]>): ListaPronta {
  const { porObra, forma } = numeros;
  const comNumero = lista.referencias.filter((r) => porObra[r.id] !== undefined).sort((a, b) => porObra[a.id] - porObra[b.id]);
  const semNumero = lista.referencias.filter((r) => porObra[r.id] === undefined);
  const referencias = [
    ...comNumero.map((r): ReferenciaPronta => {
      const numero = `${numeroNaLista(porObra[r.id], forma)} `;
      return { id: r.id, pedacos: [{ texto: numero }, ...r.pedacos], margem: numero.length };
    }),
    ...semNumero,
  ];
  return comNumero.length ? { ...lista, referencias } : lista;
}
