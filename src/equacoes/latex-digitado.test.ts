// Quem escreve em LaTeX não para (R27a-2): cada fórmula digitada letra por letra, com a busca que o `\` abre no meio, fica igual.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mesmaFormula } from "./ida-e-volta";
import { CURSOR, LatexDigitado } from "./latex-digitado";
import { comandoCompleto } from "./procurar";

/** Digita o código, como a tela faz. Devolve o que ficou e, entre colchetes, o que cada tecla mostrou de errado. */
function digitar(codigo: string, d = new LatexDigitado()) {
  let busca = null as string | null;
  const recusadas: string[] = [];
  const tecla = (c: string) => {
    if (c === "\\") busca = "\\";
    else if (!d.tecla(c)) recusadas.push(c);
  };
  for (const c of codigo) {
    if (busca === null) {
      tecla(c);
      continue;
    }
    busca += c;
    const o = comandoCompleto(busca);
    if (!o) continue;
    busca = null;
    if (o.faz === "comando") d.comando(o.comando);
    else if (o.faz === "abrir") d.abrir(o.abre, o.fecha);
    else if (o.faz === "fechar") d.fechar(o.texto) || recusadas.push(o.texto);
    else if (o.faz === "linhaNova") d.linha() || recusadas.push("\\\\");
    else recusadas.push(o.faz);
    if ("depois" in o) for (const x of o.depois) tecla(x);
  }
  if (busca) recusadas.push(`na busca: ${busca}`);
  return { ficou: d.codigo(), recusadas, d };
}

const DE_PROVA = readFileSync(join(import.meta.dirname, "exemplos/formulas-de-prova.txt"), "utf8").trim().split("\n");
const OUTRAS = String.raw`\mathbb{R}+1
\vec{AB}+\overline{CD}
\underbrace{a+b}_{n}+1
\sum\limits_{i=1}^{n}x
\alpha\beta\gamma
\nabla\cdot a
\sqrt[3]{x}+[1]
A_je^{ij}
x^\infty f(t)
\left.\frac{a}{b}\right|_{0}^{1}
\left\langle\psi\right\rangle x
\text{se } x>0 \text{ e 50\% de } y
\begin{array}{c|c}a&b\\c&d\end{array}
\begin{cases}x&\text{se }y\\z\end{cases}+1
\sum_{\substack{i<n\\j<m}}a
{}^{14}C
e^{-x^2/2}`.split("\n");

describe("a fórmula digitada em LaTeX", () => {
  it.each([...DE_PROVA, ...OUTRAS].map((f) => [f]))("%s", (f) => {
    const { ficou, recusadas } = digitar(`${f} `);
    expect(recusadas).toEqual([]);
    // Entre parênteses, a vírgula que se digita é a de uma lista; colada, como aqui, ela se lê como decimal (R27o-1).
    expect(mesmaFormula(ficou ?? "", f.replace(/\((\d),(\d)\)/g, "($1, $2)")), `ficou ${ficou}`).toBe(true);
  });

  it("no meio do caminho, o que já se escreveu se lê, com as caixas que faltam", () => {
    const vistas = (s: string) => {
      const { codigo, comCursor } = digitar(s).d.vista() ?? {};
      return { codigo, comCursor };
    };
    expect(vistas("\\frac{")).toEqual({ codigo: "\\frac{}{}", comCursor: `\\frac{${CURSOR}}{}` });
    expect(vistas("\\frac{1}")).toEqual({ codigo: "\\frac{1}{}", comCursor: `\\frac{1}{${CURSOR}}` });
    expect(vistas("\\frac{1}{")).toEqual({ codigo: "\\frac{1}{}", comCursor: `\\frac{1}{${CURSOR}}` });
    expect(vistas("x^")).toEqual({ codigo: "x^{}", comCursor: `x^{${CURSOR}}` });
    expect(vistas("\\sqrt{2")).toEqual({ codigo: "\\sqrt{2}", comCursor: `\\sqrt{2${CURSOR}}` });
    expect(vistas("\\begin{pmatrix}1&")).toEqual({ codigo: "\\begin{pmatrix}1&\\end{pmatrix}", comCursor: `\\begin{pmatrix}1&${CURSOR}\\end{pmatrix}` });
  });

  it("a caixa que esperava sai quando se escreve sem abrir a chave", () => {
    expect(digitar("\\frac{1}2+x").ficou).toBe("\\frac{1}2+x");
    expect(digitar("\\frac12+x").ficou).toBe("\\frac12+x");
    expect(digitar("\\frac{\\sqrt{x}}{2}").ficou).toBe("\\frac{\\sqrt{x}}{2}");
  });

  it("no meio de uma fórmula que já existe", () => {
    expect(digitar("1}{2}", new LatexDigitado("a+\\frac{", "}{}+b")).ficou).toBe("a+\\frac{1}{2}+b");
    expect(digitar("\\alpha ", new LatexDigitado("a", "b")).ficou).toBe("a\\alpha b");
  });

  it("a vírgula entre algarismos é decimal, menos numa lista", () => {
    expect(digitar("\\alpha =2,5+f(1,2)").ficou).toBe("\\alpha =2{,}5+f(1, 2)");
  });

  // R27o-1: o par que a tecla abriu antes da primeira chave chega com o lado que fecha já depois do cursor.
  it.each([
    ["S\\mleft(\\mathbf", "\\mright)", "{r})+1", "S(\\mathbf{r})+1"],
    ["S\\left(\\mathbf", "\\right)", "{r})", "S\\left(\\mathbf{r}\\right)"],
    ["\\mleft\\lvert z_", "\\mright\\rvert", "{PV}|^2", "\\lvert z_{PV}\\rvert^2"],
    ["\\mleft\\{\\mathbf", "\\mright\\}", "{a},1,2\\}", "\\{\\mathbf{a},1, 2\\}"],
    ["\\mleft[a+\\mleft(\\mathbf", "\\mright)\\mright]", "{b}+(c)d)e]f", "[a+(\\mathbf{b}+(c)d)e]f"],
    ["[0,\\mleft[0,1", "\\mright]", "[c", "[0,[0,1[c"],
    ["\\mleft[A,", "\\mright]", "[B,C]]", "[A,[B,C]]"],
    ["f\\mleft(", "\\mright)", "\\frac{a}{b})c", "f\\left(\\frac{a}{b}\\right)c"],
  ])("o sinal que fecha o par da tecla não entra duas vezes: %s…%s, %s", (antes, depois, teclas, fica) => {
    expect(digitar(teclas, new LatexDigitado(antes, depois))).toMatchObject({ ficou: fica, recusadas: [] });
  });

  it("a vírgula entre colchetes virados também é de lista", () => {
    expect(digitar("\\alpha ]0,1[+2,5").ficou).toBe("\\alpha ]0, 1[+2{,}5");
    expect(digitar("\\{1,2\\}").ficou).toBe("\\{1, 2\\}");
  });

  // R27o-1: colada, a vírgula de uma lista se leria como decimal no PDF e no Word. E "(2,5±0,1)" é um número, e não uma lista.
  it.each([
    ["\\{1,2,3\\}", "\\{1,2,3\\}"],
    ["\\{12,34\\}", "\\{12, 34\\}"],
    ["(2,5\\pm 0,1)", "(2{,}5\\pm 0{,}1)"],
    ["(1,6\\cdot 10^{3})", "(1{,}6\\cdot 10^{3})"],
    ["(2,5;3,1)", "(2{,}5;3{,}1)"],
    ["(2,5+x)", "(2{,}5+x)"],
    ["f(1,2+x)", "f(1, 2+x)"],
    ["(f(1,2)+2,5)", "(f(1, 2)+2{,}5)"],
    ["(-1,2)", "(-1, 2)"],
    ["C(]0,1[)", "C(]0, 1[)"],
    ["[0,1[+2,5", "[0, 1[+2{,}5"],
    ["(1,2)\\times(0,1)", "(1, 2)\\times(0, 1)"],
  ])("a vírgula que se digita: %s", (teclas, fica) => {
    const { ficou } = digitar(teclas);
    expect(ficou).toBe(fica);
  });

  it("e a de um conjunto não se lê como decimal", () => {
    expect(mesmaFormula(digitar("\\{1,2\\}").ficou ?? "", "\\{1{,}2\\}")).toBe(false);
  });

  it("o que não faz sentido não entra", () => {
    expect(digitar("x}+1")).toMatchObject({ ficou: "x+1", recusadas: ["}"] });
    expect(digitar("x^a^b")).toMatchObject({ ficou: "x^ab", recusadas: ["^"] });
    expect(digitar("a\\right)")).toMatchObject({ ficou: "a", recusadas: ["\\right)"] });
  });

  // A revisão de fora: quem corrigia uma letra perdia o lugar.
  it("o Backspace desfaz o último sinal, e dá para seguir", () => {
    const corrigir = (antes: string, depois: string) => {
      const { d } = digitar(antes);
      expect(d.apagar(), antes).toBe(true);
      return digitar(depois, d).ficou;
    };
    expect(corrigir("\\frac{a}{b}+m_k", "2+c")).toBe("\\frac{a}{b}+m_2+c");
    expect(corrigir("\\begin{pmatrix}a&b\\\\k", "c&d\\end{pmatrix}")).toBe("\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}");
    expect(corrigir("\\frac{1}", "2}{3}")).toBe("\\frac{12}{3}");
    expect(corrigir("a+\\alpha ", "\\beta +c")).toBe("a+\\beta +c");
  });

  it("a lista de três números não vira decimal, e o apóstrofo que não cabe não entra", () => {
    expect(digitar("\\sqrt{x}+x_{1,2,3}").ficou).toBe("\\sqrt{x}+x_{1,2,3}");
    expect(digitar("\\alpha \\in \\{1,2,3\\}").ficou).toContain("\\{1,2,3\\}");
    expect(digitar("\\alpha =x^{2}'+y")).toMatchObject({ recusadas: ["'"] });
  });
});
