// As equações nas saídas em texto (R27a-1): o Markdown, o Word até a R27b, e os avisos.

import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import type { Bloco, Documento, Equacao, Trecho, TrechoDeFormula } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { avisoDasFormulas, avisoDasFormulasDoTexto, avisoDasLargas, temFormula } from "./avisos";

const abnt = carregarNorma("abnt.txt");
const f = (formula: string): TrechoDeFormula => ({ formula });
const p = (...trechos: (string | Trecho)[]): Bloco => ({ tipo: "paragrafo", trechos: trechos.map((t) => (typeof t === "string" ? { texto: t } : t)) });
const eq = (formula: string, mais: Partial<Equacao> = {}): Bloco => ({ tipo: "equacao", formula, ...mais });
const doc = (blocos: Bloco[]): Documento => ({ ...comoNaNorma(documentoDeProva().documento, abnt.modelo), blocos });
const md = (...blocos: Bloco[]) => documentoParaMarkdownComLista(doc(blocos), abnt.modelo, { csl: abnt.csl }).texto.replace(/^---\n[\s\S]*?\n---\n\n/, "");

describe("o Markdown", () => {
  it("a fórmula na frase entre cifrões, e a equação em linha própria com o número em \\tag", () => {
    const texto = md(p("Vale ", f("E = mc^2"), "."), eq("a = b"), eq("c", { numeracao: "nenhuma" }));
    expect(texto).toContain("Vale $E = mc^2$.");
    expect(texto).toContain("$$\na = b \\tag{1}\n$$");
    expect(texto).toContain("$$\nc\n$$");
  });

  it("a conta em linhas: um número só, um por linha e a linha sem o dela", () => {
    expect(md(eq("a &= b \\\\ &= c"))).toContain("$$\n\\begin{aligned}\na &= b \\\\\n&= c\n\\end{aligned} \\tag{1}\n$$");
    expect(md(eq("a &= b \\\\ &= c \\\\ &= d", { numeracao: "linhas", linhas: [{}, { semNumero: true }] }))).toContain("\\begin{align*}\na &= b \\tag{1} \\\\\n&= c \\\\\n&= d \\tag{2}\n\\end{align*}");
  });

  it("uma linha só dentro de equation não leva o ambiente, que não vale dentro dos cifrões", () => {
    for (const ambiente of ["equation", "equation*", "gather"]) expect(md(eq(`\\begin{${ambiente}} a = b \\label{x} \\end{${ambiente}}`))).toContain("$$\na = b \\tag{1}\n$$");
    expect(md(eq("a = b \\tag{7}"))).toContain("$$\na = b \\tag{1}\n$$");
  });

  it("na célula, a barra em pé não separa as colunas, nem deixa espaço antes do cifrão", () => {
    const celula = (x: string) => md({ tipo: "tabela", titulo: [{ texto: "T" }], fonte: [], cabecalho: 0, linhas: [[[f(x)], [{ texto: "fim" }]]] } as Bloco).split("\n").find((l) => l.includes("fim"))!;
    expect(celula("|x|")).toContain("$\\vert x\\vert$");
    expect(celula("\\|v\\|")).toContain("$\\Vert v\\Vert$");
    expect(celula("\\text{a|b} = |c|")).toContain("$\\text{a\\|b} = \\vert c\\vert$");
    expect(celula("\\begin{array}{c|c} 1 & 2 \\end{array}")).toContain("{c\\|c}");
    expect(celula("a$|b")).toContain("`a$\\|b`");
  });

  it("duas fórmulas encostadas, ou uma encostada num algarismo, continuam duas", () => {
    expect(md(p(f("x"), f("y"), "2 e ", f("z"), " 3"))).toContain("$x$<!-- -->$y$<!-- -->2 e $z$ 3");
  });
});

describe("os avisos", () => {
  it("uma fórmula que não se entende diz o motivo e o lugar; várias, as três primeiras", () => {
    const ruim = [{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Método" }] } as Bloco, p("a ", f("\\foo{x}"))];
    expect(avisoDasFormulasDoTexto(ruim)).toBe("Não entendi a fórmula “\\foo{x}”, na seção “Método” (comando desconhecido: \\foo). Ela sai como o código, do jeito que foi escrita.");
    const cinco = avisoDasFormulasDoTexto(["a", "b", "c", "d", "e"].map((x) => eq(`\\foo${x}{`)))!;
    expect(cinco).toMatch(/^Não entendi 5 fórmulas.*; e mais 2\.$/);
    expect(cinco).toContain("no começo do texto");
    expect(avisoDasFormulasDoTexto([p("a ", f("x")), eq("")])).toBeNull();
  });

  it("alcança a nota de rodapé e o resumo", () => {
    const nota = doc([p("a", { nota: { trechos: [f("\\foo")] } })]);
    expect(avisoDasFormulas(nota)).toContain("\\foo");
    expect(temFormula(nota)).toBe(true);
    expect(temFormula(doc([p("a")]))).toBe(false);
  });

  it("a equação larga demais é dita pelo que se lê dela", () => {
    const d = doc([p("a"), eq("E = mc^2"), eq("a = b")]);
    expect(avisoDasLargas(d, [])).toBeNull();
    expect(avisoDasLargas(d, [1])).toContain("“E = mc²”");
    expect(avisoDasLargas(d, [1, 2, 2])).toMatch(/^2 equações/);
  });
});
