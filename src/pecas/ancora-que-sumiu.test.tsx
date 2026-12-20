// @vitest-environment jsdom
// R9a (W8): o menu "⋯" de uma linha abriu no canto de cima à esquerda da janela, quando a lista se rearrumou logo depois de
// apagar um trabalho. O botão de onde ele abriu saiu da página (a linha foi desenhada de novo), e a medida dele dá zero: a
// peça não vai para o canto, fica onde estava.

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Menu, type ItemDoMenu } from "./Menu";
import { montagem } from "./montar-no-teste";

const itens: ItemDoMenu[] = [
  { tipo: "item", id: "abrir", rotulo: "Abrir", aoEscolher: () => {} },
  { tipo: "item", id: "apagar", rotulo: "Apagar", perigoso: true, aoEscolher: () => {} },
];

describe("a peça cujo botão saiu da página (W8)", () => {
  const m = montagem();
  afterEach(() => vi.restoreAllMocks());

  it("não vai para o canto da janela", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const r = !this.isConnected ? { left: 0, top: 0, width: 0, height: 0 } : this.classList.contains("ap-menu") ? { left: 0, top: 0, width: 200, height: 120 } : { left: 600, top: 300, width: 28, height: 28 };
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => ({}) } as DOMRect;
    });
    const botao = document.createElement("button");
    document.body.appendChild(botao);
    await m.desenhar(<Menu rotulo="Mais opções" itens={itens} ancora={{ current: botao }} aoFechar={() => {}} />);
    const caixa = document.body.querySelector<HTMLElement>(".ap-menu")!;
    const antes = [caixa.style.left, caixa.style.top];
    expect(antes[0]).not.toBe("8px");
    // A lista se rearruma: o botão sai da página, e a janela muda de tamanho (a peça se recoloca).
    botao.remove();
    await act(async () => void window.dispatchEvent(new Event("resize")));
    expect([caixa.style.left, caixa.style.top]).toEqual(antes);
  });

  it("já aberta com o botão fora da página, fica escondida em vez de ir para o canto", async () => {
    const botao = document.createElement("button");
    await m.desenhar(<Menu rotulo="Mais opções" itens={itens} ancora={{ current: botao }} aoFechar={() => {}} />);
    const caixa = document.body.querySelector<HTMLElement>(".ap-menu")!;
    expect(caixa.style.visibility).toBe("hidden");
  });
});
