import { describe, expect, it } from "vitest";
import { ampliacaoDaPrevia, JANELA_DA_COLUNA_AO_LADO, JANELA_DA_ESTRUTURA_AO_LADO, MENOR_JANELA, JANELA_DA_PREVIA_AO_LADO, JANELA_ESTREITA, larguraDaPreviaAoLado, lugarDoTexto, previaNoLugarDoTexto, rolagemParaManterOCursor, tiraAEstrutura } from "./lugar-do-texto";
import { deslocamentoDoTexto } from "./useTextoNoLugar";

describe("com o zoom do texto (R20b)", () => {
  const so = { janela: 1400, estrutura: false, direita: null } as const;

  it("a coluna cresce e encolhe com a letra, e a margem fica: é ali que moram a alça, o ⚙ e a etiqueta", () => {
    for (const [zoom, coluna] of [
      [80, 464],
      [100, 580],
      [125, 725],
      [150, 870],
    ])
      expect(lugarDoTexto({ ...so, zoom }), `${zoom}%`).toMatchObject({ coluna, margem: 64, zoom });
  });

  it("num tamanho do meio, a margem não perde um pixel na conta", () => {
    for (let zoom = 80; zoom <= 150; zoom++) {
      const l = lugarDoTexto({ ...so, zoom });
      expect(l.coluna, `${zoom}%`).toBeCloseTo(5.8 * zoom);
      expect(l.margem, `${zoom}%`).toBe(64);
    }
  });

  it("quando não cabe, a coluna para na largura que há, e nada passa da folha", () => {
    const l = lugarDoTexto({ janela: 1279, estrutura: true, direita: "previa", zoom: 150 });
    expect(l.margem).toBe(50);
    expect(l.coluna + 2 * l.margem + l.direita + 48).toBe(1279);
    for (const janela of [640, 700, 900, 1000, 1200, 1400, 1600, 1920])
      for (const direita of [null, "coluna", "previa"] as const)
        for (const zoom of [80, 100, 125, 150]) {
          const l = lugarDoTexto({ janela, estrutura: true, direita, zoom });
          expect(l.coluna + 2 * l.margem + l.direita + 48 + (l.estrutura === "ao-lado" ? 256 : 0), `${janela} ${direita} ${zoom}`).toBeLessThanOrEqual(janela);
        }
  });

  it("o zoom não mexe no que não é o texto: a Estrutura e as colunas ficam como a 100%", () => {
    for (const direita of [null, "coluna", "previa"] as const) {
      const tudo = (zoom: number) => ({ ...lugarDoTexto({ janela: 1400, estrutura: true, direita, zoom }), coluna: 0, margem: 0, zoom: 0 });
      expect(tudo(150)).toEqual(tudo(100));
      expect(tudo(80)).toEqual(tudo(100));
    }
  });
});

describe("onde o texto fica (R6a)", () => {
  it("a 1400 px, com a Estrutura e nada à direita: 580 px numa área de 708", () => {
    expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: null })).toEqual({ estrutura: "ao-lado", direita: 0, coluna: 580, margem: 64, zoom: 100, previa: null, colunaPorCima: null });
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
    expect(lugarDoTexto({ janela: 1000, estrutura: true, direita: "coluna" })).toEqual({ estrutura: "fora", direita: 340, coluna: 512, margem: 50, zoom: 100, previa: null, colunaPorCima: null });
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

  describe("a Prévia (R6e; R8d: ela nunca cobre o texto)", () => {
    it("a 1400 px ela fica ao lado do texto, com 560 px, e o texto desliza", () => {
      const l = lugarDoTexto({ janela: 1400, estrutura: true, direita: "previa" });
      expect(l).toMatchObject({ estrutura: "fora", direita: 560, coluna: 580 });
      expect(l.previa).toEqual({ camada: false, ampliada: false, largura: 560, noLugar: false, vista: null });
    });

    it("a 1400 px, \"Ampliar\" mostra a página no tamanho real (834 px) por cima do texto, e o texto não se mexe", () => {
      const sem = lugarDoTexto({ janela: 1400, estrutura: true, direita: "previa" });
      const com = lugarDoTexto({ janela: 1400, estrutura: true, direita: "previa", previaAmpliada: true });
      expect(com.previa).toEqual({ camada: true, ampliada: true, largura: 834, noLugar: false, vista: null });
      expect({ ...com, previa: null }).toEqual({ ...sem, previa: null });
    });

    it("de 1200 a 1359 px ela fica ao lado do texto (antes, por cima dele) e tira a Estrutura", () => {
      for (const janela of [1200, 1280, 1300, 1359]) {
        const l = lugarDoTexto({ janela, estrutura: true, direita: "previa" });
        expect(l.previa?.camada, String(janela)).toBe(false);
        expect(l.estrutura, String(janela)).toBe("fora");
        expect(l.direita, String(janela)).toBeGreaterThan(0);
      }
    });

    it("de 1200 a 1359 px o texto nunca fica com menos de 500 px nem a margem com menos de 50: quem encolhe é a Prévia", () => {
      for (let janela = 1200; janela < 1360; janela++) {
        const l = lugarDoTexto({ janela, estrutura: true, direita: "previa" });
        expect(l.coluna, String(janela)).toBeGreaterThanOrEqual(500);
        expect(l.margem, String(janela)).toBeGreaterThanOrEqual(50);
        expect(l.coluna + 2 * l.margem + l.direita + 48, String(janela)).toBeLessThanOrEqual(janela);
        expect(l.direita, String(janela)).toBeLessThanOrEqual(560);
      }
      // A conta a 1200 px é justa: 500 + 50 + 50 de texto, 48 da tira, e 552 para a Prévia.
      expect(lugarDoTexto({ janela: 1200, estrutura: true, direita: "previa" })).toMatchObject({ coluna: 500, margem: 50, direita: 552 });
      expect(larguraDaPreviaAoLado(1280)).toBe(560);
    });

    it("abaixo de 1200 px ela ocupa o lugar do texto (da tira para a esquerda), a Estrutura sai e o texto não se mexe", () => {
      for (const janela of [900, 1000, 1180, 1199]) {
        const l = lugarDoTexto({ janela, estrutura: true, direita: "previa" });
        expect(l.previa, String(janela)).toEqual({ camada: true, ampliada: false, largura: janela - 48, noLugar: true, vista: "previa" });
        expect(l.estrutura).toBe("fora");
        expect(l.direita).toBe(0);
        // O texto fica onde estaria sem nada à direita e sem a Estrutura.
        expect({ ...l, previa: null }).toEqual({ ...lugarDoTexto({ janela, estrutura: false, direita: null }), previa: null });
      }
    });

    it("abaixo de 1200 px, com \"Texto\" escolhido na troca, a Prévia fica montada, e o texto é o mesmo", () => {
      const previa = lugarDoTexto({ janela: 1000, estrutura: true, direita: "previa", vistaDaPrevia: "previa" });
      const texto = lugarDoTexto({ janela: 1000, estrutura: true, direita: "previa", vistaDaPrevia: "texto" });
      expect(texto.previa?.vista).toBe("texto");
      expect({ ...texto, previa: null }).toEqual({ ...previa, previa: null });
    });

    it("abaixo de 1200 px não há \"Ampliar\"", () => {
      expect(lugarDoTexto({ janela: 1000, estrutura: true, direita: "previa", previaAmpliada: true }).previa).toMatchObject({ ampliada: false, noLugar: true });
      expect(ampliacaoDaPrevia(1199, true)).toBeNull();
      expect(ampliacaoDaPrevia(1200, true)).toBe("real");
    });

    it("só a Prévia tem o que mostrar (a coluna e o nada não têm)", () => {
      expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: "coluna" }).previa).toBeNull();
      expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: null }).previa).toBeNull();
      expect(lugarDoTexto({ janela: 1400, estrutura: true, direita: "coluna", previaAmpliada: true }).previa).toBeNull();
    });

    it("a Prévia sempre tira a Estrutura; as colunas, só na janela estreita (1360 continua valendo para elas)", () => {
      for (const janela of [1000, 1199, 1200, 1359, 1360, 1400]) expect(tiraAEstrutura(janela, "previa"), String(janela)).toBe(true);
      expect(tiraAEstrutura(1359, "coluna")).toBe(true);
      expect(tiraAEstrutura(1360, "coluna")).toBe(false);
      expect(JANELA_ESTREITA).toBe(1360);
      expect(JANELA_DA_PREVIA_AO_LADO).toBe(1200);
      expect(previaNoLugarDoTexto(1199)).toBe(true);
      expect(previaNoLugarDoTexto(1200)).toBe(false);
    });

    it("a página ampliada: o tamanho real, de 1200 px para cima", () => {
      expect(ampliacaoDaPrevia(1400, false)).toBeNull();
      expect(ampliacaoDaPrevia(1400, true)).toBe("real");
      expect(ampliacaoDaPrevia(1280, true)).toBe("real");
    });
  });

  it("a linha do cursor: rola a diferença", () => {
    expect(rolagemParaManterOCursor(300, 340)).toBe(40);
    expect(rolagemParaManterOCursor(300, 300)).toBe(0);
  });
});

describe("a janela encaixada em meia tela (R9a, W3: uns 695 px no Windows, abaixo do minWidth de 800)", () => {
  const larguras = [MENOR_JANELA, 650, 695, 700, 800, 900, 903, 904, 987, 988, 1000];
  const ocupado = (l: ReturnType<typeof lugarDoTexto>) => l.coluna + 2 * l.margem + l.direita + 48 + (l.estrutura === "ao-lado" ? 256 : 0);

  it("as contas: a Estrutura cabe ao lado a partir de 904 px; a coluna da direita, a partir de 988", () => {
    expect(JANELA_DA_ESTRUTURA_AO_LADO).toBe(904);
    expect(JANELA_DA_COLUNA_AO_LADO).toBe(988);
  });

  it("de 640 px para cima, nada passa da janela: nem o texto, nem a Estrutura, nem a coluna da direita", () => {
    for (const janela of larguras)
      for (const direita of [null, "coluna", "previa"] as const)
        for (const estrutura of [true, false]) {
          const l = lugarDoTexto({ janela, estrutura, direita });
          expect(ocupado(l), `${janela} ${direita} ${estrutura}`).toBeLessThanOrEqual(janela);
          expect(l.margem, `${janela} ${direita}`).toBeGreaterThanOrEqual(50);
          // O texto só fica com menos de 500 px onde a janela inteira não tem esse lugar (abaixo de 648 px).
          if (janela >= 648) expect(l.coluna, `${janela} ${direita}`).toBeGreaterThanOrEqual(500);
          else expect(l.coluna).toBe(janela - 48 - 100);
        }
  });

  it("abaixo de 904 px, a Estrutura sai do lado do texto, e pedi-la a abre por cima dele", () => {
    expect(lugarDoTexto({ janela: 903, estrutura: true, direita: null }).estrutura).toBe("fora");
    expect(lugarDoTexto({ janela: 904, estrutura: true, direita: null }).estrutura).toBe("ao-lado");
    expect(tiraAEstrutura(695, null)).toBe(true);
    expect(tiraAEstrutura(904, null)).toBe(false);
    expect(lugarDoTexto({ janela: 695, estrutura: true, direita: null, estruturaPorCima: true }).estrutura).toBe("por-cima");
  });

  it("abaixo de 988 px, a coluna da direita abre por cima do texto, com 340 px, e o texto não se mexe", () => {
    const sem = lugarDoTexto({ janela: 695, estrutura: false, direita: null });
    const com = lugarDoTexto({ janela: 695, estrutura: false, direita: "coluna" });
    expect(com).toMatchObject({ direita: 0, colunaPorCima: 340 });
    expect({ ...com, colunaPorCima: null }).toEqual(sem);
    expect(lugarDoTexto({ janela: 988, estrutura: false, direita: "coluna" })).toMatchObject({ direita: 340, colunaPorCima: null });
  });
});

describe("a Prévia com a Estrutura (R18c)", () => {
  it("de 1536 px para cima, abrir a Prévia não tira a Estrutura; abaixo, tira", () => {
    expect(lugarDoTexto({ janela: 1535, estrutura: true, direita: "previa" }).estrutura).toBe("fora");
    expect(lugarDoTexto({ janela: 1536, estrutura: true, direita: "previa" })).toMatchObject({ estrutura: "ao-lado", direita: 560, coluna: 572, margem: 50 });
    expect(lugarDoTexto({ janela: 1920, estrutura: false, direita: "previa" }).estrutura).toBe("fora");
    // As Referências seguem como antes.
    expect(lugarDoTexto({ janela: 1536, estrutura: true, direita: "coluna" }).estrutura).toBe("ao-lado");
  });

  it("a Prévia tem 560 px até 1572 px de janela e cresce por igual até 700 px, em 1920 ou mais", () => {
    expect([1400, 1536, 1572, 1746, 1920, 2560].map((j) => larguraDaPreviaAoLado(j))).toEqual([560, 560, 560, 630, 700, 700]);
  });

  it("em qualquer largura com a Prévia ao lado, o texto tem 500 px ou mais", () => {
    for (let janela = 1200; janela <= 2560; janela++)
      for (const estrutura of [true, false]) expect(lugarDoTexto({ janela, estrutura, direita: "previa" }).coluna, `${janela} ${estrutura}`).toBeGreaterThanOrEqual(500);
  });
});

describe("o texto no meio (R18c)", () => {
  it("sem a Prévia, no centro da janela; com ela ao lado, no meio do espaço livre", () => {
    // Uma janela de 1920 com a Estrutura (256) e a Prévia (700): a folha vai de 256 a 1172.
    expect(deslocamentoDoTexto(1920, 256, 916, 708)).toBe(208); // o centro da janela não cabe: encosta na direita
    // A folha de 916 px com a barra de rolagem de 15: o meio é o da folha inteira.
    expect(deslocamentoDoTexto(1920, 256, 901, 708, 916)).toBe(104);
    expect(deslocamentoDoTexto(1400, 256, 1096, 708)).toBe(90);
  });
});
