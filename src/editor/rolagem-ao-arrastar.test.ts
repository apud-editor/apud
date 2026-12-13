// M-12 (R2d-2): ao arrastar um bloco pela alça, perto da borda a folha rola sozinha. No Windows, com o mouse de verdade, ela rolava
// vários parágrafos em menos de um segundo (a conta antiga dava 660 px/s na borda e passava de 1.100 px/s com o mouse um pouco
// abaixo dela). Agora a velocidade cresce com a distância da borda e tem um teto, e não depende da taxa de quadros da tela.

import { describe, expect, it } from "vitest";
import { BORDA_DA_ROLAGEM, VELOCIDADE_MAXIMA, medidorDaRolagem, velocidadeDaRolagem } from "./rolagem-ao-arrastar";

describe("velocidadeDaRolagem (px por segundo, com sinal)", () => {
  const topo = 100;
  const base = 700;
  it("no meio da folha não rola", () => {
    expect(velocidadeDaRolagem(400, topo, base)).toBe(0);
    expect(velocidadeDaRolagem(base - BORDA_DA_ROLAGEM, topo, base)).toBe(0);
  });
  it("embaixo rola para baixo (positivo); em cima, para cima (negativo)", () => {
    expect(velocidadeDaRolagem(base - 10, topo, base)).toBeGreaterThan(0);
    expect(velocidadeDaRolagem(topo + 10, topo, base)).toBeLessThan(0);
  });
  it("cresce com a proximidade da borda, devagar no começo (dá para soltar no lugar certo)", () => {
    const longe = velocidadeDaRolagem(base - 40, topo, base);
    const meio = velocidadeDaRolagem(base - 24, topo, base);
    const perto = velocidadeDaRolagem(base - 4, topo, base);
    expect(longe).toBeGreaterThan(0);
    expect(meio).toBeGreaterThan(longe);
    expect(perto).toBeGreaterThan(meio);
    expect(meio).toBeLessThan(VELOCIDADE_MAXIMA / 2);
  });
  it("tem um teto: na borda, ou com o mouse fora da folha, a velocidade é a mesma (e não corre)", () => {
    expect(velocidadeDaRolagem(base, topo, base)).toBe(VELOCIDADE_MAXIMA);
    expect(velocidadeDaRolagem(base + 300, topo, base)).toBe(VELOCIDADE_MAXIMA);
    expect(velocidadeDaRolagem(topo - 300, topo, base)).toBe(-VELOCIDADE_MAXIMA);
  });
  it("o teto é bem menor que os 660 px/s da conta antiga na borda (cerca de três parágrafos por segundo, não cinco ou mais)", () => {
    expect(VELOCIDADE_MAXIMA).toBeLessThanOrEqual(360);
  });
});

describe("medidorDaRolagem (o passo de cada quadro, pelo relógio)", () => {
  /** Rola por `segundos` a `fps` quadros por segundo, na velocidade dada, e soma os pixels. */
  const rolar = (velocidade: number, fps: number, segundos: number) => {
    const m = medidorDaRolagem();
    let total = 0;
    for (let t = 0; t <= segundos * 1000; t += 1000 / fps) total += m.passo(velocidade, t);
    return total;
  };
  it("rola a mesma distância em 60 Hz e em 144 Hz", () => {
    expect(rolar(300, 60, 1)).toBeGreaterThan(290);
    expect(rolar(300, 60, 1)).toBeLessThanOrEqual(300);
    expect(Math.abs(rolar(300, 144, 1) - rolar(300, 60, 1))).toBeLessThanOrEqual(3);
  });
  it("uma velocidade pequena rola aos poucos (o resto de um quadro não se perde)", () => {
    expect(rolar(30, 60, 2)).toBeGreaterThanOrEqual(58);
  });
  it("um quadro que demorou (a tela travou) não dá um salto", () => {
    const m = medidorDaRolagem();
    m.passo(300, 0);
    expect(m.passo(300, 2000)).toBeLessThanOrEqual(16);
  });
  it("parar de rolar zera o resto, e o primeiro quadro depois não anda", () => {
    const m = medidorDaRolagem();
    expect(m.passo(300, 0)).toBe(0);
    m.passo(300, 16);
    m.passo(0, 32);
    expect(m.passo(300, 48)).toBeLessThanOrEqual(5);
  });
});
