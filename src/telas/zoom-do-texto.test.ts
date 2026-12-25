// O zoom do texto (R20b): os degraus, a parada em 100% e o que fica guardado.

import { afterEach, describe, expect, it, vi } from "vitest";
import { CHAVE_DO_ZOOM, DEGRAUS_DO_ZOOM, aumentarOTexto, definirZoom, diminuirOTexto, gravarZoom, lerZoom, lerZoomGuardado, lerZoomMostrado, mostrarZoom, ouvirZoom, proximoDegrau, tamanhoDaPinca, tamanhoNormalDoTexto, zerarZoom } from "./zoom-do-texto";

const armazem = (inicio: Record<string, string> = {}) => {
  const dados = { ...inicio };
  return { dados, getItem: (c: string) => dados[c] ?? null, setItem: (c: string, v: string) => void (dados[c] = v) };
};

afterEach(() => {
  if (typeof localStorage !== "undefined") localStorage.removeItem(CHAVE_DO_ZOOM);
  zerarZoom();
});

describe("os degraus", () => {
  it("são os seis, e cada botão vai ao vizinho", () => {
    expect(DEGRAUS_DO_ZOOM).toEqual([80, 90, 100, 110, 125, 150]);
    expect(proximoDegrau(100, 1)).toBe(110);
    expect(proximoDegrau(100, -1)).toBe(90);
  });

  it("de um valor do meio, vão ao próximo degrau naquela direção", () => {
    expect(proximoDegrau(113, 1)).toBe(125);
    expect(proximoDegrau(113, -1)).toBe(110);
    expect(proximoDegrau(81, -1)).toBe(80);
  });

  it("no limite, ficam nele", () => {
    expect(proximoDegrau(150, 1)).toBe(150);
    expect(proximoDegrau(80, -1)).toBe(80);
  });
});

describe("a pinça", () => {
  it("vai de 80 a 150, em porcentagens inteiras", () => {
    expect(tamanhoDaPinca(113.4)).toBe(113);
    expect(tamanhoDaPinca(30)).toBe(80);
    expect(tamanhoDaPinca(900)).toBe(150);
  });

  it("até 3 pontos de 100%, para em 100%", () => {
    for (const z of [97, 98.6, 100, 102, 103]) expect(tamanhoDaPinca(z)).toBe(100);
    expect(tamanhoDaPinca(96)).toBe(96);
    expect(tamanhoDaPinca(104)).toBe(104);
  });
});

describe("o que fica guardado", () => {
  it("volta como estava; sem nada, ou com o que não se entende, 100%", () => {
    const a = armazem();
    expect(lerZoomGuardado(a)).toBe(100);
    gravarZoom(113, a);
    expect(a.dados).toEqual({ [CHAVE_DO_ZOOM]: "113" });
    expect(lerZoomGuardado(a)).toBe(113);
    expect(lerZoomGuardado(armazem({ [CHAVE_DO_ZOOM]: "xis" }))).toBe(100);
    expect(lerZoomGuardado(armazem({ [CHAVE_DO_ZOOM]: "" }))).toBe(100);
    expect(lerZoomGuardado(armazem({ [CHAVE_DO_ZOOM]: "900" }))).toBe(150);
    expect(lerZoomGuardado(null)).toBe(100);
  });
});

describe("o tamanho de agora", () => {
  it("anda pelos degraus, volta ao normal e avisa a tela", () => {
    zerarZoom();
    const aviso = vi.fn();
    const parar = ouvirZoom(aviso);
    aumentarOTexto();
    expect(lerZoom()).toBe(110);
    diminuirOTexto();
    diminuirOTexto();
    expect(lerZoom()).toBe(90);
    tamanhoNormalDoTexto();
    expect(lerZoom()).toBe(100);
    expect(aviso).toHaveBeenCalledTimes(4);
    tamanhoNormalDoTexto();
    expect(aviso).toHaveBeenCalledTimes(4);
    parar();
  });

  it("no meio da pinça, o rodapé mostra o número dela e o texto espera", () => {
    zerarZoom();
    mostrarZoom(117);
    expect(lerZoomMostrado()).toBe(117);
    expect(lerZoom()).toBe(100);
    definirZoom(117);
    expect(lerZoom()).toBe(117);
    mostrarZoom(100);
    definirZoom(117);
    expect(lerZoomMostrado()).toBe(117);
  });
});
