// @vitest-environment jsdom
// R2d-1, item M-3: depois de criar ou abrir um trabalho, o cursor está no texto (no começo), e digitar escreve.
// Antes, o foco ficava no fundo da página (o botão que abriu o trabalho sumia), e a primeira letra se perdia.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Editor from "./Editor";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const inicial = [
  { tipo: "paragrafo", trechos: [{ texto: "Primeiro parágrafo." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Segundo parágrafo." }] },
] as never;

/** Espera o foco chegar ao texto (no máximo 1,5 s: o desenho do quadro seguinte). */
async function esperarOFoco() {
  for (let i = 0; i < 30 && !document.activeElement?.classList.contains("ProseMirror"); i++) await new Promise((r) => setTimeout(r, 50));
}

describe("o cursor no texto ao abrir o trabalho (M-3)", () => {
  let raiz: Root;
  let div: HTMLDivElement;
  // O jsdom só dá foco a um campo editável (contenteditable) se ele tiver tabindex: o navegador de verdade não precisa.
  let observador: MutationObserver;
  const quadro = globalThis.requestAnimationFrame;
  const retangulos = { range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect };
  beforeEach(() => {
    // O jsdom não mede nada: o TipTap rola até o cursor depois do foco e precisa destas duas contas.
    const retangulo = { top: 0, bottom: 10, left: 0, right: 10, width: 10, height: 10, x: 0, y: 0, toJSON: () => ({}) };
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    window.scrollBy = () => {};
    Range.prototype.getBoundingClientRect = () => retangulo as DOMRect;
    // O jsdom não desenha quadros dentro do act(): o "próximo quadro" do TipTap vira um instante.
    globalThis.requestAnimationFrame = ((f: FrameRequestCallback) => setTimeout(() => f(0), 0) as unknown as number) as typeof requestAnimationFrame;
    observador = new MutationObserver(() => div.querySelector(".ProseMirror")?.setAttribute("tabindex", "0"));
    div = document.createElement("div");
    document.body.appendChild(div);
    raiz = createRoot(div);
    observador.observe(div, { childList: true, subtree: true });
  });
  afterEach(() => {
    observador.disconnect();
    globalThis.requestAnimationFrame = quadro;
    Range.prototype.getClientRects = retangulos.range;
    Element.prototype.getClientRects = retangulos.elemento;
    Range.prototype.getBoundingClientRect = retangulos.medida;
    act(() => raiz.unmount());
    div.remove();
  });

  it("com focarAoAbrir, o foco vai para o texto e o cursor fica no começo", async () => {
    await act(async () => raiz.render(<Editor inicial={inicial} focarAoAbrir />));
    // O foco do TipTap espera o próximo quadro de desenho.
    await esperarOFoco();
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    expect(texto).not.toBeNull();
    expect(document.activeElement).toBe(texto);
    const selecao = window.getSelection()!;
    expect(texto.contains(selecao.anchorNode)).toBe(true);
    expect(selecao.anchorNode?.textContent).toBe("Primeiro parágrafo.");
    expect(selecao.anchorOffset).toBe(0);
  });

  it("R17a: quando o editor sai de repente (a tela quebrou), a última gravação ainda lê o texto como ficou", async () => {
    const lerTexto = { current: null as (() => unknown) | null };
    await act(async () => raiz.render(<Editor inicial={inicial} lerTexto={lerTexto as never} />));
    const antes = lerTexto.current!();
    act(() => raiz.render(null));
    expect(lerTexto.current?.()).toEqual(antes);
    expect(JSON.stringify(antes)).toContain("Segundo parágrafo.");
  });

  it("sem focarAoAbrir (o Editor de modelo), o foco não é tomado", async () => {
    await act(async () => raiz.render(<Editor inicial={inicial} />));
    await esperarOFoco();
    expect(document.activeElement).toBe(document.body);
  });

  // R7u-5 (R7b, 2.1): num trabalho criado agora, o cursor vai para onde se escreve, e não para o começo do primeiro título.
  const titulo = (texto: string) => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });
  const vazio = { tipo: "paragrafo", trechos: [] };
  const naSelecao = () => window.getSelection()!.anchorNode;

  it("criado agora, com seções: o cursor vai para o primeiro parágrafo vazio, embaixo do primeiro título", async () => {
    const blocos = [titulo("Introdução"), vazio, titulo("Desenvolvimento"), vazio] as never;
    await act(async () => raiz.render(<Editor inicial={blocos} focarAoAbrir criadoAgora />));
    await esperarOFoco();
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    expect(document.activeElement).toBe(texto);
    // O parágrafo vazio que vem logo depois de "Introdução".
    const paragrafos = Array.from(texto.children);
    expect(paragrafos[0].tagName).toMatch(/^H/);
    expect(paragrafos[1].contains(naSelecao())).toBe(true);
    // Digitar entra no parágrafo, e o título fica como estava.
    const editor = (texto as unknown as { editor: import("@tiptap/core").Editor }).editor;
    editor.commands.insertContent("Primeira frase.");
    expect(editor.state.doc.child(0).textContent).toBe("Introdução");
    expect(editor.state.doc.child(1).textContent).toContain("Primeira frase.");
  });

  it("criado agora, sem parágrafo vazio (um .docx com texto): o cursor vai para o começo do primeiro parágrafo, e não do título", async () => {
    const blocos = [titulo("Resumo do texto"), { tipo: "paragrafo", trechos: [{ texto: "Era uma vez." }] }, titulo("Fim")] as never;
    await act(async () => raiz.render(<Editor inicial={blocos} focarAoAbrir criadoAgora />));
    await esperarOFoco();
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    expect(naSelecao()?.textContent).toBe("Era uma vez.");
    expect(window.getSelection()!.anchorOffset).toBe(0);
    expect(texto.children[0].contains(naSelecao())).toBe(false);
  });

  it("abrir um trabalho que já existia continua no começo do documento", async () => {
    const blocos = [titulo("Introdução"), vazio] as never;
    await act(async () => raiz.render(<Editor inicial={blocos} focarAoAbrir />));
    await esperarOFoco();
    const texto = div.querySelector<HTMLElement>(".ProseMirror")!;
    expect(texto.children[0].contains(naSelecao())).toBe(true);
  });
});
