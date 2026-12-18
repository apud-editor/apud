// @vitest-environment jsdom
// "Voltar ao modelo" de uma linha de Fora da norma: tira só a exceção pedida, de um bloco ou de uma nota, num passo do Ctrl+Z.

import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { desfazer } from "./historico-unico";
import { tirarExcecaoNoTexto } from "./voltar-ao-modelo-no-texto";

let editor: Editor | undefined;
afterEach(() => {
  editor?.destroy();
  editor = undefined;
});
const montar = (blocos: Bloco[]) => {
  editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  return editor;
};
const blocos = (ed: Editor) => blocosDoEditor(ed.getJSON());

describe("tirarExcecaoNoTexto", () => {
  it("tira a exceção pedida do bloco e deixa as outras", () => {
    const ed = montar([
      { tipo: "paragrafo", trechos: [{ texto: "um" }] },
      { tipo: "paragrafo", trechos: [{ texto: "dois" }], excecoes: { entrelinha: "simples", alinhamento: "à esquerda" } },
    ]);
    expect(tirarExcecaoNoTexto(ed, 1, undefined, "entrelinha")).toBe(true);
    expect(blocos(ed)[1]).toMatchObject({ excecoes: { alinhamento: "à esquerda" } });
    expect((blocos(ed)[1] as { excecoes: object }).excecoes).not.toHaveProperty("entrelinha");
    expect(blocos(ed)[0]).not.toHaveProperty("excecoes");
  });

  it("sem outra exceção, o bloco fica sem o campo; e é um passo só do Ctrl+Z", () => {
    const ed = montar([{ tipo: "paragrafo", trechos: [{ texto: "um" }], excecoes: { entrelinha: "simples" } }]);
    expect(tirarExcecaoNoTexto(ed, 0, undefined, "Entrelinha")).toBe(true);
    expect(blocos(ed)[0]).not.toHaveProperty("excecoes");
    expect(desfazer(ed.view)).toBe(true);
    expect(blocos(ed)[0]).toMatchObject({ excecoes: { entrelinha: "simples" } });
  });

  it("não mexe em nada quando o bloco não tem essa exceção ou já não existe", () => {
    const ed = montar([{ tipo: "paragrafo", trechos: [{ texto: "um" }], excecoes: { entrelinha: "simples" } }]);
    expect(tirarExcecaoNoTexto(ed, 0, undefined, "fonte")).toBe(false);
    expect(tirarExcecaoNoTexto(ed, 5, undefined, "entrelinha")).toBe(false);
    expect(blocos(ed)[0]).toMatchObject({ excecoes: { entrelinha: "simples" } });
  });

  it("tira a exceção de uma nota de rodapé pelo número dela dentro do bloco", () => {
    const ed = montar([
      {
        tipo: "paragrafo",
        trechos: [
          { texto: "a" },
          { nota: { trechos: [{ texto: "primeira" }], excecoes: { tamanho: "8 pt" } } },
          { texto: "b" },
          { nota: { trechos: [{ texto: "segunda" }], excecoes: { tamanho: "9 pt", entrelinha: "1,5" } } },
        ],
      },
    ]);
    expect(tirarExcecaoNoTexto(ed, 0, 1, "tamanho")).toBe(true);
    const notas = (blocos(ed)[0] as { trechos: Array<{ nota?: { excecoes?: object } }> }).trechos.flatMap((t) => (t.nota ? [t.nota] : []));
    expect(notas[0].excecoes).toEqual({ tamanho: "8 pt" });
    expect(notas[1].excecoes).toEqual({ entrelinha: "1,5" });
  });
});
