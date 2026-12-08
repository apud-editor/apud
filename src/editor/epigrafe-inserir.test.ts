// @vitest-environment jsdom
// Inserir › Epígrafe e a “/” (3n-4b): o bloco entra onde está o cursor, com o cursor na frase.

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { buscarBlocos } from "./blocos";
import { inserirEpigrafe } from "./epigrafe";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

describe("inserir a epígrafe", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());

  it("entra no parágrafo vazio, com o cursor na frase; o que se escreve vai ao arquivo", () => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "paragrafo", trechos: [{ texto: "Antes." }] }, { tipo: "paragrafo", trechos: [] }]) });
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    inserirEpigrafe(editor.chain().focus()).run();
    expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
    expect(editor.state.selection.$from.node(editor.state.selection.$from.depth - 1).type.name).toBe("epigrafeNoTexto");
    editor.commands.insertContent("Uma frase.");
    expect(blocosDoEditor(editor.getJSON()).slice(0, 2)).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "Antes." }] },
      { tipo: "epigrafe", paragrafos: [[{ texto: "Uma frase." }]], autoria: "" },
    ]);
  });

  it("a “/” oferece a Epígrafe e a Página em branco, e as duas inserem o bloco certo", () => {
    expect(buscarBlocos("epigrafe")).toHaveLength(1);
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([{ tipo: "paragrafo", trechos: [] }]) });
    buscarBlocos("pagina em branco")[0]!.aplicar(editor.chain().focus()).run();
    expect(blocosDoEditor(editor.getJSON())[0]).toEqual({ tipo: "paginaEmBranco" });
    buscarBlocos("epigrafe")[0]!.aplicar(editor.chain().focus()).run();
    expect(blocosDoEditor(editor.getJSON()).map((b) => b.tipo)).toContain("epigrafe");
  });
});
