// @vitest-environment jsdom

// A equação do Word (R27b): sai da nossa árvore e volta a ela igual.

import { describe, expect, it } from "vitest";
import { doWord } from "./do-word";
import { COMO_VOLTA, FORMULAS, noWord } from "./exemplos/formulas";
import { mesmaFormula } from "./ida-e-volta";
import { lerFormula } from "./ler";
import { equacaoDoWord } from "./omml";

const ida = (codigo: string, propria: boolean) => {
  const { formula } = lerFormula(codigo);
  if (!formula) throw new Error(codigo);
  return equacaoDoWord(formula, { propria });
};
const elemento = (xml: string): Element =>
  new DOMParser().parseFromString(xml.replace("<m:oMath>", '<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'), "application/xml").documentElement;
const deVolta = (codigo: string, propria: boolean): string => doWord([elemento(ida(codigo, propria).xml)], { propria })?.codigo ?? "(não veio)";

describe("a equação vai ao Word e volta", () => {
  for (const propria of [true, false])
    it(propria ? "em linha própria" : "na frase", () => {
      const diferentes = FORMULAS.flatMap((x) => {
        const volta = deVolta(x, propria);
        return mesmaFormula(x, volta) || mesmaFormula(noWord(x), volta) ? [] : [`${x}  →  ${volta}`];
      });
      expect(diferentes).toEqual([]);
    });

  it("a lista do que muda não guarda o que já volta igual", () => {
    expect([...COMO_VOLTA.keys()].filter((x) => mesmaFormula(x, deVolta(x, true)) && mesmaFormula(x, deVolta(x, false)))).toEqual([]);
  });

  it("o que parece certo e pode estar errado", () => {
    for (const x of [
      "|x|", "\\left|\\frac{a}{b}\\right|", "\\left.\\frac{a}{b}\\right|_{0}^{1}", "\\left]0,1\\right[", "\\left\\{x\\middle|x>0\\right\\}", "|x|+|y|", "\\|v\\|^2",
      "13{,}6\\ \\mathrm{eV}", "\\begin{cases}x&\\text{se }x\\geq0\\\\-x&\\text{se }x<0\\end{cases}", "\\mathbf{v}\\cdot\\boldsymbol{v}", "\\mathbb{R}\\mathcal{L}\\mathfrak{g}\\mathsf{A}\\mathtt{b}",
      "\\text{a \\& b < c}", "\\begin{aligned}a\\&b&=c\\\\&=d\\end{aligned}", "\\begin{aligned}a&=b&c&=d\\\\e&=f&g&=h\\end{aligned}", "\\begin{aligned}a&=b\\\\c\\end{aligned}", "\\{1,2,3\\}", "f(1, 2)+1,5",
      "{}^{14}_{6}\\mathrm{C}", "x{}_{2}", "f'(x)", "f''_i", "f'^2", "a{+b}", "-x", "\\sin^2x+\\cos^2x", "\\sin(x)^2y", "\\lim\\limits_{x\\to0}f", "\\operatorname*{posto}_{i}A", "\\log_{2}(8)=3", "\\mathrm{H}_{2}\\mathrm{O}", "3\\,\\mathrm{m/s}^2",
      "\\begin{array}{r|l}1&2\\\\3&4\\end{array}", "\\left(\\begin{array}{cc|c}1&0&\\frac{1}{2}\\\\0&1&3\\end{array}\\right)", "\\Omega\\Gamma\\mathrm{\\Delta}", "\\hat{\\imath}\\times\\hat{\\jmath}", "a\\equiv b\\pmod{n}", "a\\bmod b", "\\not\\models", "\\overline{\\overline{A}}", "\\sum_{i=1}^{n}\\sum_{j}a_{ij}", "\\sqrt[3]{x}",
      "\\xrightarrow{\\Delta}", "\\xrightarrow[\\text{cat.}]{}", "\\sum_{i}{}", "100\\%", "\\#A", "a\\colon b", "\\cancel{x}\\bcancel{y}\\xcancel{z}", "\\boxed{x}", "\\phantom{x}\\hphantom{x}\\vphantom{x}", "\\text{de }\\textbf{a}\\text{ até}",
    ])
      for (const propria of [true, false]) {
        const volta = deVolta(x, propria);
        // Em linha própria o `\\limits` não muda nada, e na frase o Word não distingue o limite pedido do que ele põe sozinho.
        expect(mesmaFormula(x.replace("\\limits", "").replace("*", propria ? "*" : ""), volta), `${x}  →  ${volta}`).toBe(true);
      }
  });
});
