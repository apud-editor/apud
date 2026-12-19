// @vitest-environment jsdom
// R8c (linha 57 da lista final): Alt+N põe uma nota de rodapé e Alt+T, uma tabela, com o cursor onde o item do menu Inserir já
// o deixa. Só agem com o cursor no texto do trabalho, e aparecem escritos no menu Inserir.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Editor as EditorTipTap } from "@tiptap/core";
import { carregarModelo } from "../../scripts/prova-lib";
import Editor from "./Editor";
import { ITENS_DE_INSERIR } from "./lista-de-inserir";
import { TitulosDoTrabalho } from "./titulos";
import { ehAtalhoDaNota, ehAtalhoDaTabela } from "../telas/atalhos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const vazio = [{ tipo: "paragrafo", trechos: [{ texto: "Um texto." }] }] as never;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tecla = (code: string, extra: KeyboardEventInit = {}) => new KeyboardEvent("keydown", { code, altKey: true, bubbles: true, cancelable: true, ...extra });

describe("as teclas Alt+N e Alt+T, sozinhas", () => {
  it("só valem com o Alt e sem Ctrl, Shift ou Meta (o AltGr do teclado brasileiro manda Ctrl+Alt)", () => {
    const k = (code: string, o: Partial<Record<"altKey" | "ctrlKey" | "shiftKey" | "metaKey" | "repeat", boolean>>) => ({ code, altKey: true, ctrlKey: false, shiftKey: false, metaKey: false, ...o });
    expect(ehAtalhoDaNota(k("KeyN", {}))).toBe(true);
    expect(ehAtalhoDaTabela(k("KeyT", {}))).toBe(true);
    expect(ehAtalhoDaNota(k("KeyN", { ctrlKey: true }))).toBe(false);
    expect(ehAtalhoDaTabela(k("KeyT", { shiftKey: true }))).toBe(false);
    expect(ehAtalhoDaNota(k("KeyT", {}))).toBe(false);
  });

  it("aparecem escritos no menu Inserir", () => {
    expect(ITENS_DE_INSERIR.find((i) => i.id === "nota")?.atalho).toBe("Alt+N");
    expect(ITENS_DE_INSERIR.find((i) => i.id === "tabela")?.atalho).toBe("Alt+T");
  });
});

describe("Alt+N e Alt+T no texto", () => {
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

  async function abrir(focar = true) {
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarModelo("abnt.txt"), "disciplina");
    await act(async () => raiz.render(<Editor inicial={vazio} lerReferencias={() => []} titulos={titulos} />));
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    const editor = (texto as unknown as { editor: EditorTipTap }).editor;
    if (focar) {
      await act(async () => {
        texto.focus();
        await espera(20);
      });
      await act(async () => {
        editor.commands.setTextSelection(4);
        await espera(10);
      });
    }
    return { texto, editor };
  }
  const apertar = (code: string, alvo: EventTarget = document.activeElement ?? document.body) =>
    act(async () => {
      alvo.dispatchEvent(tecla(code));
      await espera(40);
    });

  it("Alt+T insere uma tabela depois do bloco do cursor, com o cursor nela", async () => {
    const { editor } = await abrir();
    await apertar("KeyT");
    expect(editor.state.doc.child(1).type.name).toBe("tabela");
    expect(editor.state.selection.$from.node(1).type.name).toBe("tabela");
  });

  it("Alt+N abre a janelinha da nota de rodapé no cursor", async () => {
    await abrir();
    expect(document.querySelector('[role="dialog"][aria-label="Nota de rodapé"], [aria-label="Nota de rodapé"][role="dialog"]')).toBeNull();
    await apertar("KeyN");
    expect(document.body.textContent).toContain("Nota de rodapé");
    expect(document.querySelector(".campo-da-nota")).not.toBeNull();
  });

  it("fora do texto (o foco em outro lugar), não faz nada", async () => {
    const { editor } = await abrir(false);
    const botao = document.createElement("button");
    document.body.appendChild(botao);
    botao.focus();
    await apertar("KeyT", botao);
    await apertar("KeyN", botao);
    expect(editor.state.doc.childCount).toBe(1);
    expect(document.querySelector(".campo-da-nota")).toBeNull();
    botao.remove();
  });

  it("não age repetido (segurar a tecla) nem com o Ctrl junto", async () => {
    const { editor } = await abrir();
    await act(async () => {
      document.activeElement!.dispatchEvent(tecla("KeyT", { repeat: true }));
      document.activeElement!.dispatchEvent(tecla("KeyT", { ctrlKey: true }));
      await espera(40);
    });
    expect(editor.state.doc.childCount).toBe(1);
  });
});
