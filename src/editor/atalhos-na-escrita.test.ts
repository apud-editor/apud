// @vitest-environment jsdom
// R24: as teclas e os sinais que não podem atrapalhar quem escreve. O que se digita no texto fica como foi digitado, menos os poucos
// começos de linha que a pessoa pede de propósito ("- ", "1. ", "# "); o Tab não leva embora o que vem depois; o Ctrl+N é o negrito.

import { Editor } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { extensoesDoCampo } from "./CampoDeParagrafos";
import { ControleDaBarra, extensoesDaNota, extensoesDoApud } from "./extensoes";
import { tabelaNova } from "./ilustracoes";

const medidas = { caixas: Range.prototype.getClientRects, elemento: Element.prototype.getClientRects, caixa: Range.prototype.getBoundingClientRect };
beforeAll(() => {
  // O jsdom não mede o texto: o editor rola até o cursor, e para isso pergunta onde ele está.
  const r = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0 } as DOMRect;
  Range.prototype.getClientRects = () => [r] as unknown as DOMRectList;
  Element.prototype.getClientRects = () => [r] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => r;
  return () => {
    Range.prototype.getClientRects = medidas.caixas;
    Element.prototype.getClientRects = medidas.elemento;
    Range.prototype.getBoundingClientRect = medidas.caixa;
  };
});

let editor: Editor;
let barra: ControleDaBarra;
afterEach(() => {
  editor?.destroy();
  document.body.innerHTML = "";
});

const lugar = () => document.body.appendChild(document.createElement("div"));
const abrir = (blocos: Bloco[] = [{ tipo: "paragrafo", trechos: [] }]) => {
  barra = new ControleDaBarra();
  editor = new Editor({ element: lugar(), extensions: extensoesDoApud(barra), content: editorDosBlocos(blocos) });
  editor.commands.focus("end");
};
/** Escreve letra por letra, como o teclado. */
const digitar = (texto: string) => {
  for (const letra of texto) {
    const { from, to } = editor.state.selection;
    if (!editor.view.someProp("handleTextInput", (f) => f(editor.view, from, to, letra, () => editor.state.tr.insertText(letra, from, to)))) editor.view.dispatch(editor.state.tr.insertText(letra, from, to));
  }
};
const tecla = (key: string, extra: KeyboardEventInit = {}) => !!editor.view.someProp("handleKeyDown", (f) => f(editor.view, new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra })));
/** A tecla inteira, como o navegador a entrega (o que o `tecla` não faz: passa por todos os que ouvem, mesmo depois de alguém atender). */
const apertar = (key: string, extra: KeyboardEventInit = {}) => {
  const ev = new KeyboardEvent("keydown", { key, code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key, bubbles: true, cancelable: true, ...extra });
  editor.view.dom.dispatchEvent(ev);
  return ev.defaultPrevented;
};
const tipos = () => editor.state.doc.content.content.map((n) => n.type.name);
const texto = () => editor.state.doc.textContent;
const marcas = () => {
  const nomes = new Set<string>();
  editor.state.doc.descendants((n) => n.marks.forEach((m) => nomes.add(m.type.name)));
  return [...nomes];
};

describe("só “- ” e “1. ” começam uma lista", () => {
  it.each(["1985. Foi o ano", "2. Depois", "12. Doze", "+ sinal", "* nota"])("“%s” no começo da linha fica como foi escrito", (escrito) => {
    abrir();
    digitar(escrito);
    expect(tipos()[0]).toBe("paragraph");
    expect(texto()).toBe(escrito);
  });

  it("o ano continua lá depois de gravar", () => {
    abrir();
    digitar("1985. Foi o ano");
    expect(JSON.stringify(blocosDoEditor(editor.getJSON() as never))).toContain("1985. Foi o ano");
  });

  it("“- ” e “1. ” continuam valendo", () => {
    abrir();
    digitar("- um");
    expect(tipos()[0]).toBe("bulletList");
    editor.destroy();
    abrir();
    digitar("1. um");
    expect(tipos()[0]).toBe("orderedList");
  });

  it("dentro da citação longa e de um item da lista também", () => {
    for (const fundo of [[{ tipo: "citacaoLonga", paragrafos: [[{ texto: "a" }]] }], undefined] as (Bloco[] | undefined)[]) {
      abrir(fundo);
      if (!fundo) digitar("- a");
      tecla("Enter", { shiftKey: true });
      const antes = editor.state.selection.$from.depth;
      digitar("1985. Foi");
      expect(editor.state.selection.$from.depth).toBe(antes);
      expect(texto()).toBe("a1985. Foi");
      editor.destroy();
    }
  });
});

describe("o asterisco e o sublinhado escritos ficam no texto", () => {
  const escritos = ["*x*", "**x**", "_x_", "__x__", "p*q*r"];
  it.each(escritos)("“%s” no texto", (e) => {
    abrir();
    digitar(`a ${e} b`);
    expect(texto()).toBe(`a ${e} b`);
    expect(marcas()).toEqual([]);
  });
  it.each([
    ["na nota de rodapé", () => extensoesDaNota()],
    ["num campo da Abertura", () => extensoesDoCampo("")],
  ])("%s", (_onde, extensoes) => {
    for (const e of escritos) {
      editor = new Editor({ element: lugar(), extensions: extensoes(), content: "<p></p>" });
      digitar(`a ${e} b`);
      expect(texto()).toBe(`a ${e} b`);
      expect(marcas()).toEqual([]);
      editor.destroy();
    }
  });
});

describe("o negrito é Ctrl+N (o Word em português) ou Ctrl+B", () => {
  it.each([
    ["no texto", () => extensoesDoApud(new ControleDaBarra())],
    ["na nota de rodapé", () => extensoesDaNota()],
    ["num campo da Abertura", () => extensoesDoCampo("")],
  ])("%s", (_onde, extensoes) => {
    for (const t of ["n", "N", "b", "B"]) {
      editor = new Editor({ element: lugar(), extensions: extensoes(), content: "<p></p>" });
      expect(tecla(t, { ctrlKey: true })).toBe(true);
      digitar("x");
      expect(marcas(), t).toEqual(["bold"]);
      editor.destroy();
    }
  });
  it("Ctrl+Shift+N não é o negrito, nem segurando a tecla: no texto é o Parágrafo; na nota e na Abertura, nada", () => {
    for (const extensoes of [extensoesDoApud(new ControleDaBarra()), extensoesDaNota(), extensoesDoCampo("")]) {
      editor = new Editor({ element: lugar(), extensions: extensoes, content: "<p></p>" });
      editor.commands.focus();
      for (const repeat of [false, true]) expect(apertar("N", { ctrlKey: true, shiftKey: true, repeat })).toBe(true);
      digitar("x");
      expect(marcas()).toEqual([]);
      editor.destroy();
    }
  });
  it("o itálico e o sublinhado continuam", () => {
    abrir();
    tecla("i", { ctrlKey: true });
    tecla("u", { ctrlKey: true });
    digitar("x");
    expect(marcas().sort()).toEqual(["italic", "underline"]);
  });
});

describe("a “/” só abre a lista no começo da linha", () => {
  it("no começo abre", () => {
    abrir();
    digitar("/cit");
    expect(barra.ler().aberta).toBe(true);
  });
  it.each(["/lista de ref", "/Lista de referências", "/citação longa", "/página em "])("o nome com espaço continua a busca (“%s”)", (escrito) => {
    abrir();
    digitar(escrito);
    expect(barra.ler().aberta).toBe(true);
  });
  it.each(["/ depois", "/parágrafo ", "/de ", "/em ", "/no ", "/lista de compras", "/a casa"])("o que não é o começo de um nome é só texto (“%s”)", (escrito) => {
    abrir();
    digitar(escrito);
    expect(barra.ler().aberta).toBe(false);
    expect(texto()).toBe(escrito);
  });
  it("depois do Esc, o resto do nome não abre a lista de novo", () => {
    abrir();
    digitar("/lista");
    tecla("Escape");
    digitar(" de referências");
    expect(barra.ler().aberta).toBe(false);
  });
  it.each(["km /h", "e /ou", "a /"])("no meio (“%s”) é só uma barra", (escrito) => {
    abrir();
    digitar(escrito);
    expect(barra.ler().aberta).toBe(false);
    expect(texto()).toBe(escrito);
  });
});

describe("o Tab não tira o cursor do texto", () => {
  it.each<[string, Bloco]>([
    ["num parágrafo", { tipo: "paragrafo", trechos: [{ texto: "Um parágrafo" }] }],
    ["num título", { tipo: "titulo", nivel: 1, trechos: [{ texto: "Um título" }] }],
    ["numa citação longa", { tipo: "citacaoLonga", paragrafos: [[{ texto: "Uma citação" }]] }],
    ["numa epígrafe", { tipo: "epigrafe", paragrafos: [[{ texto: "Uma epígrafe" }]], autoria: "Autora" } as Bloco],
    ["no título de um apêndice", { tipo: "apendice", trechos: [{ texto: "Roteiro" }] } as Bloco],
    ["no glossário", { tipo: "glossario", termos: [{ termo: [{ texto: "Praça" }], definicao: [{ texto: "Lugar" }] }] } as Bloco],
  ])("%s", (_onde, bloco) => {
    abrir([bloco]);
    const antes = editor.state.doc;
    expect(tecla("Tab")).toBe(true);
    expect(editor.state.doc.eq(antes)).toBe(true);
  });

  it("no primeiro item de uma lista (nada a recuar), e no segundo ele recua", () => {
    abrir();
    digitar("- um");
    expect(tecla("Tab")).toBe(true);
    tecla("Enter");
    digitar("dois");
    const antes = editor.state.selection.$from.depth;
    expect(tecla("Tab")).toBe(true);
    expect(editor.state.selection.$from.depth).toBeGreaterThan(antes);
  });

  it("Esc e depois Tab sai do texto, como o Tab de antes; o Shift+Tab também sai", () => {
    abrir([{ tipo: "paragrafo", trechos: [{ texto: "Um" }] }]);
    tecla("Escape");
    expect(tecla("Tab")).toBe(false);
    // Vale uma vez só.
    expect(tecla("Tab")).toBe(true);
    // Escrever depois do Esc esquece o Esc.
    tecla("Escape");
    apertar("a");
    expect(tecla("Tab")).toBe(true);
    expect(tecla("Tab", { shiftKey: true })).toBe(false);
  });

  it.each<[string, () => void]>([
    ["o Enter", () => apertar("Enter")],
    ["o Ctrl+B", () => apertar("b", { ctrlKey: true })],
  ])("o Esc é esquecido também com %s, que o editor atende antes", (_qual, fazer) => {
    abrir([{ tipo: "paragrafo", trechos: [{ texto: "Um" }] }]);
    apertar("Escape");
    fazer();
    expect(apertar("Tab")).toBe(true);
  });

  it("o Esc que só fechou um aviso (a citação aberta, o Tab que cita) não vale para isso", () => {
    abrir([{ tipo: "paragrafo", trechos: [{ texto: "Um" }] }]);
    document.body.insertAdjacentHTML("beforeend", '<div class="citar-dica"></div>');
    tecla("Escape");
    expect(tecla("Tab")).toBe(true);
  });

  it("com um bloco selecionado e dentro da tabela, o Tab é o de sempre", () => {
    abrir([tabelaNova(2, 2), { tipo: "referencias" } as Bloco]);
    let referencias = -1;
    editor.state.doc.forEach((no, pos) => {
      if (no.type.name === "listaDeReferencias") referencias = pos;
    });
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, referencias)));
    expect(tecla("Tab")).toBe(false);
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(2))));
    // R27o-1: do título, o Tab vai para a fonte (o da grade, para a célula seguinte).
    tecla("Tab");
    expect(editor.state.selection.$from.parent.type.name).toBe("fonteDaIlustracao");
  });
});
