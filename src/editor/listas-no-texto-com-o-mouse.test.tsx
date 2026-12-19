// @vitest-environment jsdom
// R7u-1: clicar numa linha das listas que abrem no texto vale o mesmo que o Enter: o "@", o ";" (outra obra), a "/" e o "#"
// (a referência cruzada). Antes, a peça `Menu` fechava a lista (e o controle esquecia o comando) antes de escolher, e o
// clique não fazia nada. O teste clica na linha (não chama `confirmar`) e confere o texto, o foco e o cursor.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Editor as EditorTipTap } from "@tiptap/core";
import type { Referencia } from "../documento/modelo";
import { carregarModelo } from "../../scripts/prova-lib";
import Editor from "./Editor";
import { TitulosDoTrabalho } from "./titulos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const obras = [
  { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Um livro de Silva", data: { ano: 2019 } },
  { id: "santos", tipo: "livro", autores: [{ sobrenome: "Santos", prenomes: "Beto" }], titulo: "Outro livro", data: { ano: 2021 } },
] as unknown as Referencia[];

const vazio = [{ tipo: "paragrafo", trechos: [{ texto: "" }] }] as never;
const comCitacao = [{ tipo: "paragrafo", trechos: [{ citacao: { tipo: "parenteses", obras: [{ referencia: "silva" }] } }] }] as never;
const comTabela = [
  { tipo: "paragrafo", trechos: [{ texto: "" }] },
  { tipo: "tabela", id: "tab", linhas: [[[{ texto: "a" }]], [[{ texto: "1" }]]], cabecalho: 1, titulo: [{ texto: "Dados" }], fonte: [] },
] as never;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("clicar numa linha das listas do texto vale o mesmo que o Enter (R7u-1)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let observador: MutationObserver;
  const quadro = globalThis.requestAnimationFrame;
  const guardados = { range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect, rolar: window.scrollBy };
  beforeEach(() => {
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => f(0), 0) as unknown as number) as typeof requestAnimationFrame;
    const retangulo = { top: 0, bottom: 10, left: 0, right: 10, width: 10, height: 10, x: 0, y: 0, toJSON: () => ({}) };
    window.scrollBy = () => {};
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    observador = new MutationObserver(() => div.querySelector(".ProseMirror")?.setAttribute("tabindex", "0"));
    observador.observe(div, { childList: true, subtree: true });
  });
  afterEach(() => {
    observador.disconnect();
    globalThis.requestAnimationFrame = quadro;
    Range.prototype.getClientRects = guardados.range;
    Element.prototype.getClientRects = guardados.elemento;
    Range.prototype.getBoundingClientRect = guardados.medida;
    window.scrollBy = guardados.rolar;
    act(() => raiz.unmount());
    div.remove();
  });

  async function abrirOTexto(inicial: unknown, cursorNoFimDoPrimeiro = false) {
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarModelo("abnt.txt"), "disciplina");
    await act(async () => raiz.render(<Editor inicial={inicial as never} lerReferencias={() => obras} titulos={titulos} />));
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    await act(async () => {
      texto.focus();
      await espera(20);
    });
    const editor = (texto as unknown as { editor: EditorTipTap }).editor;
    if (cursorNoFimDoPrimeiro) {
      await act(async () => {
        editor.commands.setTextSelection(editor.state.doc.firstChild!.nodeSize - 1);
        await espera(10);
      });
    }
    return { texto, editor };
  }
  const digitar = (editor: EditorTipTap, caracteres: string) =>
    act(async () => {
      editor.view.dispatch(editor.state.tr.insertText(caracteres));
      await espera(40);
    });
  const linhas = () => Array.from(div.ownerDocument.querySelectorAll<HTMLElement>("[role=listbox].ap-menu__lista [role=option]"));
  const clicar = (linha: HTMLElement) =>
    act(async () => {
      linha.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      linha.click();
      await espera(40);
    });

  it("“@”: clicar na obra insere a citação, com o cursor depois dela e o foco no texto", async () => {
    const { texto, editor } = await abrirOTexto(vazio);
    await digitar(editor, "@silva");
    const silva = linhas().find((l) => l.textContent?.includes("Silva"));
    expect(silva).toBeDefined();
    await clicar(silva!);
    expect(JSON.stringify(editor.getJSON())).toContain('"type":"citacao"');
    expect(editor.state.doc.textContent).not.toContain("@silva");
    expect(div.ownerDocument.querySelector("[role=listbox].ap-menu__lista")).toBeNull();
    expect(document.activeElement).toBe(texto);
    // O cursor fica depois da citação: o que se digita agora entra no texto, e não dentro da citação.
    await digitar(editor, "x");
    expect(editor.state.doc.textContent.endsWith("x")).toBe(true);
  });

  it("“@”: clicar em “Nova obra” fecha a lista e pede o cadastro (como o Enter)", async () => {
    const pedidos: unknown[] = [];
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarModelo("abnt.txt"), "disciplina");
    await act(async () => raiz.render(<Editor inicial={vazio} lerReferencias={() => obras} titulos={titulos} aoCadastrarReferencia={(p) => void pedidos.push(p)} />));
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    await act(async () => {
      texto.focus();
      await espera(20);
    });
    const editor = (texto as unknown as { editor: EditorTipTap }).editor;
    await digitar(editor, "@zzz");
    const nova = linhas().find((l) => l.textContent?.includes("Nova obra"));
    expect(nova).toBeDefined();
    await clicar(nova!);
    expect(pedidos.length).toBe(1);
  });

  it("“;”: clicar na obra acrescenta a obra à citação", async () => {
    const { editor } = await abrirOTexto(comCitacao, true);
    await digitar(editor, ";san");
    const santos = linhas().find((l) => l.textContent?.includes("Santos"));
    expect(santos).toBeDefined();
    await clicar(santos!);
    const json = JSON.stringify(editor.getJSON());
    expect(json).toContain("santos");
    expect(editor.state.doc.textContent).not.toContain(";san");
  });

  it("“/”: clicar em “Tabela” insere a tabela", async () => {
    const { texto, editor } = await abrirOTexto(vazio);
    await digitar(editor, "/tab");
    const tabela = linhas().find((l) => l.textContent?.includes("Tabela"));
    expect(tabela).toBeDefined();
    await clicar(tabela!);
    expect(JSON.stringify(editor.getJSON())).toContain('"type":"tabela"');
    expect(editor.state.doc.textContent).not.toContain("/tab");
    expect(document.activeElement).toBe(texto);
  });

  it("“#”: clicar na figura ou tabela insere a referência cruzada", async () => {
    const { editor } = await abrirOTexto(comTabela);
    await digitar(editor, "#");
    const alvo = linhas().find((l) => l.textContent?.includes("Tabela 1"));
    expect(alvo).toBeDefined();
    await clicar(alvo!);
    expect(JSON.stringify(editor.getJSON())).toContain("referenciaCruzada");
    expect(editor.state.doc.textContent).not.toContain("#");
  });
});
