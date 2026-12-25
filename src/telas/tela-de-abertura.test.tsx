// @vitest-environment jsdom
// A tela de abertura (25/12/2026): a licença do citeproc-js (CPAL-1.0, seção 14) pede o crédito toda vez que o programa abre, em
// destaque e por tempo bastante para ser notado. A barra de baixo, que o mostrava, saiu.
import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOGO_HORIZONTAL } from "../marca/desenho";
import { CREDITO_DO_CITEPROC } from "./Sobre";
import { SAIDA_DA_ABERTURA, TelaDeAbertura, TEMPO_DA_ABERTURA } from "./TelaDeAbertura";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("a tela de abertura", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    vi.useFakeTimers();
    div = document.body.appendChild(document.createElement("div"));
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    document.documentElement.removeAttribute("data-movimento");
    vi.useRealTimers();
  });
  const tela = () => div.querySelector(".sb-abertura");
  const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it("o crédito inteiro fica 3 s à vista, contados de quando a janela aparece, e a tela sai sozinha", () => {
    act(() => raiz.render(<TelaDeAbertura aVista={false} />));
    // A janela ainda está escondida: o tempo não corre, e o logo não começa.
    passar(10_000);
    expect(tela()?.textContent).toContain(CREDITO_DO_CITEPROC);
    expect(div.querySelector(".mk-abrindo")).toBeNull();
    act(() => raiz.render(<TelaDeAbertura aVista />));
    expect(TEMPO_DA_ABERTURA).toBe(3000);
    passar(TEMPO_DA_ABERTURA - 1);
    expect(tela()?.textContent).toContain(CREDITO_DO_CITEPROC);
    expect(tela()!.hasAttribute("data-saindo")).toBe(false);
    expect(div.querySelector(".mk-abrindo")).not.toBeNull();
    passar(1);
    expect(tela()!.hasAttribute("data-saindo")).toBe(true);
    passar(SAIDA_DA_ABERTURA);
    expect(tela()).toBeNull();
  });

  it("com o movimento reduzido, o crédito fica o mesmo tempo", () => {
    document.documentElement.setAttribute("data-movimento", "reduzido");
    act(() => raiz.render(<TelaDeAbertura aVista />));
    passar(TEMPO_DA_ABERTURA - 1);
    expect(tela()?.textContent).toContain(CREDITO_DO_CITEPROC);
    passar(1 + SAIDA_DA_ABERTURA);
    expect(tela()).toBeNull();
  });

  it("o favo fica no mesmo lugar e tamanho do logo parado", () => {
    act(() => raiz.render(<TelaDeAbertura aVista />));
    const px = 64 / LOGO_HORIZONTAL.caixa.altura;
    const favo = div.querySelector<HTMLElement>(".mk-abrindo__favo")!;
    // translate(-200.0 -870.6) scale(1.2008), com a caixa do favo em (166, 179) e 666 de altura.
    expect(parseFloat(favo.style.left)).toBeCloseTo((-200 + 166 * 1.2008) * px, 2);
    expect(parseFloat(favo.style.top)).toBeCloseTo((-870.6 + 179 * 1.2008 + 723) * px, 2);
    expect(parseFloat(favo.querySelector("svg")!.style.height)).toBeCloseTo(666 * 1.2008 * px, 2);
  });

  it("cobre a tela na camada dos botões da janela, que vêm depois e continuam por cima", () => {
    const css = readFileSync("src/estilo/sobre.css", "utf8");
    expect(css).toMatch(/\.sb-abertura \{[^}]*position: fixed;[^}]*inset: 0;[^}]*z-index: var\(--camada-flutua\);/);
    expect(css).toMatch(/\.sb-abertura__credito \{[^}]*color: var\(--texto-2\);/);
    expect(readFileSync("src/estilo/controles-da-janela.css", "utf8")).toMatch(/z-index: var\(--camada-flutua\)/);
  });
});
