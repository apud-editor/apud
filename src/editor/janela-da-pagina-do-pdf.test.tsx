// @vitest-environment jsdom
// R27e-2: a janela que pergunta qual página de um PDF entra na figura.

import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { montagem } from "../pecas/montar-no-teste";
import type { OpcoesDoDesenho } from "../pdf/desenho";
import JanelaDaPaginaDoPdf from "./JanelaDaPaginaDoPdf";

describe("“Qual página entra na figura?”", () => {
  const m = montagem();
  const pdf = { nome: "graficos.pdf", bytes: new Uint8Array([1]), paginas: 3 };
  const pedidas: (number | undefined)[] = [];
  const desenhar = async (_b: Uint8Array, o?: OpcoesDoDesenho) => (pedidas.push(o?.pagina), { png: new Uint8Array([1]), largura: 264, altura: 187 });
  const paginas = () => Array.from(document.querySelectorAll<HTMLElement>('[role="radio"]'));
  const botao = (nome: string) => Array.from(document.querySelectorAll<HTMLElement>("button")).find((b) => b.textContent === nome)!;
  const escolhida = () => paginas().find((p) => p.getAttribute("aria-checked") === "true")?.textContent;
  beforeEach(() => {
    pedidas.length = 0;
    URL.createObjectURL = vi.fn(() => "blob:pagina");
    URL.revokeObjectURL = vi.fn();
  });

  it("mostra as páginas em miniatura, com a primeira escolhida, e devolve a que a pessoa escolheu", async () => {
    const aoEscolher = vi.fn();
    await m.desenhar(<JanelaDaPaginaDoPdf pdf={pdf} aoEscolher={aoEscolher} aoFechar={() => {}} desenhar={desenhar} />);
    expect(paginas().map((p) => p.textContent)).toEqual(["Página 1", "Página 2", "Página 3"]);
    expect(pedidas).toEqual([1, 2, 3]);
    expect(document.querySelectorAll('[role="radio"] img')).toHaveLength(3);
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("graficos.pdf");
    expect(escolhida()).toBe("Página 1");
    await m.clicar(paginas()[1]);
    await m.clicar(botao("Usar esta página"));
    expect(aoEscolher.mock.calls).toEqual([[2]]);
  });

  it("pelo teclado: as setas andam, e o Enter usa a página; o clique duplo também", async () => {
    const aoEscolher = vi.fn();
    await m.desenhar(<JanelaDaPaginaDoPdf pdf={pdf} aoEscolher={aoEscolher} aoFechar={() => {}} desenhar={desenhar} />);
    expect(document.activeElement).toBe(paginas()[0]);
    await m.tecla(paginas()[0], "ArrowRight");
    await m.tecla(paginas()[1], "ArrowRight");
    expect(escolhida()).toBe("Página 3");
    await m.tecla(paginas()[2], "Enter");
    await act(async () => void paginas()[1].dispatchEvent(new MouseEvent("dblclick", { bubbles: true })));
    expect(aoEscolher.mock.calls).toEqual([[3], [2]]);
  });

  it("“Cancelar” e o Esc desistem", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<JanelaDaPaginaDoPdf pdf={pdf} aoEscolher={() => {}} aoFechar={aoFechar} desenhar={desenhar} />);
    await m.clicar(botao("Cancelar"));
    await m.tecla(paginas()[0], "Escape");
    expect(aoFechar).toHaveBeenCalledTimes(2);
  });
});
