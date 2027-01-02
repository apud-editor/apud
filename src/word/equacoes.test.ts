// As equações no Word (R27b), conferidas no XML do .docx: na frase, em linha própria, o número e a referência, as contas em
// linhas, e o que fica em volta delas.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { enunciado } from "../../scripts/prova-de-teoremas";
import { normaDaProvaDeFisica, provaDeFisicaNoWord, trabalhoDeFisica } from "../../scripts/prova-de-fisica";
import type { Bloco, Documento, Equacao, Trecho } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import { avisosDoFormato } from "../exportar/formatos";
import { numerarEquacoes } from "../modelos/equacoes";
import { documentoParaWordComLista } from "./com-lista";
import { sequenciaDasEquacoes } from "./equacoes";

const f = (formula: string): Trecho => ({ formula });
const t = (...trechos: (string | Trecho)[]): Trecho[] => trechos.map((x) => (typeof x === "string" ? { texto: x } : x));
const p = (...trechos: (string | Trecho)[]): Bloco => ({ tipo: "paragrafo", trechos: t(...trechos) });
const eq = (formula: string, mais: Partial<Equacao> = {}): Bloco => ({ tipo: "equacao", formula, ...mais });
const ref = (alvo: string, soNumero?: true): Trecho => ({ referenciaCruzada: { alvo, ...(soNumero ? { soNumero } : {}) } });

function trabalho(blocos: Bloco[], ajustes: Record<string, string> = {}, mais: Partial<Documento> = {}) {
  const norma = carregarNorma("abnt.txt", ajustes);
  return { norma, doc: { ...comoNaNorma(documentoDeProva().documento, norma.modelo), blocos, ...mais } as Documento };
}
async function montar(blocos: Bloco[], ajustes: Record<string, string> = {}, mais: Partial<Documento> = {}) {
  const { norma, doc } = trabalho(blocos, ajustes, mais);
  const arquivos = unzipSync(await documentoParaWordComLista(doc, norma.modelo, { csl: norma.csl }));
  const ler = (nome: string) => (arquivos[nome] ? strFromU8(arquivos[nome]) : "");
  const documento = ler("word/document.xml");
  // Nenhuma caixa provisória sobra no arquivo.
  for (const xml of [documento, ler("word/footnotes.xml")]) expect(xml).not.toMatch(/apud-equacao|[\u{F0000}-\u{FFFFD}]/u);
  return { documento, notas: ler("word/footnotes.xml") };
}

const PARAGRAFO = /<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g;
const paragrafos = (xml: string) => [...xml.matchAll(PARAGRAFO)].map((m) => m[0]);
const tabelas = (xml: string) => [...xml.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)].map((m) => m[0]);
const linhas = (xml: string) => [...xml.matchAll(/<w:tr>[\s\S]*?<\/w:tr>|<w:tr [\s\S]*?<\/w:tr>/g)].map((m) => m[0]);
const celulas = (xml: string) => [...xml.matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map((m) => m[0]);
const quantas = (xml: string) => xml.split("<m:oMath>").length - 1;
/** O que se lê, com "∑" no lugar de cada equação. */
const texto = (xml: string) => [...xml.replace(/<m:oMath>[\s\S]*?<\/m:oMath>/g, "<w:t>∑</w:t>").matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
const larguras = (tabela: string) => [...tabela.matchAll(/<w:gridCol w:w="(\d+)"/g)].map((m) => Number(m[1]));
/** O texto do trabalho: do primeiro bloco em diante (a Abertura não tem equação). */
const campos = (xml: string) => [...xml.matchAll(/<w:fldSimple w:instr="([^"]*)"/g)].map((m) => m[1]);

describe("na frase", () => {
  it("sai como a equação do Word em todo lugar que aceita fórmula no PDF", async () => {
    const { documento, notas } = await montar([
      { tipo: "titulo", nivel: 1, trechos: t("O valor de ", f("k")) },
      p("Vale ", f("x^2"), ".", { nota: { trechos: t("Com ", f("y"), ".") as never } }),
      { tipo: "lista", ordenada: false, itens: [{ trechos: t("item ", f("z")) }] } as unknown as Bloco,
      { tipo: "tabela", titulo: t("Os ", f("a")), fonte: t("de ", f("b")), nota: t("com ", f("c")), cabecalho: 1, linhas: [[t("n"), t(f("d"))], [t(f("e")), t("2")]] } as unknown as Bloco,
      { tipo: "apendice", trechos: t("A integral ", f("I")) },
    ]);
    for (const [xml, letras] of [
      [documento, ["k", "x", "z", "a", "b", "c", "d", "e", "I"]],
      [notas, ["y"]],
    ] as const)
      for (const l of letras) expect(xml, l).toMatch(new RegExp(`<m:oMath>(?:(?!</m:oMath>)[\\s\\S])*<m:t xml:space="preserve">${l}</m:t>`));
    expect(documento).not.toContain("<m:oMathPara>");
    expect(paragrafos(documento).find((x) => texto(x).startsWith("Vale"))).toBeDefined();
  });

  it("sozinha no parágrafo ou na célula, fica na linha; e duas encostadas continuam duas", async () => {
    const { documento } = await montar([p("a"), p(f("x")), p(f("y"), f("z"), " fim")]);
    // O Word põe no centro a equação que está sozinha no parágrafo: um espaço de largura zero depois dela impede.
    const [so, duas] = paragrafos(documento).filter((x) => x.includes("<m:oMath>"));
    expect(texto(so)).toBe("∑\u200b");
    expect(texto(duas)).toBe("∑\u200b∑ fim");
  });

  it("leva o tamanho de letra do lugar onde está, e no sumário, o do sumário", async () => {
    const { documento } = await montar([{ tipo: "titulo", nivel: 1, trechos: t("Um ", f("w")) }, { ...p("a ", f("x")), excecoes: { tamanho: "20 pt" } } as Bloco, p("b ", f("y"))]);
    const [grande, comum] = ["x", "y"].map((l) => paragrafos(documento).find((x) => x.includes(`<m:t xml:space="preserve">${l}</m:t>`))!);
    expect(/<m:oMath>[\s\S]*<\/m:oMath>/.exec(grande)![0]).toContain('<w:sz w:val="40"/>');
    expect(/<m:oMath>[\s\S]*<\/m:oMath>/.exec(comum)![0]).not.toContain("<w:sz ");
    for (const x of paragrafos(documento).filter((x) => x.includes("PAGEREF") && x.includes("<m:oMath>"))) expect(/<m:oMath>[\s\S]*<\/m:oMath>/.exec(x)![0]).not.toContain("<w:sz ");
  });

  it("no texto alternativo da figura e onde só cabe texto, vai o que se lê, e não o código", async () => {
    const { imagens, blocos } = trabalhoDeFisica(normaDaProvaDeFisica());
    const figura = structuredClone(blocos.find((b) => b.tipo === "figura")!) as Extract<Bloco, { tipo: "figura" }>;
    delete (figura as { textoAlternativo?: string }).textoAlternativo;
    const { documento } = await montar([figura], {}, { imagens: imagens.map((im) => ({ ...im, formato: "png" as const, dados: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" })) });
    expect([...documento.matchAll(/descr="([^"]*)"/g)].map((m) => m[1]).join(" ")).toContain("U/ℏω");
    expect(documento).not.toContain("\\hbar");
  });

  it("a que não se entende continua saindo como o código, e a janela Exportar diz qual; o aviso geral saiu", async () => {
    const blocos = [p("Vale ", f("\\foo{x}"), " e ", f("y"), "."), eq("\\bar x + \\foo")];
    const { documento } = await montar(blocos);
    expect(texto(documento)).toContain("Vale \\foo{x} e ∑.");
    const { norma, doc } = trabalho(blocos);
    const avisos = avisosDoFormato("docx", doc, norma.modelo);
    expect(avisos.filter((a) => a.includes("equações"))).toEqual([]);
    expect(avisos.find((a) => a.includes("\\foo"))).toMatch(/^Não entendi 2 fórmulas/);
  });

  it("a janela Exportar diz qual equação sai diferente no Word; e de uma comum, nada", () => {
    const avisos = (formula: string) => {
      const { norma, doc } = trabalho([p("a"), eq(formula)]);
      return avisosDoFormato("docx", doc, norma.modelo).filter((a) => a.includes("equaç"));
    };
    expect(avisos("\\left|x\\right| \\leqslant \\frac12")).toEqual([]);
    const [aviso, ...outros] = avisos("\\begin{array}{cc} a & b \\\\ \\hline c & d \\end{array}");
    expect(aviso).toMatch(/^No Word, a equação “.*”, no começo do texto, sai sem a linha horizontal da matriz/);
    expect(outros).toEqual([]);
  });
});

describe("em linha própria", () => {
  it("sem número, é o parágrafo de equação do Word, sem tabela", async () => {
    const { documento } = await montar([p("a"), eq("x", { numeracao: "nenhuma" }), p("b")]);
    expect(tabelas(documento)).toEqual([]);
    expect(documento).toContain('<m:oMathPara><m:oMathParaPr><m:jc m:val="center"/></m:oMathParaPr><m:oMath>');
  });

  it("com número, uma tabela sem fios de três células: as pontas iguais, a equação no centro e o número à direita", async () => {
    const { documento } = await montar([p("a"), eq("x"), p("b")]);
    const [tabela, ...outras] = tabelas(documento);
    expect(outras).toEqual([]);
    const [vazia, daEquacao, numero] = celulas(tabela);
    expect([texto(vazia), texto(daEquacao), texto(numero)]).toEqual(["", "∑", "(1)"]);
    const [e, , d] = larguras(tabela);
    expect(e).toBe(d);
    expect(larguras(tabela).reduce((s, l) => s + l, 0)).toBeCloseTo(9071, -1);
    expect(daEquacao).toContain('<m:jc m:val="center"/>');
    expect(numero).toContain('<w:jc w:val="right"/>');
    expect(tabela).not.toMatch(/w:val="single"/);
  });

  it("o lado do número, a forma dele e o alinhamento seguem o modelo", async () => {
    const esquerda = tabelas((await montar([eq("x")], { "Equações › lado do número": "esquerdo" })).documento)[0];
    expect(celulas(esquerda).map(texto)).toEqual(["(1)", "∑", ""]);
    const { doc } = trabalho([eq("x")]);
    const { modelo } = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Colchetes", [["equacoes", "forma do número", "[1]"]]));
    const colchetes = strFromU8(unzipSync(await documentoParaWordComLista(doc, modelo, { csl: carregarNorma("abnt.txt").csl }))["word/document.xml"]);
    expect(celulas(tabelas(colchetes)[0]).map(texto)).toEqual(["", "∑", "[1]"]);
    const naMargem = tabelas((await montar([eq("x")], { "Equações › alinhamento da equação": "à esquerda" })).documento)[0];
    expect(celulas(naMargem).map(texto)).toEqual(["∑", "(1)"]);
    expect(naMargem).toContain('<m:jc m:val="left"/>');
  });

  it("o marcador fica em volta só do número, e a referência aponta para ele", async () => {
    const { documento } = await montar([p("Pela ", ref("e"), " e por ", ref("e", true), "."), eq("x"), eq("y", { id: "e" })]);
    expect(tabelas(documento)[1]).toMatch(
      /<w:t[^>]*>\(<\/w:t><\/w:r><w:bookmarkStart w:name="_apud_equacao_2" w:id="(\d+)"\/><w:fldSimple w:instr="SEQ Equação \\\* ARABIC"><w:r><w:t[^>]*>2<\/w:t><\/w:r><\/w:fldSimple><w:bookmarkEnd w:id="\1"\/><w:r><w:t[^>]*>\)<\/w:t>/,
    );
    const frase = paragrafos(documento).find((x) => texto(x).startsWith("Pela"))!;
    expect(texto(frase)).toMatch(/^Pela equação 2 e por 2\.$/);
    expect(frase.split("REF _apud_equacao_2 \\h").length - 1).toBe(2);
  });

  it("os parênteses da referência ficam fora do campo", async () => {
    const { documento } = await montar([p("Pela ", ref("e"), "."), eq("y", { id: "e" })], { "Equações › na referência": "equação (3)" });
    const frase = paragrafos(documento).find((x) => texto(x).startsWith("Pela"))!;
    expect(texto(frase)).toBe("Pela equação (1).");
    expect(frase).toMatch(/>equação \(<\/w:t>/);
  });

  it("por capítulo, o capítulo num campo do título; no apêndice, a letra escrita", async () => {
    const { documento } = await montar(
      [{ tipo: "titulo", nivel: 1, trechos: t("Um") }, eq("x"), { tipo: "titulo", nivel: 1, trechos: t("Dois") }, eq("y"), eq("z"), { tipo: "apendice", trechos: t("Mais") }, eq("w")],
      { "Equações › numeração": "por capítulo" },
    );
    expect(tabelas(documento).map((x) => texto(celulas(x)[2]))).toEqual(["(1.1)", "(2.1)", "(2.2)", "(A.1)"]);
    expect(tabelas(documento).map(campos)).toEqual([
      ["STYLEREF 1 \\s", "SEQ Equação \\* ARABIC \\s 1"],
      ["STYLEREF 1 \\s", "SEQ Equação \\* ARABIC \\s 1"],
      ["STYLEREF 1 \\s", "SEQ Equação \\* ARABIC \\s 1"],
      ["SEQ Equação \\* ARABIC \\r 1"],
    ]);
  });

  it("a contagem não se mistura com a de figuras chamadas “Equação”", () => {
    expect(sequenciaDasEquacoes(["Figura"])).toBe("Equação");
    expect(sequenciaDasEquacoes(["Figura", "Equação"])).toBe("Equação_do_texto");
  });

  it("duas seguidas não viram uma tabela só, e a última do texto não fecha o documento", async () => {
    const { documento } = await montar([eq("x"), eq("y"), eq("z")]);
    expect(tabelas(documento)).toHaveLength(3);
    expect(documento).not.toMatch(/<\/w:tbl><w:tbl>/);
    expect(documento).not.toMatch(/<\/w:tbl>(<w:p><w:pPr>)?<w:sectPr/);
  });

  it("o parágrafo que continua a frase depois da equação fica sem recuo", async () => {
    const { documento } = await montar([p("Se"), eq("x"), p("então vale."), eq("y"), p("Depois.")]);
    const recuo = (comeco: string) => paragrafos(documento).find((x) => texto(x).startsWith(comeco))!.includes('w:firstLine="0"');
    expect([recuo("então"), recuo("Depois")]).toEqual([true, false]);
  });

  it("na página deitada e nas duas colunas, a tabela tem a largura da coluna", async () => {
    const soma = (x: string) => larguras(tabelas(x)[0]).reduce((s, l) => s + l, 0);
    const deitada = await montar([p("a"), { ...eq("x"), deitada: true } as Bloco]);
    expect(soma(deitada.documento)).toBeGreaterThan(13000);
    const duas = await montar([p("a"), eq("x")], { "Página › colunas": "duas" });
    expect(soma(duas.documento)).toBeLessThan(5000);
  });

  it("larga demais para as pontas iguais, perde a célula vazia e fica com o espaço dela", async () => {
    const longa = Array.from({ length: 14 }, (_, i) => `a_{${i}}`).join("+");
    const [tabela] = tabelas((await montar([eq(longa)])).documento);
    expect(celulas(tabela).map(texto)).toEqual(["∑", "(1)"]);
  });
});

describe("a que não cabe ao lado do número (revisão no Word, 31/12/2026)", () => {
  const soma = (n: number) => Array.from({ length: n }, (_, i) => `a_{${i}}`).join("+");
  const LARGA = `x &= ${soma(14)} \\\\ &= b`;
  const letras = (xml: string) => [...new Set([...xml.matchAll(/<m:r>(?:(?!<\/m:r>)[\s\S])*?<w:sz w:val="(\d+)"/g)].map((m) => Number(m[1])))];

  it("o número desce para baixo dela, na margem dele, e ela fica com a largura toda", async () => {
    const [tabela, ...outras] = tabelas((await montar([eq(LARGA)])).documento);
    expect(outras).toEqual([]);
    expect(larguras(tabela)).toEqual([9071]);
    const [daEquacao, doNumero] = paragrafos(tabela);
    expect([texto(daEquacao), texto(doNumero)]).toEqual(["∑", "(1)"]);
    expect(doNumero).toContain('<w:jc w:val="right"/>');
    const esquerda = tabelas((await montar([eq(LARGA)], { "Equações › lado do número": "esquerdo" })).documento)[0];
    expect(paragrafos(esquerda)[1]).toContain('<w:jc w:val="left"/>');
  });

  it("a que nem sozinha cabe sai com a letra menor, com número ou sem", async () => {
    const enorme = `x &= ${soma(24)} \\\\ &= b`;
    for (const mais of [{}, { numeracao: "nenhuma" as const }]) {
      const { documento } = await montar([p("a"), eq(enorme, mais)]);
      const [letra, ...outras] = letras(documento);
      expect(outras).toEqual([]);
      expect(letra).toBeLessThan(24);
      expect(letra).toBeGreaterThan(8);
    }
  });

  it("a de uma linha só o Word quebra sozinho: a letra só diminui por um pedaço que ele não quebra", async () => {
    expect(letras((await montar([p("a"), eq(soma(80))])).documento)).toEqual([]);
    for (const inteira of [`\\left(${soma(80)}\\right)`, `\\bigl(${soma(80)}\\bigr)`, `\\log(${soma(80)})`, `\\sum_i(${soma(80)})`]) expect(letras((await montar([p("a"), eq(inteira)])).documento), inteira.slice(0, 8)).toHaveLength(1);
  });

  it("com um número em cada linha, todos descem", async () => {
    const ls = linhas(tabelas((await montar([eq(LARGA, { numeracao: "linhas" })])).documento)[0]);
    expect(ls.map((l) => celulas(l).map(texto))).toEqual([["∑", "∑"], ["(1)"], ["", "∑"], ["(2)"]]);
    // O número vai de margem a margem, e nunca se separa da linha dele.
    expect(ls[1]).toContain('<w:gridSpan w:val="2"/>');
    expect(ls.map((l) => l.includes("<w:keepNext/>"))).toEqual([true, true, true, false]);
  });

  it("com o número à esquerda, o sinal do fim da demonstração continua na margem direita", async () => {
    for (const numeracao of ["linhas", undefined] as const) {
      const { documento } = await montar([...enunciado("demonstracao", {}, p("Temos:"), eq(LARGA, numeracao ? { numeracao } : {}))], { "Equações › lado do número": "esquerdo" });
      const ultima = linhas(tabelas(documento)[0]).at(-1)!;
      expect(celulas(ultima).map(texto)).toEqual([numeracao ? "(2)□" : "(1)□"]);
      expect(ultima).toContain('<w:tab w:val="right" w:pos="9071"/>');
    }
  });

  it("no trabalho de Física, só a equação larga muda", async () => {
    const documento = strFromU8(unzipSync(await provaDeFisicaNoWord())["word/document.xml"]);
    const comUmaCelula = tabelas(documento).filter((x) => x.includes("_apud_equacao_") && larguras(x).length === 1);
    expect(comUmaCelula.map((x) => texto(paragrafos(x)[1]))).toEqual(["(2.4)"]);
  });
});

describe("a conta em linhas", () => {
  const CONTA = "a &= b + c \\\\ &= d";

  it("com um número só, é uma equação só, com as linhas alinhadas dentro dela", async () => {
    const [tabela] = tabelas((await montar([eq(CONTA)])).documento);
    expect(quantas(tabela)).toBe(1);
    expect(tabela).toContain("<m:eqArr>");
    expect(texto(celulas(tabela)[2])).toBe("(1)");
  });

  it("com um número em cada linha, uma linha da tabela por linha: antes do = à direita, o resto à esquerda, sem margem", async () => {
    const { documento } = await montar([p(ref("l"), "."), eq(CONTA + " \\\\ &= e", { numeracao: "linhas", linhas: [{}, { semNumero: true }, { id: "l" }] })]);
    const ls = linhas(tabelas(documento)[0]);
    expect(ls.map((l) => celulas(l).map(texto))).toEqual([
      ["", "∑", "∑", "(1)"],
      ["", "", "∑", ""],
      ["", "", "∑", "(2)"],
    ]);
    const [, antes, depois] = celulas(ls[0]);
    expect(antes).toContain('<m:jc m:val="right"/>');
    expect(depois).toContain('<m:jc m:val="left"/>');
    expect(ls[0]).not.toMatch(/<w:tcMar>(?:(?!<\/w:tcMar>)[\s\S])*w:w="[1-9]/);
    expect(ls[2]).toContain('w:name="_apud_equacao_1_3"');
    expect(documento).toContain("REF _apud_equacao_1_3 \\h");
  });

  it("com letras, a primeira linha conta, as outras repetem, e a letra é texto", async () => {
    const { documento } = await montar([p(ref("l"), "."), eq("x"), eq(CONTA, { numeracao: "letras", linhas: [{}, { id: "l" }] })]);
    const tabela = tabelas(documento)[1];
    expect(linhas(tabela).map((l) => texto(celulas(l).at(-1)!))).toEqual(["(2a)", "(2b)"]);
    expect(campos(tabela)).toEqual(["SEQ Equação \\* ARABIC", "SEQ Equação \\* ARABIC \\c"]);
    expect(tabela.split("w:bookmarkStart").length - 1).toBe(1);
    expect(texto(paragrafos(documento).find((x) => x.includes("REF _apud_equacao_2 "))!)).toBe("equação 2b.");
  });

  it("mais de um ponto de alinhamento: uma célula para cada pedaço; e a sem alinhamento fica no centro", async () => {
    const [duas] = tabelas((await montar([eq("a &= b & c &= d \\\\ e &= f & g &= h", { numeracao: "linhas" })])).documento);
    expect(linhas(duas).map((l) => celulas(l).map(texto))).toEqual([
      ["", "∑", "∑", "∑", "∑", "(1)"],
      ["", "∑", "∑", "∑", "∑", "(2)"],
    ]);
    const [centro] = tabelas((await montar([eq("\\begin{gather} a \\\\ b + c \\end{gather}", { numeracao: "linhas" })])).documento);
    expect(linhas(centro).map((l) => celulas(l).map(texto))).toEqual([
      ["", "∑", "(1)"],
      ["", "∑", "(2)"],
    ]);
    expect(centro).toContain('<m:jc m:val="center"/>');
  });

  it("até quatro linhas, uma equação só; de cinco em diante, ela se divide entre as páginas, e o número fica na última linha", async () => {
    const conta = (n: number) => Array.from({ length: n }, (_, i) => `${i ? "" : "x"} &= ${i}`).join(" \\\\ ");
    expect(linhas(tabelas((await montar([eq(conta(4))])).documento)[0])).toHaveLength(1);
    const ls = linhas(tabelas((await montar([eq(conta(5))])).documento)[0]);
    expect(ls.map((l) => texto(celulas(l).at(-1)!))).toEqual(["", "", "", "", "(1)"]);
    // Duas linhas ficam juntas de cada lado.
    expect(ls.map((l) => l.includes("<w:keepNext/>"))).toEqual([true, false, false, true, false]);
  });

  it("mais alta que a página, uma linha da tabela por linha, para poder se dividir, e o número na última", async () => {
    const alta = Array.from({ length: 30 }, (_, i) => `${i ? "" : "x"} &= \\frac{${i}}{2}`).join(" \\\\ ");
    const ls = linhas(tabelas((await montar([eq(alta)])).documento)[0]);
    expect(ls).toHaveLength(30);
    expect(ls.map((l) => texto(celulas(l).at(-1)!)).filter(Boolean)).toEqual(["(1)"]);
    expect(texto(celulas(ls[29]).at(-1)!)).toBe("(1)");
  });
});

it("o trabalho de Física: os mesmos números do PDF, e toda referência com o marcador dela", async () => {
  const documento = strFromU8(unzipSync(await provaDeFisicaNoWord())["word/document.xml"]);
  // O sumário copia a equação do título.
  const noSumario = paragrafos(documento).filter((x) => x.includes("PAGEREF") && x.includes("<m:oMath>"));
  expect(noSumario.map(texto).filter((x) => /^(1\.1|2\.1|APÊNDICE A)/.test(x))).toEqual([expect.stringMatching(/A energia e a taxa ∑/), expect.stringMatching(/Os operadores ∑ e ∑/), expect.stringMatching(/A integral ∑/)]);
  const norma = normaDaProvaDeFisica();
  const esperados = numerarEquacoes(textoDe(trabalhoDeFisica(norma)), norma.modelo).flatMap((n) => (n.linhas ? n.linhas.map((l) => l.numero) : [n.numero])).filter((x) => x !== undefined);
  const escritos = tabelas(documento).filter((x) => x.includes("_apud_equacao_")).flatMap((x) => linhas(x).map((l) => texto(celulas(l).at(-1)!)).filter((x) => x && x !== "∑"));
  expect(escritos).toEqual(esperados.map((x) => `(${x})`));
  const apontados = [...documento.matchAll(/REF (_apud_equacao_\w+)/g)].map((m) => m[1]);
  expect(apontados.length).toBeGreaterThan(5);
  for (const alvo of apontados) expect(documento).toContain(`w:name="${alvo}"`);
});

describe("as opções da R27o-3", () => {
  const LATEX = { "Equações › espaço em volta": "como no LaTeX" };
  const espacos = (xml: string) => [...xml.matchAll(/<w:spacing [^>]*w:after="(\d+)"[^>]*w:before="(\d+)"[^>]*\/>|<w:spacing [^>]*w:before="(\d+)"[^>]*w:after="(\d+)"[^>]*\/>/g)].map((m) => [Number(m[2] ?? m[3]), Number(m[1] ?? m[4])]);
  const daEquacao = async (antes: string, equacao: Bloco, regras: Record<string, string>) => espacos(tabelas((await montar([p(antes), equacao, p("Depois.")], regras)).documento)[0]);
  const COMPRIDA = "Uma linha de texto que passa bem do meio da folha de papel.";

  it("o espaço como no LaTeX: uma linha antes e depois, e quase nada com a linha de cima curta", async () => {
    const [[antes, depois]] = await daEquacao(COMPRIDA, eq("a=b"), LATEX);
    const [[antesDoApud, depoisDoApud]] = await daEquacao(COMPRIDA, eq("a=b"), {});
    expect([antes, antesDoApud]).toEqual([240, 144]);
    expect(depois - depoisDoApud).toBe(96);
    const [[curta, depoisDaCurta]] = await daEquacao("Curta:", eq("a=b"), LATEX);
    expect(curta).toBe(0);
    expect(depois - depoisDaCurta).toBe(110);
    // Com um número em cada linha, sempre o espaço inteiro.
    expect((await daEquacao("Curta:", eq("a&=b\\\\&=c", { numeracao: "linhas" }), LATEX))[0][0]).toBe(240);
  });

  it("“Fig. 2” e “Eq. (1)”: a palavra antes, em texto, e o campo só no número; no começo da frase, por inteiro", async () => {
    const figura = { tipo: "tabela", id: "tab-1", titulo: t("Uma"), fonte: t("Eu"), cabecalho: 0, linhas: [[t("a")]] } as unknown as Bloco;
    const { documento } = await montar([p("Ver ", ref("tab-1"), " e ", ref("eq-1"), ". ", ref("tab-1"), " mostra."), p(ref("eq-1"), " também."), figura, eq("a=b", { id: "eq-1" })], {
      "Ilustrações › Tabela › na referência": "Tab. 1",
      "Equações › na referência": "Eq. (3)",
    });
    const ps = paragrafos(documento).map(texto);
    expect(ps).toContain("Ver Tab. 1 e Eq. (1). Tabela 1 mostra.");
    expect(ps).toContain("Equação (1) também.");
    const marcadores = [...documento.matchAll(/w:name="([^"]+)"/g)].map((m) => m[1]);
    for (const [, alvo] of documento.matchAll(/REF (\S+) /g)) expect(marcadores).toContain(alvo);
  });
});
