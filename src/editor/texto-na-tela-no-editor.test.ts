// @vitest-environment jsdom
// R20c, o que o "Texto na tela" pede ao editor: o sobrenome com hífen não se parte, e a "Linha do cursor no meio da tela" usa a
// rolagem do modo foco sem o resto dele, e só no texto do trabalho.
import { Editor } from "@tiptap/core";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { afterEach, describe, expect, it } from "vitest";
import { TEXTO_PADRAO, mudarTextoNaTela } from "../tema/texto-na-tela";
import { modoFocoNoTexto } from "./modo-foco";
import { semPartirAsPalavrasComHifen } from "./sem-partir";

describe("no justificado, um sobrenome não se parte", () => {
  it("a palavra com hífen fica num pedaço só, e o texto continua o mesmo", () => {
    const dom = document.createElement("span");
    dom.innerHTML = "(<i>Saint-Exupéry; Lévi-Strauss</i>, 2000 - 2001)";
    const antes = dom.textContent;
    semPartirAsPalavrasComHifen(dom);
    expect(dom.textContent).toBe(antes);
    expect(Array.from(dom.querySelectorAll(".sem-partir")).map((e) => e.textContent)).toEqual(["Saint-Exupéry;", "Lévi-Strauss"]);
  });
});

describe("a linha do cursor no meio da tela", () => {
  let editor: Editor | null = null;
  afterEach(() => {
    editor?.destroy();
    document.body.innerHTML = "";
    mudarTextoNaTela(TEXTO_PADRAO);
    localStorage.clear();
  });

  /** Um editor dentro de uma coluna, e se ele tomou para si a rolagem até o cursor. */
  function leva(classe: string) {
    const coluna = document.createElement("div");
    coluna.className = classe;
    document.body.append(coluna);
    editor = new Editor({ element: coluna, extensions: [Document, Paragraph, Text, modoFocoNoTexto], content: "<p>um</p>" });
    return !!editor.view.someProp("handleScrollToSelection", (f) => f(editor!.view));
  }

  it("desligada, a rolagem é a de sempre", () => {
    expect(leva("md-colunas na-tela")).toBe(false);
  });

  it("ligada, quem leva o cursor à tela é o mesmo código do modo foco", () => {
    mudarTextoNaTela({ linhaNoMeio: true });
    expect(leva("md-colunas na-tela")).toBe(true);
  });

  it("fora do texto do trabalho (o Editor de modelo), nada muda", () => {
    mudarTextoNaTela({ linhaNoMeio: true });
    expect(leva("md-colunas")).toBe(false);
  });
});
