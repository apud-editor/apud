// @vitest-environment jsdom
// O Esc da janela da nota (17e-B, item 2 da revisão de usabilidade): com texto escrito, guarda a nota e fecha; o
// botão “Cancelar” é que descarta; sem texto, o Esc só fecha.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NotaDeRodape } from "../documento/modelo";
import JanelaDaNota from "./JanelaDaNota";
import { oQueFazOEsc, type EstadoDaJanelaDaNota } from "./notas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nota = (texto: string): NotaDeRodape => ({ trechos: [{ texto }] });

describe("o que o Esc faz na nota", () => {
  it("sem texto, só fecha", () => {
    expect(oQueFazOEsc(null, null, false)).toBe("fechar");
    expect(oQueFazOEsc(null, nota("Antes"), false)).toBe("fechar");
  });
  it("com texto numa nota nova, guarda", () => {
    expect(oQueFazOEsc(nota("Escrevi isto"), null, false)).toBe("guardar");
  });
  it("numa nota que já existia, guarda só se mudou", () => {
    expect(oQueFazOEsc(nota("Antes"), nota("Antes"), false)).toBe("fechar");
    expect(oQueFazOEsc(nota("Depois"), nota("Antes"), false)).toBe("guardar");
    // Os ajustes “só esta” mexidos também valem: o Esc não os perde.
    expect(oQueFazOEsc(nota("Antes"), nota("Antes"), true)).toBe("guardar");
  });
});

describe("a janela da nota", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    // O jsdom não mede texto: o ProseMirror pede os retângulos do trecho para rolar até o cursor.
    const retangulo = { left: 10, right: 40, top: 10, bottom: 30, width: 30, height: 20, x: 10, y: 10 };
    window.scrollBy = () => {};
    Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });

  const estado = (modo: "inserir" | "editar", n: NotaDeRodape | null): EstadoDaJanelaDaNota => ({ aberta: true, chave: 1, modo, de: 1, ate: 1, nota: n });
  async function abrir(modo: "inserir" | "editar", n: NotaDeRodape | null) {
    const aoConfirmar = vi.fn();
    const aoFechar = vi.fn();
    await act(async () => raiz.render(<JanelaDaNota estado={estado(modo, n)} aoConfirmar={aoConfirmar} aoRemover={() => {}} aoFechar={aoFechar} />));
    // O foco fica dentro da janela (o campo da nota recebe o foco ao abrir; no jsdom, o botão).
    document.querySelector<HTMLButtonElement>("button[type=submit]")!.focus();
    return { aoConfirmar, aoFechar };
  }
  const esc = () => act(async () => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
  /** Escreve no campo da nota como a pessoa escreveria: o ProseMirror lê a mudança do que apareceu na página. */
  const escrever = async (texto: string) => {
    const campo = document.querySelector<HTMLElement>(".campo-da-nota")!;
    await act(async () => {
      campo.textContent = texto;
      await new Promise((r) => setTimeout(r, 30));
    });
    document.querySelector<HTMLButtonElement>("button[type=submit]")!.focus();
  };

  it("nota nova com texto: o Esc guarda a nota e não chama o fechar de descartar", async () => {
    const { aoConfirmar, aoFechar } = await abrir("inserir", null);
    await escrever("Ver Silva, 2019, p. 15.");
    await esc();
    expect(aoConfirmar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar.mock.calls[0][0]).toEqual({ trechos: [{ texto: "Ver Silva, 2019, p. 15." }] });
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("nota nova sem texto: o Esc só fecha", async () => {
    const { aoConfirmar, aoFechar } = await abrir("inserir", null);
    await esc();
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it("nota que já existia e não mudou: o Esc só fecha, sem refazer a nota", async () => {
    const { aoConfirmar, aoFechar } = await abrir("editar", nota("Já estava assim."));
    await esc();
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it("nota que já existia e mudou: o Esc guarda a mudança", async () => {
    const { aoConfirmar, aoFechar } = await abrir("editar", nota("Já estava assim."));
    await escrever("Agora está assim.");
    await esc();
    expect(aoConfirmar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar.mock.calls[0][0]).toEqual({ trechos: [{ texto: "Agora está assim." }] });
    expect(aoFechar).not.toHaveBeenCalled();
  });

  it("“Cancelar” descarta o que foi escrito, e o Esc guardou só por ser outra tecla", async () => {
    const { aoConfirmar, aoFechar } = await abrir("inserir", null);
    await escrever("Texto que a pessoa quer jogar fora.");
    const cancelar = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "Cancelar")!;
    await act(async () => cancelar.click());
    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoConfirmar).not.toHaveBeenCalled();
  });
});
