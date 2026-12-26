// @vitest-environment jsdom
// O navegador de dentro do programa não aumenta nada, e a pinça do touchpad chega ao texto (R20b).

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recusarOZoomDoNavegador } from "./zoom-do-navegador";

describe("o zoom do WebView2", () => {
  it("fica ligado: desligado, o Windows joga fora a pinça do touchpad", () => {
    const { app } = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
    expect(app.windows[0].zoomHotkeysEnabled).toBe(true);
  });
  it("e o programa o recusa ao abrir, em todas as telas", () => {
    expect(readFileSync("src/main.tsx", "utf8")).toMatch(/^recusarOZoomDoNavegador\(\);/m);
  });
});

describe("o que se recusa", () => {
  let parar: () => void;
  beforeEach(() => void (parar = recusarOZoomDoNavegador()));
  afterEach(() => parar());
  const roda = (ctrlKey: boolean) => new WheelEvent("wheel", { deltaY: -5, ctrlKey, bubbles: true, cancelable: true });
  const tecla = (key: string, mais: KeyboardEventInit = {}) => new KeyboardEvent("keydown", { key, ctrlKey: true, bubbles: true, cancelable: true, ...mais });
  const recusado = (ev: Event) => {
    document.body.dispatchEvent(ev);
    return ev.defaultPrevented;
  };

  it("o Ctrl com a roda e a pinça do touchpad; a roda sozinha rola", () => {
    expect(recusado(roda(true))).toBe(true);
    expect(recusado(roda(false))).toBe(false);
  });
  it("Ctrl e +, −, 0, também com o Shift e no teclado numérico", () => {
    for (const k of ["+", "=", "-", "_", "0"]) expect(recusado(tecla(k)), k).toBe(true);
  });
  it("a mesma tecla sem o Ctrl, com o AltGr, e os outros atalhos ficam como estão", () => {
    expect(recusado(tecla("+", { ctrlKey: false }))).toBe(false);
    expect(recusado(tecla("=", { altKey: true }))).toBe(false);
    expect(recusado(tecla("1"))).toBe(false);
    expect(recusado(tecla("c"))).toBe(false);
  });
  it("o gesto e a tecla continuam chegando a quem os usa, e parar o evento no caminho não deixa o zoom passar", () => {
    const quem = vi.fn((ev: Event) => ev.stopPropagation());
    document.body.addEventListener("wheel", quem);
    document.body.addEventListener("keydown", quem);
    expect(recusado(roda(true))).toBe(true);
    expect(recusado(tecla("+"))).toBe(true);
    expect(quem).toHaveBeenCalledTimes(2);
    document.body.removeEventListener("wheel", quem);
    document.body.removeEventListener("keydown", quem);
  });
});
