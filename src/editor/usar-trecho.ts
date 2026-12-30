// "Usar no texto" (R15d): o trecho anotado entra no trabalho, já citado, onde está o cursor do texto. É o caminho do botão da coluna
// Anotações e o dos trechos da lista do "@". Como o trecho se escreve é do modelo (citacoes/trecho.ts); aqui, onde ele entra.
//
// Nada do que está escrito some: com um trecho do texto selecionado, entra depois dele. É um passo só do Ctrl+Z.

import type { Node as NoPM } from "@tiptap/pm/model";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import type { EditorView } from "@tiptap/pm/view";
import { citacaoDoTrecho, passagensEntreAspas, soAsPalavras, trechoNoTexto, type DeQuemEOTrecho, type TrechoNoTexto } from "../citacoes/trecho";
import { ehCitacao, ehFormula, ehTexto, obrasDaCitacao, type Citacao, type NotaDeRodape, type TrechoDeTexto } from "../documento/modelo";
import { editorDosBlocos, NO_DA_CITACAO, NO_DA_CITACAO_LONGA, NO_DA_FIGURA, NO_DA_FORMULA, NO_DA_NOTA, NO_DA_TABELA } from "../documento/tiptap";
import { formulaComoPalavra } from "../equacoes/texto";
import { codigoDaFormula } from "./equacoes-no-texto";
import type { ModeloResolvido } from "../modelos/tipos";
import { abrirACitacao, citacaoAberta, fecharACitacao } from "./citacao-aberta";
import { citacaoSelecionada } from "./citar";

/** O trecho anotado e de quem ele é, com os códigos do trabalho. */
export interface TrechoAnotado extends DeQuemEOTrecho {
  /** As quebras de linha ("\n") separam os parágrafos. */
  texto: readonly TrechoDeTexto[];
}

/** Onde o trecho cai: na frase, ou num bloco dele entre dois blocos do texto. */
export interface LugarDoTrecho {
  pos: number;
  naFrase: boolean;
}

/** O fim da seleção, dentro de um texto; nulo se o que está selecionado é um bloco inteiro (uma figura). */
function fimDaSelecao(selecao: Selection) {
  if (selecao instanceof CellSelection) return (Selection.findFrom(selecao.$headCell.doc.resolve(selecao.$headCell.pos + selecao.$headCell.nodeAfter!.nodeSize - 1), -1, true) ?? selecao).$to;
  return selecao.$to.parent.isTextblock ? selecao.$to : null;
}

/** Na célula e na legenda, o trecho entra sempre na frase; fora delas, o longo é um bloco (numa lista, depois dela). */
function aceitaBloco(selecao: Selection): boolean {
  const $fim = fimDaSelecao(selecao);
  return !$fim || ![NO_DA_FIGURA, NO_DA_TABELA].includes($fim.node(1).type.name);
}

/** Como o trecho entraria agora, e onde. `naNota`: o editor é o do campo de uma nota. */
export function comoEntraria(estado: { doc: NoPM; selection: Selection }, texto: readonly TrechoDeTexto[], modelo: ModeloResolvido, naNota = false): { forma: TrechoNoTexto; lugar: LugarDoTrecho } | null {
  const { doc, selection } = estado;
  const forma = trechoNoTexto(texto, modelo, naNota || !aceitaBloco(selection));
  if (!forma) return null;
  const $fim = fimDaSelecao(selection);
  // A palavra do glossário e a autoria da epígrafe não aceitam citação: o trecho entra num parágrafo, depois do bloco.
  const naFrase = !forma.longo && !!$fim && $fim.parent.canReplaceWith($fim.index(), $fim.index(), doc.type.schema.nodes[NO_DA_CITACAO]);
  if (naFrase) return { forma, lugar: { pos: $fim.pos, naFrase } };
  const $em = $fim ?? selection.$to;
  return { forma, lugar: { pos: $em.depth ? $em.after(1) : $em.pos, naFrase } };
}

const letra = /[\p{L}\p{N}]/u;
/** Um espaço antes, depois de uma letra, de uma pontuação ou de uma citação; nenhum no começo, depois de um espaço ou de um "(". */
const pedeEspacoAntes = (antes: string) => antes !== "" && !/[\s([{“‘«]/u.test(antes) && antes !== "/";
/** Um espaço depois, se vem uma palavra, algo que se abre ou outra citação; nenhum antes de "." e ",". */
const pedeEspacoDepois = (depois: string) => letra.test(depois) || /[([{“‘«]/u.test(depois);

/** O que está encostado num ponto do texto. A citação, a nota e o que mais não é letra contam como algo escrito. */
function vizinhos(doc: NoPM, pos: number): { antes: string; depois: string } {
  const { parent, parentOffset: aqui } = doc.resolve(pos);
  return {
    antes: parent.textBetween(Math.max(0, aqui - 1), aqui, undefined, "￼"),
    depois: parent.textBetween(aqui, Math.min(parent.content.size, aqui + 1), undefined, (no) => (no.type.name === NO_DA_CITACAO ? "(" : "￼")),
  };
}

/**
 * Põe o trecho na transação, onde está a seleção dela, com o cursor logo depois da citação. Devolve onde a citação ficou, ou nulo se
 * não há o que pôr. Quem despacha é `usarOTrecho`.
 */
export function porOTrecho(tr: Transaction, t: TrechoAnotado, modelo: ModeloResolvido, naNota = false): number | null {
  const como = comoEntraria(tr, t.texto, modelo, naNota);
  if (!como) return null;
  const { schema } = tr.doc.type;
  const { forma, lugar } = como;
  const citacao = { citacao: citacaoDoTrecho(t, t.texto) };
  const nos = (trechos: Parameters<typeof editorDosBlocos>[0]) => schema.nodeFromJSON(editorDosBlocos(trechos)).firstChild!;

  if (lugar.naFrase) {
    const { antes, depois } = vizinhos(tr.doc, lugar.pos);
    const { content } = nos([{ tipo: "paragrafo", trechos: [...(pedeEspacoAntes(antes) ? [{ texto: " " }] : []), ...forma.paragrafos[0], { texto: " " }, citacao, ...(pedeEspacoDepois(depois) ? [{ texto: " " }] : [])] }]);
    tr.replaceWith(lugar.pos, lugar.pos, content);
    let onde = lugar.pos;
    content.forEach((no, desloc) => {
      if (no.type.name === NO_DA_CITACAO) onde = lugar.pos + desloc;
    });
    tr.setSelection(TextSelection.create(tr.doc, onde + 1));
    return onde;
  }

  const comCitacao = forma.paragrafos.map((p, i) => (i === forma.paragrafos.length - 1 ? [...p, { texto: " " }, citacao] : p));
  const bloco = nos([forma.longo ? { tipo: "citacaoLonga", paragrafos: comCitacao } : { tipo: "paragrafo", trechos: comCitacao[0] }]);
  // Numa linha vazia, o bloco toma o lugar dela.
  const antes = tr.doc.resolve(lugar.pos).nodeBefore;
  const vazia = tr.selection.empty && tr.selection.$from.depth === 1 && antes?.type.name === "paragraph" && !antes.content.size && !antes.attrs.excecoes;
  const de = vazia ? lugar.pos - antes.nodeSize : lugar.pos;
  tr.replaceWith(de, lugar.pos, bloco);
  // Do fim do bloco para dentro: a citação é o último pedaço do último parágrafo.
  const fim = de + bloco.nodeSize - (forma.longo ? 2 : 1);
  tr.setSelection(TextSelection.create(tr.doc, fim));
  return fim - 1;
}

/**
 * Usa o trecho: um passo só do Ctrl+Z, com o foco de volta ao texto, depois da citação. Com a página, a citação entra fechada; sem
 * ela, aberta, para a pessoa a escrever ali. `trocar` é o que foi digitado para achá-lo ("@cndh"), que sai junto.
 */
export function usarOTrecho(view: EditorView, t: TrechoAnotado, modelo: ModeloResolvido, { naNota = false, trocar }: { naNota?: boolean; trocar?: { de: number; ate: number } } = {}): boolean {
  if (view.isDestroyed) return false;
  // A citação que ainda esperava a página fecha antes, com o que já foi digitado.
  if (!trocar) fecharACitacao(view);
  const { state } = view;
  const tr = trocar ? state.tr.delete(trocar.de, trocar.ate) : state.tr;
  if (trocar) tr.setSelection(TextSelection.near(tr.doc.resolve(trocar.de)));
  const onde = porOTrecho(tr, t, modelo, naNota);
  if (onde === null) return false;
  tr.scrollIntoView();
  view.dispatch(t.localizador ? closeHistory(tr) : abrirACitacao(tr, onde));
  // O que se escrever em seguida é outro passo.
  if (t.localizador) view.dispatch(closeHistory(view.state.tr));
  view.focus();
  return true;
}

// ---- a obra do cursor ----------------------------------------------------------------------------------------------------

/** A obra da citação em que o cursor está (nela, ou encostado). */
export function obraNoCursor(estado: EditorState): string | null {
  const { selection, doc } = estado;
  const aberta = citacaoAberta(estado);
  const encostada = [selection.$from.nodeBefore, selection.$from.nodeAfter].find((n) => n?.type.name === NO_DA_CITACAO);
  const c = citacaoSelecionada(estado)?.citacao ?? (aberta ? (doc.nodeAt(aberta.pos)?.attrs.dados as Citacao | null) : selection instanceof NodeSelection ? null : (encostada?.attrs.dados as Citacao | null | undefined));
  return (c && obrasDaCitacao(c)[0]?.referencia) || null;
}

/** As obras que o texto cita, também nas notas, na ordem em que aparecem. */
export function obrasCitadas(doc: NoPM): string[] {
  const saida = new Set<string>();
  const juntar = (c: Citacao) => obrasDaCitacao(c).forEach((o) => saida.add(o.referencia));
  doc.descendants((no) => {
    if (no.type.name === NO_DA_CITACAO && no.attrs.dados) juntar(no.attrs.dados as Citacao);
    if (no.type.name === NO_DA_NOTA && no.attrs.dados) (no.attrs.dados as NotaDeRodape).trechos.forEach((t) => ehCitacao(t) && juntar(t.citacao));
  });
  return [...saida];
}

// ---- "No texto" ----------------------------------------------------------------------------------------------------------

/**
 * O que o texto transcreve de cada obra: o que está entre aspas no parágrafo de uma citação dela e as citações longas, só com as
 * palavras. Serve para saber que um trecho já está no trabalho, sem gravar nada.
 */
export function transcritoDeCadaObra(doc: NoPM): Map<string, string[]> {
  const saida = new Map<string, string[]>();
  const guardar = (citacoes: readonly Citacao[], passagens: readonly string[]) => {
    if (!passagens.length) return;
    for (const obra of new Set(citacoes.flatMap((c) => obrasDaCitacao(c).map((o) => o.referencia)))) {
      const lista = saida.get(obra) ?? [];
      lista.push(...passagens.map(soAsPalavras));
      saida.set(obra, lista);
    }
  };
  const citacoesDe = (no: NoPM): Citacao[] => {
    const achadas: Citacao[] = [];
    no.descendants((n) => {
      if (n.type.name === NO_DA_CITACAO && n.attrs.dados) achadas.push(n.attrs.dados as Citacao);
    });
    return achadas;
  };
  const noLugarDaPeca = (no: NoPM) => (no.type.name === NO_DA_FORMULA ? formulaComoPalavra(codigoDaFormula(no)) : " ");
  doc.descendants((no) => {
    if (no.type.name === NO_DA_NOTA && no.attrs.dados) {
      const { trechos } = no.attrs.dados as NotaDeRodape;
      guardar(trechos.flatMap((t) => (ehCitacao(t) ? [t.citacao] : [])), passagensEntreAspas(trechos.map((t) => (ehTexto(t) ? t.texto : ehFormula(t) ? formulaComoPalavra(t.formula) : " ")).join("")));
      return false;
    }
    if (no.type.name === NO_DA_CITACAO_LONGA) guardar(citacoesDe(no), [no.textBetween(0, no.content.size, "\n", noLugarDaPeca)]);
    else if (no.isTextblock) guardar(citacoesDe(no), passagensEntreAspas(no.textBetween(0, no.content.size, " ", noLugarDaPeca)));
    return true;
  });
  return saida;
}

/** O trecho já está no texto, citado da mesma obra? */
export function jaEstaNoTexto(transcrito: ReadonlyMap<string, readonly string[]>, obra: string, trecho: string): boolean {
  const palavras = soAsPalavras(trecho);
  return palavras.trim() !== "" && !!transcrito.get(obra)?.some((p) => p.includes(palavras));
}
