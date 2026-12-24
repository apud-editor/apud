// @vitest-environment jsdom
// R8a (linha 10): depois de um item de Exibir, Editar ou Arquivo, o foco volta ao texto (com o cursor onde estava), e a próxima
// letra entra. Quem abriu o menu de fora do texto volta para onde estava. Antes, o foco ficava no nome do menu.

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
  painelAberto: null,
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
  aoAbrirPreferencias: nada,
  aoTrocarNorma: nada,
  aoAlternarPainel: nada,
  desfazer: nada,
  refazer: nada,
  colar: nada,
  copiar: nada,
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

function montar(c: Partial<ContextoDosMenus>, devolverOCursor: () => void) {
  act(() =>
    raiz.render(
      createElement("div", null, [
        createElement("button", { key: "fora", id: "fora" }, "Estrutura"),
        createElement("div", { key: "texto", id: "texto", className: "ProseMirror", contentEditable: true, tabIndex: 0 }),
        createElement(BarraDeMenus, { key: "barra", menus: montarMenus(contexto(c)), devolverOCursor }),
      ]),
    ),
  );
}
const nome = (rotulo: string) => Array.from(div.querySelectorAll<HTMLButtonElement>('[role="menubar"] > button')).find((b) => b.textContent === rotulo)!;
const item = (rotulo: string) => Array.from(document.querySelectorAll<HTMLButtonElement>("[data-linha]")).find((b) => b.querySelector(".ap-menu__rotulo")?.textContent === rotulo)!;

describe("o foco depois de um item de menu", () => {
  it.each([
    ["Exibir", "Ver elementos"],
    ["Editar", "Colar só o texto"],
    ["Arquivo", "Exportar…"],
    ["Modelo", "Página e numeração…"],
  ])("%s › %s: o cursor volta ao texto (e não fica no nome do menu)", (menu, rotulo) => {
    const devolverOCursor = vi.fn();
    montar({}, devolverOCursor);
    div.querySelector<HTMLElement>("#texto")!.focus();
    act(() => nome(menu).focus());
    act(() => nome(menu).click());
    act(() => item(rotulo).click());
    expect(devolverOCursor).toHaveBeenCalledTimes(1);
  });

  it("a ação corre depois de o foco voltar (o que abre uma janela a vê fechar e voltar para o texto)", () => {
    const ordem: string[] = [];
    montar({ aoAlternarVerElementos: () => ordem.push("acao") }, () => ordem.push("foco"));
    div.querySelector<HTMLElement>("#texto")!.focus();
    act(() => nome("Exibir").click());
    act(() => item("Ver elementos").click());
    expect(ordem).toEqual(["foco", "acao"]);
  });

  it("quem abriu o menu de fora do texto volta para onde estava", () => {
    const devolverOCursor = vi.fn();
    const aoAlternarEstrutura = vi.fn();
    montar({ aoAlternarEstrutura }, devolverOCursor);
    const fora = div.querySelector<HTMLButtonElement>("#fora")!;
    act(() => fora.focus());
    act(() => nome("Exibir").focus());
    act(() => nome("Exibir").click());
    act(() => item("Estrutura").click());
    expect(aoAlternarEstrutura).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(fora);
    expect(devolverOCursor).not.toHaveBeenCalled();
  });

  it("o Esc continua devolvendo o foco ao nome do menu", () => {
    montar({}, vi.fn());
    div.querySelector<HTMLElement>("#texto")!.focus();
    act(() => nome("Exibir").focus());
    act(() => nome("Exibir").click());
    act(() => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(document.activeElement).toBe(nome("Exibir"));
  });

  // R18a: o foco de "Inserir" entra na busca, e as setas morriam ali.
  it("→ e ← passam de “Inserir” ao vizinho com a busca vazia; com texto, andam no texto", () => {
    montar({}, vi.fn());
    const teclar = (key: string) => {
      const ev = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      act(() => void document.activeElement!.dispatchEvent(ev));
      return ev;
    };
    const abertos = () => Array.from(div.querySelectorAll('[role="menubar"] > button[aria-expanded="true"]')).map((b) => b.textContent);
    const nomes = Array.from(div.querySelectorAll('[role="menubar"] > button')).map((b) => b.textContent!);
    const i = nomes.indexOf("Inserir");
    for (const [tecla, vizinho] of [
      ["ArrowRight", nomes[i + 1]],
      ["ArrowLeft", nomes[i - 1]],
    ]) {
      act(() => nome("Inserir").click());
      expect(document.activeElement?.tagName).toBe("INPUT");
      teclar(tecla);
      expect(abertos()).toEqual([vizinho]);
    }
    act(() => nome("Inserir").click());
    const busca = document.activeElement as HTMLInputElement;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(busca, "nota");
      busca.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(teclar("ArrowLeft").defaultPrevented).toBe(false);
    expect(abertos()).toEqual(["Inserir"]);
  });
});
