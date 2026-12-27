// @vitest-environment jsdom
// R24: o Ctrl+F fora do trabalho leva à busca da tela, ou à da janela aberta na frente.

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ligarABuscaDaTela } from "./busca-da-tela";

const busca = (id: string) => `<span class="ap-campo ap-busca"><input id="${id}" type="search" value="abc"></span>`;
let desligar: () => void;
beforeEach(() => (desligar = ligarABuscaDaTela()));
afterEach(() => {
  desligar();
  document.body.innerHTML = "";
});
const apertar = (mods: KeyboardEventInit = { ctrlKey: true }) => {
  const ev = new KeyboardEvent("keydown", { key: "f", code: "KeyF", bubbles: true, cancelable: true, ...mods });
  document.body.dispatchEvent(ev);
  return ev.defaultPrevented;
};

describe("o Ctrl+F na tela inicial", () => {
  it("leva à busca da tela, com o que está escrito nela marcado", () => {
    document.body.innerHTML = `<main>${busca("trabalhos")}</main>`;
    expect(apertar()).toBe(true);
    const campo = document.getElementById("trabalhos") as HTMLInputElement;
    expect(document.activeElement).toBe(campo);
    expect([campo.selectionStart, campo.selectionEnd]).toEqual([0, 3]);
  });

  it("não leva à busca escondida, nem à que está atrás de uma janela", () => {
    document.body.innerHTML = `<main><div hidden>${busca("escondida")}</div>${busca("tela")}</main>`;
    apertar();
    expect(document.activeElement?.id).toBe("tela");
    (document.activeElement as HTMLElement).blur();
    document.body.insertAdjacentHTML("beforeend", '<div role="dialog" aria-modal="true" id="janela"></div>');
    expect(apertar()).toBe(false);
    expect(document.activeElement).toBe(document.body);
    document.getElementById("janela")!.innerHTML = busca("da-janela");
    apertar();
    expect(document.activeElement?.id).toBe("da-janela");
  });

  it("não mexe com quem já atendeu (o Localizar do trabalho) nem com outras teclas", () => {
    document.body.innerHTML = busca("tela");
    for (const mods of [{}, { ctrlKey: true, shiftKey: true }, { ctrlKey: true, altKey: true }, { altKey: true }]) expect(apertar(mods)).toBe(false);
    document.body.addEventListener("keydown", (ev) => ev.preventDefault(), { once: true });
    apertar();
    expect(document.activeElement).toBe(document.body);
  });

  it("espera quem atende no documento, mesmo que ele tenha chegado depois (o trabalho abre depois do programa)", () => {
    document.body.innerHTML = busca("tela");
    const doTrabalho = (ev: Event) => ev.preventDefault();
    document.addEventListener("keydown", doTrabalho);
    apertar();
    document.removeEventListener("keydown", doTrabalho);
    expect(document.activeElement).toBe(document.body);
  });

  it("liga uma vez, antes de quem segura as teclas do navegador (os dois ouvem a janela, na ordem em que chegam)", () => {
    expect(readFileSync("src/main.tsx", "utf8")).toMatch(/^ligarABuscaDaTela\(\);\nsegurarAsTeclasDoNavegador\(\);$/m);
  });
});
