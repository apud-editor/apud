// A marca nova (kit v2) em SVG: o favo com as cinco linhas e a abelha em peças
// separadas, o nome como desenho, acessível, nas cores do tema e parada para
// quem pediu menos movimento. A conferência com os PNG do kit (pixel a pixel)
// foi feita à parte, ao trocar a marca.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Logo, Simbolo } from "./Marca";
import { ABELHA, CAIXA_DO_FAVO, LETRAS_DO_NOME, LINHAS_DO_FAVO, LOGO_HORIZONTAL } from "./desenho";

const css = readFileSync(new URL("./marca.css", import.meta.url), "utf8");
const tema = readFileSync(new URL("../tema/tema.css", import.meta.url), "utf8");
const conta = (texto: string, parte: string) => texto.split(parte).length - 1;

describe("o desenho do kit", () => {
  it("o favo tem cinco linhas e uma abelha só, redonda", () => {
    expect(LINHAS_DO_FAVO).toHaveLength(5);
    expect(ABELHA.r).toBeGreaterThan(50);
  });

  it("o favo cabe na caixa do símbolo (nada cortado)", () => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const d of LINHAS_DO_FAVO) {
      const n = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
      n.forEach((v, i) => (i % 2 === 0 ? xs : ys).push(v));
    }
    const { x, y, largura, altura } = CAIXA_DO_FAVO;
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(x);
    expect(Math.max(...xs)).toBeLessThanOrEqual(x + largura);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(y);
    expect(ABELHA.cy + ABELHA.r).toBeLessThanOrEqual(y + altura);
  });

  it("o nome é desenho (não texto) e não leva ponto", () => {
    expect(LETRAS_DO_NOME.startsWith("M")).toBe(true);
    const html = renderToStaticMarkup(createElement(Logo, { altura: 32 }));
    expect(html).not.toContain("<text");
    expect(html).not.toContain("<tspan");
  });
});

describe("logo e símbolo", () => {
  it("a logo é um SVG com nome para leitores de tela e as peças da animação", () => {
    const html = renderToStaticMarkup(createElement(Logo, { altura: 32 }));
    const c = LOGO_HORIZONTAL.caixa;
    expect(html).toContain(`viewBox="${c.x} ${c.y} ${c.largura} ${c.altura}"`);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="apud"');
    expect(conta(html, 'class="mk-tinta"')).toBe(5);
    expect(conta(html, 'class="mk-rastro"')).toBe(5);
    expect(conta(html, 'class="mk-abelha"')).toBe(1);
  });

  it("a largura acompanha a proporção da logo", () => {
    const c = LOGO_HORIZONTAL.caixa;
    const html = renderToStaticMarkup(createElement(Logo, { altura: c.altura }));
    expect(html).toContain(`width:${c.largura}px`);
  });

  it("a logo de 32 px de altura passa do mínimo de 100 px de largura do kit", () => {
    const c = LOGO_HORIZONTAL.caixa;
    expect((32 * c.largura) / c.altura).toBeGreaterThanOrEqual(100);
  });

  it("o símbolo no botão pode ficar mudo (o botão já tem o nome)", () => {
    const html = renderToStaticMarkup(createElement(Simbolo, { altura: 34, titulo: "" }));
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('role="img"');
    const c = CAIXA_DO_FAVO;
    expect(html).toContain(`viewBox="${c.x} ${c.y} ${c.largura} ${c.altura}"`);
    expect(conta(html, 'class="mk-abelha"')).toBe(1);
  });

  it("usa as cores do tema, nunca uma cor fixa", () => {
    for (const h of [renderToStaticMarkup(createElement(Logo, { altura: 32 })), renderToStaticMarkup(createElement(Simbolo, { altura: 34 }))]) {
      expect(h).not.toMatch(/#[0-9a-fA-F]{3,6}/);
    }
    expect(css).toContain("var(--logo)");
    expect(css).toContain("var(--destaque)");
    expect(tema).toMatch(/--logo: #262626/);
    expect(tema).toMatch(/--logo: #ffffff/);
    expect(tema).toMatch(/--destaque: #1248d2/);
    expect(tema).toMatch(/--destaque: #8eabff/);
  });
});

describe("a animação \"o parágrafo se escreve\"", () => {
  it("só a última linha se escreve, e a abelha vai na ponta", () => {
    expect(css).toContain(".mk-linha-5 .mk-tinta");
    for (let i = 1; i <= 4; i++) expect(css).not.toContain(`.mk-linha-${i} `);
    expect(css).toContain("@keyframes mk-escreve");
    expect(css).toContain("@keyframes mk-abelha");
    expect(css).toContain("clip-path: inset(0 100% 0 0)");
  });

  it("toca uma vez só, sem repetir", () => {
    const animacoes = css.match(/animation: [^;]+;/g) ?? [];
    expect(animacoes.length).toBeGreaterThanOrEqual(3);
    for (const a of animacoes.filter((x) => x !== "animation: none;")) expect(a).toMatch(/ 1( backwards)?;$/);
    expect(css).not.toContain("infinite");
  });

  it("nunca muda a altura das linhas (viraria um equalizador de som)", () => {
    expect(css).not.toMatch(/scaleY|translateY/);
    expect(css).not.toMatch(/rotate/);
    expect(css).not.toMatch(/blink|shake/);
  });

  it("quem pediu menos movimento vê o favo parado, pronto", () => {
    const i = css.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(i).toBeGreaterThan(0);
    const reduzido = css.slice(i);
    expect(reduzido).toContain("animation: none");
    for (const peca of [".mk-linha-5 .mk-tinta", ".mk-linha-5 .mk-rastro", ".mk-abelha"]) expect(reduzido).toContain(peca);
  });
});
