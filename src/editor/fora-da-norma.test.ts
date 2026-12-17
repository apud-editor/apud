// O selo "fora da norma" dos blocos (etapa 3e-3): o que o editor pergunta bloco por bloco.

import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { avisosDoBloco, oQueMudouNoBloco } from "./fora-da-norma";

const abnt = carregarModelo("abnt.txt");
const titulos = { base: abnt, modelo: abnt };

describe("os avisos de um bloco do texto", () => {
  it("um “só este” que a norma não aceita dá o aviso da janelinha", () => {
    const avisos = avisosDoBloco(titulos, "paragraph", undefined, { entrelinha: "simples" });
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatch(/ABNT/);
  });

  it("dentro da norma, sem exceção ou sem modelo: nenhum aviso", () => {
    expect(avisosDoBloco(titulos, "paragraph", undefined, { alinhamento: "à esquerda" })).toEqual([]);
    expect(avisosDoBloco(titulos, "paragraph", undefined, null)).toEqual([]);
    expect(avisosDoBloco({ base: null, modelo: null }, "paragraph", undefined, { entrelinha: "simples" })).toEqual([]);
  });

  it("lista, figura e tabela contam como os outros blocos; o que não tem elemento, não", () => {
    expect(avisosDoBloco(titulos, "table", undefined, { tamanho: "10 pt" })).toEqual([]);
    expect(avisosDoBloco(titulos, "bulletList", undefined, { alinhamento: "à esquerda" })).toEqual([]);
  });
});

describe("o que mudou no bloco, para a linha do rótulo do “Ver elementos” (R6b)", () => {
  it("o que a norma não aceita diz qual norma e o que foi pedido; mais de um mostra “+N”", () => {
    const um = oQueMudouNoBloco(titulos, "paragraph", undefined, { entrelinha: "simples" });
    expect(um).toMatch(/^na ABNT: /);
    expect(um).not.toMatch(/\+\d/);
    const dois = oQueMudouNoBloco(titulos, "paragraph", undefined, { entrelinha: "simples", tamanho: "8 pt" });
    expect(dois).toMatch(/^na ABNT: .* \(\+\d\)$/);
  });
  it("o que cabe na norma é só “só este”; sem exceção ou sem modelo, vazio", () => {
    expect(oQueMudouNoBloco(titulos, "paragraph", undefined, { alinhamento: "à esquerda" })).toBe("só este: alinhamento");
    expect(oQueMudouNoBloco(titulos, "paragraph", undefined, null)).toBe("");
    expect(oQueMudouNoBloco(titulos, "paragraph", undefined, {})).toBe("");
    expect(oQueMudouNoBloco({ base: null, modelo: null }, "paragraph", undefined, { entrelinha: "simples" })).toMatch(/^só este: /);
  });
});
