// A cor das pastas (R6f, pendência 20): o arquivo "Pastas.json" em "Arquivos do Apud", fora da pasta dos trabalhos.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { comCor, corDaPasta, escreverDadosDasPastas, lerDadosDasPastas, pastaApagada, pastaRenomeada, VERSAO_DOS_DADOS_DAS_PASTAS } from "./dados-das-pastas";

describe("o arquivo das cores das pastas", () => {
  it("lê o exemplo da versão 1 (src/arquivos/exemplos/pastas-versao-1.json)", () => {
    const texto = readFileSync(new URL("../../arquivos/exemplos/pastas-versao-1.json", import.meta.url), "utf8");
    const d = lerDadosDasPastas(texto);
    expect(d.soLeitura).toBeUndefined();
    expect(corDaPasta(d, "Disciplinas")).toBe("violeta");
    expect(corDaPasta(d, "Estágio")).toBe("verde");
    expect(corDaPasta(d, "TCC")).toBe("ambar");
  });

  it("escreve o que lê, e o exemplo é o que a versão de agora escreve", () => {
    const texto = readFileSync(new URL("../../arquivos/exemplos/pastas-versao-1.json", import.meta.url), "utf8");
    expect(VERSAO_DOS_DADOS_DAS_PASTAS).toBe(1);
    expect(escreverDadosDasPastas(lerDadosDasPastas(texto))).toBe(texto);
  });

  it("sem cor escolhida, a pasta é azul; nulo, estragado ou de outro formato: todas azuis", () => {
    for (const texto of [null, "", "{ pela metade", "[]", '{"formato":"outro","pastas":{"A":{"cor":"verde"}}}']) expect(corDaPasta(lerDadosDasPastas(texto), "A")).toBe("azul");
  });

  it("uma cor que não é das seis é ignorada", () => {
    const d = lerDadosDasPastas('{"formato":"apud-pastas","versao":1,"pastas":{"A":{"cor":"laranja"},"B":{"cor":"rosa"}}}');
    expect(corDaPasta(d, "A")).toBe("azul");
    expect(corDaPasta(d, "B")).toBe("rosa");
  });

  it("de uma versão mais nova: lê as cores, mas não grava por cima", () => {
    const d = lerDadosDasPastas('{"formato":"apud-pastas","versao":2,"pastas":{"A":{"cor":"verde"}}}');
    expect(d.soLeitura).toBe(true);
    expect(corDaPasta(d, "A")).toBe("verde");
  });

  it("no Windows o nome não diferencia maiúsculas: “tcc” é a pasta “TCC”", () => {
    const d = comCor({ cores: {} }, "TCC", "rosa");
    expect(corDaPasta(d, "tcc")).toBe("rosa");
    expect(comCor(d, "tcc", "verde").cores).toEqual({ tcc: "verde" });
  });

  it("renomear leva a cor; apagar tira; a azul não precisa ser guardada", () => {
    let d = comCor({ cores: {} }, "Estágio", "verde");
    d = pastaRenomeada(d, "Estágio", "Prática");
    expect(d.cores).toEqual({ Prática: "verde" });
    expect(pastaApagada(d, "Prática").cores).toEqual({});
    expect(comCor(d, "Prática", "azul").cores).toEqual({});
  });
});
