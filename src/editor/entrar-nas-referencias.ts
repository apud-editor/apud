// O teclado nas referências do texto (R8a, linha 11).
//
// A lista de referências do fim do texto e o bloco "Referência da obra" não são paradas do Tab: antes, o Tab de um parágrafo
// ia parar na primeira referência, lá no fim do trabalho, e o que se escrevia depois se perdia. Elas continuam alcançáveis
// pelo teclado: as setas levam o cursor até o bloco (o editor o seleciona), e o Enter entra nele. Dentro da lista, as setas
// andam entre as referências, o Enter abre a janelinha, e o Esc devolve o cursor ao bloco.

import { Extension } from "@tiptap/core";
import type { KeyboardEvent as TeclaDoReact } from "react";
import { NodeSelection, Selection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { NO_DA_LISTA_DE_REFERENCIAS, NO_DA_REFERENCIA_DA_OBRA } from "../documento/tiptap";
import { cursorDepois, teclaQueEscreve } from "./peca-no-texto";

/** O que, dentro do bloco, é uma referência que se alcança pelo teclado. */
export const SELETOR_DAS_REFERENCIAS = "[data-referencia], [data-obra-ref]";

/** O bloco de referências está selecionado: o foco entra na primeira referência. Com uma só (o bloco da obra), a janelinha dela já abre. */
export function entrarNasReferencias(view: EditorView): boolean {
  const sel = view.state.selection;
  if (!(sel instanceof NodeSelection)) return false;
  const nome = sel.node.type.name;
  if (nome !== NO_DA_LISTA_DE_REFERENCIAS && nome !== NO_DA_REFERENCIA_DA_OBRA) return false;
  const dom = view.nodeDOM(sel.from);
  const referencias = dom instanceof HTMLElement ? Array.from(dom.querySelectorAll<HTMLElement>(SELETOR_DAS_REFERENCIAS)) : [];
  if (!referencias.length) return false;
  referencias[0].focus();
  if (referencias.length === 1) referencias[0].click();
  return true;
}

/** De dentro de uma referência para o texto: o bloco selecionado (`no-bloco`) ou o cursor logo depois dele (`depois`). */
export function sairDasReferencias(view: EditorView, pos: number, para: "no-bloco" | "depois"): void {
  const no = view.state.doc.nodeAt(pos);
  if (!no) return view.focus();
  const sel = para === "no-bloco" ? NodeSelection.create(view.state.doc, pos) : Selection.near(view.state.doc.resolve(pos + no.nodeSize), 1);
  view.dispatch(view.state.tr.setSelection(sel).scrollIntoView());
  view.focus();
}

/** A letra entra depois do bloco, onde o cursor fica: por isso a tecla segue o caminho dela (quem chama não a segura). */
function sairDaReferenciaParaEscrever(view: EditorView, pos: number): void {
  const no = view.state.doc.nodeAt(pos);
  if (!no) return;
  view.dispatch(cursorDepois(view.state.tr, no, pos + no.nodeSize));
  view.focus();
}

/**
 * As teclas dentro de uma referência do bloco (as setas, Home, End e Esc). Devolve `true` quando tratou a tecla. As setas andam
 * pelas referências do bloco; passar da última leva o cursor para depois do bloco, e da primeira, ao bloco. Alt com as setas é
 * o "mover" da lista (quem chama trata antes).
 */
export function andarPelasReferencias(ev: TeclaDoReact<HTMLElement>, view: EditorView | null, pos: number | null): boolean {
  // Uma letra não apaga a lista (R27o-1, item 5): com uma referência em foco, o navegador escrevia no lugar do bloco. Ela vai para o
  // texto de baixo. O espaço abre a referência, como o Enter (quem chama trata).
  if (view && pos !== null && ev.key !== " " && teclaQueEscreve(ev)) {
    sairDaReferenciaParaEscrever(view, pos);
    return true;
  }
  if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return false;
  const sair = (para: "no-bloco" | "depois") => {
    ev.preventDefault();
    if (view && pos !== null) sairDasReferencias(view, pos, para);
  };
  if (ev.key === "Escape") {
    sair("no-bloco");
    return true;
  }
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(ev.key)) return false;
  const bloco = ev.currentTarget.closest("[data-lista-corpo], [data-referencia-da-obra]") ?? ev.currentTarget.closest(".lr-lista");
  const todas = bloco ? Array.from(bloco.querySelectorAll<HTMLElement>(SELETOR_DAS_REFERENCIAS)) : [ev.currentTarget];
  const i = todas.indexOf(ev.currentTarget);
  if (i < 0) return false;
  const destino = ev.key === "Home" ? 0 : ev.key === "End" ? todas.length - 1 : i + (ev.key === "ArrowDown" ? 1 : -1);
  if (destino >= 0 && destino < todas.length) {
    ev.preventDefault();
    todas[destino].focus();
  } else sair(ev.key === "ArrowDown" ? "depois" : "no-bloco");
  return true;
}

/** O Enter com o bloco de referências selecionado entra nele (antes do Enter de sempre, que abriria um parágrafo ao lado). */
export const EntrarNasReferencias = Extension.create({
  name: "entrarNasReferencias",
  priority: 1000,
  addKeyboardShortcuts() {
    return { Enter: ({ editor }) => entrarNasReferencias(editor.view) };
  },
});
