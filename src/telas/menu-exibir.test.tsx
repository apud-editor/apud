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
  aoAbrirPagina: nada,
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
  const botao = Array.from(div.querySelectorAll<HTMLButtonElement>('[role="menubar"] > div > button')).find((b) => b.textContent === "Exibir");
  if (!botao) throw new Error("falta o botão Exibir");
  act(() => botao.click());
  return Array.from(div.querySelectorAll<HTMLButtonElement>('[role="menu"] [role="menuitemcheckbox"]'));
}

describe("o menu Exibir aberto", () => {
  it("os itens são caixas de marcar, com a tecla ao lado e o que está ligado marcado", () => {
    const itens = abrirExibir();
    expect(itens.map((i) => i.querySelector(".mn-rotulo")?.textContent)).toEqual(["Estrutura", "Prévia", "Referências", "Opções do bloco", "Ver elementos", "Modo foco"]);
    expect(itens.map((i) => i.querySelector(".mn-atalho")?.textContent)).toEqual(["Alt+E", "Alt+P", "Alt+R", "Alt+O", "Alt+V", "Alt+M"]);
    expect(itens.map((i) => i.getAttribute("aria-keyshortcuts"))).toEqual(["Alt+E", "Alt+P", "Alt+R", "Alt+O", "Alt+V", "Alt+M"]);
    expect(itens.map((i) => i.getAttribute("aria-checked"))).toEqual(["true", "true", "false", "false", "false", "false"]);
  });

  it("escolher um item fecha o menu e chama a ação", () => {
    const aoAlternarModoFoco = vi.fn();
    const itens = abrirExibir({ aoAlternarModoFoco });
    act(() => itens[5].click());
    expect(aoAlternarModoFoco).toHaveBeenCalledTimes(1);
    expect(div.querySelector('[role="menu"]')).toBeNull();
  });
});
