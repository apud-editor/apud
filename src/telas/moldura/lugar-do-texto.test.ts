import { describe, expect, it } from "vitest";
import { ampliacaoDaPrevia, lugarDoTexto, rolagemParaManterOCursor, tiraAEstrutura } from "./lugar-do-texto";

describe("onde o texto fica (R6a)", () => {
  it("a 1400 px, com a Estrutura e nada à direita: 580 px numa área de 708", () => {
    expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: null })).toEqual({ estrutura: "ao-lado", direita: 0, coluna: 580, margem: 64, previa: null });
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
    expect(lugarDoTexto({ janela: 1000, estrutura: true, direita: "coluna" })).toEqual({ estrutura: "fora", direita: 340, coluna: 512, margem: 50, previa: null });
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

  describe("a Prévia (R6e)", () => {
    it("a 1400 px ela fica ao lado do texto, com 560 px, e o texto desliza", () => {
      const l = lugarDoTexto({ janela: 1400, estrutura: true, direita: "previa" });
      expect(l).toMatchObject({ estrutura: "fora", direita: 560, coluna: 580 });
      expect(l.previa).toEqual({ camada: false, ampliada: false, largura: 560 });
    });

    it("a 1400 px, \"Ampliar\" mostra a página no tamanho real (834 px) por cima do texto, e o texto não se mexe", () => {
      const sem = lugarDoTexto({ janela: 1400, estrutura: true, direita: "previa" });
      const com = lugarDoTexto({ janela: 1400, estrutura: true, direita: "previa", previaAmpliada: true });
      expect(com.previa).toEqual({ camada: true, ampliada: true, largura: 834 });
      expect({ ...com, previa: null }).toEqual({ ...sem, previa: null });
    });

    it("a 1360 px (o menor da janela larga) a página ampliada cabe", () => {
      expect(lugarDoTexto({ janela: 1360, estrutura: true, direita: "previa", previaAmpliada: true }).previa?.largura).toBe(834);
    });

    it("abaixo de 1360 px ela abre por cima do texto, com 560 px, e nada se mexe: nem o texto, nem a Estrutura", () => {
      for (const janela of [1000, 1180, 1359]) {
        const sem = lugarDoTexto({ janela, estrutura: true, direita: null });
        const com = lugarDoTexto({ janela, estrutura: true, direita: "previa" });
        expect(com.previa, String(janela)).toEqual({ camada: true, ampliada: false, largura: 560 });
        expect({ ...com, previa: null }, String(janela)).toEqual({ ...sem, previa: null });
        expect(com.estrutura).toBe("ao-lado");
        expect(com.direita).toBe(0);
      }
    });

    it("abaixo de 1360 px, \"Ampliar\" põe a Prévia no lugar do texto: a largura do que sobra ao lado da Estrutura e da tira", () => {
      expect(lugarDoTexto({ janela: 1000, estrutura: true, direita: "previa", previaAmpliada: true }).previa).toEqual({ camada: true, ampliada: true, largura: 1000 - 48 - 256 });
      // Sem a Estrutura, o lugar do texto é a janela toda menos a tira.
      expect(lugarDoTexto({ janela: 1000, estrutura: false, direita: "previa", previaAmpliada: true }).previa).toEqual({ camada: true, ampliada: true, largura: 1000 - 48 });
    });

    it("a Prévia ampliada nunca fica menor que a aberta", () => {
      for (const janela of [900, 1000, 1359, 1360, 1920]) for (const estrutura of [true, false]) {
        const a = lugarDoTexto({ janela, estrutura, direita: "previa", previaAmpliada: true }).previa!;
        expect(a.largura, `${janela} ${estrutura}`).toBeGreaterThanOrEqual(560);
      }
    });

    it("só a Prévia tem o que mostrar (a coluna e o nada não têm)", () => {
      expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: "coluna" }).previa).toBeNull();
      expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: null }).previa).toBeNull();
      expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: "coluna", previaAmpliada: true }).previa).toBeNull();
    });

    it("a Prévia tira a Estrutura só na janela larga; por cima do texto, a Estrutura fica", () => {
      expect(tiraAEstrutura(1400, "previa")).toBe(true);
      expect(tiraAEstrutura(1360, "previa")).toBe(true);
      expect(tiraAEstrutura(1359, "previa")).toBe(false);
      expect(tiraAEstrutura(1000, "previa")).toBe(false);
    });

    it("a página: 1,25 vez maior no lugar do texto (abaixo de 1360 px) e no tamanho real na janela larga", () => {
      expect(ampliacaoDaPrevia(1400, false)).toBeNull();
      expect(ampliacaoDaPrevia(1400, true)).toBe("real");
      expect(ampliacaoDaPrevia(1000, true)).toBe("no-lugar");
      expect(ampliacaoDaPrevia(1359, false)).toBeNull();
    });
  });

  it("a linha do cursor: rola a diferença", () => {
    expect(rolagemParaManterOCursor(300, 340)).toBe(40);
    expect(rolagemParaManterOCursor(300, 300)).toBe(0);
  });
});
