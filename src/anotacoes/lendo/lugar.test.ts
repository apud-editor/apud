// Onde o cartão do pop-up fica dentro da janela (R15h): cresce do canto parado para dentro da tela.

import { describe, expect, it } from "vitest";
import { areaDoCartao, juntas, type Posta } from "./lugar";

const livre = { x: -1176, y: -376, largura: 1920, altura: 1040 };
const posta = (p: Partial<Posta> = {}): Posta => ({ direita: true, baixo: true, ancora: [360, 640], livre, cabe: [360, 640], ...p });

describe("o cartão dentro da janela", () => {
  it("cresce para o lado de dentro, a partir do canto que está parado", () => {
    expect(areaDoCartao(posta(), 120, 38)).toEqual({ x: -120, y: -38, largura: 120, altura: 38 });
    expect(areaDoCartao(posta(), 360, 300)).toEqual({ x: -360, y: -300, largura: 360, altura: 300 });
    const alto = posta({ direita: false, baixo: false, livre: { ...livre, x: 320, y: 600 } });
    expect(areaDoCartao(alto, 360, 300)).toEqual({ x: 0, y: 0, largura: 360, altura: 300 });
  });
  it("sem espaço para cima, desce o que falta, e não sai da tela", () => {
    // O canto parado está a 100 px do alto da tela.
    const p = posta({ livre: { ...livre, y: 540 } });
    expect(areaDoCartao(p, 120, 38)).toEqual({ x: -120, y: -38, largura: 120, altura: 38 });
    expect(areaDoCartao(p, 360, 300)).toEqual({ x: -360, y: -100, largura: 360, altura: 300 });
  });
  it("mais alto do que cabe, para no maior (e rola por dentro)", () => {
    expect(areaDoCartao(posta({ livre: { ...livre, y: 140, altura: 520 }, cabe: [360, 520] }), 360, 600)).toEqual({ x: -360, y: -500, largura: 360, altura: 520 });
  });
  it("no navegador não há limite", () => {
    expect(areaDoCartao({ direita: false, baixo: false, ancora: [0, 0], livre: null, cabe: null }, 900, 900)).toEqual({ x: 0, y: 0, largura: 900, altura: 900 });
  });
  it("o caminho inteiro é a área que junta o começo e o fim", () => {
    expect(juntas({ x: -120, y: -38, largura: 120, altura: 38 }, { x: -360, y: -100, largura: 360, altura: 300 })).toEqual({ x: -360, y: -100, largura: 360, altura: 300 });
  });
});
