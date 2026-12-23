// @vitest-environment jsdom
// R14b (item 7): as palavras escolhidas contam como o "Texto" da barra, e nunca passam do total.

import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { contarTrabalho } from "../documento/contagem";
import type { Bloco } from "../documento/modelo";
import { CitacoesNoTexto } from "./citacoes";
import { palavrasDaSelecao } from "./Editor";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

const blocos = [
  { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
  { tipo: "paragrafo", trechos: [{ texto: "um dois três quatro" }] },
  { tipo: "apendice", trechos: [{ texto: "Roteiro da entrevista" }] },
  { tipo: "paragrafo", trechos: [{ texto: "cinco seis" }] },
] as Bloco[];

describe("as palavras do trecho escolhido", () => {
  const editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  const citacoes = new CitacoesNoTexto(() => []);
  const texto = () =>
    contarTrabalho({ abertura: { blocos: [] }, blocos: blocosDoEditor(editor.getJSON()), titulo: "", citacao: () => ({ corpo: "" }), referenciaCruzada: () => "", rotuloDoResumo: () => "Resumo", referencias: null }).texto.palavras;

  it("escolhido tudo, são as palavras do Texto, sem as do apêndice", () => {
    editor.commands.selectAll();
    expect(palavrasDaSelecao(editor.state, citacoes)).toEqual({ noTexto: texto(), fora: 5 });
  });

  it("um trecho só no apêndice fica todo fora do Texto", () => {
    const fim = editor.state.doc.content.size;
    editor.commands.setTextSelection({ from: fim - editor.state.doc.lastChild!.nodeSize + 1, to: fim - 1 });
    expect(palavrasDaSelecao(editor.state, citacoes)).toEqual({ noTexto: 0, fora: 2 });
  });
});
