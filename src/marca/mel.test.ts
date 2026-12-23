// O mel em movimento (kit v5, R16c): as formas que `mel.ts` dá para a segunda linha do favo, em qualquer instante.

import { describe, expect, it } from "vitest";
import { ABELHA, LINHAS_DO_FAVO } from "./desenho";
import { bordas, comandos, contorno } from "./medir-no-teste";
import { gota, melChegando, melEntrando, melRecolhendo, trilha } from "./mel";

const LINHA = LINHAS_DO_FAVO[1];
const PE = 476;
const TEMPOS = Array.from({ length: 101 }, (_, k) => k / 100);
/** O pingo: a parte do desenho abaixo do pé da linha. O ponto mais baixo e a largura dele. */
const pingo = (d: string) => {
  const p = contorno(d).filter(([, y]) => y > PE + 0.5);
  const fundo = p.reduce((a, b) => (b[1] > a[1] ? b : a), [NaN, PE]);
  return { pontos: p, x: fundo[0], altura: fundo[1] - PE };
};

describe("as formas do mel", () => {
  for (const [nome, mel] of Object.entries({ melEntrando, melChegando, melRecolhendo })) {
    it(`${nome}: em qualquer instante, os mesmos comandos da segunda linha (dá para misturar os números)`, () => {
      for (const t of TEMPOS) {
        const d = mel(t);
        expect(comandos(d), String(t)).toBe(comandos(LINHA));
        expect(d).not.toMatch(/NaN|Infinity/);
      }
    });

    it(`${nome}: o corpo da linha não se mexe: só o que passa do pé dela`, () => {
      const [antes, corpo] = [contorno(LINHA), (d: string) => bordas(d).topo];
      for (const t of TEMPOS) {
        expect(corpo(mel(t))).toBeCloseTo(Math.min(...antes.map(([, y]) => y)), 1);
        expect(bordas(mel(t)).direita).toBeCloseTo(bordas(LINHA).direita, 1);
      }
    });

    it(`${nome}: nunca encosta na terceira linha no caminho`, () => {
      const terceira = contorno(LINHAS_DO_FAVO[2]);
      // Onde o mel fica por cima da terceira linha, ele para antes do alto dela; ao lado dela, passa longe da ponta.
      for (const t of TEMPOS) {
        const menor = Math.min(...pingo(mel(t)).pontos.map(([x, y]) => Math.min(...terceira.map(([a, b]) => Math.hypot(a - x, b - y)))));
        expect(menor, String(t)).toBeGreaterThan(20);
      }
    });
  }

  it("no fim, o mel que entra e o que chega são a segunda linha da marca; o que recolhe começa nela", () => {
    expect(melEntrando(1)).toBe(LINHA);
    expect(melChegando(1)).toBe(LINHA);
    expect(melRecolhendo(0)).toBe(LINHA);
    // E chegam lá sem pular.
    for (const quase of [melEntrando(0.9999), melChegando(0.9999), melRecolhendo(0.0001)]) {
      expect(pingo(quase).altura).toBeCloseTo(pingo(LINHA).altura, 0);
      expect(pingo(quase).x).toBeCloseTo(pingo(LINHA).x, 0);
    }
  });

  it("no começo (e no fim de recolher), nada passa do pé da linha", () => {
    for (const d of [melEntrando(0), melChegando(0), melRecolhendo(1)]) expect(bordas(d).pe).toBeLessThan(PE + 0.2);
  });

  it("o pingo que entra anda só para a direita e só cresce, do meio da linha até em cima da abelha", () => {
    const passos = TEMPOS.map((t) => pingo(melEntrando(t))).filter((p) => p.altura > 1);
    passos.forEach((p, k) => {
      if (!k) return;
      expect(p.x).toBeGreaterThanOrEqual(passos[k - 1].x - 0.2);
      expect(p.altura).toBeGreaterThanOrEqual(passos[k - 1].altura - 0.1);
    });
    expect(passos[0].x).toBeLessThan(512);
    expect(passos.at(-1)!.x).toBeCloseTo(ABELHA.cx, 0);
  });

  it("o pingo que recolhe só diminui, sem sair do lugar", () => {
    const passos = TEMPOS.map((t) => pingo(melRecolhendo(t))).filter((p) => p.altura > 1);
    passos.forEach((p, k) => k && expect(p.altura).toBeLessThanOrEqual(passos[k - 1].altura + 0.1));
    passos.forEach((p) => expect(p.x).toBeCloseTo(ABELHA.cx, 0));
  });
});

describe("a gota", () => {
  it("sai do pingo, da cor do mel e com a largura dele, e acaba no lugar, no tamanho e na cor da abelha", () => {
    const inicio = gota(0);
    expect(inicio.cor).toBe(0);
    const largura = pingo(LINHA).pontos.filter(([, y]) => y > 560).map(([x]) => x);
    expect(2 * ABELHA.r * inicio.sx).toBeCloseTo(Math.max(...largura) - Math.min(...largura), 0);
    // O pé da gota é o pé do pingo.
    expect(ABELHA.cy + inicio.dy + ABELHA.r * inicio.sy).toBeCloseTo(bordas(LINHA).pe, 0);
    expect(gota(1)).toEqual({ dy: 0, sx: 1, sy: 1, cor: 1 });
  });

  it("só cai, nunca passa do chão (o pé da abelha), e a cor só vai do mel para a da abelha", () => {
    const pe = (t: number) => gota(t).dy + ABELHA.r * gota(t).sy;
    let cor = 0;
    for (const t of TEMPOS) {
      expect(pe(t), String(t)).toBeLessThanOrEqual(ABELHA.r + 0.5);
      expect(gota(t).cor).toBeGreaterThanOrEqual(cor);
      cor = gota(t).cor;
    }
  });
});

describe("trilha", () => {
  it("passa pelos pontos e não passa deles", () => {
    const f = trilha([[0, 0], [0.5, 10], [1, 10]]);
    expect([f(-1), f(0), f(0.5), f(1), f(2)]).toEqual([0, 0, 10, 10, 10]);
    for (const t of TEMPOS) {
      expect(f(t)).toBeGreaterThanOrEqual(0);
      expect(f(t)).toBeLessThanOrEqual(10 + 1e-9);
    }
  });
});
