// @vitest-environment jsdom
// A aba Biblioteca da gaveta (R6j, M-48): várias obras entram de uma vez, pelo "Selecionar" e o cartão do pé, cada uma com
// um código que não colide com o das outras.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BIBLIOTECA_VAZIA, gravarNaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { Referencia } from "../documento/modelo";
import BibliotecaNaGaveta from "./BibliotecaNaGaveta";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const A = "2026-11-20T18:40:00.000Z";
const AGORA = "2026-12-02T12:00:00.000Z";
const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "Ana" }], titulo, data: { ano: 2019 } }) as Referencia;

function tresObras(): Biblioteca {
  let b = BIBLIOTECA_VAZIA;
  const feitas: Referencia[] = [];
  let s = 0.1;
  for (const r of [livro("a", "Silva", "Um"), livro("b", "Costa", "Dois"), livro("c", "Lima", "Três")]) {
    const g = gravarNaBiblioteca(b, r, { trabalho: A, doTrabalho: feitas, agora: AGORA, sorteio: () => (s = (s + 0.29) % 1) });
    b = g.biblioteca;
    feitas.push(g.obra);
  }
  return b;
}

describe("a aba Biblioteca da gaveta: várias de uma vez (R6j)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  beforeEach(() => {
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
  });
  const botao = (texto: string) => Array.from(div.querySelectorAll("button")).find((b) => b.textContent?.trim() === texto);

  it("Selecionar, escolher duas e “Usar neste trabalho”: as duas entram juntas, com códigos diferentes", async () => {
    const aoTrazer = vi.fn();
    const b = tresObras();
    const ja: Referencia = { ...livro("r1", "Outro", "Já estava"), id: "r1" };
    await act(async () =>
      raiz.render(<BibliotecaNaGaveta loja={{} as LojaDaBiblioteca} estado={{ tipo: "pronta", biblioteca: b }} biblioteca={b} aberto={{ arquivo: "B.apud", nome: "Relato", criadoEm: "2026-12-01T10:00:00.000Z", referencias: [ja] }} lerTrabalhos={async () => []} aoTrazer={aoTrazer} />),
    );
    await act(async () => div.querySelector<HTMLButtonElement>('button[aria-label="Selecionar obras da biblioteca"]')!.click());
    const circulos = Array.from(div.querySelectorAll<HTMLElement>('[role="checkbox"]'));
    expect(circulos).toHaveLength(3);
    await act(async () => circulos[0].click());
    await act(async () => circulos[2].click());
    expect(div.textContent).toContain("2 obras escolhidas");
    await act(async () => botao("Usar neste trabalho")!.click());
    expect(aoTrazer).toHaveBeenCalledTimes(1);
    const entraram = aoTrazer.mock.calls[0][0] as Referencia[];
    expect(entraram).toHaveLength(2);
    expect(new Set([...entraram.map((r) => r.id), "r1"]).size).toBe(3);
    expect(entraram.every((r) => r.biblioteca?.codigo)).toBe(true);
    expect(div.textContent).toContain("2 obras entraram neste trabalho.");
    expect(div.querySelector('[role="checkbox"]')).toBeNull();
  });

  it("uma obra só: o botão “Usar” da linha", async () => {
    const aoTrazer = vi.fn();
    const b = tresObras();
    await act(async () => raiz.render(<BibliotecaNaGaveta loja={{} as LojaDaBiblioteca} estado={{ tipo: "pronta", biblioteca: b }} biblioteca={b} aberto={{ arquivo: "B.apud", nome: "Relato", criadoEm: "2026-12-01T10:00:00.000Z", referencias: [] }} lerTrabalhos={async () => []} aoTrazer={aoTrazer} />));
    await act(async () => div.querySelector<HTMLButtonElement>('button[aria-label^="Usar Costa"]')!.click());
    expect((aoTrazer.mock.calls[0][0] as Referencia[]).map((r) => r.titulo)).toEqual(["Dois"]);
    expect(div.textContent).toContain("Costa (2019) entrou neste trabalho.");
  });
});
