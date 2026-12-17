// @vitest-environment jsdom
// A célula do cursor (R6c, reforma-decisoes-visual.md, seção 7): a classe `celula-do-cursor` vai só na célula onde o cursor
// está; fora da tabela, nenhuma. O estilo (tabela-e-figura.css) desenha o contorno de 2 px em `destaque`.

import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import { editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud, posDaCelulaDoCursor } from "./extensoes";
import { tabelaNova } from "./ilustracoes";

describe("a célula do cursor", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());

  it("só a célula do cursor ganha a classe; no parágrafo, nenhuma", () => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "Antes" }] }, tabelaNova(2, 2)]) });
    const celulas: number[] = [];
    editor.state.doc.descendants((no, pos) => {
      if (no.type.name === "tableCell" || no.type.name === "tableHeader") celulas.push(pos);
    });
    const marcadas = () => editor.view.dom.querySelectorAll(".celula-do-cursor");
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(2))));
    expect(posDaCelulaDoCursor(editor.state)).toBeNull();
    expect(marcadas()).toHaveLength(0);
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(celulas[3] + 2))));
    expect(posDaCelulaDoCursor(editor.state)).toBe(celulas[3]);
    expect(marcadas()).toHaveLength(1);
    expect(marcadas()[0]).toBe(editor.view.nodeDOM(celulas[3]));
  });
});
