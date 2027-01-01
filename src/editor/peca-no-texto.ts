// As peças que o Apud monta sozinho no meio do texto (R27o-1, item 5): a lista de referências, a referência de uma obra, o índice
// remissivo, a página em branco, e o glossário, quando está selecionado inteiro. Postas, elas ficavam selecionadas, e a primeira
// letra que se digitava entrava no lugar delas. Agora o cursor vai para o texto de baixo, e uma letra nunca apaga uma peça: ela
// também vai para baixo. O Delete e o Backspace continuam apagando.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { NO_DO_GLOSSARIO } from "../documento/tiptap";
import { marcasDaCaixa } from "./enunciado";

/**
 * O cursor vai para o começo do parágrafo que vem logo depois de `fim`. Sem um ali (o fim do trabalho, outra peça, um título, que não é
 * lugar do texto), nasce um, na página deitada ou no enunciado de `vizinho`.
 */
export function cursorDepois(tr: Transaction, vizinho: NoPM, fim: number): Transaction {
  const { paragraph } = tr.doc.type.schema.nodes;
  if (tr.doc.resolve(fim).nodeAfter?.type !== paragraph) tr.insert(fim, paragraph.create(marcasDaCaixa(vizinho)));
  return tr.setSelection(TextSelection.create(tr.doc, fim + 1)).scrollIntoView();
}

/** Põe a peça entre `de` e `ate`, no lugar do que há ali, e leva o cursor para depois dela. `vizinho`: o bloco em que o cursor estava. */
export const porPeca = (tr: Transaction, de: number, ate: number, no: NoPM, vizinho: NoPM = no): Transaction => cursorDepois(tr.replaceWith(de, ate, no), vizinho, de + no.nodeSize);

/** Põe a peça no lugar da linha vazia do cursor ou, se ela tem texto, depois do bloco dela, e leva o cursor para depois da peça. */
export function inserirPeca(estado: EditorState, no: NoPM): Transaction {
  const { selection } = estado;
  const { $from } = selection;
  const topo = $from.depth ? $from.node(1) : null;
  if (!topo) return porPeca(estado.tr, selection.to, selection.to, no);
  const vazio = topo.type.name === "paragraph" && topo.content.size === 0;
  return porPeca(estado.tr, vazio ? $from.before(1) : $from.after(1), $from.after(1), no, topo);
}

/** A tecla escreve alguma coisa: uma letra, um sinal, o acento que espera a letra ou a tecla de quem escreve por composição. */
export function teclaQueEscreve(ev: Pick<KeyboardEvent, "key" | "ctrlKey" | "altKey" | "metaKey"> & { getModifierState?(qual: string): boolean }): boolean {
  if (ev.key === "Dead" || ev.key === "Process" || ev.key === "Unidentified") return true;
  // O AltGr do Windows chega como Ctrl e Alt juntos.
  const altGr = !!ev.getModifierState?.("AltGraph") || (ev.ctrlKey && ev.altKey);
  return [...ev.key].length === 1 && !ev.metaKey && (altGr || (!ev.ctrlKey && !ev.altKey));
}

/** A peça selecionada inteira; null quando a seleção é outra coisa (um trecho, uma figura, uma fórmula na frase). */
function pecaSelecionada(estado: EditorState): NodeSelection | null {
  const sel = estado.selection;
  if (!(sel instanceof NodeSelection)) return null;
  return (sel.node.isBlock && sel.node.isAtom) || sel.node.type.name === NO_DO_GLOSSARIO ? sel : null;
}

/** Com uma peça selecionada, leva o cursor para depois dela. Devolve se havia uma. */
export function sairDaPeca(view: EditorView): boolean {
  const sel = pecaSelecionada(view.state);
  if (!sel) return false;
  view.dispatch(cursorDepois(view.state.tr, sel.node, sel.to));
  return true;
}

/**
 * Antes de a letra entrar, o cursor sai da peça: o navegador e o editor escrevem então onde ele está, também com acento e com
 * composição. O que se cola vai junto.
 */
export const LetraNaoApagaPeca = Extension.create({
  name: "letraNaoApagaPeca",
  // Antes de quem lê a letra ou o que se colou.
  priority: 1001,
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("letraNaoApagaPeca"),
        props: {
          handleKeyDown(view, ev) {
            if (teclaQueEscreve(ev)) sairDaPeca(view);
            return false;
          },
          handlePaste(view) {
            sairDaPeca(view);
            return false;
          },
        },
      }),
    ];
  },
});
