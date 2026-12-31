// @vitest-environment jsdom
// R6k-4: o menu do tamanho na barra, de ponta a ponta (o editor do Apud, a ConfiguracaoDoTrabalho e o histórico único).
// Escolher um valor grava num passo só, sem aviso (o leitor de tela ouve a frase); "Só estes" muda os blocos
// selecionados; com o texto todo selecionado (Ctrl+A) o menu só tem "Trabalho todo".

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Editor as EditorTipTap } from "@tiptap/core";
import { carregarModelo } from "../../../scripts/prova-lib";
import { documentoVazio } from "../../documento/modelo";
import { blocosDoEditor } from "../../documento/tiptap";
import Editor from "../../editor/Editor";
import { desfazer, ligarAConfiguracao, mudarConfiguracao, refazer } from "../../editor/historico-unico";
import type { AlcanceDaTela } from "../../editor/menu-do-campo";
import { TitulosDoTrabalho } from "../../editor/titulos";
import { estilosEmbutidos } from "../../modelos/embutidos";
import { ConfiguracaoDoTrabalho, type EstadoDaConfiguracao } from "../configuracao-do-trabalho";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abnt = carregarModelo("abnt.txt");
const inicial = [
  { tipo: "paragrafo", trechos: [{ texto: "Primeiro parágrafo." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Segundo parágrafo." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Terceiro parágrafo." }] },
] as never;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("o menu do tamanho na barra (R6k-4)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  const desligar: Array<() => void> = [];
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
  });
  afterEach(() => {
    for (const d of desligar.splice(0)) d();
    globalThis.requestAnimationFrame = quadro;
    Range.prototype.getClientRects = guardados.range;
    Element.prototype.getClientRects = guardados.elemento;
    Range.prototype.getBoundingClientRect = guardados.medida;
    window.scrollBy = guardados.rolar;
    act(() => raiz.unmount());
    div.remove();
  });

  /** O trabalho aberto, como a TelaDoTrabalho liga: a configuração, o histórico e o alcance do menu. */
  async function abrir() {
    let estado: EstadoDaConfiguracao = { tipo: "trabalho", modelo: abnt, ajustes: {}, pergunta: undefined, decisoes: {}, origem: null, atalhos: [] };
    const editor = () => (div.querySelector(".ProseMirror") as unknown as { editor: EditorTipTap }).editor;
    const configuracao = new ConfiguracaoDoTrabalho({
      ler: () => estado,
      por: (e) => void (estado = e),
      historico: () => (antes, fazer, junto) => mudarConfiguracao(editor().view, antes, fazer, junto ? { junto } : {}),
      estilos: estilosEmbutidos,
    });
    const alcance: AlcanceDaTela = {
      ler: () => ({ base: abnt, escolhas: estado.ajustes[abnt.identificacao.nome] ?? {}, documento: { ...documentoVazio(), blocos: blocosDoEditor(editor().getJSON() as never) }, emModelo: false }),
      gravar: (_antes, depois, junto) => configuracao.mudarEscolhas(depois, junto),
    };
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(abnt, "disciplina");
    await act(async () => raiz.render(<Editor inicial={inicial} titulos={titulos} alcanceDoMenu={alcance} />));
    desligar.push(ligarAConfiguracao(editor(), (e) => configuracao.andar(e as EstadoDaConfiguracao)));
    await act(async () => void (await espera(20)));
    return { editor, escolhas: () => estado.ajustes[abnt.identificacao.nome] ?? {} };
  }

  const abrirOMenu = async () => {
    const campo = div.querySelector<HTMLInputElement>('[data-campo-da-barra="tamanho"] input')!;
    await act(async () => {
      campo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      await espera(20);
    });
    return document.querySelector<HTMLElement>(".ap-menu[data-painel]");
  };
  const clicarNoValor = async (rotulo: string) => {
    const botao = Array.from(document.querySelectorAll<HTMLElement>(".ap-menu__valor")).find((b) => b.querySelector(".ap-menu__valor-numero")?.textContent === rotulo)!;
    expect(botao, rotulo).toBeTruthy();
    await act(async () => {
      botao.click();
      await espera(20);
    });
  };
  const escolherAlcance = async (rotulo: string) => {
    const opcao = Array.from(document.querySelectorAll<HTMLElement>(".ap-menu [data-alcance] [role='radio']")).find((b) => b.textContent === rotulo)!;
    expect(opcao, rotulo).toBeTruthy();
    await act(async () => {
      opcao.click();
      await espera(20);
    });
  };
  const frase = () => document.querySelector(".ap-menu__frase")?.textContent;
  const falado = () => div.querySelector(".md-barra [role='status']")?.textContent;

  it("“Iguais”: 14 muda os três parágrafos, sem aviso; o leitor de tela ouve; um Ctrl+Z volta e um Ctrl+Y refaz", async () => {
    const t = await abrir();
    await act(async () => void t.editor().commands.setTextSelection(3));
    expect(await abrirOMenu()).not.toBeNull();
    expect(frase()).toBe("Muda 3 parágrafos");
    await clicarNoValor("14");
    expect(document.querySelector(".ap-menu[data-painel]")).toBeNull();
    expect(t.escolhas()).toEqual({ "Parágrafo › tamanho": "14 pt" });
    expect(document.querySelector(".ap-aviso")).toBeNull();
    await act(async () => void (await espera(20)));
    expect(falado()).toBe("Tamanho 14: 3 parágrafos");
    act(() => void desfazer(t.editor().view));
    expect(t.escolhas()).toEqual({});
    act(() => void refazer(t.editor().view));
    expect(t.escolhas()).toEqual({ "Parágrafo › tamanho": "14 pt" });
  });

  it("um tamanho fora do limite escrito no campo da barra mostra o erro ao lado do campo, no menu, e não no canto (R8g, linha 54)", async () => {
    const t = await abrir();
    await act(async () => void t.editor().commands.setTextSelection(3));
    const campo = div.querySelector<HTMLInputElement>('[data-campo-da-barra="tamanho"] input')!;
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
      set.call(campo, "80");
      campo.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      campo.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      await espera(20);
    });
    expect(document.querySelector(".ap-aviso")).toBeNull();
    expect(document.querySelector(".ap-menu[data-painel]")).not.toBeNull();
    expect(document.querySelector(".ap-menu__frase")?.textContent).toBe("O tamanho vai de 6 a 72 pt.");
    expect(document.querySelector<HTMLInputElement>("[data-outro] input")?.value).toBe("80");
    // O foco já está no campo do "Outro", para corrigir o número ali mesmo.
    expect(document.activeElement).toBe(document.querySelector("[data-outro] input"));
    expect(t.escolhas()).toEqual({});
  });

  it("“Só estes”: a seleção em dois parágrafos muda os dois, num passo só", async () => {
    const t = await abrir();
    const doc = t.editor().state.doc;
    const fimDoSegundo = doc.child(0).nodeSize + doc.child(1).nodeSize - 2;
    await act(async () => void t.editor().commands.setTextSelection({ from: 3, to: fimDoSegundo }));
    await abrirOMenu();
    expect(document.querySelector(".ap-menu [data-alcance]")?.textContent).toBe("Só estesIguaisTrabalho todo");
    await escolherAlcance("Só estes");
    expect(frase()).toBe("Muda 2 parágrafos");
    await clicarNoValor("11");
    const soEste = () => blocosDoEditor(t.editor().getJSON() as never).map((b) => ("excecoes" in b ? (b.excecoes?.tamanho ?? null) : null));
    expect(soEste().slice(0, 3)).toEqual(["11 pt", "11 pt", null]);
    expect(t.escolhas()).toEqual({});
    act(() => void desfazer(t.editor().view));
    expect(soEste().slice(0, 3)).toEqual([null, null, null]);
  });

  it("o texto todo selecionado (Ctrl+A): sem escolha de alcance, só “Trabalho todo”", async () => {
    const t = await abrir();
    await act(async () => void t.editor().commands.selectAll());
    await abrirOMenu();
    expect(document.querySelector(".ap-menu [data-alcance]")).toBeNull();
    expect(document.querySelector(".ap-menu .ap-menu__escopo--so")?.textContent).toBe("Trabalho todo");
    expect(frase()).toBe("Muda todo o texto");
  });

  it("mudar o alcance não grava nada nem fecha o menu", async () => {
    const t = await abrir();
    await act(async () => void t.editor().commands.setTextSelection(3));
    await abrirOMenu();
    await escolherAlcance("Trabalho todo");
    expect(document.querySelector(".ap-menu[data-painel]")).not.toBeNull();
    expect(t.escolhas()).toEqual({});
  });

  it("o sublinhado (R15a): o botão vem logo depois do itálico, sublinha a seleção e acende", async () => {
    const { editor } = await abrir();
    const botoes = () => Array.from(div.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button')).map((b) => b.getAttribute("aria-label"));
    const nomes = botoes();
    expect(nomes.slice(nomes.indexOf("Itálico (Ctrl+I)"), nomes.indexOf("Itálico (Ctrl+I)") + 2)).toEqual(["Itálico (Ctrl+I)", "Sublinhado (Ctrl+U)"]);
    const botao = () => div.querySelector<HTMLButtonElement>('button[aria-label="Sublinhado (Ctrl+U)"]')!;
    expect(botao().getAttribute("aria-pressed")).toBe("false");
    await act(async () => void editor().commands.setTextSelection({ from: 1, to: 9 }));
    await act(async () => {
      botao().click();
      await espera(20);
    });
    expect(blocosDoEditor(editor().getJSON() as never)[0]).toEqual({ tipo: "paragrafo", trechos: [{ texto: "Primeiro", marcas: ["sublinhado"] }, { texto: " parágrafo." }] });
    expect(botao().getAttribute("aria-pressed")).toBe("true");
  });
});
