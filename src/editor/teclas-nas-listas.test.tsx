// @vitest-environment jsdom
// R11d: o que o pé de cada lista mostra. Só as teclas que a pessoa não adivinha; sem dica, não há faixa nem traço.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Editor as EditorTipTap } from "@tiptap/core";
import type { Referencia } from "../documento/modelo";
import Editor from "./Editor";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const obras = [
  { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Um livro de Silva", data: { ano: 2019 } },
  { id: "santos", tipo: "livro", autores: [{ sobrenome: "Santos", prenomes: "Beto" }], titulo: "Outro livro", data: { ano: 2021 } },
] as unknown as Referencia[];

const inicial = [{ tipo: "paragrafo", trechos: [{ texto: "" }] }] as never;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("as dicas de teclado nas listas do texto (R11d)", () => {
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


  const teclas = () => Array.from(document.body.querySelectorAll(".ap-teclas__dica")).map((d) => `${Array.from(d.querySelectorAll("kbd"), (k) => k.textContent).join(" ")} ${d.lastChild?.textContent}`);
  const pe = () => document.body.querySelector(".ap-menu__rodape");
  const escrever = async (editor: EditorTipTap, texto: string) => {
    for (const c of texto) await digitar(editor, c);
  };

  it("lista do “@”: Enter, Shift Enter e -@; nada de setas nem de Esc", async () => {
    const { editor } = await abrirOTexto();
    await escrever(editor, "@sil");
    expect(teclas()).toEqual(["Enter inserir", "Shift Enter autor na frase", "-@ só o ano"]);
  });

  it("lista do “@” com o nome completo digitado", async () => {
    const { editor } = await abrirOTexto();
    await escrever(editor, "@Ana Silva");
    expect(teclas()).toEqual(["Enter inserir", "Shift Enter nome completo no texto", "-@ só o ano"]);
  });

  it("depois de “-@”, só o Enter", async () => {
    const { editor } = await abrirOTexto();
    await escrever(editor, "-@sil");
    expect(teclas()).toEqual(["Enter inserir só o ano"]);
  });

  it("outra obra na mesma citação (“;”): nenhuma tecla", async () => {
    const { texto, editor } = await abrirOTexto();
    await escrever(editor, "@sil");
    await apertar(texto, "Enter");
    await escrever(editor, ";san");
    expect(document.body.querySelector("[role=listbox]")).not.toBeNull();
    expect(teclas()).toEqual([]);
    expect(document.body.querySelector(".ap-teclas")).toBeNull();
  });

  it("figuras e tabelas abertas pela “/”: o pé ensina o “#”", async () => {
    const { texto, editor } = await abrirOTexto();
    await escrever(editor, "/cruzada");
    await apertar(texto, "Enter");
    expect(teclas()).toEqual(["# abre esta lista no texto"]);
  });

  it("a mesma lista aberta pelo “#” não tem pé: nem a faixa", async () => {
    const { editor } = await abrirOTexto();
    await escrever(editor, "#");
    expect(document.body.querySelector("[role=listbox]")).not.toBeNull();
    expect(pe()).toBeNull();
  });
});
