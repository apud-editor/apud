// @vitest-environment jsdom
// As escolhas da página em branco do texto (3n-4b): "mostrar o número" e "não contar", e quando cada uma aparece.
// Desde a R6c são botões que ligam e desligam (aria-pressed), na barra de ferramentas, no lugar do Inserir.

import { Editor } from "@tiptap/core";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import BarraDaPaginaEmBranco from "./BarraDaPaginaEmBranco";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a barra da página em branco", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let editor: Editor;
  const abrir = async (blocos: Bloco[], soDeFrente: boolean, selecionar = true) => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    if (selecionar) act(() => void editor.commands.setNodeSelection(0));
    await act(async () => raiz.render(<BarraDaPaginaEmBranco editor={editor} soDeFrente={soDeFrente} />));
  };
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    editor?.destroy();
    div.remove();
  });
  const botao = (texto: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.includes(texto)) ?? null;
  const ligado = (texto: string) => botao(texto)!.getAttribute("aria-pressed") === "true";
  // O editor põe um parágrafo vazio depois de um bloco que não se escreve: só o primeiro bloco interessa.
  const blocos = () => blocosDoEditor(editor.getJSON()).slice(0, 1);

  it("só aparece com a página em branco selecionada", async () => {
    await abrir([{ tipo: "paragrafo", trechos: [{ texto: "Texto" }] }, { tipo: "paginaEmBranco" }], true, false);
    expect(div.querySelector("[role=group]")).toBeNull();
    act(() => void editor.commands.setNodeSelection(editor.state.doc.child(0).nodeSize));
    await act(async () => raiz.render(<BarraDaPaginaEmBranco editor={editor} soDeFrente />));
    expect(div.querySelector("[role=group]")?.getAttribute("aria-label")).toBe("Opções da página em branco");
  });

  it("“Com número” e “Não contar” gravam no bloco (só de frente)", async () => {
    await abrir([{ tipo: "paginaEmBranco" }], true);
    expect(ligado("Com número")).toBe(false);
    expect(ligado("Não contar")).toBe(false);
    await act(async () => botao("Com número")!.click());
    await act(async () => botao("Não contar")!.click());
    expect(ligado("Com número")).toBe(true);
    expect(ligado("Não contar")).toBe(true);
    expect(blocos()).toEqual([{ tipo: "paginaEmBranco", contar: false, mostrarNumero: true }]);
    await act(async () => botao("Não contar")!.click());
    expect(blocos()).toEqual([{ tipo: "paginaEmBranco", mostrarNumero: true }]);
  });

  it("em frente e verso, “Não contar” não aparece (toda folha conta); se o bloco já a tem ligada, aparece para desligar", async () => {
    await abrir([{ tipo: "paginaEmBranco" }], false);
    expect(botao("Com número")).not.toBeNull();
    expect(botao("Não contar")).toBeNull();
    act(() => raiz.unmount());
    raiz = createRoot(div);
    editor.destroy();
    await abrir([{ tipo: "paginaEmBranco", contar: false }], false);
    expect(ligado("Não contar")).toBe(true);
  });
});
