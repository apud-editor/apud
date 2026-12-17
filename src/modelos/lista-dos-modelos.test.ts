// As contas da lista da tela Modelos (R6h): "Vem de", "Estilo de citação" e "Usado em".

import { describe, expect, it } from "vitest";
import { modeloAPartirDe } from "./arquivo-de-modelo";
import { modeloEmbutido } from "./embutidos";
import { estiloDeCitacaoNaLista, trabalhosQueUsam, usadoEmNaLista, vemDeNaLista } from "./lista-dos-modelos";

const abnt = modeloEmbutido("ABNT")!;
const apa = modeloEmbutido("APA")!;

describe("a lista dos modelos", () => {
  it("\"Vem de\": a norma num modelo do Apud; o modelo de cima num modelo seu", () => {
    expect(vemDeNaLista(abnt, true)).toBe("NBR 14724:2024 · 6023:2025 · 10520:2023");
    expect(vemDeNaLista(modeloAPartirDe(apa, "Revista X"), false)).toBe("APA");
  });

  it("\"Estilo de citação\": a forma de citar com o nome que o Editor de modelo usa", () => {
    expect(estiloDeCitacaoNaLista(abnt)).toMatch(/ABNT/);
    expect(estiloDeCitacaoNaLista(apa)).toMatch(/APA/);
  });

  it("\"Usado em\": pelo código do modelo, em ordem de nome", () => {
    const t = (nome: string, id: string) => ({ nome, modelo: { identificacao: { id } } });
    expect(trabalhosQueUsam("a", [t("Tese", "a"), t("Artigo", "b"), t("Ensaio", "a")])).toEqual(["Ensaio", "Tese"]);
    expect([0, 1, 3].map(usadoEmNaLista)).toEqual(["Nenhum", "1 trabalho", "3 trabalhos"]);
  });
});
