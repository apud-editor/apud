// @vitest-environment jsdom
// R18a (item 2): fechar uma janela não mexe na rolagem, com o cursor à vista ou não, e o teclado volta para o texto. O
// editor e a janela são os de verdade; como o jsdom não rola nada, o teste olha os dois jeitos de rolar: o foco sem
// `preventScroll` (o navegador vai até o começo do texto) e a mudança com `scrollIntoView` (o editor vai até o cursor).

import type { Editor as EditorDoTiptap } from "@tiptap/core";
import { act, createElement, createRef, type MutableRefObject } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Janela } from "../pecas/Janela";
import type { ComandosDoEditor } from "./comandos";
import Editor from "./Editor";
import { voltarAoTexto } from "./voltar-ao-texto";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const inicial = [{ tipo: "paragrafo", trechos: [{ texto: "Primeiro parágrafo." }] }] as never;

let raiz: Root;
let div: HTMLDivElement;
let observador: MutationObserver;
let comandos: MutableRefObject<ComandosDoEditor | null>;
const espera = (ms = 60) => act(() => new Promise((ok) => setTimeout(ok, ms)));

beforeEach(async () => {
  window.scrollBy = () => {};
  div = document.createElement("div");
  document.body.appendChild(div);
  // O jsdom só dá foco a um campo editável que tenha tabindex.
  observador = new MutationObserver(() => div.querySelector(".ProseMirror")?.setAttribute("tabindex", "0"));
  observador.observe(div, { childList: true, subtree: true });
  raiz = createRoot(div);
  comandos = createRef() as MutableRefObject<ComandosDoEditor | null>;
  await mostrar(false);
  await espera();
});
afterEach(() => {
  observador.disconnect();
  act(() => raiz.unmount());
  div.remove();
  vi.restoreAllMocks();
});

const mostrar = (janela: boolean) =>
  act(async () =>
    raiz.render(
      createElement("div", null, [
        createElement(Editor, { key: "texto", inicial, comandos }),
        janela ? createElement(Janela, { key: "janela", titulo: "Atalhos do teclado", aoFechar: () => {}, children: createElement("input") }) : null,
      ]),
    ),
  );

const texto = () => div.querySelector<HTMLElement>(".ProseMirror")!;
const editorDeVerdade = () => (texto() as unknown as { editor: EditorDoTiptap }).editor;

/** Vigia as duas rolagens possíveis: devolve as que aconteceram. */
function vigiar() {
  const rolagens: string[] = [];
  const focar = texto().focus.bind(texto());
  vi.spyOn(texto(), "focus").mockImplementation((o) => {
    if (!o?.preventScroll) rolagens.push("foco");
    focar(o);
  });
  editorDeVerdade().on("transaction", ({ transaction }) => {
    if (transaction.scrolledIntoView) rolagens.push("cursor");
  });
  return rolagens;
}

describe("fechar uma janela não mexe na rolagem", () => {
  it("a janela devolve o teclado ao texto sem rolar", async () => {
    act(() => texto().focus({ preventScroll: true }));
    const rolagens = vigiar();
    await mostrar(true);
    expect(texto().contains(document.activeElement)).toBe(false);
    await mostrar(false);
    await espera();
    expect(document.activeElement).toBe(texto());
    expect(rolagens).toEqual([]);
  });

  it("o cursor devolvido pelos menus e pelas Configurações não rola", async () => {
    const rolagens = vigiar();
    act(() => comandos.current!.devolverOCursor());
    await espera();
    expect(document.activeElement).toBe(texto());
    expect(rolagens).toEqual([]);
  });

  it("as janelas do próprio editor (a citação, a nota, o cronograma) também não", async () => {
    const rolagens = vigiar();
    act(() => voltarAoTexto(editorDeVerdade()));
    await espera();
    expect(document.activeElement).toBe(texto());
    expect(rolagens).toEqual([]);
  });

  it("Cancelar o cronograma deixa a folha parada", async () => {
    act(() => texto().focus({ preventScroll: true }));
    act(() => comandos.current!.inserir("cronograma"));
    await espera();
    const rolagens = vigiar();
    const cancelar = Array.from(document.querySelectorAll<HTMLButtonElement>(".ap-janela__pe button")).find((b) => b.textContent === "Cancelar")!;
    act(() => cancelar.click());
    await espera();
    expect(document.activeElement).toBe(texto());
    expect(rolagens).toEqual([]);
  });
});
