// As equações do que vem de fora (R27b): o que é uma equação em linha própria, e com que número.

import { describe, expect, it } from "vitest";
import { equacoesDaTabela, numeroDoLado, separarEquacoes } from "./equacoes";
import type { CelulaDeFora, FormulaDeFora, PedacoDeFora } from "./forma";

const f = (codigo: string, mais: Partial<FormulaDeFora> = {}): FormulaDeFora => ({ tipo: "formula", codigo, ...mais });
const t = (texto: string): PedacoDeFora => ({ tipo: "texto", texto });
/** Em poucas palavras: o texto como está, e a equação entre barras, com o número. */
const ler = (...pedacos: PedacoDeFora[]) =>
  separarEquacoes(pedacos).map((p) => ("equacao" in p ? `|${p.equacao.codigo}|${p.equacao.numero ?? ""}` : p.pedacos.map((x) => (x.tipo === "texto" ? x.texto : x.tipo === "formula" ? `{${x.codigo}}` : "?")).join("")));

describe("a equação no parágrafo", () => {
  it("na frase, fica na frase", () => {
    expect(ler(t("Vale "), f("x"), t(" aqui."))).toEqual(["Vale {x} aqui."]);
    // Sozinha e sem número, sem o arquivo dizer que ela tem uma linha dela: um parágrafo com uma fórmula.
    expect(ler(f("x"))).toEqual(["{x}"]);
  });

  it("com o número do lado, é uma equação numerada, e o número escrito sai", () => {
    expect(ler(f("x=1"), t("\t(3)"))).toEqual(["|x=1|3"]);
    expect(ler(t("(3) "), f("x=1"))).toEqual(["|x=1|3"]);
    expect(ler(f("x=1"), t(", (2.1)"))).toEqual(["|x=1,|2.1"]);
    // O que não é número de equação fica na frase.
    expect(ler(f("x=1"), t(" (ver a nota)"))).toEqual(["{x=1} (ver a nota)"]);
    expect(ler(f("x"), t(" (0,5)"))).toEqual(["{x} (0,5)"]);
    expect(ler(f("x"), t(" 3"))).toEqual(["{x} 3"]);
    expect(ler(f("n"), t(" (2019)"))).toEqual(["{n} (2019)"]);
  });

  it("a que tem uma linha dela parte o parágrafo, e a pontuação vai com ela", () => {
    const propria = { propria: true as const };
    expect(ler(t("Temos "), f("x=1", propria), t(", onde "), f("x"), t(" é."))).toEqual(["Temos ", "|x=1,|", "onde {x} é."]);
    expect(ler(t("Temos "), f("x=1", propria), t(" (4), e fim."))).toEqual(["Temos ", "|x=1,|4", "e fim."]);
    expect(ler(f("x", propria), f("y", propria))).toEqual(["|x|", "|y|"]);
    // O que segue a frase é dela, e não o número da equação.
    expect(ler(f("x", propria), t(" (5) mostrou que sim."))).toEqual(["|x|", " (5) mostrou que sim."]);
    expect(ler(t("Temos "), f("x", propria), t(" (5)"))).toEqual(["Temos ", "|x|5"]);
  });
});

describe("a tabela que só põe o número no lugar", () => {
  const celula = (...p: PedacoDeFora[]): CelulaDeFora => ({ conteudo: [p] }) as CelulaDeFora;
  const numeros = (linhas: CelulaDeFora[][]) => equacoesDaTabela(linhas)?.map((e) => `${e.formula.codigo}|${e.formula.numero ?? ""}`) ?? null;

  it("vira equações, uma por linha, com o número de qualquer lado", () => {
    expect(numeros([[celula(), celula(f("x=1")), celula(t("(3)"))]])).toEqual(["x=1|3"]);
    expect(numeros([[celula(t("(3)")), celula(f("x=1"))]])).toEqual(["x=1|3"]);
    expect(numeros([[celula(f("a")), celula(t("(2.9)"))], [celula(f("b")), celula(t("(2.10)"))]])).toEqual(["a|2.9", "b|2.10"]);
  });

  it("a tabela de verdade continua sendo uma tabela", () => {
    expect(numeros([[celula(t("grandeza")), celula(t("valor"))], [celula(f("v")), celula(t("3"))]])).toBeNull();
    // Um valor entre parênteses em cada linha, sem ordem, não é número de equação.
    expect(numeros([[celula(f("a")), celula(t("(12)"))], [celula(f("b")), celula(t("(7)"))]])).toBeNull();
    expect(numeros([[celula(f("a")), celula(t("x")), celula(t("(1)"))]])).toBeNull();
    expect(numeros([[celula(f("a")), celula(f("b"))]])).toBeNull();
  });

  it("o número de equação é um número entre parênteses", () => {
    expect(["(3)", "[2.1]", "(A.4b)", "(0.1)", "(0,5)", "(0.05)", "(2019)", "(1905a)", "3", "(a)", "(3"].map(numeroDoLado)).toEqual(["3", "2.1", "A.4b", "0.1", undefined, undefined, undefined, undefined, undefined, undefined, undefined]);
  });
});
