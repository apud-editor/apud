// @vitest-environment jsdom
// R8b, linha 50: o Ctrl+S nunca abre a janela de salvar do navegador embutido, nem fora do trabalho.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ligarOCtrlSDoPrograma } from "./ctrl-s";

const apertar = (mods: KeyboardEventInit) => {
  const ev = new KeyboardEvent("keydown", { key: "s", code: "KeyS", bubbles: true, cancelable: true, ...mods });
  document.body.dispatchEvent(ev);
  return ev.defaultPrevented;
};

describe("o Ctrl+S do programa", () => {
  it("tira a janela do navegador do Ctrl+S, e só dele", () => {
    const desligar = ligarOCtrlSDoPrograma();
    expect(apertar({ ctrlKey: true })).toBe(true);
    expect(apertar({ metaKey: true })).toBe(true);
    expect(apertar({})).toBe(false);
    expect(apertar({ ctrlKey: true, shiftKey: true })).toBe(false);
    desligar();
    expect(apertar({ ctrlKey: true })).toBe(false);
  });

  it("o App o liga uma vez, para todas as telas", () => {
    expect(readFileSync("src/App.tsx", "utf8")).toMatch(/ligarOCtrlSDoPrograma\(\)/);
  });
});
