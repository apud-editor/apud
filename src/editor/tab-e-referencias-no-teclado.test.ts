// @vitest-environment jsdom
// R8a (linha 11): o Tab dentro do texto não pula para a lista de referências. As referências não são paradas do Tab; chega-se a
// elas com o bloco selecionado + Enter, e as setas andam entre elas. O Tab no título de uma tabela nova vai à primeira célula.

import { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { editorDosBlocos } from "../documento/tiptap";
import { entrarNasReferencias, sairDasReferencias } from "./entrar-nas-referencias";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { tabelaNova } from "./ilustracoes";

describe("o teclado nas referências do texto e no título da tabela", () => {
  let editor: Editor;
  const retangulo = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0 } as DOMRect;
  const guardados = { range: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, medida: Range.prototype.getBoundingClientRect };
  beforeEach(() => {
    // O jsdom não mede o texto: o editor rola até o cursor, e para isso pergunta onde ele está.
    Range.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Element.prototype.getClientRects = () => [retangulo] as unknown as DOMRectList;
    Range.prototype.getBoundingClientRect = () => retangulo;
  });
  afterEach(() => {
    editor?.destroy();
    Range.prototype.getClientRects = guardados.range;
    Element.prototype.getClientRects = guardados.elemento;
    Range.prototype.getBoundingClientRect = guardados.medida;
  });

  const montar = (blocos: Parameters<typeof editorDosBlocos>[0]) => {
    editor = new Editor({ element: document.body.appendChild(document.createElement("div")), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  };
  const tecla = (key: string, extra: KeyboardEventInit = {}) => {
    const ev = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra });
    const tratou = editor.view.someProp("handleKeyDown", (f) => f(editor.view, ev));
    return !!tratou;
  };
  const posDoBloco = (nome: string) => {
    let pos = -1;
    editor.state.doc.forEach((no, deslocamento) => {
      if (no.type.name === nome) pos = deslocamento;
    });
    return pos;
  };

  it("o Tab no título de uma tabela nova vai à primeira célula (e não sai do texto)", () => {
    montar([{ tipo: "paragrafo", trechos: [{ texto: "Antes" }] }, tabelaNova(2, 2)]);
    const tabela = posDoBloco("tabela");
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(tabela + 2))));
    expect(editor.state.selection.$from.parent.type.name).toBe("tituloDaIlustracao");
    expect(tecla("Tab")).toBe(true);
    expect(["tableCell", "tableHeader"]).toContain(editor.state.selection.$from.node(editor.state.selection.$from.depth - 1).type.name);
  });

  it("o Tab num parágrafo comum não sai do texto (R24: antes, o que se digitava em seguida se perdia)", () => {
    montar([{ tipo: "paragrafo", trechos: [{ texto: "Um parágrafo" }] }]);
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 3)));
    expect(tecla("Tab")).toBe(true);
  });

  it("o Enter com a lista de referências selecionada entra na primeira referência (e não abre um parágrafo ao lado)", () => {
    montar([{ tipo: "paragrafo", trechos: [{ texto: "Texto" }] }, { tipo: "referencias" }]);
    const pos = posDoBloco("listaDeReferencias");
    expect(pos).toBeGreaterThan(-1);
    const caixa = editor.view.nodeDOM(pos) as HTMLElement;
    caixa.innerHTML = `<div data-lista-corpo=""><ol><li><div data-referencia="a" tabindex="-1"></div></li><li><div data-referencia="b" tabindex="-1"></div></li></ol></div>`;
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
    const antes = editor.state.doc.childCount;
    expect(tecla("Enter")).toBe(true);
    expect((document.activeElement as HTMLElement).dataset.referencia).toBe("a");
    expect(editor.state.doc.childCount).toBe(antes);
  });

  it("com o cursor no texto, entrarNasReferencias não faz nada", () => {
    montar([{ tipo: "paragrafo", trechos: [{ texto: "Texto" }] }]);
    expect(entrarNasReferencias(editor.view)).toBe(false);
  });

  it("sair de uma referência devolve o bloco selecionado (Esc) ou o cursor depois dele (seta para baixo na última)", () => {
    montar([{ tipo: "paragrafo", trechos: [{ texto: "Antes" }] }, { tipo: "referencias" }, { tipo: "paragrafo", trechos: [{ texto: "Depois" }] }]);
    const pos = posDoBloco("listaDeReferencias");
    sairDasReferencias(editor.view, pos, "no-bloco");
    expect(editor.state.selection).toBeInstanceOf(NodeSelection);
    sairDasReferencias(editor.view, pos, "depois");
    expect(editor.state.selection.$from.parent.textContent).toBe("Depois");
  });
});
