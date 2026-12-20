// R6a: o campo da barra mostrava os cantos da esquerda cortados: uma regra geral dos campos, de antes da reforma
// (`input:not([type="checkbox"]):not([type="radio"]) { background-color: var(--cab) }`), pintava o fundo da entrada e
// ganhava do `background: transparent` da peça; o retângulo da entrada cobria os cantos redondos da borda. R6n-1: a regra
// geral saiu; este teste garante que ela não volta e que a entrada da peça segue transparente.
import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../estilo/ler-o-estilo";

describe("o fundo da entrada do campo (a peça)", () => {
  const css = lerOEstilo().replace(/\/\*[\s\S]*?\*\//g, "");

  it("a entrada da peça tem o fundo transparente: a cor e os cantos são da caixa", () => {
    const regra = css.slice(css.indexOf(".ap-campo__entrada {"));
    expect(regra.slice(0, regra.indexOf("}"))).toMatch(/background:\s*transparent/);
  });

  // R8g, linha 28: "Times New Roma" cortava sem reticências a 1000 px.
  it("o que não cabe na entrada termina em reticências", () => {
    const regra = css.slice(css.indexOf(".ap-campo__entrada {"));
    expect(regra.slice(0, regra.indexOf("}"))).toMatch(/text-overflow:\s*ellipsis/);
  });

  it("nenhuma regra geral de campo (input, textarea ou select sem classe) pinta o fundo", () => {
    const regras = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ seletor: m[1].trim(), corpo: m[2] }));
    const gerais = regras.filter(
      (r) => /^(input|textarea|select)(:not\([^)]*\))*(,|$)/.test(r.seletor.split(",")[0].trim()) && /background(-color)?\s*:/.test(r.corpo),
    );
    expect(gerais.map((r) => r.seletor)).toEqual([]);
  });

  // R6n-1: a regra geral do foco do teclado (`:focus-visible`, de base.css) foi para uma peça-base e, por um instante, vinha
  // DEPOIS do `outline: none` do campo; as duas têm a mesma força, e o contorno quadrado grosso voltou a cobrir os cantos.
  it("o foco geral (:focus-visible) vem antes do `outline: none` do campo: a peça ganha", () => {
    expect(css.indexOf(":focus-visible {")).toBeGreaterThanOrEqual(0);
    expect(css.indexOf(":focus-visible {")).toBeLessThan(css.indexOf(".ap-campo__entrada {"));
  });
});
