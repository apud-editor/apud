// @vitest-environment jsdom
// Os caminhos entre a aba Anotações e as outras (R15c), na tela de início de verdade, com o que a prévia do navegador guarda.

import { act } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { montagem } from "../pecas/montar-no-teste";

const calma = (ms = 0) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));
const todos = (s: string) => Array.from(document.body.querySelectorAll<HTMLElement>(s));
const botao = (nome: string) => todos("button").find((b) => b.getAttribute("aria-label") === nome || b.textContent === nome)!;
const abaDeCima = () => document.body.querySelector("[aria-current=page], .tt-aba[aria-selected=true]")?.textContent;
const marcada = () => document.body.querySelector(".an-item[data-marcado] b")?.textContent;

describe("os caminhos das anotações", () => {
  const m = montagem();
  const caixas = Range.prototype.getClientRects;
  beforeAll(() => {
    // O jsdom não mede o texto.
    Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
    return () => void (Range.prototype.getClientRects = caixas);
  });
  beforeEach(async () => {
    // As lojas são do programa inteiro: cada teste começa com elas novas.
    vi.resetModules();
    localStorage.clear();
    const { exemploDeProva, guardadoDoExemplo } = await import("../anotacoes/tela/exemplo-de-prova");
    for (const [chave, valor] of Object.entries(guardadoDoExemplo(exemploDeProva()))) localStorage.setItem(chave, valor);
    const { default: Painel } = await import("./Painel");
    await m.desenhar(<Painel aoAbrir={() => {}} temaEscolhido="claro" aoEscolherTema={() => {}} />);
    await calma(50);
  });
  afterEach(() => localStorage.clear());

  it("“Anotações” é a quarta aba; com uma página aberta, o crédito dá lugar à barra de estado, e volta ao sair", async () => {
    expect(todos(".tt-abas button, [role=tablist] button, nav button").map((b) => b.textContent).slice(0, 4)).toEqual(["Trabalhos", "Modelos", "Biblioteca", "Anotações"]);
    expect(document.body.querySelector(".tt-pe")).not.toBeNull();
    await m.clicar(botao("Anotações"));
    await calma(50);
    expect(marcada()).toBe("Almeida");
    expect(document.body.querySelector(".tt-pe")).toBeNull();
    expect(document.body.querySelector(".an-estado")).not.toBeNull();
    await m.clicar(botao("Trabalhos"));
    await calma(50);
    expect(document.body.querySelector(".tt-pe")).not.toBeNull();
  });

  it("da página à obra na Biblioteca, e de volta à mesma página", async () => {
    await m.clicar(botao("Anotações"));
    await calma(50);
    await m.clicar(todos(".an-item").find((i) => i.textContent?.startsWith("IEU"))!);
    await m.clicar(botao("Ver na Biblioteca"));
    await calma(50);
    expect(abaDeCima()).toBe("Biblioteca");
    expect(document.body.textContent).toContain("Relatório sobre o uso das praças do centro");
    await m.clicar(botao("Voltar a “IEU (2024)”"));
    await calma(50);
    expect(abaDeCima()).toBe("Anotações");
    expect(marcada()).toBe("IEU");
  });

  it("da obra aberta na Biblioteca à página dela", async () => {
    await m.clicar(botao("Anotações"));
    await calma(50);
    await m.clicar(todos(".an-item").find((i) => i.textContent?.startsWith("Nunes"))!);
    await m.clicar(botao("Ver na Biblioteca"));
    await calma(50);
    // O botão da obra, e não a aba, que tem o mesmo nome.
    await m.clicar(todos("main button").find((b) => b.textContent === "Abrir anotações")!);
    await calma(50);
    expect(marcada()).toBe("Nunes");
  });

  it("do ⋯ de um trabalho à página dele, mesmo sem nenhuma anotação", async () => {
    const cartao = todos("[data-arquivo], .tt-cartao, .tr-cartao, li, article").find((c) => c.textContent?.includes("Estudo de caso") && c.querySelector("button[aria-haspopup=menu]"))!;
    await m.clicar(cartao.querySelector<HTMLElement>("button[aria-haspopup=menu]")!);
    await m.clicar(todos("[role=menuitem]").find((l) => l.textContent === "Anotações")!);
    await calma(50);
    expect(abaDeCima()).toBe("Anotações");
    expect(marcada()).toBe("Estudo de caso");
  });
});
