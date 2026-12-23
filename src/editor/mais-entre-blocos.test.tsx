// @vitest-environment jsdom
// R14g: o "+" no vão entre dois blocos, e a margem vazia enquanto se escreve.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import type { Bloco } from "../documento/modelo";
import Editor from "./Editor";
import { desfazer } from "./historico-unico";
import { cabeUmParagrafo, vaoPerto, type Vao } from "./mais-entre-blocos";
import { TitulosDoTrabalho } from "./titulos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("o vão perto do mouse", () => {
  const vaos: Vao[] = [
    { indice: 1, de: 100, ate: 110 },
    { indice: 2, de: 200, ate: 280 },
    { indice: 3, de: 300, ate: 310 },
  ];
  it("até 16 px do meio do vão; mais longe, nada", () => {
    expect(vaoPerto(vaos, 105 - 16)?.indice).toBe(1);
    expect(vaoPerto(vaos, 105 + 16)?.indice).toBe(1);
    expect(vaoPerto(vaos, 105 - 17)).toBeNull();
    expect(vaoPerto(vaos, 150)).toBeNull();
  });
  it("um vão mais alto que isso conta inteiro, e entre dois vale o mais perto", () => {
    expect(vaoPerto(vaos, 202)?.indice).toBe(2);
    expect(vaoPerto(vaos, 294)?.indice).toBe(3);
  });
});

const p = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
const tabela = (titulo: string): Bloco => ({ tipo: "tabela", id: titulo, linhas: [[[{ texto: "a" }]], [[{ texto: "1" }]]], cabecalho: 1, titulo: [{ texto: titulo }], fonte: [] });
const blocos = [
  p("Primeiro."),
  p("Segundo."),
  tabela("Uma"),
  tabela("Outra"),
  { tipo: "titulo", nivel: 2, trechos: [{ texto: "Título" }] },
  { tipo: "figura", id: "fig", imagem: "m", titulo: [{ texto: "Mapa" }], fonte: [] },
  { tipo: "quebra" },
  { tipo: "lista", itens: [{ nivel: 1, trechos: [{ texto: "um" }] }, { nivel: 1, trechos: [{ texto: "dois" }] }] },
  p("Último."),
] as unknown as Bloco[];

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ALTURA = 50;
const PASSO = 60;
const NO_TEXTO = 300;
const NA_MARGEM = 60;

describe('o "+" e a margem, na tela', () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const guardados = { quadro: globalThis.requestAnimationFrame, medida: Element.prototype.getBoundingClientRect, range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, daRange: Range.prototype.getBoundingClientRect, rolar: window.scrollBy };
  const caixa = (top: number, height: number, left = 100, width = 500) => ({ top, bottom: top + height, left, right: left + width, width, height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

  beforeEach(async () => {
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => f(0), 0) as unknown as number) as typeof requestAnimationFrame;
    window.scrollBy = () => {};
    // Cada bloco do topo tem 50 px, com 10 px de vão: o bloco i vai de 60·i a 60·i + 50.
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.classList.contains("ProseMirror")) return caixa(0, 2000);
      const pai = this.parentElement;
      if (pai?.classList.contains("ProseMirror")) {
        const irmaos = Array.from(pai.children).filter((el) => !el.classList.contains("ProseMirror-trailingBreak"));
        return caixa(irmaos.indexOf(this) * PASSO, ALTURA);
      }
      return caixa(0, 0, 0, 0);
    };
    Range.prototype.getClientRects = () => [caixa(0, 10)] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [caixa(0, 10)] as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => caixa(0, 10);
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarModelo("abnt.txt"), "disciplina");
    await act(async () => raiz.render(<Editor inicial={blocos as never} titulos={titulos} />));
    await act(async () => void (await espera(20)));
  });
  afterEach(() => {
    act(() => raiz.unmount());
    div.remove();
    globalThis.requestAnimationFrame = guardados.quadro;
    Element.prototype.getBoundingClientRect = guardados.medida;
    Element.prototype.getClientRects = guardados.elemento;
    Range.prototype.getClientRects = guardados.range;
    Range.prototype.getBoundingClientRect = guardados.daRange;
    window.scrollBy = guardados.rolar;
  });

  const folha = () => div.querySelector(".ProseMirror")!.closest<HTMLElement>(".folha")!;
  const editor = () => (div.querySelector(".ProseMirror") as unknown as { editor: EditorTipTap }).editor;
  const engrenagem = () => div.querySelector<HTMLElement>(".engrenagem")!;
  const mais = () => div.querySelector<HTMLButtonElement>(".mais-entre-blocos");
  const escondidos = () => [".alca", ".engrenagem"].map((s) => div.querySelector(s)!.hasAttribute("data-escondida"));
  const tipos = () => (editor().getJSON().content ?? []).map((b) => b.type);
  const mouse = (clientX: number, clientY: number, buttons = 0) =>
    act(async () => {
      folha().dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX, clientY, buttons }));
      await espera(10);
    });
  const vaoDepoisDo = (i: number) => i * PASSO + ALTURA + 5;
  const digitar = (texto: string) => act(async () => void editor().commands.insertContentAt(2, texto));

  it("sem o mouse na folha, a alça e o ⚙ não aparecem; com ele num bloco, aparecem nesse bloco", async () => {
    expect(escondidos()).toEqual([true, true]);
    await mouse(NO_TEXTO, PASSO + 20);
    expect(escondidos()).toEqual([false, false]);
    expect(engrenagem().style.top).toBe(`${PASSO}px`);
    await act(async () => void folha().dispatchEvent(new MouseEvent("mouseleave")));
    expect(escondidos()).toEqual([true, true]);
  });

  it("ao digitar, tudo some; o texto que anda debaixo do mouse parado não traz de volta; o mouse que anda, sim", async () => {
    await mouse(NA_MARGEM, vaoDepoisDo(0));
    expect(mais()).not.toBeNull();
    await digitar("x");
    expect(escondidos()).toEqual([true, true]);
    expect(mais()).toBeNull();
    await mouse(NA_MARGEM, vaoDepoisDo(0));
    expect(escondidos()).toEqual([true, true]);
    expect(mais()).toBeNull();
    await mouse(NO_TEXTO, PASSO + 21);
    expect(escondidos()).toEqual([false, false]);
    expect(engrenagem().style.top).toBe(`${PASSO}px`);
  });

  it('com o mouse no texto, o "+" nunca aparece, nem com um botão do mouse apertado', async () => {
    for (let y = 0; y < blocos.length * PASSO; y += 7) {
      await mouse(NO_TEXTO, y);
      expect(mais()).toBeNull();
    }
    await mouse(NA_MARGEM, vaoDepoisDo(0), 1);
    expect(mais()).toBeNull();
  });

  it('com a janelinha do ⚙ aberta, o "+" não aparece, e o ⚙ fica', async () => {
    await mouse(NO_TEXTO, 20);
    await act(async () => engrenagem().click());
    await mouse(NA_MARGEM, vaoDepoisDo(1));
    expect(mais()).toBeNull();
    expect(escondidos()).toEqual([false, false]);
  });

  it('o "+" fica no meio do vão, com o nome certo e sem dica; com o mouse nele, a linha aparece e a alça e o ⚙ somem', async () => {
    await mouse(NA_MARGEM, vaoDepoisDo(0));
    expect(mais()!.style.top).toBe(`${vaoDepoisDo(0) - 12}px`);
    expect(mais()!.getAttribute("aria-label")).toBe("Adicionar um parágrafo aqui");
    expect(mais()!.hasAttribute("title") || mais()!.hasAttribute("data-dica")).toBe(false);
    expect(div.querySelector(".linha-do-mais")).toBeNull();
    await act(async () => void mais()!.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(div.querySelector(".linha-do-mais")).not.toBeNull();
    expect(escondidos()).toEqual([true, true]);
  });

  it.each([
    ["dois parágrafos", 0],
    ["um parágrafo e uma tabela", 1],
    ["duas tabelas", 2],
    ["uma tabela e um título", 3],
    ["um título e uma figura", 4],
    ["uma figura e uma quebra de página", 5],
    ["uma quebra de página e uma lista", 6],
    ["uma lista e um parágrafo", 7],
    ["o último bloco e o fim", 8],
  ])("entre %s: o clique põe um parágrafo vazio ali, com o cursor dentro, e um Ctrl+Z o tira", async (_, i) => {
    const antes = editor().getJSON();
    const eram = tipos();
    await mouse(NA_MARGEM, vaoDepoisDo(i));
    expect(mais()).not.toBeNull();
    await act(async () => mais()!.click());
    expect(tipos()).toEqual([...eram.slice(0, i + 1), "paragraph", ...eram.slice(i + 1)]);
    const { $from, empty } = editor().state.selection;
    expect([empty, $from.index(0), $from.parent.type.name, $from.parent.content.size]).toEqual([true, i + 1, "paragraph", 0]);
    expect(mais()).toBeNull();
    await act(async () => void desfazer(editor().view));
    expect(editor().getJSON()).toEqual(antes);
  });

  it("não há vão antes do primeiro bloco nem depois do fim", () => {
    const { state } = editor();
    expect(cabeUmParagrafo(state, 0)).toBe(false);
    expect(cabeUmParagrafo(state, state.doc.childCount)).toBe(true);
    expect(cabeUmParagrafo(state, state.doc.childCount + 1)).toBe(false);
  });
});
