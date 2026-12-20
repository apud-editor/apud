// A cor das pastas (R6f, pendência 20): o arquivo "Pastas.json" em "Arquivos do Apud", fora da pasta dos trabalhos.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { comCor, corDaPasta, escreverDadosDasPastas, lerDadosDasPastas, pastaApagada, pastaRenomeada, VERSAO_DOS_DADOS_DAS_PASTAS } from "./dados-das-pastas";

describe("o arquivo das cores das pastas", () => {
  it("lê o exemplo da versão 1 (src/arquivos/exemplos/pastas-versao-1.json), com o âmbar convertido em mel", () => {
    const texto = readFileSync(new URL("../../arquivos/exemplos/pastas-versao-1.json", import.meta.url), "utf8");
    const d = lerDadosDasPastas(texto);
    expect(d.soLeitura).toBeUndefined();
    expect(corDaPasta(d, "Disciplinas")).toBe("violeta");
    expect(corDaPasta(d, "Estágio")).toBe("verde");
    expect(corDaPasta(d, "TCC")).toBe("mel");
  });

  it("converte a versão 1 (etapa 10): sem cor vira mel, âmbar vira mel, petróleo vira azul, as outras ficam", () => {
    const texto = readFileSync(new URL("../../arquivos/exemplos/pastas-versao-1-ambar-e-petroleo.json", import.meta.url), "utf8");
    const d = lerDadosDasPastas(texto);
    expect(d.soLeitura).toBeUndefined();
    expect(corDaPasta(d, "TCC")).toBe("mel");
    expect(corDaPasta(d, "Artigos")).toBe("azul");
    expect(corDaPasta(d, "Disciplinas")).toBe("violeta");
    expect(corDaPasta(d, "Estágio")).toBe("verde");
    expect(corDaPasta(d, "Leituras")).toBe("rosa");
    // A pasta que não estava no arquivo era azul na versão 1 (a padrão de então) e passa a ser mel.
    expect(corDaPasta(d, "Outra")).toBe("mel");
    // Gravado de novo, sai na versão 2, com a azul guardada (deixou de ser a padrão) e sem a mel.
    expect(JSON.parse(escreverDadosDasPastas(d))).toEqual({
      formato: "apud-pastas",
      versao: 2,
      pastas: { Artigos: { cor: "azul" }, Disciplinas: { cor: "violeta" }, Estágio: { cor: "verde" }, Leituras: { cor: "rosa" } },
    });
  });

  it("na versão 1, as cores novas (mel, terra) não existiam: são ignoradas", () => {
    const d = lerDadosDasPastas('{"formato":"apud-pastas","versao":1,"pastas":{"A":{"cor":"terra"},"B":{"cor":"mel"},"C":{"cor":"constructor"}}}');
    expect(d.cores).toEqual({});
  });

  it("escreve o que lê, na versão 2", () => {
    expect(VERSAO_DOS_DADOS_DAS_PASTAS).toBe(2);
    const texto = escreverDadosDasPastas({ cores: { A: "terra", B: "azul" } });
    expect(escreverDadosDasPastas(lerDadosDasPastas(texto))).toBe(texto);
    expect(lerDadosDasPastas(texto).cores).toEqual({ A: "terra", B: "azul" });
  });

  it("sem cor escolhida, a pasta é mel; nulo, estragado ou de outro formato: todas mel", () => {
    for (const texto of [null, "", "{ pela metade", "[]", '{"formato":"outro","pastas":{"A":{"cor":"verde"}}}']) expect(corDaPasta(lerDadosDasPastas(texto), "A")).toBe("mel");
  });

  it("uma cor que não é das seis é ignorada", () => {
    const d = lerDadosDasPastas('{"formato":"apud-pastas","versao":2,"pastas":{"A":{"cor":"laranja"},"B":{"cor":"rosa"}}}');
    expect(corDaPasta(d, "A")).toBe("mel");
    expect(corDaPasta(d, "B")).toBe("rosa");
  });

  it("de uma versão mais nova: lê as cores, mas não grava por cima", () => {
    const d = lerDadosDasPastas('{"formato":"apud-pastas","versao":3,"pastas":{"A":{"cor":"verde"}}}');
    expect(d.soLeitura).toBe(true);
    expect(corDaPasta(d, "A")).toBe("verde");
  });

  it("no Windows o nome não diferencia maiúsculas: “tcc” é a pasta “TCC”", () => {
    const d = comCor({ cores: {} }, "TCC", "rosa");
    expect(corDaPasta(d, "tcc")).toBe("rosa");
    expect(comCor(d, "tcc", "verde").cores).toEqual({ tcc: "verde" });
  });

  it("renomear leva a cor; apagar tira; a mel não precisa ser guardada", () => {
    let d = comCor({ cores: {} }, "Estágio", "verde");
    d = pastaRenomeada(d, "Estágio", "Prática");
    expect(d.cores).toEqual({ Prática: "verde" });
    expect(pastaApagada(d, "Prática").cores).toEqual({});
    expect(comCor(d, "Prática", "mel").cores).toEqual({});
  });
});
