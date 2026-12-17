// R6a: o campo da barra mostrava os cantos da esquerda cortados. A regra geral dos campos de antes da reforma (base.css,
// `input:not([type="checkbox"]):not([type="radio"])`) pintava o fundo da entrada com --cab e ganhava do `background:
// transparent` da peça; o retângulo da entrada cobria os cantos redondos da borda.
import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../estilo/ler-o-estilo";

/** A força de um seletor simples (sem vírgula fora do :not): [ids, classes/atributos/pseudo-classes, elementos]. */
export function forca(seletor: string): [number, number, number] {
  let resto = seletor;
  const f: [number, number, number] = [0, 0, 0];
  // :not(a, b) vale o mais forte dos argumentos.
  resto = resto.replace(/:not\(((?:[^()]|\([^()]*\))*)\)/g, (_, dentro: string) => {
    const mais = dentro.split(",").map((s) => forca(s.trim())).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2])[0]!;
    f[0] += mais[0];
    f[1] += mais[1];
    f[2] += mais[2];
    return " ";
  });
  f[0] += (resto.match(/#[\w-]+/g) ?? []).length;
  f[1] += (resto.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) ?? []).length;
  f[2] += (resto.replace(/\[[^\]]*\]/g, "").match(/(^|[\s>+~])[a-z][\w-]*/gi) ?? []).length;
  return f;
}

const maisForte = (a: number[], b: number[]) => a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!;

describe("o fundo da entrada do campo (a peça)", () => {
  const css = lerOEstilo();
  const GERAL = 'input:not([type="checkbox"]):not([type="radio"])';
  const DA_PECA = '.ap-campo > .ap-campo__entrada:not([type="checkbox"], [type="radio"])';

  it("a conta da força confere com a regra do CSS", () => {
    expect(forca(GERAL)).toEqual([0, 2, 1]);
    expect(forca(".ap-campo__entrada")).toEqual([0, 1, 0]);
  });

  it("a regra da peça deixa o fundo transparente e ganha da regra geral dos campos", () => {
    expect(css).toContain(GERAL);
    const regra = css.slice(css.indexOf(DA_PECA));
    expect(regra.slice(0, regra.indexOf("}"))).toMatch(/background:\s*transparent/);
    expect(maisForte(forca(DA_PECA), forca(GERAL))).toBeGreaterThan(0);
  });
});
