// O que o teclado e os menus fazem nos blocos de uma página de anotações (R15c). Contas sobre o estado do editor, sem tela:
// recebem o estado e devolvem a mudança, ou nulo se não há o que fazer.
//
// A regra que manda em todas: **o código fica com o texto.** É por ele que a anotação continua sendo a mesma nos trabalhos em
// que aparece. Um bloco que se parte dá um código novo à outra metade; uma linha vazia que some não leva o código de ninguém.

import { Fragment, type Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { novoCodigo, type BlocoDaAnotacao, type ObraDaAnotacao, type TipoDeTexto } from "../modelo";
import { blocosDeCima } from "./codigos";
import { ehLinhaVazia, linhaVazia, noDoBloco } from "./conversao";

/** Esta mudança é um passo inteiro do Ctrl+Z: o que se escreve depois não se junta a ela. */
export const PASSO_INTEIRO = "passoInteiro";

export type TipoDaLinha = TipoDeTexto | "tarefa";
export type TipoDoBloco = TipoDaLinha | "citacao" | "divisoria";

/** O bloco de cima em que está o cursor (ou o começo da seleção). */
export function blocoDoCursor(estado: EditorState): { no: NoPM; pos: number; indice: number } | null {
  const { $from } = estado.selection;
  const indice = $from.index(0);
  const no = estado.doc.maybeChild(indice);
  return no ? { no, pos: $from.posAtIndex(indice, 0), indice } : null;
}

export const blocoDoCodigo = (doc: NoPM, codigo: string) => blocosDeCima(doc).find((b) => b.no.attrs.codigo === codigo);
const noCursor = (tr: Transaction, pos: number, lado: 1 | -1 = 1) => tr.setSelection(Selection.near(tr.doc.resolve(Math.max(0, Math.min(pos, tr.doc.content.size))), lado));
const vazio = (no: NoPM) => no.type.name !== "divisoria" && no.textContent.trim() === "";

// ---- Enter -----------------------------------------------------------------------------------------------------------

/** O tipo da linha que nasce depois desta. */
const depoisDe = (tipo: string): TipoDaLinha => (tipo === "item" || tipo === "item-numerado" || tipo === "tarefa" ? tipo : "texto");

export function partirALinha(estado: EditorState): Transaction | null {
  const b = blocoDoCursor(estado);
  if (!b || b.no.type.name !== "linha" || !estado.selection.empty) return null;
  const { linha } = estado.schema.nodes;
  const { $from } = estado.selection;
  const tipo = b.no.attrs.tipo as string;
  // Vazia, uma lista ou uma tarefa volta a texto.
  if (!b.no.content.size && tipo !== "texto") return estado.tr.setNodeAttribute(b.pos, "tipo", "texto");
  const nova = linha.create({ codigo: novoCodigo("a"), tipo: depoisDe(tipo) });
  // No começo do texto: a linha vazia entra antes, e o texto fica com o código dele e com o cursor.
  if ($from.parentOffset === 0 && b.no.content.size) return estado.tr.insert(b.pos, nova).scrollIntoView();
  const resto = b.no.content.cut($from.parentOffset);
  const tr = estado.tr.delete($from.pos, $from.end());
  const depois = b.pos + tr.doc.nodeAt(b.pos)!.nodeSize;
  tr.insert(depois, linha.create(nova.attrs, resto));
  return noCursor(tr, depois + 1).scrollIntoView();
}

/** O cursor vai para a linha de baixo do bloco, criada se a de baixo já tem texto. */
export function irParaALinhaDeBaixo(estado: EditorState, pos: number): Transaction {
  const no = estado.doc.nodeAt(pos)!;
  const depois = pos + no.nodeSize;
  const tr = estado.tr;
  if (!ehLinhaVazia(estado.doc.nodeAt(depois))) tr.insert(depois, linhaVazia(estado.schema, novoCodigo("a")));
  return noCursor(tr, depois + 1).scrollIntoView();
}

// ---- apagar ----------------------------------------------------------------------------------------------------------

/** Tira os blocos de cima `primeiro`…`ultimo`. No lugar deles, se for o caso, uma linha vazia com o cursor. */
export function tirarOsBlocos(estado: EditorState, primeiro: number, ultimo: number, comLinha = false): Transaction {
  const blocos = blocosDeCima(estado.doc);
  const de = blocos[primeiro].pos;
  const ate = blocos[ultimo].pos + blocos[ultimo].no.nodeSize;
  const tr = estado.tr;
  if (comLinha || (primeiro === 0 && ultimo === blocos.length - 1)) tr.replaceWith(de, ate, linhaVazia(estado.schema, novoCodigo("a")));
  else tr.delete(de, ate);
  return noCursor(tr, de + (comLinha ? 1 : 0), primeiro > 0 && !comLinha ? -1 : 1);
}

/** Os blocos que a seleção toca, e se ela os cobre inteiros. */
export function blocosDaSelecao(estado: EditorState): { indice: number; no: NoPM; pos: number; inteiro: boolean }[] {
  const { from, to } = estado.selection;
  if (estado.selection instanceof NodeSelection && estado.selection.$from.depth === 0) return [{ indice: estado.selection.$from.index(0), no: estado.selection.node, pos: from, inteiro: true }];
  return blocosDeCima(estado.doc).flatMap(({ no, pos }, indice) => {
    if (from >= pos + no.nodeSize || to <= pos) return [];
    if (no.isAtom) return [{ indice, no, pos, inteiro: true }];
    const doTexto = Selection.atStart(no).from + pos + 1;
    const fim = Selection.atEnd(no).to + pos + 1;
    return [{ indice, no, pos, inteiro: from <= doTexto && to >= fim }];
  });
}

/**
 * Apaga a seleção que passa por mais de um bloco: os que ela cobre inteiros saem, com o código; dos das pontas sai só o pedaço
 * escolhido, e duas linhas partidas viram uma, com o código da primeira. Nulo se a seleção é de um bloco só.
 */
export function apagarASelecao(estado: EditorState): Transaction | null {
  const lista = blocosDaSelecao(estado);
  if (estado.selection instanceof NodeSelection && lista.length === 1) return tirarOsBlocos(estado, lista[0].indice, lista[0].indice, true);
  if (lista.length < 2) return null;
  const { from, to } = estado.selection;
  const [primeiro, ultimo] = [lista[0], lista.at(-1)!];
  if (lista.every((b) => b.inteiro)) return tirarOsBlocos(estado, primeiro.indice, ultimo.indice, true);
  const tr = estado.tr;
  // De trás para a frente: o que falta apagar não sai do lugar.
  for (const b of [...lista].reverse()) {
    if (b.inteiro) tr.delete(b.pos, b.pos + b.no.nodeSize);
    else {
      b.no.descendants((no, dentro) => {
        if (!no.isTextblock) return true;
        const de = Math.max(from, b.pos + dentro + 2);
        const ate = Math.min(to, b.pos + dentro + 2 + no.content.size);
        if (ate > de) tr.delete(tr.mapping.map(de), tr.mapping.map(ate));
        return false;
      });
      if (b.no.isTextblock) {
        const [de, ate] = [Math.max(from, b.pos + 1), Math.min(to, b.pos + 1 + b.no.content.size)];
        if (ate > de) tr.delete(de, ate);
      }
    }
  }
  // As duas pontas são linhas: o resto da última vai para o fim da primeira.
  if (!primeiro.inteiro && !ultimo.inteiro && primeiro.no.type.name === "linha" && ultimo.no.type.name === "linha") {
    const da = tr.doc.nodeAt(primeiro.pos)!;
    const posDaUltima = primeiro.pos + da.nodeSize;
    const resto = tr.doc.nodeAt(posDaUltima)!;
    tr.delete(posDaUltima, posDaUltima + resto.nodeSize).insert(primeiro.pos + 1 + da.content.size, resto.content);
    return tr.setSelection(TextSelection.create(tr.doc, from));
  }
  return noCursor(tr, tr.mapping.map(primeiro.inteiro ? to : from), primeiro.inteiro ? 1 : -1);
}

/** O Backspace no começo de um bloco. `true`: não há o que fazer, e o de sempre não pode agir. */
export function voltarNoComeco(estado: EditorState): Transaction | true | null {
  const { selection, doc, schema } = estado;
  const { $from, empty } = selection;
  const b = blocoDoCursor(estado);
  if (!b || !empty || !$from.parent.isTextblock || $from.parentOffset > 0) return null;
  const antes = b.indice > 0 ? doc.child(b.indice - 1) : null;
  const posDoAntes = antes ? b.pos - antes.nodeSize : 0;

  if ($from.parent.type.name === "comentario") {
    const fimDoTrecho = $from.before() - 1;
    const tr = estado.tr;
    if (!$from.parent.content.size) tr.delete($from.before(), $from.after());
    return tr.setSelection(TextSelection.create(tr.doc, fimDoTrecho));
  }
  if (b.no.type.name === "citacao") {
    // Uma citação sem nada volta a ser uma linha.
    if (vazio(b.no)) return noCursor(estado.tr.replaceWith(b.pos, b.pos + b.no.nodeSize, linhaVazia(schema, b.no.attrs.codigo as string)), b.pos + 1);
  } else if (b.no.attrs.tipo !== "texto") return estado.tr.setNodeAttribute(b.pos, "tipo", "texto");
  if (!antes) return b.no.type.name === "citacao" ? true : null;

  // Uma linha vazia em cima some, e o texto fica com o código dele.
  if (antes.type.name === "divisoria" || ehLinhaVazia(antes) || (antes.type.name === "linha" && !antes.content.size)) return estado.tr.delete(posDoAntes, b.pos);
  if (b.no.type.name === "citacao") return true;
  if (antes.type.name === "citacao") {
    const tr = estado.tr;
    if (!b.no.content.size && b.indice < doc.childCount - 1) tr.delete(b.pos, b.pos + b.no.nodeSize);
    return noCursor(tr, b.pos - 1, -1);
  }
  const fim = b.pos - 1;
  const tr = estado.tr.delete(b.pos, b.pos + b.no.nodeSize).insert(fim, b.no.content);
  return tr.setSelection(TextSelection.create(tr.doc, fim)).scrollIntoView();
}

/** O Delete no fim de um bloco, como o Backspace no começo do de baixo. */
export function apagarNoFim(estado: EditorState): Transaction | true | null {
  const { selection, doc } = estado;
  const { $from, empty } = selection;
  const b = blocoDoCursor(estado);
  if (!b || !empty || !$from.parent.isTextblock || $from.parentOffset < $from.parent.content.size) return null;
  if (b.no.type.name === "citacao" && $from.parent.type.name === "trecho" && b.no.childCount > 1) return true;
  const depois = doc.maybeChild(b.indice + 1);
  if (!depois) return true;
  const posDoDepois = b.pos + b.no.nodeSize;
  if (!b.no.content.size && b.no.type.name === "linha") return noCursor(estado.tr.delete(b.pos, posDoDepois), b.pos + 1);
  if (depois.type.name === "divisoria" || (depois.type.name === "linha" && !depois.content.size)) {
    return b.indice + 2 === doc.childCount && depois.type.name === "linha" ? true : estado.tr.delete(posDoDepois, posDoDepois + depois.nodeSize);
  }
  if (b.no.type.name !== "linha" || depois.type.name !== "linha") return true;
  const tr = estado.tr.delete(posDoDepois, posDoDepois + depois.nodeSize).insert(posDoDepois - 1, depois.content);
  return tr.setSelection(TextSelection.create(tr.doc, posDoDepois - 1));
}

// ---- trocar o tipo ---------------------------------------------------------------------------------------------------

/** O bloco vira outro, com o mesmo código e o mesmo texto. */
export function transformar(estado: EditorState, pos: number, tipo: TipoDoBloco): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (!no) return null;
  const { linha, citacao, trecho, divisoria } = estado.schema.nodes;
  const { codigo, obra, anotacao, soltaDe } = no.attrs;
  const ligacao = { codigo, obra, anotacao, soltaDe };
  const eraLinha = no.type.name === "linha";
  const cursor = estado.selection.$from;
  const offset = cursor.parent.isTextblock && cursor.pos > pos && cursor.pos < pos + no.nodeSize ? cursor.parentOffset : 0;
  if (tipo !== "citacao" && tipo !== "divisoria") {
    if (eraLinha) return no.attrs.tipo === tipo ? null : estado.tr.setNodeAttribute(pos, "tipo", tipo);
    if (no.type.name === "divisoria") return noCursor(estado.tr.replaceWith(pos, pos + 1, linha.create({ ...ligacao, tipo })), pos + 1);
    // O comentário vira uma linha embaixo: nada do que se escreveu se perde.
    const comentario = no.childCount > 1 && no.child(1).content.size ? [linha.create({ codigo: novoCodigo("a") }, no.child(1).content)] : [];
    const tr = estado.tr.replaceWith(pos, pos + no.nodeSize, [linha.create({ ...ligacao, tipo }, no.child(0).content), ...comentario]);
    return tr.setSelection(TextSelection.create(tr.doc, Math.min(pos + 1 + offset, pos + 1 + no.child(0).content.size)));
  }
  if (tipo === "citacao") {
    if (!eraLinha && no.type.name !== "divisoria") return null;
    const tr = estado.tr.replaceWith(pos, pos + no.nodeSize, citacao.create(ligacao, trecho.create(null, no.content)));
    return tr.setSelection(TextSelection.create(tr.doc, pos + 2 + offset)).setMeta(PASSO_INTEIRO, true);
  }
  if (!vazio(no)) return null;
  const tr = estado.tr.replaceWith(pos, pos + no.nodeSize, divisoria.create({ codigo }));
  if (pos + 1 >= tr.doc.content.size) tr.insert(pos + 1, linhaVazia(estado.schema, novoCodigo("a")));
  return noCursor(tr, pos + 2);
}

/** O "+" e a "/": numa linha vazia, ela vira o tipo; senão, o bloco novo entra embaixo. */
export function porOTipo(estado: EditorState, pos: number, tipo: TipoDoBloco): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (!no) return null;
  if (no.type.name === "linha" && !no.content.size) return transformar(estado, pos, tipo) ?? noCursor(estado.tr, pos + 1);
  const depois = pos + no.nodeSize;
  const tr = estado.tr.insert(depois, novoBloco(estado, tipo));
  return noCursor(tr, depois + 1).scrollIntoView();
}

function novoBloco({ schema }: EditorState, tipo: TipoDoBloco, obra: ObraDaAnotacao | null = null): NoPM {
  const codigo = novoCodigo("a");
  if (tipo === "divisoria") return schema.nodes.divisoria.create({ codigo });
  if (tipo === "citacao") return schema.nodes.citacao.create({ codigo, obra }, schema.nodes.trecho.create());
  return schema.nodes.linha.create({ codigo, tipo });
}

// ---- duplicar, mover, pôr ----------------------------------------------------------------------------------------------

/** Uma cópia embaixo, só desta página, com um código novo. */
export function duplicar(estado: EditorState, pos: number): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (!no) return null;
  const depois = pos + no.nodeSize;
  const tr = estado.tr.insert(depois, no.type.create({ ...no.attrs, codigo: novoCodigo("a"), soltaDe: null }, no.content));
  return noCursor(tr, depois + 1).scrollIntoView();
}

/** Sobe ou desce um lugar os blocos da seleção. Quem muda de lado é o vizinho: o cursor fica onde está no texto. */
export function moverUmLugar(estado: EditorState, primeiro: number, ultimo: number, sentido: "cima" | "baixo"): Transaction | null {
  const blocos = blocosDeCima(estado.doc);
  const vizinho = blocos[sentido === "cima" ? primeiro - 1 : ultimo + 1];
  // A linha vazia do fim é o lugar de escrever: não é um vizinho.
  if (!vizinho || (sentido === "baixo" && ultimo + 1 === blocos.length - 1 && ehLinhaVazia(vizinho.no))) return null;
  const tr = estado.tr.delete(vizinho.pos, vizinho.pos + vizinho.no.nodeSize);
  const destino = sentido === "cima" ? blocos[ultimo].pos + blocos[ultimo].no.nodeSize - vizinho.no.nodeSize : blocos[primeiro].pos;
  return tr.insert(destino, vizinho.no).scrollIntoView();
}

/** Põe blocos no lugar do cursor: na linha vazia, no lugar dela; senão, embaixo do bloco. O cursor vai para o fim do último. */
export function porBlocos(estado: EditorState, blocos: readonly BlocoDaAnotacao[]): Transaction | null {
  const b = blocoDoCursor(estado);
  if (!b || !blocos.length) return null;
  const nos = blocos.map((x) => noDoBloco(estado.schema, x));
  const tr = estado.tr;
  const noLugar = b.no.type.name === "linha" && !b.no.content.size;
  const de = noLugar ? b.pos : b.pos + b.no.nodeSize;
  tr.replaceWith(de, b.pos + b.no.nodeSize, nos);
  const fim = de + Fragment.from(nos).size;
  return noCursor(tr, fim - 1, -1).scrollIntoView();
}

/** Uma citação vazia desta obra no lugar do cursor, com o cursor no trecho. */
export function porCitacaoDaObra(estado: EditorState, obra: ObraDaAnotacao | null): Transaction | null {
  const b = blocoDoCursor(estado);
  if (!b) return null;
  const noLugar = b.no.type.name === "linha" && !b.no.content.size;
  const de = noLugar ? b.pos : b.pos + b.no.nodeSize;
  const tr = estado.tr.replaceWith(de, b.pos + b.no.nodeSize, novoBloco(estado, "citacao", obra));
  return tr.setSelection(TextSelection.create(tr.doc, de + 2)).setMeta(PASSO_INTEIRO, true).scrollIntoView();
}

/** Abre o comentário da citação, com o cursor nele. */
export function comentar(estado: EditorState, pos: number): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (no?.type.name !== "citacao") return null;
  const inicio = pos + 1 + no.child(0).nodeSize;
  const tr = estado.tr;
  if (no.childCount < 2) tr.insert(inicio, estado.schema.nodes.comentario.create());
  return tr.setSelection(TextSelection.create(tr.doc, inicio + 1 + (no.childCount > 1 ? no.child(1).content.size : 0))).scrollIntoView();
}

/** O bloco passa a dizer isto, só no que mudou, sem tirar o cursor do lugar. É o que a loja devolve. */
export function porOQueALojaDiz(tr: Transaction, pos: number, novo: NoPM): void {
  const no = tr.doc.nodeAt(pos)!;
  if (no.type !== novo.type) return void tr.replaceWith(pos, pos + no.nodeSize, novo);
  for (const [nome, valor] of Object.entries(novo.attrs)) if (JSON.stringify(no.attrs[nome]) !== JSON.stringify(valor)) tr.setNodeAttribute(pos, nome, valor);
  const trocarDentro = (atual: NoPM, certo: NoPM, inicio: number) => {
    const de = atual.content.findDiffStart(certo.content);
    const fim = de === null ? null : atual.content.findDiffEnd(certo.content);
    if (de === null || !fim) return;
    // O fim pode passar por cima do começo quando as letras se repetem ("aa" que vira "aaa").
    const sobra = Math.max(0, de - Math.min(fim.a, fim.b));
    tr.replaceWith(inicio + de, inicio + fim.a + sobra, certo.content.cut(de, fim.b + sobra));
  };
  if (no.isTextblock) trocarDentro(no, novo, pos + 1);
  else if (no.type.name === "citacao") {
    const doComentario = pos + 1 + no.child(0).nodeSize;
    const [era, e] = [no.maybeChild(1), novo.maybeChild(1)];
    if (era && e) trocarDentro(era, e, doComentario + 1);
    else if (era) tr.delete(doComentario, doComentario + era.nodeSize);
    else if (e) tr.insert(doComentario, e);
    trocarDentro(no.child(0), novo.child(0), pos + 2);
  }
}

/** O "+ Anotar" da coluna do editor de trabalhos (R15d): a anotação vai para o fim da página, antes das linhas vazias, como na loja. */
export function porNoFim(state: EditorState, bloco: BlocoDaAnotacao): Transaction {
  const { doc } = state;
  let pos = doc.content.size;
  for (let i = doc.childCount - 1; i >= 0 && ehLinhaVazia(doc.child(i)); i--) pos -= doc.child(i).nodeSize;
  return state.tr.insert(pos, noDoBloco(state.schema, bloco));
}
