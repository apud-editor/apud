// @vitest-environment jsdom
// R14a (item 1): o item de menu que abre uma janela deixa o teclado nela. O editor é o de verdade: o `editor.commands.focus()`
// do Tiptap só dava o foco no quadro seguinte, depois de a janela ter pego o dela, e o que se digitava ia para o texto.

import { act, createElement, createRef, type MutableRefObject } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Editor from "../editor/Editor";
import type { ComandosDoEditor } from "../editor/comandos";
import BarraDeMenus from "./BarraDeMenus";
import { montarMenus, type ContextoDosMenus } from "./menus";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const inicial = [{ tipo: "paragrafo", trechos: [{ texto: "Primeiro parágrafo." }] }] as never;
const nada = () => {};

let raiz: Root;
let div: HTMLDivElement;
let observador: MutationObserver;
let campoDaJanela: HTMLInputElement | null = null;
const quadro = globalThis.requestAnimationFrame;
const retangulos = { range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect };

beforeEach(() => {
  // O jsdom não mede nada, e só dá foco a um campo editável que tenha tabindex.
  const r = { top: 0, bottom: 10, left: 0, right: 10, width: 10, height: 10, x: 0, y: 0, toJSON: () => ({}) };
  Range.prototype.getClientRects = () => [r] as unknown as DOMRectList;
  Element.prototype.getClientRects = () => [r] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => r as DOMRect;
  window.scrollBy = () => {};
  globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => f(0), 0) as unknown as number) as typeof requestAnimationFrame;
  div = document.createElement("div");
  document.body.appendChild(div);
  observador = new MutationObserver(() => div.querySelector(".ProseMirror")?.setAttribute("tabindex", "0"));
  observador.observe(div, { childList: true, subtree: true });
  raiz = createRoot(div);
});
afterEach(() => {
  observador.disconnect();
  act(() => raiz.unmount());
  div.remove();
  campoDaJanela?.remove();
  globalThis.requestAnimationFrame = quadro;
  Range.prototype.getClientRects = retangulos.range;
  Element.prototype.getClientRects = retangulos.elemento;
  Range.prototype.getBoundingClientRect = retangulos.medida;
});

const doisQuadros = () => new Promise((ok) => setTimeout(ok, 50));

describe("o item de menu que abre uma janela", () => {
  it("deixa o foco na janela, mesmo depois de dois quadros", async () => {
    const comandos = createRef() as MutableRefObject<ComandosDoEditor | null>;
    const abrirAJanela = () => {
      campoDaJanela = document.createElement("input");
      document.body.appendChild(campoDaJanela);
      campoDaJanela.focus();
    };
    const contexto = { norma: "abnt", modelos: [], painelAberto: null, podeCitar: true, exportando: false, aoExportar: abrirAJanela } as Partial<ContextoDosMenus>;
    await act(async () =>
      raiz.render(
        createElement("div", null, [
          createElement(Editor, { key: "texto", inicial, comandos }),
          createElement(BarraDeMenus, { key: "barra", menus: montarMenus({ aoVoltar: nada, aoAlternarPainel: nada, ...contexto } as ContextoDosMenus), devolverOCursor: () => comandos.current?.devolverOCursor() }),
        ]),
      ),
    );
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    await act(async () => {
      texto.focus();
      await doisQuadros();
    });
    const nome = Array.from(div.querySelectorAll<HTMLButtonElement>('[role="menubar"] > button')).find((b) => b.textContent === "Arquivo")!;
    act(() => nome.focus());
    act(() => nome.click());
    const item = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-linha]")).find((b) => b.querySelector(".ap-menu__rotulo")?.textContent === "Exportar…")!;
    await act(async () => {
      item.click();
      await doisQuadros();
    });
    expect(document.activeElement).toBe(campoDaJanela);
  });
});
