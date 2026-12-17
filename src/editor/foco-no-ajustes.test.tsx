// @vitest-environment jsdom
// R2d-1, item M-39 (o ⚙): o Alt+F leva o foco para dentro da janelinha dos ajustes, e o Esc a fecha e devolve o cursor
// ao mesmo ponto do texto. Antes, o foco ficava no texto, o Tab não chegava na janelinha e o Esc não a fechava.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import Editor from "./Editor";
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

  async function abrirOTrabalho() {
    const titulos = new TitulosDoTrabalho();
    titulos.mudar(carregarModelo("abnt.txt"), "disciplina");
    await act(async () => raiz.render(<Editor inicial={inicial} titulos={titulos} />));
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    await act(async () => {
      texto.focus();
      await espera(20);
    });
    expect(document.activeElement).toBe(texto);
    return texto;
  }
  const apertar = (alvo: Element, tecla: Partial<KeyboardEventInit>) => act(async () => void alvo.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...tecla })));
  const janelinha = () => div.querySelector<HTMLElement>(".janelinha-do-bloco");

  it("o clique num campo de valor da barra (a letra) abre a janelinha, e o mesmo clique não a fecha (R6a)", async () => {
    await abrirOTrabalho();
    const campo = div.querySelector<HTMLInputElement>('.md-barra__campo input[aria-label="Letra"], .md-barra__campo:nth-of-type(2) input')!;
    expect(campo).not.toBeNull();
    // No navegador, o React roda os efeitos do mousedown antes de ele chegar ao documento: o "clique fora" que a janelinha
    // acabou de ligar ouvia o mesmo mousedown e a fechava na hora (o jsdom, dentro do act(), não repete essa ordem). O
    // campo conta como "dentro" dos ajustes, como o ⚙.
    expect(campo.closest("[data-ajustes]")).not.toBeNull();
    // O botão do alinhamento, que também abre os ajustes, é do mesmo jeito.
    const alinhamento = div.querySelector('.md-barra button[aria-haspopup="dialog"][aria-label^="Alinhamento"]');
    expect(alinhamento).not.toBeNull();
    expect(alinhamento!.closest("[data-ajustes]")).not.toBeNull();
    await act(async () => {
      campo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      campo.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }));
      campo.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      await espera(20);
    });
    expect(janelinha()).not.toBeNull();
    // Um segundo clique no campo fecha (alternar), como o Alt+F.
    await act(async () => {
      campo.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      await espera(20);
    });
    expect(janelinha()).toBeNull();
  });

  it("o Alt+F abre a janelinha e leva o foco para dentro dela, não para o botão Fechar", async () => {
    const texto = await abrirOTrabalho();
    await apertar(texto, { altKey: true, code: "KeyF", key: "ƒ" });
    expect(janelinha()).not.toBeNull();
    const foco = document.activeElement as HTMLElement;
    expect(janelinha()!.contains(foco)).toBe(true);
    expect(foco.getAttribute("aria-label")).not.toBe("Fechar os ajustes");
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
});
