// @vitest-environment jsdom
// 17c: o menu Exibir aberto na barra: as chaves se leem como caixas de marcar, com a tecla ao lado.

import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BarraDeMenus from "./BarraDeMenus";
import { montarMenus, type ContextoDosMenus } from "./menus";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nada = () => {};
const contexto = (p: Partial<ContextoDosMenus> = {}): ContextoDosMenus => ({
  norma: "abnt",
  modelos: [{ id: "abnt", nome: "ABNT", grupo: "apud" }],
  temaEscolhido: "sistema",
  painelAberto: "previa",
  estruturaRecolhida: false,
  verElementos: false,
  modoFoco: false,
  aoAlternarEstrutura: nada,
  aoAlternarVerElementos: nada,
  aoAlternarModoFoco: nada,
  podeCitar: true,
  exportando: false,
  temEscolhasDoAutor: false,
  aoVoltar: nada,
  aoExportar: nada,
  aoAbrirConfiguracoes: nada,
  aoAdicionarAAbertura: nada,
  aoEscolherTema: nada,
  aoTrocarNorma: nada,
  aoAlternarPainel: nada,
  desfazer: nada,
  refazer: nada,
  colar: nada,
  inserir: nada,
  ...p,
});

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

function abrirExibir(c: Partial<ContextoDosMenus> = {}) {
  act(() => raiz.render(createElement(BarraDeMenus, { menus: montarMenus(contexto(c)) })));
  const botao = Array.from(div.querySelectorAll<HTMLButtonElement>('[role="menubar"] > button')).find((b) => b.textContent === "Exibir");
  if (!botao) throw new Error("falta o botão Exibir");
  act(() => botao.click());
  return Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menu"] [role="menuitemcheckbox"]'));
}

describe("o menu Exibir aberto", () => {
  it("os itens são caixas de marcar, com a tecla ao lado e o que está ligado marcado", () => {
    const itens = abrirExibir();
    expect(itens.map((i) => i.querySelector(".ap-menu__rotulo")?.textContent)).toEqual(["Estrutura", "Prévia", "Referências", "Opções do bloco", "Ver elementos", "Modo foco"]);
    expect(itens.map((i) => i.querySelector(".ap-menu__atalho")?.textContent)).toEqual(["Alt+E", "Alt+P", "Alt+R", "Alt+O", "Alt+V", "Alt+M"]);
    expect(itens.map((i) => i.getAttribute("aria-keyshortcuts"))).toEqual(["Alt+E", "Alt+P", "Alt+R", "Alt+O", "Alt+V", "Alt+M"]);
    expect(itens.map((i) => i.getAttribute("aria-checked"))).toEqual(["true", "true", "false", "false", "false", "false"]);
  });

  it("escolher um item fecha o menu e chama a ação", () => {
    const aoAlternarModoFoco = vi.fn();
    const itens = abrirExibir({ aoAlternarModoFoco });
    act(() => itens[5].click());
    expect(aoAlternarModoFoco).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });
});

describe("os menus do cabeçalho na peça Menu (R6a; M-18)", () => {
  const nomes = () => Array.from(div.querySelectorAll<HTMLButtonElement>('[role="menubar"] > button'));
  const tecla = (el: Element, key: string) => act(() => void el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));

  it("a barra é uma parada só do Tab; ← e → andam entre os nomes", () => {
    act(() => raiz.render(createElement(BarraDeMenus, { menus: montarMenus(contexto()) })));
    expect(nomes().filter((b) => b.tabIndex === 0)).toHaveLength(1);
    nomes()[0].focus();
    tecla(nomes()[0], "ArrowRight");
    expect(document.activeElement).toBe(nomes()[1]);
    expect(nomes()[1].tabIndex).toBe(0);
    tecla(nomes()[1], "ArrowLeft");
    tecla(nomes()[0], "ArrowLeft");
    expect(document.activeElement).toBe(nomes()[nomes().length - 1]);
  });

  it("com um menu aberto, → abre o vizinho; Esc fecha e devolve o foco ao nome", () => {
    act(() => raiz.render(createElement(BarraDeMenus, { menus: montarMenus(contexto()) })));
    tecla(nomes()[0], "ArrowDown");
    expect(document.querySelector('[role="menu"]')?.getAttribute("aria-label")).toBe("Arquivo");
    tecla(document.activeElement!, "ArrowRight");
    expect(document.querySelector('[role="menu"]')?.getAttribute("aria-label")).toBe("Editar");
    tecla(document.activeElement!, "Escape");
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(nomes()[1]);
  });

  it("Arquivo tem “Importar…”, que abre a mesma janela de importar da tela Trabalhos", () => {
    const aoImportar = vi.fn();
    act(() => raiz.render(createElement(BarraDeMenus, { menus: montarMenus(contexto({ aoImportar })) })));
    act(() => nomes()[0].click());
    const importar = Array.from(document.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')).find((b) => b.textContent?.startsWith("Importar…"));
    expect(importar).toBeDefined();
    act(() => importar!.click());
    expect(aoImportar).toHaveBeenCalledTimes(1);
  });

  it("depois de um colar com o que não veio, Editar tem “Ver o que não veio do colar…” (o aviso some em 8 s)", () => {
    const ver = vi.fn();
    const itensDoEditar = (ctx: Parameters<typeof contexto>[0]) => montarMenus(contexto(ctx)).find((m) => m.id === "editar")!.itens.map((i) => ("rotulo" in i ? i.rotulo : ""));
    expect(itensDoEditar({})).not.toContain("Ver o que não veio do colar…");
    expect(itensDoEditar({ aoVerOQueNaoVeio: ver })).toContain("Ver o que não veio do colar…");
  });
});
