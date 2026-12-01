// A regra de quando mostrar o favo numa espera curta (0d-2, ajuste): só depois de
// 0,3 s e, aparecendo, até o favo terminar de se escrever (0,87 s).

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ATRASO_DA_ESPERA, MINIMO_DA_ESPERA, criarEspera } from "./espera";

describe("a espera curta do favo", () => {
  let visivel: boolean[];
  beforeEach(() => {
    vi.useFakeTimers();
    visivel = [];
  });
  afterEach(() => vi.useRealTimers());
  const nova = () => criarEspera((v) => visivel.push(v));

  it("os tempos são os combinados: 0,3 s para aparecer e 0,87 s para o favo se escrever", () => {
    expect(ATRASO_DA_ESPERA).toBe(300);
    expect(MINIMO_DA_ESPERA).toBe(870);
  });

  it("uma espera curta (como os 20 ms de uma atualização) não mostra nada, nem pisca", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(25);
    e.definir(false);
    vi.advanceTimersByTime(5000);
    expect(visivel).toEqual([]);
  });

  it("uma espera que passa de 0,3 s aparece e fica até o favo terminar de se escrever", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(299);
    expect(visivel).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(visivel).toEqual([true]);
    // A espera acaba logo depois de o favo aparecer: ele ainda fica o tempo da escrita.
    vi.advanceTimersByTime(100);
    e.definir(false);
    expect(visivel).toEqual([true]);
    vi.advanceTimersByTime(MINIMO_DA_ESPERA - 100 - 1);
    expect(visivel).toEqual([true]);
    vi.advanceTimersByTime(1);
    expect(visivel).toEqual([true, false]);
  });

  it("uma espera longa some na hora em que acaba", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(3000);
    e.definir(false);
    expect(visivel).toEqual([true, false]);
  });

  it("se a espera recomeça enquanto o favo ainda aparece, ele continua, sem sumir e voltar", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(ATRASO_DA_ESPERA);
    e.definir(false);
    vi.advanceTimersByTime(200);
    e.definir(true);
    vi.advanceTimersByTime(5000);
    expect(visivel).toEqual([true]);
    e.definir(false);
    expect(visivel).toEqual([true, false]);
  });

  it("ao sair da tela, nada fica agendado", () => {
    const e = nova();
    e.definir(true);
    e.parar();
    vi.advanceTimersByTime(5000);
    expect(visivel).toEqual([]);
  });
});
