// O código que se escreve a partir da árvore (R27b): lido de novo, é a mesma fórmula.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "./catalogo";
import { preenchido } from "./exemplos/formulas";
import { mesmaFormula } from "./ida-e-volta";
import { doUnicode, escreverFormula } from "./latex";
import { lerFormula } from "./ler";

const PROVA = readFileSync(join(import.meta.dirname, "exemplos", "formulas-de-prova.txt"), "utf8").trim().split("\n");
const DO_CATALOGO = CATALOGO.map(preenchido);

const deVolta = (x: string): string => {
  const { formula } = lerFormula(x);
  return formula ? escreverFormula(formula) : x;
};

describe("da árvore para o LaTeX", () => {
  it("as fórmulas de prova e o catálogo se leem iguais", () => {
    const diferentes = [...PROVA, ...DO_CATALOGO].flatMap((x) => (mesmaFormula(x, deVolta(x)) ? [] : [`${x}  →  ${deVolta(x)}`]));
    // A medida se escreve por extenso: o que se perde é ela não se partir no fim da linha.
    expect(diferentes).toEqual(["\\qty{2}{x}  →  2\\,\\mathrm{x}", "\\unit{x}  →  \\mathrm{x}", "\\num{2}  →  2", "\\ang{2}  →  2\\degree", "\\SI{2}{x}  →  2\\,\\mathrm{x}", "\\si{x}  →  \\mathrm{x}"]);
  });

  it("o que uma letra ou um sinal do lado estragaria", () => {
    for (const x of ["\\alpha x", "f(1, 2)", "f(1,2)", "0{,}05", "\\sqrt[{[n]}]{x}", "{a+b}^2", "{x_1}^2", "\\text{50\\% de {a} \\& b_1 $x^2$}", "\\text{a\\backslash b}", "\\text{a\\textasciitilde{}b~c}", "\\not\\perp", "\\left.x\\right|_0", "\\left\\langle x\\middle|y\\right\\rangle", "\\mathrm{H_2O}", "f''", "f'^2_i", "\\begin{array}{|c|r|}\\hline 1&2\\\\\\hline 3&4\\\\\\hline\\end{array}", "a &= b \\\\ &= c"])
      expect(mesmaFormula(x, deVolta(x)), `${x}  →  ${deVolta(x)}`).toBe(true);
  });

  it("as letras de matemática do Unicode voltam à letra e ao alfabeto", () => {
    expect(doUnicode("𝑥")).toEqual({ letra: "x", alfabeto: "italico" });
    expect(doUnicode("ℒ")).toEqual({ letra: "L", alfabeto: "caligrafica" });
    expect(doUnicode("ℝ")).toEqual({ letra: "R", alfabeto: "dupla" });
    expect(doUnicode("𝓛")).toEqual({ letra: "L", alfabeto: "caligrafica", mudou: true });
    expect(doUnicode("𝛤")).toEqual({ letra: "Γ", alfabeto: "italico" });
    expect(doUnicode("x")).toBeNull();
  });
});
