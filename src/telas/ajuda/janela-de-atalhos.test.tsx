// @vitest-environment jsdom
// A janela "Atalhos do teclado" (R8f, linha 71): a busca, o Esc e o F1 de todas as telas.

import { readFileSync } from "node:fs";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { montagem } from "../../pecas/montar-no-teste";
import { AjudaDoApp, ligarOF1, pedirAjuda } from "./AjudaDoApp";
import { JanelaDeAtalhos } from "./JanelaDeAtalhos";

const m = montagem();

/** Escreve no campo como o teclado (o React ouve o "input"). */
const escrever = (campo: HTMLInputElement, texto: string) =>
  act(async () => {
    campo.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, texto);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
const busca = () => document.querySelector<HTMLInputElement>('.at-busca input[type="search"]')!;
const grupos = () => Array.from(document.querySelectorAll(".at-grupo__nome")).map((h) => h.textContent);
const acoes = () => Array.from(document.querySelectorAll(".at-linha__acao")).map((d) => d.textContent);

describe("a janela “Atalhos do teclado”", () => {
  it("mostra os cinco grupos, com o que faz e as teclas", async () => {
    await m.desenhar(<JanelaDeAtalhos aoFechar={() => {}} />);
    expect(document.querySelector('[role="dialog"]')?.getAttribute("aria-label") ?? document.querySelector('[role="dialog"] h2')?.textContent).toMatch(/Atalhos do teclado/);
    expect(grupos()).toEqual(["Escrever", "Inserir", "Citar", "Ver", "O programa"]);
    const nota = Array.from(document.querySelectorAll(".at-linha")).find((l) => l.querySelector("dt")?.textContent === "Nota de rodapé");
    expect(nota?.querySelector("dd")?.textContent).toBe("Alt+N");
  });

  it("a busca filtra; sem nada, diz que não achou", async () => {
    await m.desenhar(<JanelaDeAtalhos aoFechar={() => {}} />);
    await escrever(busca(), "nota");
    expect(acoes()).toContain("Nota de rodapé");
    expect(acoes()).not.toContain("Prévia");
    await escrever(busca(), "zzz");
    expect(document.querySelector(".at-nada")?.textContent).toBe("Nenhum atalho para “zzz”.");
  });

  it("Esc com texto na busca limpa a busca; o Esc seguinte fecha", async () => {
    const aoFechar = vi.fn();
    await m.desenhar(<JanelaDeAtalhos aoFechar={aoFechar} />);
    await escrever(busca(), "nota");
    await m.tecla(busca(), "Escape");
    expect(aoFechar).not.toHaveBeenCalled();
    expect(busca().value).toBe("");
    expect(grupos()).toHaveLength(5);
    await m.tecla(busca(), "Escape");
    expect(aoFechar).toHaveBeenCalledOnce();
  });
});

describe("o F1 e o menu Ajuda (R8f)", () => {
  afterEach(() => document.querySelectorAll('[data-teste-janela]').forEach((e) => e.remove()));
  const f1 = (mods: KeyboardEventInit = {}) => {
    const ev = new KeyboardEvent("keydown", { key: "F1", code: "F1", bubbles: true, cancelable: true, ...mods });
    document.body.dispatchEvent(ev);
    return ev.defaultPrevented;
  };

  it("o F1 abre os atalhos, nunca a ajuda do navegador, e espera com outra janela aberta na frente", () => {
    const abrir = vi.fn();
    const desligar = ligarOF1(abrir);
    expect(f1()).toBe(true);
    expect(abrir).toHaveBeenCalledOnce();
    expect(f1({ ctrlKey: true })).toBe(false);
    const outra = document.createElement("div");
    outra.setAttribute("role", "dialog");
    outra.setAttribute("aria-modal", "true");
    outra.setAttribute("data-teste-janela", "");
    document.body.appendChild(outra);
    expect(f1()).toBe(true);
    expect(abrir).toHaveBeenCalledOnce();
    outra.remove();
    desligar();
    expect(f1()).toBe(false);
  });

  it("um lugar só, perto da raiz, abre os atalhos pelo F1 e o “Sobre o Apud” pelo menu, em qualquer tela", async () => {
    await m.desenhar(<AjudaDoApp />);
    await act(async () => void f1());
    expect(grupos()).toHaveLength(5);
    await m.tecla(busca(), "Escape");
    expect(document.querySelector(".at-janela")).toBeNull();
    await act(async () => pedirAjuda("sobre"));
    expect(document.body.textContent).toMatch(/citeproc-js/);
    expect(readFileSync("src/App.tsx", "utf8")).toMatch(/<AjudaDoApp \/>/);
  });
});
