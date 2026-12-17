import { describe, expect, it } from "vitest";
import { lugarDoTexto, rolagemParaManterOCursor } from "./lugar-do-texto";

describe("onde o texto fica (R6a)", () => {
  it("a 1400 px, com a Estrutura e nada à direita: 580 px numa área de 708", () => {
    expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: null })).toEqual({ estrutura: "ao-lado", direita: 0, coluna: 580, margem: 64 });
  });

  it("a 1400 px, com uma coluna à direita: a coluna tem 400 px, a Estrutura fica e o texto continua com 580", () => {
    const l = lugarDoTexto({ janela: 1400, estrutura: true, direita: "coluna" });
    expect(l).toMatchObject({ estrutura: "ao-lado", direita: 400, coluna: 580 });
    expect(l.margem).toBeGreaterThanOrEqual(50);
  });

  it("a 1366 px (o notebook) a regra larga ainda vale", () => {
    expect(lugarDoTexto({ janela: 1366, estrutura: true, direita: "coluna" })).toMatchObject({ estrutura: "ao-lado", direita: 400 });
  });

  it("a 1000 px, abrir uma coluna à direita tira a Estrutura, a coluna tem 340 px e o texto ajusta para 512", () => {
    expect(lugarDoTexto({ janela: 1000, estrutura: true, direita: "coluna" })).toEqual({ estrutura: "fora", direita: 340, coluna: 512, margem: 50 });
  });

  it("a 1000 px, pedir a Estrutura com a coluna aberta a abre por cima do texto, e o texto não se mexe", () => {
    const sem = lugarDoTexto({ janela: 1000, estrutura: true, direita: "coluna" });
    const com = lugarDoTexto({ janela: 1000, estrutura: true, direita: "coluna", estruturaPorCima: true });
    expect(com.estrutura).toBe("por-cima");
    expect({ ...com, estrutura: "fora" }).toEqual(sem);
  });

  it("a 1000 px sem nada à direita: a Estrutura fica ao lado, e o texto, com 580", () => {
    expect(lugarDoTexto({ janela: 1000, estrutura: true, direita: null })).toMatchObject({ estrutura: "ao-lado", coluna: 580 });
  });

  it("o texto nunca fica com menos de 500 px, nem com a Prévia aberta numa janela estreita", () => {
    for (const janela of [900, 1000, 1100, 1280, 1359, 1360, 1400, 1640, 1920])
      for (const direita of [null, "coluna", "previa"] as const) {
        const l = lugarDoTexto({ janela, estrutura: true, direita });
        expect(l.coluna, `${janela} ${direita}`).toBeGreaterThanOrEqual(500);
        if (janela >= 1000) expect(l.coluna + 2 * l.margem + l.direita + 48 + (l.estrutura === "ao-lado" ? 256 : 0), `${janela} ${direita}`).toBeLessThanOrEqual(janela);
      }
  });

  it("a Prévia tira a Estrutura e tem 560 px na janela larga", () => {
    expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: "previa" })).toMatchObject({ estrutura: "fora", direita: 560, coluna: 580 });
  });

  it("a linha do cursor: rola a diferença", () => {
    expect(rolagemParaManterOCursor(300, 340)).toBe(40);
    expect(rolagemParaManterOCursor(300, 300)).toBe(0);
  });
});
