// @vitest-environment jsdom
// A cópia que some no lugar de quem fechou (R18b): ela é só desenho, e não sobra.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { animarNoTeste } from "./animar-no-teste";
import { CURVA, FORA_DA_COPIA, copiar, deixarSair, podeAnimar } from "./saida";

let ligada: ReturnType<typeof animarNoTeste>;
beforeEach(() => {
  vi.useFakeTimers();
  ligada = animarNoTeste();
});
afterEach(() => {
  vi.useRealTimers();
  ligada.desligar();
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-movimento");
  document.documentElement.removeAttribute("data-transicao");
});

const peca = () => {
  document.body.innerHTML = `<div class="ap-menu" id="m" role="menu"><input id="c" name="n" value="a" /><ul id="l" role="group"><li>um</li></ul></div>`;
  return document.querySelector<HTMLElement>(".ap-menu")!;
};

describe("a cópia de quem saiu", () => {
  it("a curva é a do tema", () => {
    const tema = readFileSync(join(import.meta.dirname, "tema.css"), "utf8");
    expect(/--curva:\s*([^;]+);/.exec(tema)![1].replace(/\s+/g, " ")).toBe(CURVA);
  });

  it("não tem id nem papel, não recebe nada e guarda o que estava escrito", () => {
    const el = peca();
    el.querySelector("input")!.value = "digitado";
    const c = copiar(el);
    expect(c.querySelectorAll("[id], [role], [name]").length + Number(c.hasAttribute("id") || c.hasAttribute("role"))).toBe(0);
    expect(c.inert).toBe(true);
    expect(c.getAttribute("aria-hidden")).toBe("true");
    expect(c.querySelector("input")!.value).toBe("digitado");
  });

  it("some sozinha, e quem procura uma peça aberta não a acha", () => {
    const el = peca();
    const animada = vi.fn();
    deixarSair(el, 100, animada);
    el.remove();
    expect(animada).toHaveBeenCalledOnce();
    expect(document.querySelectorAll(".ap-menu")).toHaveLength(1);
    expect(document.querySelector(`.ap-menu${FORA_DA_COPIA}`)).toBeNull();
    vi.advanceTimersByTime(100);
    expect(document.querySelector(".ap-menu")).toBeNull();
  });

  it("com “Reduzir o movimento”, ou no meio de uma troca de tela, não há cópia nenhuma", () => {
    const html = document.documentElement;
    html.dataset.movimento = "reduzido";
    expect(podeAnimar()).toBe(false);
    expect(deixarSair(peca(), 100, () => {})).toBeNull();
    html.dataset.movimento = "normal";
    expect(podeAnimar()).toBe(true);
    html.dataset.transicao = "tela";
    expect(podeAnimar()).toBe(false);
  });
});
