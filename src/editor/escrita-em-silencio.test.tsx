// @vitest-environment jsdom
// R20a, a escrita em silêncio: a moldura do bloco sai ao escrever, o sinal "@" fica onde foi digitado, o lugar do cursor é
// dito ao abrir, e a citação e a referência cruzada ficam sem contorno.

import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { Editor as Nucleo } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import type { Bloco } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { alternarVerElementos, restaurarExibicao } from "../telas/exibicao";
import { ControleDoArroba } from "./arroba";
import { destacar } from "./destaque";
import Editor from "./Editor";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { ControleDoReconhecimento } from "./reconhecer";
import { TitulosDoTrabalho } from "./titulos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const p = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
const blocos = [p("Primeiro."), p("Segundo."), p("Terceiro.")];
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("a moldura, a alça e o ⚙ ao escrever", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const cursorDito = vi.fn();
  const guardados = { quadro: globalThis.requestAnimationFrame, medida: Element.prototype.getBoundingClientRect, range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, daRange: Range.prototype.getBoundingClientRect, rolar: window.scrollBy };
  const caixa = (top: number, height: number) => ({ top, bottom: top + height, left: 100, right: 600, width: 500, height, x: 100, y: top, toJSON: () => ({}) }) as DOMRect;

  beforeEach(async () => {
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => f(0), 0) as unknown as number) as typeof requestAnimationFrame;
    window.scrollBy = () => {};
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.classList.contains("ProseMirror")) return caixa(0, 2000);
      const pai = this.parentElement;
      return pai?.classList.contains("ProseMirror") ? caixa(Array.from(pai.children).indexOf(this) * 60, 50) : caixa(0, 0);
    };
    Range.prototype.getClientRects = () => [caixa(0, 10)] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [caixa(0, 10)] as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => caixa(0, 10);
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarModelo("abnt.txt"), "disciplina");
    cursorDito.mockClear();
    await act(async () => raiz.render(<Editor inicial={blocos as never} titulos={titulos} aoMoverCursor={cursorDito} />));
    await act(async () => void (await espera(20)));
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    restaurarExibicao();
    globalThis.requestAnimationFrame = guardados.quadro;
    Element.prototype.getBoundingClientRect = guardados.medida;
    Element.prototype.getClientRects = guardados.elemento;
    Range.prototype.getClientRects = guardados.range;
    Range.prototype.getBoundingClientRect = guardados.daRange;
    window.scrollBy = guardados.rolar;
  });

  const folha = () => div.querySelector(".ProseMirror")!.closest<HTMLElement>(".folha")!;
  const editor = () => (div.querySelector(".ProseMirror") as unknown as { editor: EditorTipTap }).editor;
  const moldura = () => folha().dataset.moldura;
  const digitar = () => act(async () => void editor().commands.insertContentAt(2, "x"));
  const mouse = (clientX: number, clientY: number) =>
    act(async () => {
      folha().dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX, clientY }));
      await espera(10);
    });

  it("o toque põe o cursor na palavra, mesmo com o bloco ganhando destaque antes do aviso do navegador (R20b)", async () => {
    await act(async () => {
      editor().view.focus();
      editor().commands.setTextSelection(2);
      await espera(60); // o editor passa 50 ms sem ouvir o navegador depois de pôr ele mesmo o cursor
    });
    const terceiro = div.querySelectorAll(".ProseMirror > p")[2].firstChild!;
    const doTerceiro = editor().view.posAtDOM(terceiro, 3);
    // O navegador pôs o cursor no terceiro bloco e o aviso ainda não chegou ao editor.
    const calar = (e: Event) => void (e.isTrusted && e.stopImmediatePropagation());
    window.addEventListener("selectionchange", calar, true);
    getSelection()!.collapse(terceiro, 3);
    act(() => destacar(editor().view, { sobre: 2 }));
    window.removeEventListener("selectionchange", calar, true);
    expect(editor().state.selection.head).toBe(doTerceiro);
    expect(editor().view.posAtDOM(getSelection()!.focusNode!, getSelection()!.focusOffset)).toBe(doTerceiro);
  });

  it("o lugar do cursor é dito ao abrir, antes do primeiro clique (a Prévia abre na folha dele)", () => {
    expect(cursorDito).toHaveBeenCalledWith(0);
  });

  it("ao abrir, a moldura está como sempre; ao escrever ela sai, e o mouse que anda a traz de volta", async () => {
    expect(moldura()).toBeUndefined();
    await mouse(300, 20);
    await digitar();
    expect(moldura()).toBe("fora");
    await mouse(300, 20);
    expect(moldura()).toBe("fora");
    await mouse(300, 21);
    expect(moldura()).toBe("volta");
  });

  it("o ponteiro que já estava ali quando o trabalho abriu não traz a moldura de volta sozinho", async () => {
    await digitar();
    await mouse(300, 20);
    expect(moldura()).toBe("fora");
    await mouse(300, 21);
    expect(moldura()).toBe("volta");
  });

  it("as setas não a trazem de volta", async () => {
    await digitar();
    await act(async () => void editor().commands.setTextSelection(14));
    expect(moldura()).toBe("fora");
  });

  it("o que o programa ajusta fora do Ctrl+Z não conta como escrever", async () => {
    await act(async () => void editor().view.dispatch(editor().state.tr.insertText("x", 2).setMeta("addToHistory", false)));
    expect(moldura()).toBeUndefined();
  });

  it("com mais de um bloco selecionado, a moldura fica", async () => {
    await digitar();
    const { state, view } = editor();
    await act(async () => view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, 3, state.doc.child(0).nodeSize + 3))));
    expect(moldura()).not.toBe("fora");
  });

  it('com "Ver elementos", a moldura, a alça e o ⚙ ficam à vista', async () => {
    await act(async () => alternarVerElementos());
    await act(async () => void (await espera(10)));
    await digitar();
    expect(moldura()).toBeUndefined();
    expect(div.querySelector(".engrenagem")!.hasAttribute("data-escondida")).toBe(false);
  });

  it("com a janelinha do ⚙ aberta, a moldura fica", async () => {
    await mouse(300, 20);
    await digitar();
    await act(async () => void div.querySelector<HTMLElement>(".engrenagem")!.click());
    expect(moldura()).not.toBe("fora");
  });
});

describe('o sinal da busca ("@" e "/") não leva a classe do bloco vazio', () => {
  let nucleo: Nucleo;
  afterEach(() => nucleo?.destroy());

  // A "/" só abre a lista no começo da linha (R24).
  it.each([["@", "Segundo "], ["/", ""]])("%s fica na linha", async (sinal, antes) => {
    const arroba = new ControleDoArroba();
    arroba.ativo = true;
    arroba.lerReferencias = () => [];
    nucleo = new Nucleo({
      element: document.createElement("div"),
      extensions: extensoesDoApud(new ControleDaBarra(), undefined, undefined, undefined, undefined, undefined, { arroba, reconhecimento: new ControleDoReconhecimento() }),
      content: editorDosBlocos([p(antes)]),
    });
    nucleo.commands.focus("end");
    nucleo.commands.insertContent(sinal);
    await espera(10);
    const marca = nucleo.view.dom.querySelector(".suggestion");
    expect(marca?.textContent).toBe(sinal);
    expect(marca!.classList.contains("is-empty")).toBe(false);
  });
});

describe("a citação e a referência cruzada no estilo", () => {
  const css = readFileSync("src/estilo/texto-do-editor.css", "utf8");
  const marcas = css.slice(css.indexOf("/* As marcas dentro do texto: a citação,"), css.indexOf("/* A nota de rodapé:"));

  it("o fundo passa 2 px de cada lado, e não 4", () => {
    expect(marcas).toContain("margin-inline: calc(var(--esp-2) * -1);");
    expect(marcas).not.toContain("--esp-4");
  });

  it("nem a selecionada nem a aberta têm contorno", () => {
    expect(marcas).not.toMatch(/box-shadow/);
    expect(marcas).not.toMatch(/outline: \d/);
  });
});
