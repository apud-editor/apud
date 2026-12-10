// Onde a janelinha do ⚙ abre (17e-B): embaixo do bloco, em cima dele, e nunca por cima da linha do cursor.

import { describe, expect, it } from "vitest";
import { ALTURA_MINIMA_UTIL, lugarDaJanelinha, RESPIRO_DA_JANELINHA, type MedidasDoLugar } from "./lugar-da-janelinha";

/** Uma folha que se vê de 0 a 800, com uma janelinha de 400 de altura. */
const base: MedidasDoLugar = { blocoTopo: 100, blocoBase: 200, linha: null, altura: 400, visivelDe: 0, visivelAte: 800, margem: 8 };

describe("o lugar da janelinha do ⚙", () => {
  it("abre embaixo do bloco quando cabe", () => {
    expect(lugarDaJanelinha(base)).toEqual({ topo: 200 + RESPIRO_DA_JANELINHA, rolar: 0 });
  });

  it("não cobre o bloco: o bloco de várias linhas fica inteiro à vista", () => {
    const { topo } = lugarDaJanelinha({ ...base, blocoTopo: 100, blocoBase: 300 });
    expect(topo).toBeGreaterThanOrEqual(300);
  });

  it("perto do pé da tela, abre em cima do bloco", () => {
    const r = lugarDaJanelinha({ ...base, blocoTopo: 560, blocoBase: 620 });
    expect(r).toEqual({ topo: 560 - RESPIRO_DA_JANELINHA - 400, rolar: 0 });
    // Termina antes do bloco: não cobre nada dele.
    expect(r.topo + 400).toBeLessThanOrEqual(560);
  });

  it("numa folha rolada, as medidas contam a partir do que se vê", () => {
    const r = lugarDaJanelinha({ ...base, blocoTopo: 1500, blocoBase: 1560, visivelDe: 1400, visivelAte: 2200 });
    expect(r).toEqual({ topo: 1560 + RESPIRO_DA_JANELINHA, rolar: 0 });
  });

  it("bloco mais alto que a tela: abre embaixo da linha do cursor, sem cobri-la", () => {
    const r = lugarDaJanelinha({ ...base, blocoTopo: 50, blocoBase: 1400, linha: { topo: 300, base: 324 } });
    expect(r).toEqual({ topo: 324 + RESPIRO_DA_JANELINHA, rolar: 0 });
  });

  it("bloco alto com o cursor perto do pé da tela: abre em cima da linha do cursor", () => {
    const r = lugarDaJanelinha({ ...base, blocoTopo: 50, blocoBase: 1400, linha: { topo: 700, base: 724 } });
    expect(r).toEqual({ topo: 700 - RESPIRO_DA_JANELINHA - 400, rolar: 0 });
    expect(r.topo + 400).toBeLessThanOrEqual(700);
  });

  it("sem a linha do cursor (o ⚙ de outro bloco), um bloco alto abre embaixo do ⚙, como antes", () => {
    expect(lugarDaJanelinha({ ...base, blocoTopo: 50, blocoBase: 1400 })).toEqual({ topo: 50 + 32, rolar: 0 });
  });

  it("janelinha mais alta que qualquer vão: encolhe no maior vão do bloco e rola por dentro, sem cobrir o bloco", () => {
    // Folha de 0 a 900, bloco de 100 a 200, janelinha de 730: embaixo sobram 900-8-208 = 684.
    const r = lugarDaJanelinha({ ...base, visivelAte: 900, altura: 730, blocoTopo: 100, blocoBase: 200 });
    expect(r).toEqual({ topo: 208, rolar: 0, alturaMaxima: 684 });
    expect(r.topo).toBeGreaterThanOrEqual(200);
  });

  it("encolhida em cima do bloco, ela termina antes dele", () => {
    const r = lugarDaJanelinha({ ...base, visivelAte: 900, altura: 800, blocoTopo: 650, blocoBase: 700 });
    // Em cima: 650-8-8 = 634; embaixo: 900-8-708 = 184. Em cima é o maior.
    expect(r.alturaMaxima).toBe(634);
    expect(r.topo + (r.alturaMaxima ?? 0)).toBe(650 - RESPIRO_DA_JANELINHA);
  });

  it("sem vão que dê para usar nem junto da linha, abre embaixo da linha do cursor e a folha rola o mínimo", () => {
    // Folha de 500; o bloco enche a folha e a linha do cursor está no meio: sobra pouco de cada lado.
    const r = lugarDaJanelinha({ ...base, visivelAte: 500, altura: 400, blocoTopo: 0, blocoBase: 1400, linha: { topo: 240, base: 264 } });
    expect(ALTURA_MINIMA_UTIL).toBe(260);
    expect(r.alturaMaxima).toBeUndefined();
    expect(r.topo).toBe(264 + RESPIRO_DA_JANELINHA);
    expect(r.rolar).toBe(264 + RESPIRO_DA_JANELINHA + 400 - (500 - 8));
  });
});
