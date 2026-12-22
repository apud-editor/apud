// @vitest-environment jsdom
// R2d-1, item M-39 (o ⚙): o Alt+F leva o foco para dentro da janelinha dos ajustes, e o Esc a fecha e devolve o cursor
// ao mesmo ponto do texto. Antes, o foco ficava no texto, o Tab não chegava na janelinha e o Esc não a fechava.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { blocosDoEditor } from "../documento/tiptap";
import { documentoVazio } from "../documento/modelo";
import Editor from "./Editor";
import { EdicaoDoModeloContexto } from "./edicao-do-modelo";
import type { AlcanceDaTela } from "./menu-do-campo";
import { TitulosDoTrabalho } from "./titulos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const inicial = [
  { tipo: "paragrafo", trechos: [{ texto: "Primeiro parágrafo." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Segundo parágrafo." }] },
] as never;

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("o Alt+F e o Esc no ⚙ (M-39)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  let observador: MutationObserver;
  const quadro = globalThis.requestAnimationFrame;
  const guardados = { range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect, rolar: window.scrollBy };
  beforeEach(() => {
    // O jsdom não desenha quadros dentro do act(), não mede texto e só dá foco a um campo editável com tabindex.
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

  async function abrirOTrabalho(aoAbrirPainel?: (modo: "todos" | "este") => void, noEditorDeModelo = false) {
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarModelo("abnt.txt"), "disciplina");
    // O menu da barra (R6k-4) lê o modelo, as escolhas e o documento (aqui, sem Abertura).
    const alcance: AlcanceDaTela = {
      ler: () => {
        const ed = (div.querySelector(".ProseMirror") as unknown as { editor: { getJSON: () => unknown } }).editor;
        return { base: carregarModelo("abnt.txt"), escolhas: {}, documento: { ...documentoVazio(), blocos: blocosDoEditor(ed.getJSON() as never) }, emModelo: false };
      },
      gravar: () => ({ ok: true, marca: null }),
    };
    const editor = <Editor inicial={inicial} titulos={titulos} aoAbrirPainel={aoAbrirPainel} alcanceDoMenu={alcance} />;
    await act(async () =>
      raiz.render(noEditorDeModelo ? <EdicaoDoModeloContexto.Provider value={{ nome: "Faculdade X", nomeDeCima: "ABNT 2025" }}>{editor}</EdicaoDoModeloContexto.Provider> : editor),
    );
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    await act(async () => {
      texto.focus();
      await espera(20);
    });
    expect(document.activeElement).toBe(texto);
    return texto;
  }
  const apertar = (alvo: Element, tecla: Partial<KeyboardEventInit>) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...tecla })));
  // A janelinha é a peça: mora num portal no corpo da página.
  const janelinha = () => document.querySelector<HTMLElement>(".ap-janelinha");

  it("o clique num campo de valor da barra abre o menu junto, com “Só este · Iguais · Trabalho todo”, e não o ⚙ (R6k, R6k-4)", async () => {
    await abrirOTrabalho();
    const campo = div.querySelector<HTMLInputElement>('[data-campo-da-barra="entrelinha"] input')!;
    expect(campo).not.toBeNull();
    await act(async () => {
      campo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      await espera(20);
    });
    expect(document.querySelector(".ap-menu [data-alcance]")?.textContent).toBe("Só esteIguaisTrabalho todo");
    expect(janelinha()).toBeNull();
  });

  it("o menu do tamanho tem os três alcances e a frase diz o que muda; o da letra segue só no “Trabalho todo” (R6k-4)", async () => {
    await abrirOTrabalho();
    const abrirMenu = async (id: string) => {
      const campo = div.querySelector<HTMLInputElement>(`[data-campo-da-barra="${id}"] input`)!;
      await act(async () => {
        campo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
        await espera(20);
      });
      return document.querySelector(".ap-menu__escopo")?.textContent ?? "";
    };
    const tamanho = await abrirMenu("tamanho");
    expect(tamanho).toBe("Só esteIguaisTrabalho todo");
    // Abre em "Iguais": os dois parágrafos.
    expect(document.querySelector(".ap-menu__frase")?.textContent).toBe("Muda 2 parágrafos");
    await apertar(document.activeElement!, { key: "Escape", code: "Escape" });
    await act(async () => void (await espera(30)));
    expect(await abrirMenu("letra")).toContain("Trabalho todo");
  });

  it("o Alt+F abre a janelinha e leva o foco para dentro dela, não para o botão Fechar", async () => {
    const texto = await abrirOTrabalho();
    await apertar(texto, { altKey: true, code: "KeyF", key: "ƒ" });
    expect(janelinha()).not.toBeNull();
    const foco = document.activeElement as HTMLElement;
    expect(janelinha()!.contains(foco)).toBe(true);
    expect(foco.getAttribute("aria-label")).not.toBe("Fechar");
  });

  it("o Esc fecha a janelinha e devolve o foco ao texto, no mesmo ponto", async () => {
    const texto = await abrirOTrabalho();
    const antes = window.getSelection()!.anchorOffset;
    await apertar(texto, { altKey: true, code: "KeyF", key: "ƒ" });
    await apertar(document.activeElement!, { key: "Escape", code: "Escape" });
    await act(async () => void (await espera(30)));
    expect(janelinha()).toBeNull();
    expect(document.activeElement).toBe(texto);
    expect(window.getSelection()!.anchorOffset).toBe(antes);
  });

  it("“Opções avançadas…” abre a janela das Configurações, e o texto não toma o foco de volta (R6k)", async () => {
    // A janela pega o foco ao abrir; aqui, um botão fora do texto faz esse papel.
    const daJanela = document.createElement("button");
    document.body.appendChild(daJanela);
    const pedidos: string[] = [];
    const texto = await abrirOTrabalho((modo) => {
      pedidos.push(modo);
      daJanela.focus();
    });
    await apertar(texto, { altKey: true, code: "KeyF", key: "ƒ" });
    const avancadas = Array.from(janelinha()!.querySelectorAll("button")).find((b) => /Opções avançadas/.test(b.textContent ?? ""))!;
    await act(async () => {
      avancadas.click();
      await espera(30);
    });
    expect(pedidos).toHaveLength(1);
    expect(document.activeElement).toBe(daJanela);
    daJanela.remove();
  });

  // R8e (linha 8 da lista final): o ⚙ muda só aquele bloco, e diz isso ao lado do título. A escolha "Só este / Iguais"
  // fica no menu da barra; no Editor de modelo, tudo muda o modelo, e o ⚙ não diz "Só este".
  it("o ⚙ diz “Só este” ao lado do título", async () => {
    const texto = await abrirOTrabalho();
    await apertar(texto, { altKey: true, code: "KeyF", key: "ƒ" });
    expect(janelinha()!.querySelector(".ap-janelinha__apoio")?.textContent).toBe("Só este");
    expect(janelinha()!.textContent).not.toContain("Iguais");
  });

  // R14f: o mouse que entra na janelinha sai da folha. O ⚙ ia para o bloco do cursor, e a janelinha pulava atrás dele.
  it("com a janelinha aberta, o ⚙ e o contorno ficam no bloco dela, com o cursor em cima ou embaixo do outro", async () => {
    const texto = await abrirOTrabalho();
    const paragrafos = Array.from(texto.querySelectorAll<HTMLElement>(":scope > p"));
    paragrafos.forEach((p, i) => (p.getBoundingClientRect = () => ({ top: 100 + i * 100, bottom: 150 + i * 100, left: 100, right: 500, width: 400, height: 50, x: 100, y: 100 + i * 100, toJSON: () => ({}) }) as DOMRect));
    const editor = (texto as unknown as { editor: { commands: { setTextSelection: (p: number) => void } } }).editor;
    const folha = div.querySelector<HTMLElement>(".engrenagem")!.parentElement!;
    Object.defineProperty(folha, "scrollTop", { get: () => 0, set: () => {} });
    const topoDoEngrenagem = () => div.querySelector<HTMLElement>(".engrenagem")!.style.top;
    for (const [cursor, outro] of [
      [2, 1],
      [24, 0],
    ]) {
      await act(async () => {
        editor.commands.setTextSelection(cursor);
        await espera(20);
        folha.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientY: 120 + outro * 100 }));
        await espera(20);
      });
      expect(topoDoEngrenagem()).toBe(`${100 + outro * 100}px`);
      await act(async () => div.querySelector<HTMLElement>(".engrenagem")!.click());
      expect(janelinha()).not.toBeNull();
      await act(async () => {
        folha.dispatchEvent(new MouseEvent("mouseleave"));
        await espera(20);
      });
      expect(topoDoEngrenagem()).toBe(`${100 + outro * 100}px`);
      expect(texto.querySelectorAll(":scope > p")[outro].className).toContain("bloco-sobre");
      await apertar(document.activeElement!, { key: "Escape", code: "Escape" });
      await act(async () => void (await espera(20)));
    }
  });

  it("no Editor de modelo, o ⚙ não diz “Só este”", async () => {
    const texto = await abrirOTrabalho(undefined, true);
    await apertar(texto, { altKey: true, code: "KeyF", key: "ƒ" });
    expect(janelinha()).not.toBeNull();
    expect(janelinha()!.querySelector(".ap-janelinha__apoio")).toBeNull();
  });
});
