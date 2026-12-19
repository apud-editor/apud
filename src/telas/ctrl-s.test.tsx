// @vitest-environment jsdom
// R8b, linha 50: o Ctrl+S nunca abre a janela de salvar do navegador embutido, nem fora do trabalho.

import { readFileSync } from "node:fs";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { ligarOCtrlSDoPrograma, useCtrlSDoTrabalho } from "./ctrl-s";
import { Situacao } from "./TelaDoTrabalho";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

  it("no trabalho, salva na hora, uma vez só ao segurar a tecla, e não salva no Editor de modelo (que tem o dele)", () => {
    const salvar = vi.fn();
    function Tela({ ligado }: { ligado: boolean }) {
      useCtrlSDoTrabalho(ligado, salvar);
      return null;
    }
    const div = document.createElement("div");
    const raiz = createRoot(div);
    act(() => raiz.render(<Tela ligado />));
    expect(apertar({ ctrlKey: true })).toBe(true);
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(apertar({ ctrlKey: true, repeat: true })).toBe(true);
    expect(salvar).toHaveBeenCalledTimes(1);
    apertar({ ctrlKey: true, altKey: true });
    expect(salvar).toHaveBeenCalledTimes(1);
    act(() => raiz.render(<Tela ligado={false} />));
    apertar({ ctrlKey: true });
    expect(salvar).toHaveBeenCalledTimes(1);
    act(() => raiz.unmount());
  });

  it("o ponto do “Salvo” pulsa de novo a cada Ctrl+S, mesmo sem ter visto “Salvando”", () => {
    const div = document.createElement("div");
    const raiz = createRoot(div);
    const salvo = { tipo: "salvo" as const, quando: new Date(2026, 11, 19, 15, 0) };
    act(() => raiz.render(<Situacao s={salvo} />));
    const antes = div.querySelector(".mk-ponto")!;
    expect(antes.getAttribute("data-pulsa")).toBe("nao");
    act(() => raiz.render(<Situacao s={salvo} pulso={1} />));
    const depois = div.querySelector(".mk-ponto")!;
    expect(depois.getAttribute("data-pulsa")).toBe("sim");
    // Um ponto novo: a animação recomeça.
    expect(depois).not.toBe(antes);
    act(() => raiz.render(<Situacao s={salvo} pulso={2} />));
    expect(div.querySelector(".mk-ponto")).not.toBe(depois);
    act(() => raiz.unmount());
  });

  it("o App o liga uma vez, para todas as telas", () => {
    expect(readFileSync("src/App.tsx", "utf8")).toMatch(/ligarOCtrlSDoPrograma\(\)/);
  });
});
