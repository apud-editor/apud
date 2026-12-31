// O que cada linha de uma equação guarda, e como isso acompanha a linha quando a fórmula muda (R27a-1).

import { describe, expect, it } from "vitest";
import { comAFormula as comAFormulaNova, comOCodigo, comONumeroNaLinha, continuaAFrase, linhasDoCodigo } from "./equacao";
import type { Equacao } from "./modelo";

const comAFormula = (b: Equacao, formula: string) => comAFormulaNova(b, { formula });

const TRES = "a &= 1 \\\\ b &= 2 \\\\ c &= 3";
const equacao = (mais: Partial<Equacao> = {}): Equacao => ({ tipo: "equacao", formula: TRES, numeracao: "linhas", ...mais });
const naTerceira = equacao({ linhas: [{}, { semNumero: true }, { id: "eq-c" }] });

describe("a referência acompanha a linha", () => {
  it("outra linha entra antes, no meio ou no fim", () => {
    expect(comAFormula(naTerceira, `z &= 0 \\\\ ${TRES}`).linhas).toEqual([{}, {}, { semNumero: true }, { id: "eq-c" }]);
    expect(comAFormula(naTerceira, "a &= 1 \\\\ b &= 2 \\\\ y &= 9 \\\\ c &= 3").linhas).toEqual([{}, { semNumero: true }, {}, { id: "eq-c" }]);
    expect(comAFormula(naTerceira, `${TRES} \\\\ d &= 4`).linhas).toEqual([{}, { semNumero: true }, { id: "eq-c" }]);
  });

  it("a própria linha muda: continua a mesma", () => {
    expect(comAFormula(naTerceira, "a &= 1 \\\\ b &= 2 \\\\ c &= 3 + x").linhas).toEqual(naTerceira.linhas);
    // Muda uma e entra outra ao mesmo tempo: fica com a que mais se parece.
    expect(comAFormula(naTerceira, "a &= 1 \\\\ b &= 2 \\\\ \\sum_i q_i \\\\ c &= 3 + x").linhas).toEqual([{}, { semNumero: true }, {}, { id: "eq-c" }]);
  });

  it("a linha apagada leva o que guardava; as outras não mudam", () => {
    expect(comAFormula(naTerceira, "a &= 1 \\\\ b &= 2").linhas).toEqual([{}, { semNumero: true }]);
    expect(comAFormula(naTerceira, "a &= 1 \\\\ c &= 3").linhas).toEqual([{}, { id: "eq-c" }]);
    expect(comAFormula(equacao({ linhas: [{ id: "eq-a" }] }), "b &= 2").linhas).toBeUndefined();
  });

  it("um código que ainda não se lê, no meio da mudança, não perde nada", () => {
    const noMeio = comAFormula(naTerceira, "a &= 1 \\\\ b &= \\frac{2");
    expect(noMeio.linhas).toEqual(naTerceira.linhas);
  });

  it("nada guardado: a fórmula só muda", () => {
    expect(comAFormula(equacao(), "x")).toEqual({ tipo: "equacao", formula: "x", numeracao: "linhas" });
  });
});

it("o código de quem é apontada entra na equação ou na linha, sem mexer no resto", () => {
  expect(comOCodigo(equacao(), "eq-1")).toEqual(equacao({ id: "eq-1" }));
  expect(comOCodigo(equacao({ linhas: [{ semNumero: true }] }), "eq-3", 2).linhas).toEqual([{ semNumero: true }, {}, { id: "eq-3" }]);
});

it("as quebras de dentro de uma matriz ou de um sistema não são linhas da equação", () => {
  expect(linhasDoCodigo({ formula: "A = \\begin{pmatrix}1&2\\\\3&4\\end{pmatrix} \\\\ B = 2" })).toHaveLength(2);
  expect(linhasDoCodigo({ formula: "\\frac{a" })).toEqual(["\\frac{a"]);
});

it("tirar e devolver o número de uma linha não mexe nas outras nem na referência dela (R27a-2)", () => {
  const sem = comONumeroNaLinha(naTerceira, 2, false);
  expect(sem.linhas).toEqual([{}, { semNumero: true }, { id: "eq-c", semNumero: true }]);
  expect(comONumeroNaLinha(sem, 2, true)).toEqual(naTerceira);
  expect(comONumeroNaLinha(equacao({ linhas: [{ semNumero: true }] }), 0, true)).toEqual(equacao());
});

it("o parágrafo que continua a frase depois da equação (R27a-2)", () => {
  const formula = { formula: "x" };
  for (const continua of [[{ texto: "onde x é" }], [{ texto: ", com x" }], [formula, { texto: " é a média" }]]) expect(continuaAFrase(continua)).toBe(true);
  for (const nova of [[{ texto: "Onde x é" }], [formula, { texto: " É" }], [{ texto: "2 casos" }]]) expect(continuaAFrase(nova)).toBe(false);
});
