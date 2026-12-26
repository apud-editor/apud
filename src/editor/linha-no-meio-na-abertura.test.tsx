// @vitest-environment jsdom
// A "Linha do cursor no meio da tela" (R20c) também nos campos de texto da Abertura (o resumo): quem escreve ali precisa dela
// como no texto. O Francisco não viu diferença escrevendo no resumo.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Editor } from "@tiptap/core";
import { TEXTO_PADRAO, mudarTextoNaTela } from "../tema/texto-na-tela";
import CampoDeParagrafos from "./CampoDeParagrafos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a linha do cursor no meio, num campo da Abertura", () => {
  let raiz: Root;
  let div: HTMLDivElement;

  beforeEach(() => {
    div = document.createElement("div");
    document.body.append(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    mudarTextoNaTela(TEXTO_PADRAO);
    localStorage.clear();
  });

  async function leva(coluna: string) {
    div.className = coluna;
    await act(async () => raiz.render(<CampoDeParagrafos id="resumo" rotulo="Resumo" inicial={[[{ texto: "um" }]]} aoMudar={() => {}} />));
    const { view } = (div.querySelector(".campo-da-abertura") as unknown as { editor: Editor }).editor;
    return !!view.someProp("handleScrollToSelection", (f) => f(view));
  }

  it("desligada, a rolagem é a de sempre", async () => {
    expect(await leva("md-colunas na-tela")).toBe(false);
  });
  it("ligada, o campo leva a linha à mesma altura do texto", async () => {
    mudarTextoNaTela({ linhaNoMeio: true });
    expect(await leva("md-colunas na-tela")).toBe(true);
  });
  it("fora do trabalho (o Editor de modelo), nada muda", async () => {
    mudarTextoNaTela({ linhaNoMeio: true });
    expect(await leva("md-colunas")).toBe(false);
  });
});
