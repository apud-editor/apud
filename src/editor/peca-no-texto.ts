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

/** O cursor vai para o começo do texto que vem depois de `no`, que acaba em `fim`. Sem texto ali (o fim do trabalho, outra peça), nasce um parágrafo. */
export function cursorDepois(tr: Transaction, no: NoPM, fim: number): Transaction {
  const proximo = tr.doc.resolve(fim).nodeAfter;
  if (!proximo?.isTextblock) tr.insert(fim, tr.doc.type.schema.nodes.paragraph.create(marcasDaCaixa(no)));
  return tr.setSelection(TextSelection.create(tr.doc, fim + 1)).scrollIntoView();
}

/** Põe a peça no lugar da linha vazia do cursor ou, se ela tem texto, depois do bloco dela, e leva o cursor para depois da peça. */
export function inserirPeca(estado: EditorState, no: NoPM): Transaction {
  const { selection } = estado;
  const { $from } = selection;
  const topo = $from.depth ? $from.node(1) : null;
  const vazio = topo?.type.name === "paragraph" && topo.content.size === 0;
  const de = topo ? (vazio ? $from.before(1) : $from.after(1)) : selection.to;
  return cursorDepois(estado.tr.replaceWith(de, vazio ? $from.after(1) : de, no), no, de + no.nodeSize);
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
