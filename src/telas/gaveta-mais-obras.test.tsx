// @vitest-environment jsdom
// R8g, linha 74: na coluna Referências, "Importar…" e "Exportar…" moram no "⋯" ao lado de "Nova obra"; "Selecionar" e a ordem
// continuam à vista. O que se vê é conferido no Chrome (documentos/estado/R8g.md).
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BIBLIOTECA_VAZIA } from "../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { Referencia } from "../documento/modelo";
import Gaveta from "./Gaveta";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const livro = (id: string, sobrenome: string, titulo: string): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes: "A." }], titulo, data: { ano: 2020 } }) as unknown as Referencia;
const nada = () => {};
const loja = { estado: () => ({ tipo: "pronta", biblioteca: BIBLIOTECA_VAZIA }), atual: () => BIBLIOTECA_VAZIA, erroAoGravar: () => null, carregar: async () => ({ tipo: "pronta", biblioteca: BIBLIOTECA_VAZIA }), ouvir: () => () => {} } as unknown as LojaDaBiblioteca;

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
const gaveta = (referencias: Referencia[]) =>
  act(async () =>
    raiz.render(
      <Gaveta
        referencias={referencias}
        escolhas={[]}
        nomeDaNorma="ABNT"
        lerBlocos={() => []}
        mudancas={new EventTarget()}
        aoSalvar={nada}
        aoApagar={nada}
        aoAbrirEscolhas={nada}
        aoFechar={nada}
        aoCitar={nada}
        biblioteca={{ loja, arquivo: "T.apud", nome: "Relato", criadoEm: "2026-12-01T10:00:00Z", lerTrabalhos: async () => [], aoTrazer: nada, aoTrazerVarias: nada }}
      />,
    ),
  );
const botoes = () => Array.from(document.querySelectorAll<HTMLButtonElement>("button"));
const mais = () => botoes().find((b) => b.getAttribute("aria-label") === "Importar e exportar obras")!;
const itens = () => Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'));
const clicar = (el: HTMLElement) => act(async () => el.click());

describe("o ⋯ da coluna Referências", () => {
  it("a fileira tem “Nova obra” e o ⋯; “Importar…” e “Exportar…” não ficam à vista, e “Selecionar” (com a ordem) continua", async () => {
    await gaveta([livro("a", "Silva", "Um livro"), livro("b", "Souza", "Outro livro")]);
    const acoes = div.querySelector(".ob-g-acoes")!;
    expect(Array.from(acoes.querySelectorAll("button")).map((b) => b.getAttribute("aria-label") ?? b.textContent?.trim())).toEqual(["Nova obra", "Importar e exportar obras"]);
    expect(botoes().some((b) => b.textContent?.trim() === "Importar…" || b.textContent?.trim() === "Exportar…")).toBe(false);
    expect(botoes().some((b) => b.textContent?.includes("Selecionar"))).toBe(true);
    expect(botoes().some((b) => b.textContent?.includes("Autor (A–Z)"))).toBe(true);
  });

  it("o ⋯ abre um menu com Importar… e Exportar…; Exportar… abre a janela “Exportar obras”", async () => {
    await gaveta([livro("a", "Silva", "Um livro")]);
    await clicar(mais());
    expect(itens().map((i) => i.textContent?.trim().replace(/\s+/g, " "))).toEqual(expect.arrayContaining(["Importar…", "Exportar…"]));
    await clicar(itens().find((i) => i.textContent?.includes("Exportar…"))!);
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Exportar obras");
  });

  it("sem obras, “Exportar…” fica desativado", async () => {
    await gaveta([]);
    await clicar(mais());
    const exportar = itens().find((i) => i.textContent?.includes("Exportar…"))!;
    expect(exportar.getAttribute("aria-disabled") === "true" || (exportar as HTMLButtonElement).disabled).toBe(true);
  });
});
