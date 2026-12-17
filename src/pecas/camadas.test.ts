// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { abrirPecaLeve, haPecaLeveAberta, registrarEsc } from "./camadas";

describe("uma peça leve por vez", () => {
  const soltar: (() => void)[] = [];
  afterEach(() => {
    soltar.splice(0).forEach((s) => s());
  });

  it("abrir uma peça leve fecha a que estava aberta", () => {
    const a = vi.fn();
    const b = vi.fn();
    soltar.push(abrirPecaLeve(a));
    expect(a).not.toHaveBeenCalled();
    soltar.push(abrirPecaLeve(b));
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
    expect(haPecaLeveAberta()).toBe(true);
  });

  it("a peça que fecha por conta própria não fecha a seguinte", () => {
    const a = vi.fn();
    const b = vi.fn();
    const soltarA = abrirPecaLeve(a);
    soltarA();
    soltar.push(abrirPecaLeve(b));
    expect(a).not.toHaveBeenCalled();
    // soltar de novo uma peça já solta não derruba a que está aberta agora
    soltarA();
    expect(haPecaLeveAberta()).toBe(true);
  });
});

describe("o Esc de fora vai só para a peça da frente", () => {
  const esc = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

  it("fecha a última que abriu; no Esc seguinte, a de trás", () => {
    const atras = vi.fn();
    const frente = vi.fn();
    const soltarAtras = registrarEsc(atras);
    const soltarFrente = registrarEsc(frente);
    esc();
    expect(frente).toHaveBeenCalledTimes(1);
    expect(atras).not.toHaveBeenCalled();
    soltarFrente();
    esc();
    expect(atras).toHaveBeenCalledTimes(1);
    soltarAtras();
    esc(); // nada aberto: nada acontece
    expect(atras).toHaveBeenCalledTimes(1);
  });

  it("quem já tratou o Esc (defaultPrevented) não o repassa para a peça de trás", () => {
    const atras = vi.fn();
    const soltarAtras = registrarEsc(atras);
    const ev = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    ev.preventDefault();
    document.dispatchEvent(ev);
    expect(atras).not.toHaveBeenCalled();
    soltarAtras();
  });
});
