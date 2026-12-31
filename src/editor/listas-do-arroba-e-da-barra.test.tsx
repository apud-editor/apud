// @vitest-environment jsdom
// R2d-1, item M-69: as listas do "@" e da "/" dizem ao leitor de tela qual linha está marcada. O texto continua com o
// foco enquanto as setas mudam a linha; o campo aponta para a linha marcada (aria-activedescendant), e as linhas são
// opções (role="option") de uma lista (role="listbox") que o campo controla.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Editor as EditorTipTap } from "@tiptap/core";
import type { Referencia } from "../documento/modelo";
import { NO_DA_LISTA_DE_REFERENCIAS } from "../documento/tiptap";
import Editor from "./Editor";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const obras = [
  { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Um livro de Silva", data: { ano: 2019 } },
  { id: "santos", tipo: "livro", autores: [{ sobrenome: "Santos", prenomes: "Beto" }], titulo: "Outro livro", data: { ano: 2021 } },
] as unknown as Referencia[];

const inicial = [{ tipo: "paragrafo", trechos: [{ texto: "" }] }] as never;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("as listas do @ e da / ligadas ao texto (M-69)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let observador: MutationObserver;
  const quadro = globalThis.requestAnimationFrame;
  const guardados = { range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect, rolar: window.scrollBy };
  beforeEach(() => {
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => f(0), 0) as unknown as number) as typeof requestAnimationFrame;
    const retangulo = { top: 0, bottom: 10, left: 0, right: 10, width: 10, height: 10, x: 0, y: 0, toJSON: () => ({}) };
    window.scrollBy = () => {};
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    observador = new MutationObserver(() => div.querySelector(".ProseMirror")?.setAttribute("tabindex", "0"));
    observador.observe(div, { childList: true, subtree: true });
  });
  afterEach(() => {
    observador.disconnect();
    globalThis.requestAnimationFrame = quadro;
    Range.prototype.getClientRects = guardados.range;
    Element.prototype.getClientRects = guardados.elemento;
    Range.prototype.getBoundingClientRect = guardados.medida;
    window.scrollBy = guardados.rolar;
    act(() => raiz.unmount());
    div.remove();
  });

  async function abrirOTexto() {
    await act(async () => raiz.render(<Editor inicial={inicial} lerReferencias={() => obras} />));
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    await act(async () => {
      texto.focus();
      await espera(20);
    });
    const editor = (texto as unknown as { editor: EditorTipTap }).editor;
    return { texto, editor };
  }
  const digitar = (editor: EditorTipTap, caractere: string) =>
    act(async () => {
      editor.view.dispatch(editor.state.tr.insertText(caractere));
      await espera(30);
    });
  const apertar = (alvo: Element, tecla: string) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { key: tecla, code: tecla, bubbles: true, cancelable: true })));

  it("a lista da “/”: o texto aponta para a linha marcada e acompanha as setas", async () => {
    const { texto, editor } = await abrirOTexto();
    await digitar(editor, "/");
    const lista = div.ownerDocument.querySelector<HTMLElement>("[role=listbox].ap-menu__lista");
    expect(lista).not.toBeNull();
    const linhas = Array.from(lista!.querySelectorAll<HTMLElement>("[role=option]"));
    expect(linhas.length).toBeGreaterThan(2);
    // Toda linha tem um id, e o texto aponta para a marcada.
    expect(new Set(linhas.map((l) => l.id)).size).toBe(linhas.length);
    expect(linhas.every((l) => l.id)).toBe(true);
    const marcada = linhas.findIndex((l) => l.getAttribute("aria-selected") === "true");
    expect(texto.getAttribute("aria-activedescendant")).toBe(linhas[marcada].id);
    expect(texto.getAttribute("aria-controls")).toBe(lista!.id);
    // O axe-core não admite aria-expanded num campo de texto (textbox): o campo só aponta para a lista e a linha.
    expect(texto.hasAttribute("aria-expanded")).toBe(false);
    // A seta para baixo muda a linha marcada, e o texto a acompanha (o foco continua no texto).
    await apertar(texto, "ArrowDown");
    const depois = Array.from(div.ownerDocument.querySelectorAll<HTMLElement>("[role=listbox].ap-menu__lista [role=option]"));
    const nova = depois.findIndex((l) => l.getAttribute("aria-selected") === "true");
    expect(nova).not.toBe(marcada);
    expect(texto.getAttribute("aria-activedescendant")).toBe(depois[nova].id);
    expect(document.activeElement).toBe(texto);
    // Fechada a lista, o texto deixa de apontar.
    await apertar(texto, "Escape");
    expect(div.ownerDocument.querySelector("[role=listbox].ap-menu__lista")).toBeNull();
    expect(texto.hasAttribute("aria-activedescendant")).toBe(false);
    expect(texto.hasAttribute("aria-controls")).toBe(false);
    expect(texto.hasAttribute("aria-haspopup")).toBe(false);
  });

  it("a lista do “@”: o texto aponta para a obra marcada e acompanha as setas", async () => {
    const { texto, editor } = await abrirOTexto();
    await digitar(editor, "@");
    const lista = div.ownerDocument.querySelector<HTMLElement>("[role=listbox].ap-menu__lista");
    expect(lista).not.toBeNull();
    const linhas = Array.from(lista!.querySelectorAll<HTMLElement>("[role=option]"));
    expect(linhas.length).toBeGreaterThanOrEqual(2);
    expect(linhas.every((l) => l.id)).toBe(true);
    const marcada = linhas.findIndex((l) => l.getAttribute("aria-selected") === "true");
    expect(texto.getAttribute("aria-activedescendant")).toBe(linhas[marcada].id);
    expect(texto.getAttribute("aria-controls")).toBe(lista!.id);
    await apertar(texto, "ArrowDown");
    const depois = Array.from(div.ownerDocument.querySelectorAll<HTMLElement>("[role=listbox].ap-menu__lista [role=option]"));
    const nova = depois.findIndex((l) => l.getAttribute("aria-selected") === "true");
    expect(nova).not.toBe(marcada);
    expect(texto.getAttribute("aria-activedescendant")).toBe(depois[nova].id);
    await apertar(texto, "Escape");
    expect(texto.hasAttribute("aria-activedescendant")).toBe(false);
  });

  // Revisão de 31/12/2026, D10: o aviso manda escolher “Lista de referências”, e o espaço fechava a lista.
  it("“/lista de ref” e Enter põem a lista de referências, sem sobrar o que se digitou", async () => {
    const { texto, editor } = await abrirOTexto();
    for (const c of "/lista de ref") await digitar(editor, c);
    await apertar(texto, "Enter");
    const nomes: string[] = [];
    editor.state.doc.forEach((no) => void nomes.push(no.type.name));
    expect(nomes).toContain(NO_DA_LISTA_DE_REFERENCIAS);
    expect(editor.state.doc.textContent).toBe("");
  });

  // Revisão de 31/12/2026, D8: aberta ainda vazia, a lista escolhia o lado de baixo e ficava nele, sem lugar para nenhuma obra.
  it("a lista do “@” perto do pé da janela abre para cima, com as obras", async () => {
    const { editor } = await abrirOTexto();
    const pe = window.innerHeight - 130;
    const linha = { top: pe - 20, bottom: pe, left: 100, right: 100, width: 0, height: 20, x: 100, y: pe - 20, toJSON: () => ({}) } as DOMRect;
    const medida = Element.prototype.getBoundingClientRect;
    // A lista vazia tem 60 px; cada linha soma 50.
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (!this.classList.contains("ap-menu")) return linha;
      const altura = 60 + 50 * this.querySelectorAll("[role=option]").length;
      return { ...linha, height: altura, width: 452 } as DOMRect;
    };
    try {
      await digitar(editor, "@");
      const menu = document.querySelector<HTMLElement>(".ap-menu")!;
      expect(menu.querySelectorAll("[role=option]").length).toBeGreaterThan(2);
      expect(menu.dataset.lado).toBe("cima");
    } finally {
      Element.prototype.getBoundingClientRect = medida;
    }
  });
});
