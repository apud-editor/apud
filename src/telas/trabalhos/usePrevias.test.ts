// Quando a prévia da primeira página é refeita (R6f, pendência 6): só a que falta ou ficou mais velha que o arquivo.

import { describe, expect, it } from "vitest";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { previasAFazer } from "./usePrevias";

const linha = (arquivo: string, modificado: number, abre = true): LinhaDoPainel => ({ arquivo, modificado, ...(abre ? { trabalho: { nome: arquivo } as LinhaDoPainel["trabalho"] } : { erro: "não abre" }) });

describe("as prévias a fazer", () => {
  it("a que falta e a mais velha que o arquivo; não a feita depois da última gravação nem a do arquivo que não abre", () => {
    const linhas = [linha("Nova.apud", 100), linha("Velha.apud", 300), linha("Em dia.apud", 100), linha("Estragado.apud", 100, false)];
    const feitas = new Map([
      ["Velha.apud", 200],
      ["Em dia.apud", 150],
    ]);
    expect(previasAFazer(linhas, feitas, new Map())).toEqual(["Nova.apud", "Velha.apud"]);
  });

  it("a que não saiu não é tentada de novo até o arquivo mudar", () => {
    const linhas = [linha("Difícil.apud", 100)];
    expect(previasAFazer(linhas, new Map(), new Map([["Difícil.apud", 100]]))).toEqual([]);
    expect(previasAFazer([linha("Difícil.apud", 101)], new Map(), new Map([["Difícil.apud", 100]]))).toEqual(["Difícil.apud"]);
  });
});
