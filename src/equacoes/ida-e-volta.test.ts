// O código que vai para a peça de fórmula e o que volta dela (R27a-2). O que a peça faz de verdade com ele está em
// testes/navegador; aqui, o que é nosso: traduzir sem mudar a fórmula.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGO } from "./catalogo";
import { Disfarces } from "./disfarces";
import { preenchido } from "./exemplos/formulas";
import { comandosDoCodigo, comLinhasEmbaixo, daPeca, emConta, mesmaFormula, paraAPeca, semConta } from "./ida-e-volta";
import { lerCodigo } from "./ler";

const PROVA = readFileSync(join(import.meta.dirname, "exemplos", "formulas-de-prova.txt"), "utf8").trim().split("\n");
const DO_CATALOGO = CATALOGO.map(preenchido);

describe("ir e voltar", () => {
  it("as fórmulas de prova e o catálogo voltam iguais", () => {
    for (const x of [...PROVA, ...DO_CATALOGO]) {
      const d = new Disfarces(() => []);
      expect(mesmaFormula(x, daPeca(paraAPeca(x, d), x, d)), x).toBe(true);
    }
  });

  it("o que a peça escreve do jeito dela volta para o que o nosso leitor entende", () => {
    expect(daPeca("f^{\\doubleprime}", "f''")).toBe("f''");
    expect(daPeca("x^{\\prime}", "x'")).toBe("x'");
    expect(daPeca("\\frac12")).toBe("\\frac{1}{2}");
    // O par que a tecla abriu (R27o-1): só cresce com o que passa de uma linha.
    expect(daPeca("f\\mleft(x\\mright)")).toBe("f(x)");
    expect(daPeca("f\\mleft(\\frac{a}{b}\\mright)")).toBe("f\\left(\\frac{a}{b}\\right)");
    for (const x of ["f^{\\doubleprime}", "\\textmd{\\textup{a b}}"]) expect(lerCodigo(daPeca(x)).erro, x).toBeUndefined();
  });

  it("a caixa vazia vira {}, nunca \\placeholder", () => {
    expect(daPeca("\\frac{\\placeholder{}}{2}")).toBe("\\frac{}{2}");
    expect(daPeca("x=\\placeholder{}")).toBe("x={}");
    expect(daPeca("\\begin{pmatrix}1 & \\placeholder{}\\\\ 0 & 1\\end{pmatrix}")).toContain("1&{}\\\\0&1");
  });

  it("a matriz escrita com células em branco continua com elas em branco", () => {
    const original = "\\begin{pmatrix} 1 & \\\\ & 1 \\end{pmatrix}";
    expect(paraAPeca(original).split("\\placeholder")).toHaveLength(3);
    expect(daPeca("\\begin{pmatrix}1 & \\placeholder{}\\\\ \\placeholder{} & 2\\end{pmatrix}", original)).not.toContain("{}");
  });

  it("os ambientes que a peça não conhece viram os que ela conhece, com as mesmas linhas", () => {
    for (const nome of ["align", "align*", "flalign", "eqnarray*", "split"]) {
      const l = paraAPeca(`\\begin{${nome}} a &= b \\\\ c &= d \\end{${nome}}`);
      expect(l, nome).toMatch(/^\\begin\{aligned\}/);
      expect(lerCodigo(l).formula?.linhas, nome).toHaveLength(2);
    }
    expect(paraAPeca("a &= b \\\\ c &= d")).toMatch(/^\\begin\{aligned\}/);
    expect(paraAPeca("$x^2$")).toBe("x^2");
  });
});

describe("mesmaFormula", () => {
  it("não liga para o que não muda o desenho, e só para isso", () => {
    expect(mesmaFormula("x_1^2", "x^{2}_{1}")).toBe(true);
    expect(mesmaFormula("{x}+1", "x + 1")).toBe(true);
    expect(mesmaFormula("\\boldsymbol{x}", "\\mathbf{x}")).toBe(false);
    expect(mesmaFormula("x", "y")).toBe(false);
    expect(mesmaFormula("a &= b \\\\ &= c", "a = b \\\\ = c")).toBe(false);
    expect(mesmaFormula("\\foo", "x")).toBe(false);
  });
});

describe("a conta de várias linhas", () => {
  it("o Enter alinha no primeiro “=” de fora dos parênteses, e a linha nova começa nele", () => {
    expect(emConta("a = b = c")).toBe("\\begin{aligned}a&= b = c\\\\&=\\placeholder{}\\end{aligned}");
    expect(emConta("\\left(x=1\\right) \\le y")).toMatch(/\\right\) *&\\le y/);
    expect(emConta("a + b")).toMatch(/^\\begin\{aligned\}&a/);
  });

  it("com uma linha só, volta a ser a fórmula de sempre; com duas, não", () => {
    expect(semConta("\\begin{aligned}a&=b\\end{aligned}")).toBe("a=b");
    expect(semConta("\\begin{aligned}a&=b\\\\&=c\\end{aligned}")).toBeNull();
    expect(semConta("a=b")).toBeNull();
  });

  it("para ler, uma linha embaixo da outra; e lê-se igual", () => {
    const x = "\\begin{aligned}a&=b\\\\&=c\\end{aligned}";
    expect(comLinhasEmbaixo(x).split("\n")).toHaveLength(4);
    expect(mesmaFormula(x, comLinhasEmbaixo(x))).toBe(true);
    expect(comLinhasEmbaixo("x^2")).toBe("x^2");
  });

  it("os comandos usados, para a busca", () => {
    expect(comandosDoCodigo("$\\frac{\\alpha}{2} + \\begin{pmatrix}\\beta\\end{pmatrix}$")).toEqual(["\\frac", "\\alpha", "\\begin{pmatrix}", "\\beta"]);
  });
});
