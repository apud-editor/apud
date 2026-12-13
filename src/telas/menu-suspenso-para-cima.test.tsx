// @vitest-environment jsdom
// O menu ⋯ perto do pé da área que rola abre para cima (R0d-4, item 32 do roteiro): na gaveta de Referências, o
// "Tirar da lista de…" da última obra ficava pela metade atrás da borda.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abreParaCima } from "./menus";
import MenuSuspenso from "./MenuSuspenso";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const retangulo = (top: number, bottom: number): DOMRect => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON: () => ({}) }) as DOMRect;

describe("abreParaCima (a conta)", () => {
  const limite = { topo: 0, pe: 500 };
  it("cabe embaixo: abre para baixo", () => {
    expect(abreParaCima(retangulo(100, 130), 200, limite)).toBe(false);
  });
  it("não cabe embaixo e cabe em cima: abre para cima", () => {
    expect(abreParaCima(retangulo(440, 470), 200, limite)).toBe(true);
  });
  it("não cabe em nenhum dos lados: abre para o lado que tem mais espaço", () => {
    expect(abreParaCima(retangulo(300, 330), 400, limite)).toBe(true);
    expect(abreParaCima(retangulo(100, 130), 600, limite)).toBe(false);
  });
});

describe("o MenuSuspenso perto do pé da área que rola", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const original = Element.prototype.getBoundingClientRect;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    // A área que rola vai de 0 a 500 px; o botão fica no pé dela e a lista tem 200 px de altura.
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.classList.contains("area")) return retangulo(0, 500);
      if (this.classList.contains("mn-lista")) return retangulo(Number(this.getAttribute("data-topo") ?? 0), Number(this.getAttribute("data-topo") ?? 0) + 200);
      return retangulo(Number(document.body.getAttribute("data-botao") ?? 440), Number(document.body.getAttribute("data-botao") ?? 440) + 30);
    };
  });
  afterEach(() => {
    Element.prototype.getBoundingClientRect = original;
    document.body.removeAttribute("data-botao");
    act(() => raiz.unmount());
    div.remove();
  });
  const montar = async (topoDoBotao: number) => {
    document.body.setAttribute("data-botao", String(topoDoBotao));
    await act(async () =>
      raiz.render(
        <div className="area" style={{ overflowY: "auto" }}>
          <MenuSuspenso rotulo="⋯" rotuloAcessivel="Mais opções" itens={() => [{ tipo: "acao", id: "a", rotulo: "Tirar da lista", aoEscolher: () => {} }]} />
        </div>,
      ),
    );
    await act(async () => {
      div.querySelector<HTMLButtonElement>("button[aria-haspopup]")!.click();
    });
    return div.querySelector(".mn-lista")!;
  };

  it("abre para cima quando não cabe embaixo", async () => {
    const lista = await montar(440);
    expect(lista.classList.contains("ms-cima")).toBe(true);
  });
  it("abre para baixo quando cabe", async () => {
    const lista = await montar(100);
    expect(lista.classList.contains("ms-cima")).toBe(false);
  });
});
