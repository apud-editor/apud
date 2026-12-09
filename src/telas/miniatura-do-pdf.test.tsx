// @vitest-environment jsdom
// 17b: a miniatura da primeira página do PDF pronto (capa, folha de rosto, página em branco, ficha).

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Imagem } from "../documento/modelo";
import { esquecerAsEsperas } from "../marca/espera";
import { LARGURA_DA_MINIATURA, type DesenharPdf } from "../pdf/desenho";
import MiniaturaDoPdf from "./MiniaturaDoPdf";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const pdf: Imagem = { id: "capa", formato: "pdf", dados: "JVBERi0xLjcK", nome: "capa.pdf" };
const PNG = new Uint8Array([137, 80, 78, 71]);

describe("a miniatura do PDF pronto", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    vi.useFakeTimers();
    esquecerAsEsperas();
    URL.createObjectURL = vi.fn(() => "blob:miniatura");
    URL.revokeObjectURL = vi.fn();
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    vi.useRealTimers();
    esquecerAsEsperas();
  });
  const desenhar = (d: DesenharPdf) => act(async () => raiz.render(<MiniaturaDoPdf imagem={pdf} desenhar={d} />));

  it("desenha a primeira página em resolução de miniatura e troca o ícone pela imagem", async () => {
    const chamadas: Array<number | undefined> = [];
    await desenhar(async (_bytes, o) => {
      chamadas.push(o?.largura);
      return { png: PNG, largura: LARGURA_DA_MINIATURA, altura: 238 };
    });
    await act(async () => void vi.advanceTimersByTime(10));
    expect(chamadas).toEqual([LARGURA_DA_MINIATURA]);
    expect(div.querySelector("img.ab-ficha-miniatura")?.getAttribute("src")).toBe("blob:miniatura");
    expect(div.querySelector(".ab-ficha-pdf")).toBeNull();
  });

  it("enquanto desenha (e se não demora), fica o ícone PDF; se o PDF não desenha, o ícone continua", async () => {
    let terminar: (p: undefined) => void = () => {};
    await desenhar(() => new Promise((r) => (terminar = r)));
    expect(div.querySelector(".ab-ficha-pdf")?.textContent).toContain("Desenhando");
    await act(async () => void terminar(undefined));
    await act(async () => void vi.advanceTimersByTime(5000));
    expect(div.querySelector("img")).toBeNull();
    expect(div.querySelector(".ab-ficha-pdf")?.textContent).toContain("PDF");
  });

  it("numa espera longa, a abelha das esperas pequenas aparece dentro da caixa do ícone", async () => {
    await desenhar(() => new Promise(() => {}));
    await act(async () => void vi.advanceTimersByTime(400));
    expect(div.querySelector(".ab-ficha-pdf .mk-palavras")).not.toBeNull();
  });
});
