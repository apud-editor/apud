// @vitest-environment jsdom
// O corretor marca o que já estava escrito (R18a). O jsdom não tem corretor: aqui se prova que o primeiro clique no texto
// chega ao navegador, com o cursor no lugar, sem mexer no documento. As marcas foram vistas num Chrome com dicionário.

import { Editor } from "@tiptap/core";
import { undoDepth } from "@tiptap/pm/history";
import StarterKit from "@tiptap/starter-kit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { escolherCorretor } from "../tema/corretor";
import { CorretorNoPrimeiroClique } from "./corretor-no-primeiro-clique";

let editor: Editor;
// Cada clique num lugar da tela: no mesmo, o editor os leria como duplos e triplos.
let onde = 0;

// O jsdom não mede: o editor só precisa de uma resposta ao trazer o cursor à vista.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
Range.prototype.getBoundingClientRect = () => new DOMRect();

beforeEach(() => {
  const lugar = document.body.appendChild(document.createElement("div"));
  editor = new Editor({ element: lugar, extensions: [StarterKit, CorretorNoPrimeiroClique], content: "<p>Um errro antigo.</p><p>Outro errro.</p><hr>" });
  editor.view.focus();
});

afterEach(() => {
  editor.destroy();
  document.body.innerHTML = "";
  escolherCorretor(true);
});

/** Aperta o botão do mouse no texto, na posição dada. Verdadeiro: o clique ficou com o navegador. */
function clicar(pos: number, opcoes: MouseEventInit = {}, alvo: Element = editor.view.dom.querySelector("p")!, inside = 0): boolean {
  vi.spyOn(editor.view, "posAtCoords").mockReturnValue({ pos, inside });
  const ev = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, detail: 1, clientX: (onde += 50), ...opcoes });
  alvo.dispatchEvent(ev);
  document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  return !ev.defaultPrevented;
}

describe("o primeiro clique no texto fica com o navegador, e é ele que faz o corretor conferir tudo", () => {
  it("o foco que o programa pôs sai para o clique pôr de novo, com o cursor no lugar do clique", () => {
    expect(document.activeElement).toBe(editor.view.dom);
    expect(clicar(6)).toBe(true);
    // O jsdom não põe o foco no clique: sem ele, vê-se que o do programa saiu.
    expect(document.activeElement).not.toBe(editor.view.dom);
    expect(editor.state.selection.from).toBe(6);
  });

  it("nada muda no texto nem no Ctrl+Z", () => {
    const antes = editor.getHTML();
    const mudou = vi.fn();
    editor.on("update", mudou);
    clicar(6);
    expect(editor.getHTML()).toBe(antes);
    expect(mudou).not.toHaveBeenCalled();
    expect(undoDepth(editor.state)).toBe(0);
  });

  it("os cliques seguintes são do editor, e o duplo e o triplo que começam no primeiro também", () => {
    expect(clicar(6)).toBe(true);
    const aqui = { clientX: onde, clientY: 0 };
    expect(clicar(6, { ...aqui, detail: 2 })).toBe(false);
    expect(editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to)).toBe("errro");
    expect(clicar(6, { ...aqui, detail: 3 })).toBe(false);
    expect(editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to)).toBe("Um errro antigo.");
    expect(clicar(9)).toBe(false);
  });

  it("o clique que estende, o que cai onde o cursor já está e o que cai numa peça não contam", () => {
    clicar(6, { shiftKey: true });
    editor.commands.setTextSelection(1);
    editor.view.focus();
    expect(clicar(1)).toBe(false);
    editor.view.focus();
    const linha = editor.view.posAtDOM(editor.view.dom.querySelector("hr")!, 0);
    expect(editor.state.doc.nodeAt(linha)?.type.name).toBe("horizontalRule");
    clicar(linha, {}, editor.view.dom.querySelector("hr")!, linha);
    editor.commands.setTextSelection(1);
    editor.view.focus();
    expect(clicar(6)).toBe(true);
  });

  it("com o corretor desligado, o editor fica com todos; religado, o próximo clique volta a contar", () => {
    clicar(6);
    escolherCorretor(false);
    expect(clicar(8)).toBe(false);
    escolherCorretor(true);
    expect(clicar(10)).toBe(true);
    expect(clicar(12)).toBe(false);
  });
});
