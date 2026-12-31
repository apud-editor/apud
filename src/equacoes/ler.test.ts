// O leitor de LaTeX das equações (R27a-1) e o que sai dele em texto: o catálogo inteiro, o que não se entende, a vírgula
// decimal e as barras do módulo. O desenho no PDF está em no-pdf.test.ts.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO, GRUPOS_DO_CATALOGO } from "./catalogo";
import { preenchido } from "./exemplos/formulas";
import { formulaVazia, lerCodigo, semCifroes, type No } from "./ler";
import { formulaComoPalavra, codigoEmTexto } from "./texto";
import { formulaNaFrase } from "./typst";

const PROVA = readFileSync(join(import.meta.dirname, "exemplos", "formulas-de-prova.txt"), "utf8").trim().split("\n");
const nos = (codigo: string): No[] => {
  const { formula, erro } = lerCodigo(codigo);
  if (!formula) throw new Error(`${codigo}: ${erro.motivo}`);
  return formula.linhas[0].celulas.flat();
};
const erro = (codigo: string) => lerCodigo(codigo).erro?.motivo ?? "";
const numeros = (codigo: string) => nos(codigo).flatMap((n) => (n.tipo === "numero" ? [n.numero] : []));
const typst = (codigo: string) => formulaNaFrase(lerCodigo(codigo).formula!);

describe("o que o leitor entende", () => {
  it("as 43 fórmulas de prova", () => {
    expect(PROVA).toHaveLength(43);
    expect(PROVA.filter((f) => lerCodigo(f).erro)).toEqual([]);
  });

  it("o catálogo inteiro: cada comando com um nome em português, num grupo, sem repetição, e o leitor o lê", () => {
    expect(CATALOGO.length).toBeGreaterThan(300);
    expect(new Set(CATALOGO.map((i) => i.comando)).size).toBe(CATALOGO.length);
    for (const i of CATALOGO) {
      expect(i.nome.trim(), i.comando).not.toBe("");
      expect(GRUPOS_DO_CATALOGO, i.comando).toContain(i.grupo);
      const codigo = preenchido(i);
      // Alguns só existem ao lado de outra coisa: o tamanho pede o parêntese; o \\not, um sinal; o \\limits, a soma.
      const formas = [codigo, `${codigo}(`, `${codigo}=`, `\\sum${codigo}_a`, `x${codigo}{a}`, `\\begin{array}{c}${codigo} a\\end{array}`];
      expect(formas.some((x) => !erro(x)), `${codigo}: ${erro(codigo)}`).toBe(true);
    }
  });

  it("o que o prompt da R27a-1 pede está no catálogo", () => {
    const comandos = new Set(CATALOGO.map((i) => i.comando));
    const pedidos =
      "\\frac \\sqrt \\sum \\prod \\int \\iint \\iiint \\oint \\lim \\binom \\partial \\left \\big \\Big \\bigg \\Bigg \\mathbf \\boldsymbol \\textbf \\vec \\bar \\hat \\dot \\ddot \\tilde \\overline \\widehat \\widetilde \\mathcal \\mathbb \\mathfrak \\mathrm \\overbrace \\underbrace \\xrightarrow \\overset \\underset \\text \\alpha \\Omega \\sin \\operatorname \\cancel \\, \\; \\quad \\qquad \\lfloor \\lceil \\langle \\begin{pmatrix} \\begin{bmatrix} \\begin{vmatrix} \\begin{cases} \\begin{aligned}".split(" ");
    expect(pedidos.filter((c) => !comandos.has(c))).toEqual([]);
  });

  it("os cifrões e os colchetes em volta da fórmula inteira não são dela", () => {
    expect(["$x$", "$$x$$", "\\[x\\]", "\\(x\\)", " x "].map(semCifroes)).toEqual(["x", "x", "x", "x", "x"]);
    expect(formulaVazia("$$ $$")).toBe(true);
    expect(formulaVazia("  ")).toBe(true);
    expect(formulaVazia("x")).toBe(false);
  });
});

describe("o que o leitor não entende volta com o motivo, e nunca derruba nada", () => {
  it("o comando desconhecido, a chave sem fechar, o ambiente sem fim", () => {
    expect(erro("\\foo{x}")).toContain("\\foo");
    expect(erro("\\frac{a}{b")).toMatch(/chave/);
    expect(erro("a}")).toMatch(/chave/);
    expect(erro("\\begin{pmatrix}1&2")).toMatch(/pmatrix/);
    expect(erro("\\left(x")).not.toBe("");
    expect(erro("x\\right)")).not.toBe("");
    expect(erro("\\frac{a}")).not.toBe("");
    expect(erro("\\")).not.toBe("");
    // Os comandos que leem arquivo ou mudam o LaTeX são desconhecidos, como qualquer outro.
    for (const c of ["\\input{x}", "\\include{x}", "\\write18{x}", "\\def\\a{b}", "\\newcommand{\\a}{b}", "\\csname x\\endcsname", "\\usepackage{x}"]) expect(erro(c), c).not.toBe("");
  });

  it("uma fórmula funda ou grande demais", () => {
    expect(erro("{".repeat(5000) + "x" + "}".repeat(5000))).not.toBe("");
    expect(erro("\\sqrt{".repeat(200) + "x" + "}".repeat(200))).not.toBe("");
    expect(erro("x".repeat(50_000))).toMatch(/grande/);
  });

  it("um texto qualquer, cortado em qualquer ponto, sempre volta: lido ou com o motivo", () => {
    for (const f of PROVA) for (let i = 0; i < f.length; i += 7) {
      const { formula, erro: e } = lerCodigo(f.slice(0, i));
      expect(formula || e?.motivo, f.slice(0, i)).toBeTruthy();
    }
  });
});

describe("a vírgula decimal (o registro da R27a-1 diz as escolhas)", () => {
  it("entre dois algarismos sem espaço, é decimal; com espaço ou entre letras, separa", () => {
    expect(numeros("2{,}76")).toEqual(["2,76"]);
    expect(numeros("2,76")).toEqual(["2,76"]);
    expect(numeros("f(1, 2)")).toEqual(["1", "2"]);
    expect(numeros("f(1 ,2)")).toEqual(["1", "2"]);
    expect(nos("x_1, x_2").map((n) => n.tipo)).toEqual(["indices", "sinal", "indices"]);
    expect(numeros("1.234,5")).toEqual(["1.234,5"]);
    expect(numeros("(0,1)")).toEqual(["0,1"]);
    // Mais de uma vírgula: uma lista.
    expect(numeros("1,2,3")).toEqual(["1", "2", "3"]);
    const indice = nos("x_{0,05}")[0];
    expect(indice.tipo === "indices" && indice.desce).toMatchObject([{ tipo: "numero", numero: "0,05" }]);
  });
});

describe("o que a revisão de fora achou no leitor", () => {
  it("nenhuma repetição passa do fundo que o motor aguenta, nem derruba o leitor", () => {
    for (const c of ["\\not", "\\displaystyle a", "\\displaystyle a\\textstyle b", "\\hat", "{", "\\left(", "\\text{$", "x^{"]) for (const n of [250, 1900]) expect(erro(`${c.repeat(n)} x`).trim(), `${c} × ${n}`).not.toBe("");
    // O que não aninha não conta: muitos tamanhos seguidos valem o último.
    expect(erro("\\displaystyle\\textstyle".repeat(100) + " x")).toBe("");
  });

  it("o acento colado pronto vira o acento da letra, o traço vira a negação, e o que não se conhece avisa", () => {
    expect(nos("x\u0304")).toMatchObject([{ tipo: "acento", sinal: "\u0304", dentro: [{ letra: "x" }] }]);
    expect(nos("a=\u0338 b")).toMatchObject([{ letra: "a" }, { tipo: "sinal", sinal: "≠" }, { letra: "b" }]);
    expect(nos("\\alpha\u20d7^2")).toMatchObject([{ tipo: "indices", base: { tipo: "acento", sinal: "\u20d7" } }]);
    expect(nos("x_1\u0304")).toMatchObject([{ tipo: "indices", desce: [{ tipo: "acento" }] }]);
    expect(nos("v\u0332")).toMatchObject([{ tipo: "traco", onde: "baixo" }]);
    expect(nos("x\ufe0f\u200b")).toMatchObject([{ letra: "x" }]);
    expect(erro("x\u0489")).toContain("acento");
    // A letra Symbol do Word chega como um sinal sem nome: sumir com ele mudaria a conta.
    expect(erro("a \uf0b3 b")).toContain("sinal");
  });

  it("os algarismos de alfabetos diferentes não se juntam", () => {
    expect(nos("2\\mathbf{0}")).toEqual([{ tipo: "numero", numero: "2", alfabeto: "italico" }, { tipo: "numero", numero: "0", alfabeto: "negrito" }]);
    expect(nos("1\\mathbf{1}^T")).toMatchObject([{ numero: "1", alfabeto: "italico" }, { tipo: "indices", base: { numero: "1", alfabeto: "negrito" } }]);
  });

  it("os comandos antigos e os que faltavam", () => {
    expect(nos("{\\bf F} = \\rm m")).toMatchObject([{ tipo: "grupo", nos: [{ letra: "F", alfabeto: "negrito" }] }, { sinal: "=" }, { letra: "m", alfabeto: "reto" }]);
    for (const c of ["{\\cal L}", "\\mathds{R}", "H \\trianglelefteq G", "a \\geqq b \\leqq c", "1, \\hdots, n", "x \\tag{2.1}", "x \\tag*{A}", "\\scriptscriptstyle x"]) expect(erro(c), c).toBe("");
  });
});

describe("nada do que a pessoa escreve chega ao Typst sem proteção", () => {
  it("o texto vai entre aspas, com as aspas e as barras protegidas, e cada sinal pelo número dele", () => {
    const codigo = typst('\\text{" #read("arquivo") "}');
    expect(codigo).toContain('"\\" #read(\\"arquivo\\") \\""');
    // Fora das aspas, só há comandos nossos.
    for (const f of ['\\text{"+#panic("x")+"}', "\\text{\\textbackslash u\\{41\\}}", "\\text{$a$ \\# \\$ }", "a#b\"c", "\\operatorname{a\"#b}", "\\mathrm{a\"}", "x;y", "a@b", "\\text{</text>*_`~}"]) {
      const { formula } = lerCodigo(f);
      if (!formula) continue;
      const semAspas = formulaNaFrase(formula).replace(/"(?:[^"\\]|\\.)*"/g, "").replace(/\\u\{[0-9a-f]+\}/g, "");
      expect(semAspas.match(/#(?!h\(|apud-formula-|hide\(|box\(|true|false|none|\(|\d)/g), `${f} → ${semAspas}`).toBeNull();
      expect(semAspas, f).not.toMatch(/["@`;$]/);
    }
  });
});

describe("a fórmula em texto corrido (os marcadores do PDF, a Estrutura, a lista do “#”)", () => {
  it("lê-se como a fórmula", () => {
    const pares: [string, string][] = [
      ["E=mc^2", "E = mc²"],
      ["\\frac{a}{b}", "a/b"],
      ["\\frac{a+b}{2}", "(a + b)/2"],
      ["\\sqrt{x}", "√x"],
      ["\\hbar\\omega/2", "ℏω/2"],
      ["\\hat{a}^\\dagger", "â†"],
      ["x_{ij}", "xᵢⱼ"],
      ["2{,}76", "2,76"],
      ["\\langle x^2\\rangle", "⟨x²⟩"],
      ["\\sin x", "sin x"],
      // O que se leria de dois jeitos leva parênteses ou espaço.
      ["\\sqrt{a}b", "√a b"],
      ["\\sqrt{xy}z", "√(xy) z"],
      ["\\sqrt{2gh}", "√(2gh)"],
      ["\\frac{1}{2\\pi}", "1/(2π)"],
      ["\\frac{dx}{dt}", "dx/dt"],
      ["\\frac{\\partial^2 u}{\\partial x^2}", "∂²u/∂x²"],
      ["\\frac{1}{x_1}", "1/x₁"],
      ["\\frac{1}{\\mathrm{mol}}", "1/mol"],
    ];
    expect(pares.map(([c]) => codigoEmTexto(c))).toEqual(pares.map(([, t]) => t));
  });

  it("a que não se entende é o código; e nenhuma de prova sai vazia ou com um comando à vista", () => {
    expect(codigoEmTexto("\\foo{x")).toBe("\\foo{x");
    for (const f of PROVA) expect(codigoEmTexto(f), f).toMatch(/^[^\\]+$/);
  });

  it("para contar palavras, é uma só", () => {
    for (const f of [...PROVA, "\\foo{a b"]) expect(formulaComoPalavra({ formula: f }).split(/\s+/)).toHaveLength(1);
  });
});
