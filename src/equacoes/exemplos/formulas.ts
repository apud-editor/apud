// As fórmulas dos testes de ida e volta (R27b): as de prova e o catálogo inteiro, e o que o Word escreve de outro jeito.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CATALOGO, type ItemDoCatalogo } from "../catalogo";

const PROVA = readFileSync(join(import.meta.dirname, "formulas-de-prova.txt"), "utf8").trim().split("\n");
/** O que o editor escreve com um item do catálogo, com um "x" em cada caixa. A do número de uma medida só leva número. */
export function preenchido(i: ItemDoCatalogo): string {
  const modelo = i.efeito.faz === "medida" && i.efeito.qual !== "unidade" ? (i.modelo as string).replace("#?", "2") : (i.modelo ?? i.comando);
  return modelo.replace(/#\?/g, "x");
}
/** Os comandos que sozinhos não são fórmula, com o que falta. */
function comAlgo(comando: string): string | undefined {
  const jeito = /^\\[bB]igg?([lrm]?)$/.exec(comando)?.[1];
  if (jeito !== undefined) return jeito === "l" ? `${comando}( x \\bigr)` : jeito === "r" ? `\\bigl( x ${comando})` : jeito === "m" ? `x ${comando}| y` : `${comando}( x ${comando})`;
  return { "\\limits": "\\int\\limits_a^b x", "\\nolimits": "\\sum\\nolimits_a^b x", "\\hline": "\\begin{array}{c}\\hline x\\\\ x\\\\\\hline\\end{array}", "\\not": "x\\not=y", "\\rm": "\\rm x", "\\bf": "\\bf x", "\\it": "\\it x", "\\cal": "\\cal x", "\\!": "x\\!y", "\\negthinspace": "x\\negthinspace y", "\\displaystyle": "\\displaystyle x", "\\textstyle": "\\textstyle x", "\\scriptstyle": "\\scriptstyle x", "\\scriptscriptstyle": "\\scriptscriptstyle x", "\\notag": "x\\notag", "\\nonumber": "x\\nonumber", "\\substack": "\\sum_{\\substack{i<n\\\\j<m}}x", "\\label": "x\\label{a}", "\\tag": "x\\tag{1}" }[comando];
}
const DO_CATALOGO = CATALOGO.map((i) => comAlgo(i.comando) ?? preenchido(i));

/** As 43 fórmulas de prova e o que o editor escreve com cada item do catálogo. */
export const FORMULAS: readonly string[] = [...new Set([...PROVA, ...DO_CATALOGO])];

/**
 * O que volta escrito de outro jeito, como volta e por quê. Um item novo aqui precisa de um motivo: nada muda calado. Nenhum muda o
 * que se lê, a não ser o último grupo, que o Exportar também não avisa por ser só um respiro.
 */
const MUDAM: readonly (readonly [porque: string, itens: Readonly<Record<string, string>>])[] = [
  ["o Word já dá esse tamanho à fração em linha própria", { "\\dfrac{x}{x}": "\\frac{x}{x}", "\\cfrac{x}{x}": "\\frac{x}{x}", "\\dbinom{x}{x}": "\\binom{x}{x}" }],
  ["e este, na frase", { "\\tfrac{x}{x}": "\\frac{x}{x}", "\\tbinom{x}{x}": "\\binom{x}{x}" }],
  ["na frase, os limites ficam do lado, aqui e no Word", { "\\int\\limits_a^b x": "\\int_a^b x", "\\sum\\nolimits_a^b x": "\\sum_a^b x" }],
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
  ["a medida volta por extenso: o Word só sabe que ela não se parte", { "\\qty{2}{x}": "2\\,\\mathrm{x}", "\\SI{2}{x}": "2\\,\\mathrm{x}", "\\unit{x}": "\\mathrm{x}", "\\si{x}": "\\mathrm{x}", "\\num{2}": "2", "\\ang{2}": "2\\degree" }],
  ["o número fica fora da equação", { "x\\notag": "x", "x\\nonumber": "x" }],
];
export const COMO_VOLTA = new Map(MUDAM.flatMap(([, itens]) => Object.entries(itens)));
/** O mesmo, dentro das fórmulas de prova: o tamanho à mão dos parênteses e o acento largo de uma letra só. */
export const noWord = (x: string): string =>
  COMO_VOLTA.get(x) ??
  x
    .replace("\\frac{\\partial f}{\\partial x}\\Big|", "\\left.\\frac{\\partial f}{\\partial x}\\right|")
    .replace(/\\!/g, "")
    .replace("2xy\\Big|", "2xy|")
    .replace("x^2\\bigg|", "\\left.x^2\\right|")
    .replace(/\\(?:big|Big)([([])/g, "\\left$1")
    .replace(/\\(?:big|Big)([)\]])/g, "\\right$1")
    .replace(/\\wide(hat|tilde)\{(\w)\}/g, "\\$1{$2}");
