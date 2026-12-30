// @vitest-environment jsdom

// A equação do Word (R27b): sai da nossa árvore e volta a ela igual.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "./catalogo";
import { doWord } from "./do-word";
import { mesmaFormula } from "./ida-e-volta";
import { lerFormula } from "./ler";
import { equacaoDoWord } from "./omml";

const PROVA = readFileSync(join(import.meta.dirname, "exemplos", "formulas-de-prova.txt"), "utf8").trim().split("\n");
/** Os comandos que sozinhos não são fórmula, com o que falta. */
function comAlgo(comando: string): string | undefined {
  const jeito = /^\\[bB]igg?([lrm]?)$/.exec(comando)?.[1];
  if (jeito !== undefined) return jeito === "l" ? `${comando}( x \\bigr)` : jeito === "r" ? `\\bigl( x ${comando})` : jeito === "m" ? `x ${comando}| y` : `${comando}( x ${comando})`;
  return { "\\limits": "\\int\\limits_a^b x", "\\nolimits": "\\sum\\nolimits_a^b x", "\\hline": "\\begin{array}{c}\\hline x\\\\ x\\\\\\hline\\end{array}", "\\not": "x\\not=y", "\\rm": "\\rm x", "\\bf": "\\bf x", "\\it": "\\it x", "\\cal": "\\cal x", "\\!": "x\\!y", "\\negthinspace": "x\\negthinspace y", "\\displaystyle": "\\displaystyle x", "\\textstyle": "\\textstyle x", "\\scriptstyle": "\\scriptstyle x", "\\scriptscriptstyle": "\\scriptscriptstyle x", "\\notag": "x\\notag", "\\nonumber": "x\\nonumber", "\\substack": "\\sum_{\\substack{i<n\\\\j<m}}x", "\\label": "x\\label{a}", "\\tag": "x\\tag{1}" }[comando];
}
const DO_CATALOGO = CATALOGO.map((i) => comAlgo(i.comando) ?? (i.modelo ?? i.comando).replace(/#\?/g, "x"));

const ida = (codigo: string, propria: boolean) => {
  const { formula } = lerFormula(codigo);
  if (!formula) throw new Error(codigo);
  return equacaoDoWord(formula, { propria });
};
const elemento = (xml: string): Element =>
  new DOMParser().parseFromString(xml.replace("<m:oMath>", '<m:oMath xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'), "application/xml").documentElement;
const deVolta = (codigo: string, propria: boolean): string => doWord([elemento(ida(codigo, propria).xml)], { propria })?.codigo ?? "(não veio)";

/**
 * O que volta escrito de outro jeito, como volta e por quê. Um item novo aqui precisa de um motivo: nada muda calado. Nenhum muda o
 * que se lê, a não ser o último grupo, que o Exportar também não avisa por ser só um respiro.
 */
const MUDAM: readonly (readonly [porque: string, itens: Readonly<Record<string, string>>])[] = [
  ["o Word já dá esse tamanho à fração em linha própria", { "\\dfrac{x}{x}": "\\frac{x}{x}", "\\cfrac{x}{x}": "\\frac{x}{x}", "\\dbinom{x}{x}": "\\binom{x}{x}" }],
  ["e este, na frase", { "\\tfrac{x}{x}": "\\frac{x}{x}", "\\tbinom{x}{x}": "\\binom{x}{x}" }],
  ["na frase, o Word e o Apud põem os limites do lado", { "\\int\\limits_a^b x": "\\int_a^b x", "\\sum\\nolimits_a^b x": "\\sum_a^b x" }],
  ["a barra é a mesma: o LaTeX só anota de que lado ela está", { "\\lvert": "|", "\\rvert": "|", "\\lVert": "\\|", "\\rVert": "\\|" }],
  ["o parêntese do Word cresce sozinho", Object.fromEntries(DO_CATALOGO.filter((x) => /^\\[bB]igg?l?\(/.test(x)).map((x) => [x, "\\left( x \\right)"]))],
  ["a barra solta fica do tamanho da letra", Object.fromEntries(DO_CATALOGO.filter((x) => /^x \\[bB]igg?m/.test(x)).map((x) => [x, "x\\mid y"]))],
  ["o Word só tem um tamanho de matriz e de sistema", { "\\begin{smallmatrix}x&x\\\\x&x\\end{smallmatrix}": "\\begin{matrix}x&x\\\\x&x\\end{matrix}", "\\begin{dcases}x&x\\\\x&x\\end{dcases}": "\\begin{cases}x&x\\\\x&x\\end{cases}" }],
  ["o tamanho da letra à mão não vai", { "\\displaystyle x": "x", "\\textstyle x": "x", "\\scriptstyle x": "x", "\\scriptscriptstyle x": "x" }],
  ["em cima de uma letra só, o acento largo é o comum", { "\\widehat{x}": "\\hat{x}", "\\widetilde{x}": "\\tilde{x}", "\\overrightarrow{x}": "\\vec{x}" }],
  ["o texto de uma equação do Word sai na letra do trabalho", { "\\textsf{x}": "\\text{x}" }],
  ["a plica solta é a mesma de f′", { "\\prime": "{}'" }],
  ["o Word não tem espaço negativo, nem medida em centímetros", { "x\\!y": "xy", "x\\negthinspace y": "xy", "\\hspace{1cm}": "\\hspace{2.278em}" }],
  ["só o espaço em volta muda", { "\\mod{x}": "\\bmod x", "\\mathop{x}": "x", "\\mathbin{x}": "\\mathrel{x}", "\\mathord{x}": "x", "\\mathpunct{x}": "x\\," }],
  ["o número fica fora da equação", { "x\\notag": "x", "x\\nonumber": "x" }],
];
const COMO_VOLTA = new Map(MUDAM.flatMap(([, itens]) => Object.entries(itens)));
/** O mesmo, dentro das fórmulas de prova: o tamanho à mão dos parênteses e o acento largo de uma letra só. */
const noWord = (x: string): string =>
  COMO_VOLTA.get(x) ??
  x
    .replace("\\frac{\\partial f}{\\partial x}\\Big|", "\\left.\\frac{\\partial f}{\\partial x}\\right|")
    .replace("2xy\\Big|", "2xy|")
    .replace("x^2\\bigg|", "\\left.x^2\\right|")
    .replace(/\\(?:big|Big)([([])/g, "\\left$1")
    .replace(/\\(?:big|Big)([)\]])/g, "\\right$1")
    .replace(/\\wide(hat|tilde)\{(\w)\}/g, "\\$1{$2}");

describe("a equação vai ao Word e volta", () => {
  for (const propria of [true, false])
    it(propria ? "em linha própria" : "na frase", () => {
      const diferentes = [...new Set([...PROVA, ...DO_CATALOGO])].flatMap((x) => {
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
        if (x.includes("limits") && !propria) continue;
        expect(mesmaFormula(x, volta), `${x}  →  ${volta}`).toBe(true);
      }
  });
});
