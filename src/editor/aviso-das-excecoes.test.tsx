// @vitest-environment jsdom
// O aviso das exceções que saem ao mudar o tipo do bloco (17e-B, pendência 7a): junto do bloco, com "Desfazer (Ctrl+Z)",
// sem sumir por tempo.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { readFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { AvisoDasExcecoes, posDoBlocoDaSelecao } from "./AvisoDasExcecoes";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const blocos: Bloco[] = [
  { tipo: "paragrafo", trechos: [{ texto: "Primeiro parágrafo." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Segundo parágrafo, com mais texto." }], excecoes: { alinhamento: "centralizado" } } as Bloco,
];

describe("onde está o bloco que mudou", () => {
  let editor: Editor;
  afterEach(() => editor?.destroy());
  it("é a posição do bloco do topo do texto em que a seleção está", () => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
    const primeiro = editor.state.doc.child(0).nodeSize;
    editor.commands.setTextSelection(3);
    expect(posDoBlocoDaSelecao(editor.state)).toBe(0);
    editor.commands.setTextSelection(primeiro + 4);
    expect(posDoBlocoDaSelecao(editor.state)).toBe(primeiro);
  });
});

describe("o aviso na tela", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let bloco: HTMLElement;
  beforeEach(() => {
    div = document.createElement("div");
    bloco = document.createElement("p");
    bloco.getBoundingClientRect = () => ({ left: 100, right: 700, top: 200, bottom: 260, width: 600, height: 60, x: 100, y: 200, toJSON: () => ({}) });
    document.body.append(bloco, div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    bloco.remove();
  });

  const executar = vi.fn();
  const editorFalso = () => {
    const cadeia = { focus: () => cadeia, undo: () => cadeia, run: executar };
    return { view: { nodeDOM: () => bloco }, chain: () => cadeia } as never;
  };

  it("mostra a frase com o “Desfazer (Ctrl+Z)” ao lado, junto do bloco, e a frase não repete o Ctrl+Z", async () => {
    const frase = "Saiu o “só este” de alinhamento, que não vale no Parágrafo.";
    await act(async () => raiz.render(<AvisoDasExcecoes editor={editorFalso()} aviso={{ frase, pos: 0 }} aoFechar={() => {}} />));
    const aviso = div.querySelector<HTMLElement>(".aviso-das-excecoes")!;
    expect(aviso.getAttribute("role")).toBe("status");
    expect(aviso.textContent).toContain(frase);
    expect(aviso.textContent).not.toContain("Ctrl+Z volta");
    expect(Array.from(aviso.querySelectorAll("button")).map((b) => b.textContent?.trim() || b.getAttribute("aria-label"))).toEqual(["Desfazer (Ctrl+Z)", "Fechar o aviso"]);
    // Embaixo do bloco (a base dele mais um respiro), e não no pé da tela.
    expect(parseFloat(aviso.style.top)).toBeGreaterThanOrEqual(260);
    expect(parseFloat(aviso.style.left)).toBe(100);
  });

  it("o Desfazer desfaz pelo editor, sem tirar o foco do texto", async () => {
    executar.mockClear();
    await act(async () => raiz.render(<AvisoDasExcecoes editor={editorFalso()} aviso={{ frase: "x", pos: 0 }} aoFechar={() => {}} />));
    const desfazer = Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.includes("Desfazer"))!;
    const ev = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    await act(async () => void desfazer.dispatchEvent(ev));
    expect(ev.defaultPrevented).toBe(true);
    expect(executar).toHaveBeenCalledTimes(1);
  });

  it("não some por tempo", async () => {
    vi.useFakeTimers();
    try {
      await act(async () => raiz.render(<AvisoDasExcecoes editor={editorFalso()} aviso={{ frase: "x", pos: 0 }} aoFechar={() => {}} />));
      await act(async () => void vi.advanceTimersByTime(60_000));
      expect(div.querySelector(".aviso-das-excecoes")).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("o botão de fechar chama o fechar", async () => {
    const aoFechar = vi.fn();
    await act(async () => raiz.render(<AvisoDasExcecoes editor={editorFalso()} aviso={{ frase: "x", pos: 0 }} aoFechar={aoFechar} />));
    await act(async () => div.querySelector<HTMLButtonElement>('button[aria-label="Fechar o aviso"]')!.click());
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });
});

describe("o Editor", () => {
  it("o aviso das exceções não tem mais relógio: só some ao fechar ou quando a pessoa volta a escrever", () => {
    const fonte = readFileSync(`${process.cwd()}/src/editor/Editor.tsx`, "utf8");
    expect(fonte).not.toMatch(/setTimeout\(\(\) => setAvisoDoTipo/);
    expect(fonte).toContain("<AvisoDasExcecoes");
  });
});
