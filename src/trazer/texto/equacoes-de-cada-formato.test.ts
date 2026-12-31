// @vitest-environment jsdom
// As equações que cada programa escreve (R27b), abertas pela porta de entrada ou coladas: o .docx do Word e do Pandoc, o .odt do
// LibreOffice e do Pandoc, o que se copia do Word, da Wikipédia e das páginas com KaTeX ou MathJax, e o Markdown.

import { readFileSync } from "node:fs";
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { ehFormula, ehNota, ehReferenciaCruzada, ehTexto, type Bloco, type Trecho } from "../../documento/modelo";
import { abrirArquivo } from "./abrir";
import { lerHtml } from "./html";
import { traduzir, type Conferencia, type TextoTrazido } from "./tradutor";

const arquivo = (caminho: string) => new Uint8Array(readFileSync(`${process.cwd()}/testes/${caminho}`));
async function abrir(nome: string, bytes: Uint8Array): Promise<TextoTrazido> {
  const r = await abrirArquivo(nome, bytes, { apoio: [] });
  if ("erro" in r) throw new Error(r.erro);
  return r.trazido;
}
const colar = (html: string) => traduzir(lerHtml(html, { arquivo: false }));
const markdown = (t: string) => abrir("t.md", new TextEncoder().encode(t));

/** O que se lê, com a fórmula entre cifrões; a equação em linha própria entre dois, com "#" se ela é numerada. */
const trechos = (ts: readonly Trecho[]): string =>
  ts.map((t) => (ehTexto(t) ? t.texto : ehFormula(t) ? `$${t.formula}$` : ehNota(t) ? `[${trechos(t.nota.trechos)}]` : ehReferenciaCruzada(t) ? "@" : "?")).join("");
const ler = (blocos: readonly Bloco[]): string[] =>
  blocos.map((b) => {
    if (b.tipo === "equacao") return `$$${b.formula}$$${b.numeracao === "nenhuma" ? "" : ` #${b.numeracao ?? ""}`}`;
    if (b.tipo === "codigo") return `\`${b.codigo}\``;
    if (b.tipo === "titulo") return `h${b.nivel} ${trechos(b.trechos)}`;
    if (b.tipo === "lista") return `- ${b.itens.map((i) => trechos(i.trechos)).join(" / ")}`;
    if (b.tipo === "citacaoLonga") return `> ${b.paragrafos.map(trechos).join(" / ")}`;
    if (b.tipo === "tabela") return `tabela ${b.linhas.map((l) => l.map(trechos).join(" | ")).join(" // ")}`;
    return "trechos" in b ? trechos(b.trechos) : b.tipo;
  });
const avisos = (c: Conferencia) => [...c.simples, ...c.naoVeio].map((l) => l.rotulo);

// ---------------------------------------------------------------------------

describe("o Word", () => {
  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const docx = (corpo: string) =>
    zipSync({
      "[Content_Types].xml": strToU8("<Types/>"),
      "_rels/.rels": strToU8(`<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`),
      "word/document.xml": strToU8(
        `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:v="urn:schemas-microsoft-com:vml"><w:body>${corpo}</w:body></w:document>`,
      ),
      "word/_rels/document.xml.rels": strToU8(`<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="s1" Type="${R}/styles" Target="styles.xml"/></Relationships>`),
      "word/styles.xml": strToU8('<?xml version="1.0"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/></w:style></w:styles>'),
    });
  const word = (corpo: string) => abrir("t.docx", docx(corpo));
  const p = (dentro: string) => `<w:p>${dentro}</w:p>`;
  const t = (texto: string) => `<w:r><w:t xml:space="preserve">${texto}</w:t></w:r>`;
  const TAB = "<w:r><w:tab/></w:r>";
  const r = (texto: string, rPr = "") => `<m:r>${rPr}<w:rPr><w:rFonts w:ascii="Cambria Math"/></w:rPr><m:t>${texto}</m:t></m:r>`;
  const eq = (dentro: string) => `<m:oMath>${dentro}</m:oMath>`;
  const linha = (dentro: string) => `<m:oMathPara>${dentro}</m:oMathPara>`;
  const celula = (dentro: string) => `<w:tc>${dentro}</w:tc>`;
  const campo = (instrucao: string, resultado: string) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${instrucao} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>${t(resultado)}<w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const marca = (nome: string, dentro: string) => `<w:bookmarkStart w:id="1" w:name="${nome}"/>${dentro}<w:bookmarkEnd w:id="1"/>`;

  it("a tabela de verdade fica: a que tem legenda ou fonte, e a de um ano do lado", async () => {
    const tabela = (...linhas: [string, string][]) => `<w:tbl>${linhas.map(([a, b]) => `<w:tr>${celula(p(eq(r(a))))}${celula(p(t(b)))}</w:tr>`).join("")}</w:tbl>`;
    const duas = tabela(["x", "(1)"], ["y", "(2)"]);
    expect(ler((await word(p(t("Texto.")) + duas)).blocos)).toEqual(["Texto.", "$$x$$ #", "$$y$$ #"]);
    const comLegenda = await word(p(t("Tabela 1 – Valores")) + duas);
    expect(ler(comLegenda.blocos)).toEqual(["Tabela 1 – Valores", "tabela $x$ | (1) // $y$ | (2)"]);
    // A conferência continua sugerindo ligar a legenda à tabela.
    expect(comLegenda.conferencia.sugestoes?.map((s) => s.tipo)).toContain("legenda");
    expect(ler((await word(p(t("Tabela 1")) + p(t("Valores")) + duas)).blocos).at(-1)).toBe("tabela $x$ | (1) // $y$ | (2)");
    expect(ler((await word(duas + p(t("Fonte: o autor (2026).")))).blocos)[0]).toBe("tabela $x$ | (1) // $y$ | (2)");
    // Com o estilo de legenda, ela já vem ligada.
    const comEstilo = await word(`<w:p><w:pPr><w:pStyle w:val="Caption"/></w:pPr>${t("Tabela 1 – Valores")}</w:p>${duas}`);
    expect(comEstilo.blocos).toMatchObject([{ tipo: "tabela", titulo: [{ texto: "Valores" }] }]);
    expect(ler((await word(tabela(["x", "(2020)"]))).blocos)).toEqual(["tabela $x$ | (2020)"]);
  });

  it("a referência a uma equação com letra no número (a do apêndice) não repete a letra", async () => {
    for (const n of ["A.1", "A-1", "A.2a", "IV.3", "A1"]) {
      const lido = await word(p(eq(r("a=b")) + TAB + marca("e", t(`(${n})`))) + p(t("Pela equação ") + campo("REF e \\h", n) + t(".")));
      expect(ler(lido.blocos), n).toEqual(["$$a=b$$ #", "Pela equação @."]);
    }
    const comPalavra = await word(p(eq(r("a=b")) + TAB + marca("e", t("(A.1)"))) + p(t("Pela ") + campo("REF e \\h", "Equação A.1") + t(".")));
    expect(ler(comPalavra.blocos)).toEqual(["$$a=b$$ #", "Pela Equação @."]);
  });

  it("na frase e em linha própria", async () => {
    const lido = await word(p(t("Vale ") + eq(r("E=mc")) + t(" aqui.")) + p(linha(eq(r("a=b")))) + p(linha(eq(r("c=d")))) + p(linha(eq(r("a")) + eq(r("b")))));
    // Duas seguidas são duas; as que o Word junta no mesmo quadro são uma, em linhas.
    expect(ler(lido.blocos)).toEqual(["Vale $E=mc$ aqui.", "$$a=b$$", "$$c=d$$", "$$\\begin{gathered}a\\\\b\\end{gathered}$$"]);
    expect(avisos(lido.conferencia)).toEqual([]);
  });

  it("o número do lado: com tabulação, na célula ao lado, e o “#(3)” do Word", async () => {
    expect(ler((await word(p(eq(r("a=b")) + TAB + t("(3)")))).blocos)).toEqual(["$$a=b$$ #"]);
    expect(ler((await word(p(TAB + eq(r("a=b")) + TAB + t("(") + campo("SEQ Equação \\* ARABIC", "3") + t(")")))).blocos)).toEqual(["$$a=b$$ #"]);
    expect(ler((await word(`<w:tbl><w:tr>${celula(p(""))}${celula(p(linha(eq(r("a=b")))))}${celula(p(t("(3)")))}</w:tr></w:tbl>`)).blocos)).toEqual(["$$a=b$$ #"]);
    const comCerquilha = `<m:eqArr><m:eqArrPr><m:maxDist m:val="1"/></m:eqArrPr><m:e>${r("a=b#")}<m:d><m:e>${r("3")}</m:e></m:d></m:e></m:eqArr>`;
    expect(ler((await word(p(linha(eq(comCerquilha))))).blocos)).toEqual(["$$a=b$$ #"]);
  });

  it("o campo que aponta para o número vira uma referência; a escrita à mão continua sendo texto", async () => {
    const lido = await word(p(eq(r("a=b")) + TAB + marca("_Ref1", t("(3)"))) + p(t("Pela equação ") + campo("REF _Ref1 \\h", "(3)") + t(" e pela equação (3).")));
    expect(ler(lido.blocos)).toEqual(["$$a=b$$ #", "Pela equação @ e pela equação (3)."]);
    const [equacao, texto] = lido.blocos;
    expect(texto.tipo === "paragrafo" && texto.trechos.find(ehReferenciaCruzada)).toMatchObject({ referenciaCruzada: { alvo: equacao.tipo === "equacao" && equacao.id, soNumero: true } });
  });

  it("no título, na lista, na nota e na célula de uma tabela, ela fica na frase", async () => {
    const lido = await word(`<w:tbl><w:tr>${celula(p(t("n")))}${celula(p(t("valor")))}</w:tr><w:tr>${celula(p(linha(eq(r("v")))))}${celula(p(t("3")))}</w:tr></w:tbl>` + `<w:p><w:pPr><w:outlineLvl w:val="0"/></w:pPr>${t("O valor de ")}${eq(r("k"))}</w:p>`);
    expect(ler(lido.blocos)).toEqual(["tabela n | valor // $v$ | 3", "h1 O valor de $k$"]);
  });

  it("cor, fonte, texto e propriedades em qualquer ordem no meio dela não atrapalham", async () => {
    const colorida = `<m:r><w:rPr><w:color w:val="FF0000"/><w:rFonts w:ascii="Arial"/></w:rPr><m:rPr><m:sty m:val="p"/></m:rPr><m:t>d</m:t></m:r>`;
    const fracao = `<m:f><m:num>${r("a")}</m:num><m:den>${r("b")}</m:den><m:fPr><m:type m:val="bar"/></m:fPr></m:f>`;
    const texto = `<m:r><m:rPr><m:nor/></m:rPr><m:t> se </m:t></m:r>`;
    expect(ler((await word(p(t("x ") + eq(colorida + r("x") + fracao + texto + r("y"))))).blocos)).toEqual(["x $\\mathrm{d}x\\frac{a}{b}\\text{ se }y$"]);
    // Inserido no controle de alterações entra; apagado, não.
    expect(ler((await word(p(t("x ") + eq(r("a") + `<w:ins w:id="1">${r("+b")}</w:ins><w:del w:id="2">${r("+c")}</w:del>`)))).blocos)).toEqual(["x $a+b$"]);
  });

  it("a do MathType não vem, e a conferência diz o que fazer", async () => {
    const lido = await word(p(t("Vale ") + `<w:r><w:object><v:shape><v:imagedata/></v:shape><o:OLEObject Type="Embed" ProgID="Equation.DSMT4"/></w:object></w:r>` + t(".")));
    expect(ler(lido.blocos)).toEqual(["Vale ."]);
    expect(lido.conferencia.naoVeio).toEqual([{ rotulo: "Equação do MathType (escreva-a de novo aqui)", ocorrencias: [{ perto: "Vale ." }] }]);
  });

  it("a que não se entende não some: a conferência mostra o que se lê nela", async () => {
    const lido = await word(p(t("Vale ") + eq(`${r("a+")}<m:coisaNova><m:e>${r("b")}</m:e></m:coisaNova>`) + t(".")));
    expect(ler(lido.blocos)).toEqual(["Vale ."]);
    expect(lido.conferencia.naoVeio).toEqual([{ rotulo: "Equação", ocorrencias: [{ detalhe: "a+ b", perto: "Vale ." }] }]);
  });

  it("o .docx do Pandoc", async () => {
    const lido = await abrir("p.docx", arquivo("docx/equacoes-do-pandoc.docx"));
    expect(ler(lido.blocos)).toEqual([
      "h1 A energia $E=mc^{2}$",
      "A massa $m_{0}$ e a energia $E=mc^{2}$, em $\\mathbb{R}^{3}$, com $f'\\left(x\\right)\\neq0$.[Com $\\lim_{x\\to0}\\frac{\\sin x}{x}=1$ na nota.]",
      "$$\\int_{0}^{\\infty}e^{-x^{2}}\\,dx=\\frac{\\sqrt{\\pi}}{2}$$",
      "$$\\begin{aligned}a&=b+c\\\\&=d\\end{aligned}$$",
      "$$\\left|x\\right|=\\begin{cases}x&\\text{se }x\\geq0\\\\-x&\\text{se }x<0\\end{cases}$$",
      "Uma matriz:",
      "$$A=\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$$",
      "e o texto segue.",
      "- item com $\\alpha$",
      "tabela grandeza | valor // $v$ | 3",
    ]);
    expect(avisos(lido.conferencia)).toEqual([]);
  });

  it("copiada do Word: a equação está escondida ao lado da imagem dela, e só ela entra", async () => {
    const lido = await colar(readFileSync(`${process.cwd()}/testes/colar/word-equacoes.html`, "utf8"));
    expect(ler(lido.blocos)).toEqual(["A energia $E=mc^{2}$ é de repouso, e o ângulo dá $\\operatorname{sen}\\theta$.", "$$x=\\frac{a}{b}$$", "$$y=x^{2}$$ #"]);
    expect(avisos(lido.conferencia)).toEqual([]);
  });
});

describe("o .odt", () => {
  it("o do LibreOffice: vale o desenho, e não a língua dele (o StarMath)", async () => {
    const lido = await abrir("l.odt", arquivo("odt/equacoes.odt"));
    expect(ler(lido.blocos)).toEqual([
      "$$\\int\\limits_{0}^{\\infty}e^{-x^{2}}dx=\\frac{\\sqrt{\\pi}}{2}$$",
      "$$|x|=\\begin{cases}x\\text{ se }x\\geq0\\\\-x\\text{ se }x<0\\end{cases}$$",
      "$$\\frac{\\lim_{x\\to0}\\sin x}{x}=1$$",
      "$$A=\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}$$",
      "$$\\mathbb{R}^{3}\\in\\alpha_{1}\\cdot\\vec{v}$$",
      "$$\\begin{gathered}a=b\\\\=c\\end{gathered}$$",
      "$$\\sum_{i=1}^{n}a_{i}\\neq0{,}5$$",
      "$$\\sqrt[3]{x}+\\overline{AB}\\times\\widehat{ABC}$$",
      "$$\\textit{seno}+\\mathbf{x}+\\mathrm{f}(x)=\\frac{\\partial f}{\\partial x}$$",
    ]);
    expect(avisos(lido.conferencia)).toEqual([]);
  });

  it("o do Pandoc", async () => {
    const lido = await abrir("p.odt", arquivo("odt/equacoes-do-pandoc.odt"));
    expect(ler(lido.blocos).slice(0, 5)).toEqual([
      "h1 A energia $E=mc^{2}$",
      "A massa $m_{0}$ e a energia $E=mc^{2}$, em $\\mathbb{R}^{3}$, com $f'(x)\\neq0$.[Com $\\lim_{x\\to0}\\frac{\\sin x}{x}=1$ na nota.]",
      "$$\\int_{0}^{\\infty}e^{-x^{2}}\\,dx=\\frac{\\sqrt{\\pi}}{2}$$",
      "$$\\begin{aligned}a&=b+c\\\\&=d\\end{aligned}$$",
      "$$|x|=\\begin{cases}x&\\text{se }x\\geq0\\\\-x&\\text{se }x<0\\end{cases}$$",
    ]);
    expect(avisos(lido.conferencia)).toEqual([]);
  });
});

describe("as páginas da internet", () => {
  const PAGINAS = readFileSync(`${process.cwd()}/testes/colar/formulas-da-internet.html`, "utf8");
  const pagina = (id: string) => {
    const dentro = new DOMParser().parseFromString(PAGINAS, "text/html").getElementById(id);
    if (!dentro) throw new Error(id);
    return colar(dentro.innerHTML);
  };
  const CASOS: Record<string, string[]> = {
    // A equação no meio da frase tem uma linha dela: parte o parágrafo em dois.
    "wikipedia-hoje": ["Pode-se equacionar", "$$c^{2}=a^{2}+b^{2},$$", "onde $c$ é a hipotenusa."],
    // A de antes: o MathML escondido, com a imagem do lado. Sumia calada.
    "wikipedia-antes": ["A equação $E=mc^{2}$ é famosa."],
    "wikipedia-so-a-imagem": ["A equação $E=mc^{2}$ é famosa."],
    katex: ["A massa $m_0$ dá a energia", "$$E=mc^2$$ #", "em repouso."],
    "mathjax-3": ["A massa $m_{0}$ dá a energia", "$$E=mc^{2}$$ #", "em repouso."],
    "mathjax-3-svg": ["A massa $m_{0}$ dá a energia."],
    "mathjax-2": ["Vale", "$$E=mc^{2}$$", "sempre."],
    "mathjax-2-svg": ["Vale $E=mc^2$ sempre."],
  };
  for (const [id, esperado] of Object.entries(CASOS))
    it(`${id}: cada fórmula entra uma vez só, e nada some calado`, async () => {
      const lido = await pagina(id);
      expect(ler(lido.blocos)).toEqual(esperado);
      expect(avisos(lido.conferencia)).toEqual([]);
      expect(JSON.stringify(lido.blocos)).not.toMatch(/displaystyle|textstyle/);
    });
});

describe("o que se cola de uma página", () => {
  it("o MathJax só com o desenho se avisa: nenhuma fórmula some calada", async () => {
    const svg = '<svg viewBox="0 0 9 9"><path d="M0 0"/></svg>';
    for (const [formula, detalhe] of [
      [`<mjx-container jax="SVG">${svg}</mjx-container>`],
      [`<span class="MathJax_SVG">${svg}</span>`],
      ['<mjx-container jax="CHTML"><mjx-math><mjx-mi><mjx-c class="mjx-c1D465"></mjx-c></mjx-mi></mjx-math></mjx-container>'],
      [`<mjx-container jax="SVG" aria-label="x ao quadrado">${svg}</mjx-container>`, "x ao quadrado"],
    ]) {
      const lido = await colar(`<p>Vale ${formula} aqui.</p>`);
      expect(lido.conferencia.naoVeio, formula).toEqual([{ rotulo: "Equação", ocorrencias: [{ ...(detalhe ? { detalhe } : {}), perto: expect.any(String) }] }]);
    }
  });

  it("o ano depois da equação fica no texto", async () => {
    const lido = await colar('<p>Vale <math display="block"><mi>x</mi></math> (1905) é a equação.</p>');
    expect(ler(lido.blocos)).toEqual(["Vale", "$$x$$", "(1905) é a equação."]);
  });

  it("a tabela com legenda é uma tabela, e a legenda vem", async () => {
    const linhas = "<tr><td><math><mi>x</mi></math></td><td>(1)</td></tr><tr><td><math><mi>y</mi></math></td><td>(2)</td></tr>";
    const [tabela, ...mais] = (await colar(`<table><caption>Valores medidos</caption>${linhas}</table>`)).blocos;
    expect(mais).toEqual([]);
    expect(tabela).toMatchObject({ tipo: "tabela", titulo: [{ texto: "Valores medidos" }] });
    expect(ler((await colar(`<table>${linhas}</table>`)).blocos)).toEqual(["$$x$$ #", "$$y$$ #"]);
  });
});

describe("o Markdown", () => {
  const casos = async (pares: readonly (readonly [escrito: string, ...lido: string[]])[]) => {
    for (const [escrito, ...lido] of pares) expect(ler((await markdown(escrito)).blocos), escrito).toEqual(lido);
  };

  it("o dinheiro continua sendo dinheiro", async () => {
    await casos([
      ["Custa R$ 5 e R$ 10.", "Custa R$ 5 e R$ 10."],
      ["Custa R$5 e R$10, ou US$ 5 e US$10.", "Custa R$5 e R$10, ou US$ 5 e US$10."],
      ["Custa $5 a unidade e o outro vale 10$ no mês.", "Custa $5 a unidade e o outro vale 10$ no mês."],
      ["Ou $5 e $10, ou 5$ e 10$.", "Ou $5 e $10, ou 5$ e 10$."],
      ["São \\$5 e \\$6, e $x$.", "São $5 e $6, e $x$."],
      ["De $ 5 a 6 $ por dia.", "De $ 5 a 6 $ por dia."],
      ["| R$ 5 | 6$ |\n|---|---|\n| $5 | 6$ |", "tabela R$ 5 | 6$ // $5 | 6$"],
    ]);
    // O cifrão entre parênteses, com a unidade, em dois itens ou em duas colunas (a revisão de fora da R27b).
    await casos([
      ["O custo ($) e o preço ($) de cada item.", "O custo ($) e o preço ($) de cada item."],
      ["Preço ($/kg) e custo ($/ha) da soja.", "Preço ($/kg) e custo ($/ha) da soja."],
      ["Custa $5 (em R$).", "Custa $5 (em R$)."],
      ["Pagou $20 (US$) ontem.", "Pagou $20 (US$) ontem."],
      ["De $5/mês ou 10$ no total.", "De $5/mês ou 10$ no total."],
      ["Preço: $5-10; custo: 3$", "Preço: $5-10; custo: 3$"],
      ["- maçã: $5\n- pera: 10$", "- maçã: $5 / pera: 10$"],
      ["- maçã: $5+2\n- pera: 10$", "- maçã: $5+2 / pera: 10$"],
      ["# Preço: $5+2\nou 10$", "h1 Preço: $5+2", "ou 10$"],
      ["Item | Preço ($) | Custo ($)\n---|---|---\nSoja | $5 | 10$\nMilho | $5+1 | 10$", "tabela Item | Preço ($) | Custo ($) // Soja | $5 | 10$ // Milho | $5+1 | 10$"],
    ]);
    // E a fórmula de verdade continua sendo: um intervalo, uma velocidade, um módulo, a letra R no fim.
    await casos([["Em $(0, 1]$, a $km/h$, $|x|$ e $V = 2 R$, e só.", "Em $(0, 1]$, a $km/h$, $|x|$ e $V = 2 R$, e só."]]);
    expect(JSON.stringify((await markdown("Em $(0, 1]$, a $km/h$, $|x|$ e $V = 2 R$, e só.")).blocos).split('"formula"').length - 1).toBe(4);
    // A letra R de uma fórmula não é dinheiro.
    await casos([["O raio $R$ vale 5, e o $2R$ vale 10.", "O raio $R$ vale 5, e o $2R$ vale 10."]]);
    expect((await markdown("O raio $R$ vale 5.")).blocos[0]).toMatchObject({ trechos: [{}, { formula: "R" }, {}] });
  });

  it("nada do Markdown estraga a fórmula", async () => {
    await casos([
      ["Com $x_1*y$ e $a*b$ no texto.", "Com $x_1*y$ e $a*b$ no texto."],
      ["A $x^[2]$, a $[[a]]$ e a $a %% b$ e $c %% d$.", "A $x^[2]$, a $[[a]]$ e a $a %% b$ e $c %% d$."],
      ["$$\na\n- b\n\n+ c = 3\n$$", "$$a\n- b\n+ c = 3$$"],
      ["$$\nx = 1\n$$\nnota ^abc", "$$x = 1$$", "nota"],
      ["**Eq.**$x$ e *$y$*.", "Eq.$x$ e $y$."],
      ["> Cita\n> com $x$.\n>\n> $$\n> y\n> = 1\n> $$", "> Cita com $x$. / $y\n= 1$"],
      ["| a | b |\n|---|---|\n| $\\text{a\\|b}$ | $\\vert x\\vert$ |", "tabela a | b // $\\text{a|b}$ | $\\vert x\\vert$"],
      ["# Título $x^2$\n\n- item $x$\n\nFim.[^1]\n\n[^1]: Nota $k$.", "h1 Título $x^2$", "- item $x$", "Fim.[Nota $k$.]"],
    ]);
    expect((await markdown("A $x^[2]$ e $[[a]]$.")).blocos[0]).toMatchObject({ trechos: [{}, { formula: "x^[2]" }, {}, { formula: "[[a]]" }, {}] });
  });

  it("entre crases é código, e não fórmula", async () => {
    const lido = await markdown("O código `$x$` fica.\n\n```\n$$y$$\n```\n\nE ![Gráfico de $x$](falta.png) e [link](http://a.b/$c$d$).");
    expect(JSON.stringify(lido.blocos)).not.toContain('"formula"');
    expect(ler(lido.blocos)).toEqual(["O código $x$ fica.", "`$$y$$`", "E", "e link."]);
    expect(JSON.stringify(lido.conferencia.naoVeio)).toContain("http://a.b/$c$d$");
  });

  it("`\\(…\\)` e `\\[…\\]` só valem com cara de fórmula, e a segunda sozinha no parágrafo", async () => {
    await casos([
      ["Seja \\(x\\) e \\(E=mc^2\\), \\(ver a nota\\).", "Seja $x$ e $E=mc^2$, (ver a nota)."],
      ["Antes.\n\n\\[ \\int_0^1 x\\,dx \\]\n\nDepois.", "Antes.", "$$\\int_0^1 x\\,dx$$", "Depois."],
      ["A taxa \\[x = 1\\] do autor.", "A taxa [x = 1] do autor."],
      ["\\[nota do autor\\]", "[nota do autor]"],
    ]);
  });

  it("o número: o do `\\tag` e o escrito do lado saem, e a equação entra numerada", async () => {
    await casos([
      ["$$E=mc^2 \\tag{3}$$", "$$E=mc^2$$ #"],
      ["$$E=mc^2$$ (3)", "$$E=mc^2$$ #"],
      ["$$E=mc^2$$", "$$E=mc^2$$"],
      ["$$x=1$$ (2019) mostrou que sim.", "$$x=1$$", "(2019) mostrou que sim."],
      ["$$x=1$$ (5) mostrou que sim.", "$$x=1$$", "(5) mostrou que sim."],
      ["$n$ (2019)", "$n$ (2019)"],
      ["$$\\begin{align*}a&=b\\tag{8a}\\\\c&=d\\tag{8b}\\end{align*}$$", "$$\\begin{aligned}\na&=b \\\\\nc&=d\n\\end{aligned}$$ #letras"],
    ]);
  });

  it("a equação com palavras também é equação, e a frase entre dois cifrões, não", async () => {
    await casos([
      ["$$Lucro total = Receita total - Custo total$$", "$$Lucro total = Receita total - Custo total$$"],
      ["$$\\frac{lucro bruto}{receita total}$$", "$$\\frac{lucro bruto}{receita total}$$"],
      ["$$\\mathrm{Custo total} = 5$$", "$$\\mathrm{Custo total} = 5$$"],
      ["$$F = m a \\qquad para todo m$$", "$$F = m a \\qquad para todo m$$"],
      ["Um é $$ muito caro e o outro $$ também.", "Um é $$ muito caro e o outro $$ também."],
    ]);
    expect((await markdown("$$Lucro total = Receita total - Custo total$$")).blocos[0].tipo).toBe("equacao");
  });

  it("um texto com muitos `\\(` soltos se lê depressa", async () => {
    const antes = performance.now();
    await markdown("\\(a ".repeat(40_000));
    expect(performance.now() - antes).toBeLessThan(5_000);
  });

  it("o aviso das citações sem o .bib mostra a fórmula como estava escrita", async () => {
    const lido = await markdown("Texto [@silva2020, eq. $x^2$].");
    expect(lido.conferencia.simples.find((l) => /\.bib/.test(l.rotulo))?.ocorrencias[0].detalhe).toContain("[@silva2020, eq. $x^2$]");
  });

  it("a que o editor não entende não some: a conferência mostra o código", async () => {
    const lido = await markdown("Uma $\\naoexiste{x}^2$ aqui.");
    expect(ler(lido.blocos)).toEqual(["Uma aqui."]);
    expect(lido.conferencia.naoVeio).toEqual([{ rotulo: "Equação", ocorrencias: [{ detalhe: "\\naoexiste{x}^2", perto: "Uma" }] }]);
  });
});
