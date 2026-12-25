// @vitest-environment jsdom
// A tela de abertura (25/12/2026): a licença do citeproc-js (CPAL-1.0, seção 14) pede o crédito toda vez que o programa abre, em
// destaque e por tempo bastante para ser notado. A barra de baixo, que o mostrava, saiu.
import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LINHAS_DO_FAVO } from "../marca/desenho";
import { abrirOLogo, LETRAS_SEPARADAS, Logo } from "../marca/Marca";
import { melEntrando } from "../marca/mel";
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

  it("o logo da abertura acaba igual ao logo parado", () => {
    act(() => raiz.render(<TelaDeAbertura aVista />));
    const pecas = (d: ParentNode) => Array.from(d.querySelectorAll("path, circle"));
    const contornos = (d: ParentNode) => pecas(d).map((p) => p.getAttribute("d")).join("");
    const abrindo = div.querySelector<SVGElement>(".mk-abrindo")!;
    const parado = document.createElement("div");
    parado.innerHTML = renderToStaticMarkup(<Logo altura={64} />);
    const logo = parado.querySelector<SVGElement>("svg")!;
    expect(contornos(abrindo)).toBe(contornos(logo));
    expect(LETRAS_SEPARADAS.map((l) => l.split("M").length - 1)).toEqual([2, 2, 1, 2]);
    expect(abrindo.getAttribute("viewBox")).toBe(logo.getAttribute("viewBox"));
    expect(parseFloat(abrindo.style.width)).toBeCloseTo(parseFloat(logo.style.width), 3);
    const lugares = (d: ParentNode) => Array.from(d.querySelectorAll("[transform]")).map((g) => g.getAttribute("transform"));
    expect(lugares(abrindo)).toEqual(lugares(logo));
    // As classes são só dela: com um nome de outra peça da marca, o favo herdaria a cor da outra (o apagado das telas vazias).
    const outras = readFileSync("src/marca/abelha.css", "utf8");
    pecas(abrindo).forEach((p) => expect(outras).not.toMatch(new RegExp(`\\.${p.getAttribute("class")}\\b`)));
  });

  it("a abertura é a do sistema de design: linhas, mel, gota e letras, nos tempos do kit, e cabe no tempo da tela", () => {
    const feitas: { peca: string; quadros: Keyframe[]; opcoes: KeyframeAnimationOptions; cancel: () => void }[] = [];
    const quantas: Record<string, number> = { ".mk-abre-linha": 4, ".mk-abre-abelha": 1, ".mk-abre-letra": 4 };
    const parar = abrirOLogo({
      querySelectorAll: (seletor) =>
        Array.from({ length: quantas[seletor] }, (_, i) => ({
          animate: (quadros: Keyframe[], opcoes: KeyframeAnimationOptions) => {
            const a = { peca: `${seletor} ${i}`, quadros, opcoes, cancel: vi.fn() };
            feitas.push(a);
            return a as unknown as Animation;
          },
        })),
    });
    const de = (peca: string) => feitas.filter((a) => a.peca.startsWith(peca));
    const tempos = (peca: string) => de(peca).map((a) => [a.opcoes.delay ?? 0, a.opcoes.duration]);
    expect(tempos(".mk-abre-linha")).toEqual([[0, 440], [110, 440], [220, 440], [330, 440], [264, 968]]);
    expect(tempos(".mk-abre-abelha")).toEqual([[0, 1188], [1188, 792], [1188, 792]]);
    expect(tempos(".mk-abre-letra")).toEqual([[1254, 484], [1331, 484], [1408, 484], [1485, 484]]);
    // O mel é o que entra da esquerda para a direita, e acaba no desenho parado.
    const mel = de(".mk-abre-linha 1")[1].quadros as unknown as { d: string }[];
    expect(mel[0].d).toBe(`path("${melEntrando(0)}")`);
    expect(mel[mel.length - 1].d).toBe(`path("${LINHAS_DO_FAVO[1]}")`);
    expect(de(".mk-abre-abelha")[1].quadros.at(-1)).toEqual({ translate: "0px 0.00px", scale: "1.0000 1.0000" });
    const fim = Math.max(...feitas.map((a) => Number(a.opcoes.delay ?? 0) + Number(a.opcoes.duration)));
    expect(fim).toBe(1980);
    expect(fim).toBeLessThan(TEMPO_DA_ABERTURA);
    parar();
    feitas.forEach((a) => expect(a.cancel).toHaveBeenCalled());
  });

  it("com o movimento reduzido, o logo nasce pronto", () => {
    const animate = vi.fn(() => ({ cancel: () => {} }));
    const antes = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
    Object.defineProperty(Element.prototype, "animate", { configurable: true, value: animate });
    try {
      document.documentElement.setAttribute("data-movimento", "reduzido");
      act(() => raiz.render(<TelaDeAbertura key="a" aVista />));
      expect(animate).not.toHaveBeenCalled();
      document.documentElement.removeAttribute("data-movimento");
      act(() => raiz.render(<TelaDeAbertura key="b" aVista />));
      expect(animate).toHaveBeenCalledTimes(12);
    } finally {
      if (antes) Object.defineProperty(Element.prototype, "animate", antes);
      else delete (Element.prototype as { animate?: unknown }).animate;
    }
  });

  it("cobre a tela na camada dos botões da janela, que vêm depois e continuam por cima", () => {
    const css = readFileSync("src/estilo/sobre.css", "utf8");
    expect(css).toMatch(/\.sb-abertura \{[^}]*position: fixed;[^}]*inset: 0;[^}]*z-index: var\(--camada-flutua\);/);
    expect(css).toMatch(/\.sb-abertura__credito \{[^}]*color: var\(--texto-2\);/);
    expect(readFileSync("src/estilo/controles-da-janela.css", "utf8")).toMatch(/z-index: var\(--camada-flutua\)/);
  });
});
