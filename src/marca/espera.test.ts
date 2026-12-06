// A regra do carregando (0d-2; nova na 0d-4): só aparece depois de 0,3 s; quando a
// espera acaba, fica "terminando" (a página vira colmeia) até o desenho avisar.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ATRASO_DA_ESPERA, FOLGA_PARA_TERMINAR, MINIMO_A_VISTA, criarEspera, type EstadoDaEspera } from "./espera";

describe("a espera do carregando", () => {
  let estados: EstadoDaEspera[];
  beforeEach(() => {
    vi.useFakeTimers();
    estados = [];
  });
  afterEach(() => vi.useRealTimers());
  const nova = () => criarEspera((e) => estados.push(e));

  it("os tempos são os combinados: 0,3 s para aparecer; no máximo 3 s terminando sem aviso", () => {
    expect(ATRASO_DA_ESPERA).toBe(300);
    expect(FOLGA_PARA_TERMINAR).toBe(3000);
  });

  it("uma espera curta (como os 20 ms de uma atualização) não mostra nada, nem pisca", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(25);
    e.definir(false);
    vi.advanceTimersByTime(5000);
    expect(estados).toEqual([]);
  });

  it("aparece depois de 0,3 s, espera, e quando a espera acaba vira colmeia antes de sumir", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(299);
    expect(estados).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(estados).toEqual(["esperando"]);
    vi.advanceTimersByTime(4000);
    e.definir(false);
    expect(estados).toEqual(["esperando", "terminando"]);
    // Só some quando o desenho avisa que terminou.
    vi.advanceTimersByTime(900);
    expect(estados).toEqual(["esperando", "terminando"]);
    e.terminou();
    expect(estados).toEqual(["esperando", "terminando", "escondida"]);
  });

  it("sem o aviso do desenho, some sozinha depois da folga", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(ATRASO_DA_ESPERA + MINIMO_A_VISTA);
    e.definir(false);
    vi.advanceTimersByTime(FOLGA_PARA_TERMINAR - 1);
    expect(estados.at(-1)).toBe("terminando");
    vi.advanceTimersByTime(1);
    expect(estados.at(-1)).toBe("escondida");
  });

  it("o aviso de que terminou só vale enquanto está terminando", () => {
    const e = nova();
    e.terminou();
    e.definir(true);
    vi.advanceTimersByTime(ATRASO_DA_ESPERA);
    e.terminou();
    expect(estados).toEqual(["esperando"]);
  });

  it("uma espera nova no meio da virada: termina a colmeia e a nova tem o seu atraso", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(ATRASO_DA_ESPERA + MINIMO_A_VISTA);
    e.definir(false);
    e.definir(true);
    e.terminou();
    expect(estados).toEqual(["esperando", "terminando", "escondida"]);
    vi.advanceTimersByTime(ATRASO_DA_ESPERA);
    expect(estados.at(-1)).toBe("esperando");
  });

  it("uma vez à vista, fica pelo menos o mínimo, para não piscar (correção de 02/12/2026)", () => {
    expect(MINIMO_A_VISTA).toBe(600);
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(ATRASO_DA_ESPERA + 50);
    e.definir(false);
    expect(estados).toEqual(["esperando"]);
    vi.advanceTimersByTime(MINIMO_A_VISTA - 51);
    expect(estados).toEqual(["esperando"]);
    vi.advanceTimersByTime(1);
    expect(estados).toEqual(["esperando", "terminando"]);
  });

  it("uma espera que volta dentro do mínimo continua à vista, sem virar colmeia", () => {
    const e = nova();
    e.definir(true);
    vi.advanceTimersByTime(ATRASO_DA_ESPERA + 50);
    e.definir(false);
    vi.advanceTimersByTime(100);
    e.definir(true);
    vi.advanceTimersByTime(5000);
    expect(estados).toEqual(["esperando"]);
  });

  it("ao sair da tela, nada fica agendado", () => {
    const e = nova();
    e.definir(true);
    e.parar();
    vi.advanceTimersByTime(5000);
    expect(estados).toEqual([]);
  });

  it("montada de novo depois de parar (o React monta duas vezes no desenvolvimento), a espera ainda aparece", () => {
    const e = nova();
    e.definir(true);
    e.parar();
    e.definir(true);
    vi.advanceTimersByTime(ATRASO_DA_ESPERA + 50);
    expect(estados).toEqual(["esperando"]);
  });
});
