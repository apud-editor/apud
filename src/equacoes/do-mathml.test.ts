// @vitest-environment jsdom
// O MathML das páginas e do .odt (R27b): o que cada programa escreve, em LaTeX que o editor entende. Os pedaços são os que a
// Wikipédia, o KaTeX, o MathJax, o LibreOffice e o Pandoc gravam.

import { describe, expect, it } from "vitest";
import { comPontuacao, doTex, numeracaoDeFora, numeroEscrito } from "./de-fora";
import { doMathml, textoDoMathml } from "./do-mathml";

const math = (dentro: string, atributos = ""): Element => new DOMParser().parseFromString(`<math xmlns="http://www.w3.org/1998/Math/MathML"${atributos}>${dentro}</math>`, "application/xml").documentElement;
const de = (dentro: string, propria = false) => doMathml(math(dentro), { propria });
const codigo = (dentro: string, propria = false) => de(dentro, propria)?.codigo;

describe("o MathML", () => {
  it("as peças comuns", () => {
    for (const [mathml, tex] of [
      ["<mi>E</mi><mo>=</mo><mi>m</mi><msup><mi>c</mi><mn>2</mn></msup>", "E=mc^{2}"],
      ["<mfrac><mi>a</mi><mi>b</mi></mfrac>", "\\frac{a}{b}"],
      ["<mfrac linethickness='0'><mi>n</mi><mi>k</mi></mfrac>", "\\begin{matrix}n\\\\k\\end{matrix}"],
      ["<mroot><mi>x</mi><mn>3</mn></mroot><mo>+</mo><msqrt><mi>y</mi></msqrt>", "\\sqrt[3]{x}+\\sqrt{y}"],
      ["<mi>sin</mi><mo>&#x2061;</mo><mi>x</mi>", "\\sin x"],
      ["<mn>0</mn><mo>,</mo><mn>5</mn>", "0, 5"],
      ["<mn>0,5</mn>", "0{,}5"],
      ["<mn>0</mn><mi>,</mi><mn>5</mn>", "0{,}5"],
      ["<mi>x</mi><mo>∈</mo><mi mathvariant='double-struck'>R</mi>", "x\\in\\mathbb{R}"],
      ["<mi mathvariant='normal'>d</mi><mi>x</mi>", "\\mathrm{d}x"],
      ["<mi mathvariant='bold'>v</mi>", "\\mathbf{v}"],
      ["<mover accent='true'><mi>v</mi><mo>→</mo></mover>", "\\vec{v}"],
      ["<mi>a</mi><mo>&lt;</mo><mi>b</mi><mtext> &amp; c</mtext>", "a<b\\text{ \\& c}"],
      ["<munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover><msub><mi>a</mi><mi>i</mi></msub>", "\\sum_{i=1}^{n}a_{i}"],
      ["<mo>|</mo><mi>x</mi><mo>|</mo>", "|x|"],
    ] as const)
      expect(codigo(mathml), mathml).toBe(tex);
  });

  it("a coluna de números binomiais e a matriz ficam o que são", () => {
    expect(codigo("<mrow><mo>(</mo><mfrac linethickness='0'><mi>n</mi><mi>k</mi></mfrac><mo>)</mo></mrow>")).toMatch(/binom\{n\}\{k\}/);
    expect(codigo("<mrow><mo>(</mo><mtable><mtr><mtd><mn>1</mn></mtd><mtd><mn>2</mn></mtd></mtr></mtable><mo>)</mo></mrow>")).toBe("\\begin{pmatrix}1&2\\end{pmatrix}");
  });

  it("o tamanho que a página põe em volta (`mstyle displaystyle`) não entra no trabalho", () => {
    expect(codigo('<mrow><mstyle displaystyle="true" scriptlevel="0"><mi>E</mi><mo>=</mo><mi>m</mi></mstyle></mrow>')).toBe("E=m");
    const comAnotacao = (tex: string) => `<semantics><mrow><mi>E</mi></mrow><annotation encoding="application/x-tex">${tex}</annotation></semantics>`;
    expect(codigo(comAnotacao("{\\displaystyle E=mc^{2}}"))).toBe("E=mc^{2}");
    expect(codigo(comAnotacao("\\displaystyle E=mc^2"))).toBe("E=mc^2");
  });

  it("com o LaTeX guardado, vale ele; se o editor não o entende, vale o desenho", () => {
    expect(codigo('<semantics><mrow><mi>E</mi></mrow><annotation encoding="application/x-tex">E_{\\text{total}}</annotation></semantics>')).toBe("E_{\\text{total}}");
    expect(codigo('<semantics><mrow><mi>E</mi></mrow><annotation encoding="application/x-tex">\\meucomando{E}</annotation></semantics>')).toBe("E");
    // O do LibreOffice é de outra língua, a dele: não se lê.
    expect(codigo('<semantics><mrow><mi>a</mi><mo>≥</mo><mi>b</mi></mrow><annotation encoding="StarMath 5.0">a &gt;= b</annotation></semantics>')).toBe("a\\geq b");
  });

  it("a conta do Pandoc, em colunas à direita e à esquerda, volta alinhada no “=”", () => {
    const celula = (lado: string, x: string) => `<mtd columnalign="${lado}" style="text-align: ${lado}">${x}</mtd>`;
    expect(codigo(`<mtable displaystyle="true" columnalign="right left"><mtr>${celula("right", "<mi>a</mi>")}${celula("left", "<mo>=</mo><mi>b</mi>")}</mtr><mtr>${celula("right", "")}${celula("left", "<mo>=</mo><mi>c</mi>")}</mtr></mtable>`, true)).toBe("\\begin{aligned}a&=b\\\\&=c\\end{aligned}");
  });

  it("o espaço do fim de um texto, que o Pandoc repete do lado, não vem duas vezes", () => {
    expect(codigo('<mtext mathvariant="normal">se </mtext><mspace width="0.333em"></mspace><mi>x</mi>')).toBe("\\text{se }x");
  });

  it("o que não se entende não vem pela metade, e o texto dele se mostra", () => {
    const estranho = math("<mi>a</mi><maction><mi>b</mi></maction><mglyph/>");
    const lido = doMathml(estranho, { propria: false });
    if (lido) expect(lido.codigo).toBe("ab");
    expect(textoDoMathml(estranho)).toContain("a");
    expect(de("")).toBeNull();
  });
});

describe("o LaTeX que já vem pronto", () => {
  it("o número de fora sai do código e fica guardado", () => {
    expect(doTex("E=mc^2 \\tag{3}")).toEqual({ codigo: "E=mc^2", numero: "3" });
    expect(doTex("\\begin{equation}\\label{a} E=mc^2 \\end{equation}")).toEqual({ codigo: "E=mc^2" });
    expect(doTex("\\begin{align*}a&=b \\tag{8a}\\\\ &=c \\tag{8b}\\end{align*}")).toEqual({ codigo: "\\begin{aligned}\na&=b \\\\\n&=c\n\\end{aligned}", numeros: ["8a", "8b"] });
    expect(doTex("\\begin{aligned}a&=b\\\\ &=c\\end{aligned}\\tag{4}")).toMatchObject({ numero: "4" });
    expect(doTex("\\naoexiste")).toBeNull();
  });

  it("o tamanho pedido por quem escreveu num Markdown fica; as chaves da Wikipédia, não", () => {
    expect(doTex("\\displaystyle\\sum_i x")?.codigo).toBe("\\displaystyle\\sum_i x");
    expect(doTex("{\\displaystyle x}")?.codigo).toBe("x");
  });

  it("o espaço do fim continua sendo um espaço", () => {
    expect(doTex(" x\\  ")?.codigo).toBe("x\\ ");
    expect(doTex("x\\\\")?.codigo).not.toMatch(/\\ $/);
  });
});

describe("o número de fora", () => {
  it("se lê sem os parênteses", () => {
    for (const [escrito, numero] of [["(3)", "3"], ["[2.1]", "2.1"], [" (A.4b) ", "A.4b"], ["3", "3"], ["(ver a nota)", undefined], ["", undefined]] as const) expect(numeroEscrito(escrito), escrito).toBe(numero);
  });

  it("diz como a equação se numera no trabalho", () => {
    expect(numeracaoDeFora({ codigo: "x" })).toEqual({ numeracao: "nenhuma" });
    expect(numeracaoDeFora({ codigo: "x", numero: "3" })).toEqual({});
    expect(numeracaoDeFora({ codigo: "x", numeros: ["8", "9"] })).toEqual({ numeracao: "linhas" });
    expect(numeracaoDeFora({ codigo: "x", numeros: ["8a", "8b"] })).toEqual({ numeracao: "letras" });
    expect(numeracaoDeFora({ codigo: "x", numeros: ["8", undefined, "9"] })).toEqual({ numeracao: "linhas", linhas: [{}, { semNumero: true }, {}] });
  });

  it("a vírgula depois da equação entra nela, dentro da conta", () => {
    expect(comPontuacao("x=1", ",")).toBe("x=1,");
    expect(comPontuacao("\\begin{aligned}a&=b\\end{aligned}", ".")).toBe("\\begin{aligned}a&=b.\\end{aligned}");
  });
});
