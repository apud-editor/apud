// O que a pessoa muda à mão numa lista de referências (parte 5d-1b): a
// referência escrita à mão (decisão 6) e a referência movida (decisão 15),
// por cima do que o processador monta. Só conta, sem tela: o conversor (o PDF
// e, na etapa 6, o Word) e o editor (5d-2) usam a mesma função, para a lista
// do editor ser a do PDF.
//
// As mudanças ficam no bloco da lista ("só esta"), pelo código de cada obra,
// que o processador devolve com cada referência (ReferenciaPronta.id):
//   - a escrita à mão troca o texto da referência; o Apud guarda também o
//     texto que o processador montava quando a pessoa escreveu e avisa quando
//     ele muda (a obra mudou, o modelo mudou): o texto à mão não acompanha;
//   - a movida vai logo depois de outra referência (ou para o começo), na ordem
//     em que a pessoa as moveu. Se a de referência saiu da lista, a movida fica
//     no lugar que o estilo dá.
//
// Desde a 5d-3 (pedido do Francisco, 02/12/2026), a ordem das referências
// automáticas é a do modelo (citacoes/ordem-da-lista.ts), e só as escritas à
// mão se movem: o Apud as ordena pelo cadastro, e o texto da pessoa pode dizer
// outra coisa. Numa lista que segue o texto das referências (a alfabética), a
// escrita à mão entra no lugar pelo próprio texto; a pessoa ainda pode movê-la.
// Uma movida de uma referência automática (de antes da 5d-3) não vale mais.

import type { Bloco, ListaDeReferencias, ReferenciaAMao, ReferenciaDaObra, TrechoDaReferencia } from "../documento/modelo";
import { semAMargem, soAMargem, textoDaReferencia, type ListasProntas, type PedacoDaLista, type ReferenciaPronta } from "./lista";
import type { ReferenciasDasNotas } from "./notas";
import { compararTextos, type OrdemDasListas } from "./ordem-da-lista";
import { textoDoPedacoNoAviso } from "./sobrescrito";

/** Um aviso sobre uma referência da lista. O PDF sai mesmo assim. */
export interface AvisoDaLista {
  /** "a-mao-mudou": o que o Apud montaria mudou; "letra-do-ano": o texto à mão não traz a letra do ano das citações (5d-3). */
  tipo: "a-mao-mudou" | "letra-do-ano";
  referencia: string;
  mensagem: string;
}

/** Uma referência da lista depois das mudanças da pessoa. */
export interface ReferenciaNaLista extends ReferenciaPronta {
  /** Escrita à mão: o que o processador monta agora (a tela mostra "Automático: …"). */
  automatica?: PedacoDaLista[];
  /** A pessoa a moveu de lugar. */
  movida?: true;
}

export interface ListaComAsMudancas {
  referencias: ReferenciaNaLista[];
  avisos: AvisoDaLista[];
}

/** O texto escrito à mão como pedaços da lista (as mesmas marcas). */
const comoPedacos = (texto: TrechoDaReferencia[]): PedacoDaLista[] => texto.map((t) => ({ ...t }));

/** O que o Apud montaria, para a frase do aviso: o sobrescrito como letras sobrescritas, e não como texto simples (14b-2). */
const textoNoAviso = (r: ReferenciaPronta): string => r.pedacos.map(textoDoPedacoNoAviso).join("");

/** Um texto à mão vale quando tem alguma letra. */
const escrito = (a: ReferenciaAMao | undefined): a is ReferenciaAMao => !!a && a.texto.some((t) => t.texto.trim());

/** As referências escritas à mão de um bloco, pelo código (só as que têm alguma letra). */
export function escritasAMao(bloco: Pick<ListaDeReferencias, "aMao">): Set<string> {
  return new Set(Object.entries(bloco.aMao ?? {}).flatMap(([id, a]) => (escrito(a) ? [id] : [])));
}

/**
 * O que a pessoa mudou à mão e vale num bloco. Com uma lista em cada bloco (`umaPorBloco`, R27o-8), cada obra sai uma vez só, e mudar o
 * texto pode levá-la a outra lista: a referência escrita à mão vai com ela, esteja guardada no bloco que for. A do próprio bloco vale primeiro.
 */
export function mudancasDoBloco<B extends Pick<ListaDeReferencias, "aMao" | "movidas">>(bloco: B, todos: readonly Pick<ListaDeReferencias, "aMao">[], umaPorBloco: boolean | undefined): Pick<ListaDeReferencias, "aMao" | "movidas"> {
  if (!umaPorBloco) return bloco;
  const aMao = Object.assign({}, ...[...todos].reverse().map((b) => b.aMao ?? {}), bloco.aMao ?? {}) as Record<string, ReferenciaAMao>;
  return { ...(Object.keys(aMao).length ? { aMao } : {}), ...(bloco.movidas ? { movidas: bloco.movidas } : {}) };
}

/** Os blocos "Lista de referências" de um texto. */
export const blocosDasListas = (blocos: readonly Bloco[]): ListaDeReferencias[] => blocos.filter((b): b is ListaDeReferencias => b.tipo === "referencias");

/** A lista com as escritas à mão no lugar pelo próprio texto (5d-3), na ordem em que estavam. */
function noLugarPeloTexto(lista: ReferenciaNaLista[], escritas: Set<string>): ReferenciaNaLista[] {
  const texto = (r: ReferenciaNaLista) => textoDaReferencia(r);
  const resto = lista.filter((r) => !escritas.has(r.id));
  for (const r of lista.filter((x) => escritas.has(x.id))) {
    const t = texto(r);
    const lugar = resto.findIndex((outra) => compararTextos(t, texto(outra)) < 0);
    resto.splice(lugar < 0 ? resto.length : lugar, 0, r);
  }
  return resto;
}

/**
 * A lista com o que a pessoa mudou à mão no bloco: as referências escritas à
 * mão (com o aviso quando o montado mudou, e quando a letra do ano não bate) e
 * as movidas. `ordem` vem com as listas prontas (ListasProntas.ordem): sem ela,
 * as escritas à mão ficam no lugar da obra.
 */
export function comAsMudancas(referencias: ReferenciaPronta[], bloco: Pick<ListaDeReferencias, "aMao" | "movidas">, ordem?: OrdemDasListas): ListaComAsMudancas {
  const avisos: AvisoDaLista[] = [];
  const escritas = new Set<string>();
  let lista: ReferenciaNaLista[] = referencias.map((r) => {
    const aMao = bloco.aMao?.[r.id];
    if (!escrito(aMao)) return r;
    escritas.add(r.id);
    // Numa lista numerada (a ABNT numérica, 14a; um estilo de revista, 14b-1), o número fica: o texto à
    // mão entra depois dele, e o número acompanha a renumeração.
    const numero = ordem?.numerica ? soAMargem(r) : [];
    const montada = numero.length ? semAMargem(r) : r;
    const agora = textoDaReferencia(montada);
    if (agora !== aMao.automatica) {
      avisos.push({
        tipo: "a-mao-mudou",
        referencia: r.id,
        mensagem: `esta referência está escrita à mão e não acompanha as mudanças: o programa escreveria agora “${textoNoAviso(montada)}”. Para voltar ao automático, abra a referência na lista.`,
      });
    }
    const letra = ordem?.letras[r.id];
    if (letra && !aMao.texto.map((t) => t.texto).join("").includes(letra)) {
      avisos.push({
        tipo: "letra-do-ano",
        referencia: r.id,
        mensagem: `nas citações do texto, esta obra aparece com o ano “${letra}”, e a referência escrita à mão não traz essa letra. Confira o ano da referência.`,
      });
    }
    if (numero.length) return { id: r.id, pedacos: [...numero, ...comoPedacos(aMao.texto)], margem: r.margem, automatica: semAMargem(r).pedacos };
    return { id: r.id, pedacos: comoPedacos(aMao.texto), automatica: r.pedacos };
  });
  if (ordem?.peloTexto && escritas.size) lista = noLugarPeloTexto(lista, escritas);
  for (const m of bloco.movidas ?? []) {
    if (!escritas.has(m.referencia)) continue;
    const de = lista.findIndex((r) => r.id === m.referencia);
    if (de < 0) continue;
    const depois = m.depoisDe === null ? -1 : lista.findIndex((r) => r.id === m.depoisDe);
    if (m.depoisDe !== null && (depois < 0 || m.depoisDe === m.referencia)) continue;
    const movida = { ...lista[de], movida: true as const };
    const sem = lista.filter((_, i) => i !== de);
    const lugar = m.depoisDe === null ? 0 : sem.findIndex((r) => r.id === m.depoisDe) + 1;
    lista = [...sem.slice(0, lugar), movida, ...sem.slice(lugar)];
  }
  return { referencias: lista, avisos };
}

/**
 * A referência de um bloco "Referência da obra" (5f-3) com a escrita à mão
 * (escolha do Francisco, 05/12/2026: como na lista): o texto da pessoa vale por
 * cima do montado, com o aviso quando o montado muda e quando a letra do ano
 * das citações não está no texto. Sem a referência montada (a obra foi
 * apagada), o texto à mão sai sozinho; sem os dois, nada.
 */
export function referenciaDoBloco(pronta: ReferenciaPronta | undefined, bloco: Pick<ReferenciaDaObra, "obra" | "aMao">, ordem?: OrdemDasListas): { referencia?: ReferenciaNaLista; avisos: AvisoDaLista[] } {
  const aMao = bloco.aMao;
  if (!escrito(aMao)) return { ...(pronta ? { referencia: pronta } : {}), avisos: [] };
  const avisos: AvisoDaLista[] = [];
  if (pronta) {
    const agora = textoDaReferencia(pronta);
    if (agora !== aMao.automatica) {
      avisos.push({
        tipo: "a-mao-mudou",
        referencia: bloco.obra,
        mensagem: `esta referência está escrita à mão e não acompanha as mudanças: o programa escreveria agora “${textoNoAviso(pronta)}”. Para voltar ao automático, abra o bloco da referência.`,
      });
    }
  }
  const letra = ordem?.letras[bloco.obra];
  if (letra && !aMao.texto.map((t) => t.texto).join("").includes(letra)) {
    avisos.push({
      tipo: "letra-do-ano",
      referencia: bloco.obra,
      mensagem: `nas citações do texto, esta obra aparece com o ano “${letra}”, e a referência escrita à mão não traz essa letra. Confira o ano da referência.`,
    });
  }
  return { referencia: { id: bloco.obra, pedacos: comoPedacos(aMao.texto), ...(pronta ? { automatica: pronta.pedacos } : {}) }, avisos };
}

/**
 * A conversão dos arquivos até a versão 35 (14b-1). Num estilo de revista que
 * numera a lista na margem (o Vancouver, o IEEE, um importado), a janelinha
 * mostrava a referência com o número ("1. Brasil…"), e a pessoa a escrevia à mão
 * com ele: o número ficava preso no texto e não acompanhava a renumeração.
 * Desde a 14b-1, o número fica fora do texto à mão, como na ABNT numérica: sai
 * do começo do que o Apud escrevia ("automatica", que sempre o tinha) e, se o
 * texto da pessoa começa com um número da mesma forma ("3. ", "[12] "), também
 * dele. Só para um bloco cujo estilo numera na margem (src/arquivos/formato.ts).
 */
export function aMaoSemONumero(aMao: Record<string, ReferenciaAMao>): Record<string, ReferenciaAMao> {
  return Object.fromEntries(Object.entries(aMao).map(([id, a]) => [id, semONumero(a)]));
}

function semONumero(a: ReferenciaAMao): ReferenciaAMao {
  // A margem é a primeira palavra, com um número ("1.", "[3]", "(12)"), e o espaço depois dela.
  const margem = /^(\S*\d\S*)\s+/.exec(a.automatica);
  if (!margem) return a;
  const forma = new RegExp(`^\\s*${margem[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\d+/g, "\\d+")}\\s+`);
  const doTexto = forma.exec(a.texto.map((t) => t.texto).join(""));
  return { texto: doTexto ? semAsPrimeirasLetras(a.texto, doTexto[0].length) : a.texto, automatica: a.automatica.slice(margem[0].length) };
}

/** Os trechos sem as primeiras `n` letras, com as marcas. */
function semAsPrimeirasLetras(trechos: TrechoDaReferencia[], n: number): TrechoDaReferencia[] {
  let falta = n;
  const saida: TrechoDaReferencia[] = [];
  for (const t of trechos) {
    if (falta >= t.texto.length) {
      falta -= t.texto.length;
      continue;
    }
    saida.push({ ...t, texto: t.texto.slice(falta) });
    falta = 0;
  }
  return saida;
}

/**
 * As referências completas para as notas do Apud (14d, citacoes/notas.ts):
 * cada obra como sai na lista (com o texto à mão de quem a escreveu, sem a
 * margem do número) e, para a que não
 * está em nenhuma lista (fora da lista, a original de um apud, o trabalho sem
 * o bloco da lista), a montada sozinha (ListasProntas.daObra).
 */
export function referenciasDasNotas(prontas: ListasProntas | undefined, blocos: Bloco[]): ReferenciasDasNotas {
  const porId = referenciasDasNotasPeloId(prontas, blocos);
  return (id) => porId.get(id);
}

/** As referências completas para as notas, num mapa pelo código da obra (o editor as guarda com as listas). */
export function referenciasDasNotasPeloId(prontas: ListasProntas | undefined, blocos: Bloco[]): Map<string, PedacoDaLista[]> {
  const porId = new Map<string, PedacoDaLista[]>();
  const todos = blocosDasListas(blocos);
  for (const { bloco, lista } of prontas?.porBloco ?? []) {
    const b = blocos[bloco];
    const daPessoa = b?.tipo === "referencias" ? comAsMudancas(lista.referencias, mudancasDoBloco(b, todos, prontas!.umaPorBloco), prontas!.ordem).referencias : lista.referencias;
    for (const r of daPessoa) if (!porId.has(r.id)) porId.set(r.id, semAMargem(r).pedacos);
  }
  for (const [id, lista] of Object.entries(prontas?.daObra ?? {})) {
    const r = lista.referencias[0];
    if (r && !porId.has(id)) porId.set(id, r.pedacos);
  }
  return porId;
}
