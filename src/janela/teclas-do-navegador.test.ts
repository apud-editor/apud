// @vitest-environment jsdom
// R24: o que o navegador embutido faria com estas teclas não acontece, em nenhuma tela. (A prova no Windows, scripts/prova-do-zoom.mjs,
// confere que o WebView2 obedece.)

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { segurarAsTeclasDoNavegador } from "./teclas-do-navegador";

let parar: () => void;
beforeEach(() => (parar = segurarAsTeclasDoNavegador()));
afterEach(() => {
  parar();
  document.body.innerHTML = "";
});

const apertar = (code: string, mods: KeyboardEventInit = {}) => {
  const ev = new KeyboardEvent("keydown", { code, key: /^F\d/.test(code) ? code : code.slice(3).toLowerCase(), bubbles: true, cancelable: true, ...mods });
  document.body.dispatchEvent(ev);
  return ev.defaultPrevented;
};
const ctrl = { ctrlKey: true };
const comShift = { ctrlKey: true, shiftKey: true };

describe("as teclas do navegador embutido", () => {
  it.each<[string, string, KeyboardEventInit]>([
    ["recarregar", "F5", {}],
    ["recarregar sem o guardado", "F5", ctrl],
    ["recarregar", "F5", { shiftKey: true }],
    ["recarregar", "KeyR", ctrl],
    ["recarregar", "KeyR", comShift],
    ["a navegação por cursor", "F7", {}],
    ["os downloads", "KeyJ", ctrl],
    ["imprimir", "KeyP", ctrl],
    ["imprimir", "KeyP", comShift],
    ["localizar de novo", "F3", {}],
    ["localizar de novo", "F3", { shiftKey: true }],
    ["localizar de novo", "KeyG", ctrl],
    ["localizar de novo", "KeyG", comShift],
    ["a busca do navegador", "KeyF", ctrl],
    ["o histórico", "KeyH", ctrl],
    ["abrir um arquivo", "KeyO", ctrl],
    ["outra janela", "KeyN", ctrl],
    ["outra janela", "KeyN", comShift],
    ["salvar a página", "KeyS", ctrl],
  ])("não deixa %s (%s %o)", (_oQue, code, mods) => {
    expect(apertar(code, mods)).toBe(true);
    if (mods.ctrlKey) expect(apertar(code, { ...mods, ctrlKey: false, metaKey: true })).toBe(true);
  });

  it("a letra sozinha, o AltGr e as outras teclas ficam como estão", () => {
    for (const code of ["KeyP", "KeyR", "KeyN", "KeyS", "KeyF", "KeyO", "KeyG", "KeyJ"]) {
      expect(apertar(code), code).toBe(false);
      expect(apertar(code, { ctrlKey: true, altKey: true }), `AltGr ${code}`).toBe(false);
    }
    for (const code of ["F1", "F2", "F6", "F10"]) expect(apertar(code), code).toBe(false);
    for (const code of ["KeyC", "KeyV", "KeyX", "KeyZ", "KeyA"]) expect(apertar(code, ctrl), code).toBe(false);
  });

  it("quem usa a tecla no programa a recebe ainda livre: o editor não atende uma tecla já recusada", () => {
    let recusada: boolean | null = null;
    const ouvir = (ev: KeyboardEvent) => (recusada = ev.defaultPrevented);
    document.addEventListener("keydown", ouvir);
    for (const [code, mods] of [["KeyN", ctrl], ["KeyN", comShift], ["KeyP", comShift], ["KeyP", ctrl], ["KeyF", ctrl], ["F3", {}], ["KeyO", ctrl], ["KeyS", ctrl]] as const) {
      recusada = null;
      apertar(code, mods);
      expect(recusada, code).toBe(false);
    }
    document.removeEventListener("keydown", ouvir);
  });

  it("a tecla que chega sem o código (um teclado na tela, o acesso remoto) também é segurada, pela letra", () => {
    for (const [key, mods] of [["F5", {}], ["r", ctrl], ["R", comShift], ["p", ctrl], ["F3", {}], ["n", ctrl]] as const) expect(apertar("", { key, ...mods }), key).toBe(true);
    expect(apertar("", { key: "p" })).toBe(false);
  });

  it("recarregar não passa nem quando alguém para a tecla no caminho", () => {
    const parada = document.body.appendChild(document.createElement("div"));
    parada.addEventListener("keydown", (ev) => ev.stopPropagation());
    const ev = new KeyboardEvent("keydown", { code: "F5", key: "F5", bubbles: true, cancelable: true });
    parada.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
  });

  it("vale nas duas janelas do programa", () => {
    for (const entrada of ["src/main.tsx", "src/anotar-lendo.tsx"]) expect(readFileSync(entrada, "utf8"), entrada).toMatch(/^segurarAsTeclasDoNavegador\(\);$/m);
  });
});
