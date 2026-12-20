// @vitest-environment jsdom
// R6k-4: as barras azuis na margem. Não entram no documento, nem no histórico, nem na seleção; somem depois de 1,5 s;
// e o Ctrl+Z (e o Ctrl+Y) de uma mudança do menu as mostra de novo, nos mesmos blocos.

import { readFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { editorDosBlocos } from "../documento/tiptap";
import { MARCA_DAS_BARRAS, barrasAgora, guardarAsBarras, mostrarAsBarras, piscarAsBarras, TEMPO_DAS_BARRAS, tirarAsBarras } from "./barras-do-alcance";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { desfazer, despacharComoPasso, podeDesfazer, refazer } from "./historico-unico";

const par = (texto: string) => ({ tipo: "paragrafo" as const, trechos: [{ texto }] });
let editor: Editor | undefined;
afterEach(() => {
  editor?.destroy();
  editor = undefined;
  vi.useRealTimers();
});

function abrir() {
  const div = document.createElement("div");
  document.body.appendChild(div);
  editor = new Editor({ element: div, extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos([par("A"), par("B"), par("C")]) });
  const pos = (i: number) => {
    let p = 0;
    for (let k = 0; k < i; k++) p += editor!.state.doc.child(k).nodeSize;
    return p;
  };
  return { ed: editor, div, pos };
}

describe("as barras azuis (R6k-4)", () => {
  it("mostrar as barras não muda o documento, não entra no Ctrl+Z e não mexe na seleção", () => {
    const { ed, pos } = abrir();
    const doc = ed.state.doc;
    const sel = ed.state.selection;
    mostrarAsBarras(ed.view, [pos(0)], [pos(1), pos(2)]);
    expect(barrasAgora(ed.state)).toMatchObject({ fortes: [pos(0)], suaves: [pos(1), pos(2)], sumindo: false });
    expect(ed.state.doc).toBe(doc);
    expect(ed.state.selection.eq(sel)).toBe(true);
    expect(podeDesfazer(ed.state)).toBe(false);
    tirarAsBarras(ed.view);
    expect(barrasAgora(ed.state).fortes).toEqual([]);
  });

  // R6m-1: a barra da margem passava por cima do ⚙ e da alça do bloco (visto a 1400 px): enquanto há barras, a folha leva uma marca
  // e o CSS esconde os dois.
  it("enquanto há barras na margem, a folha leva a marca que esconde o ⚙ e a alça; sem barras, a marca sai", () => {
    const { ed, div, pos } = abrir();
    const folha = div.querySelector(".barras-do-alcance")!.parentElement!;
    expect(folha.hasAttribute(MARCA_DAS_BARRAS)).toBe(false);
    mostrarAsBarras(ed.view, [pos(0)], []);
    expect(folha.hasAttribute(MARCA_DAS_BARRAS)).toBe(true);
    tirarAsBarras(ed.view);
    expect(folha.hasAttribute(MARCA_DAS_BARRAS)).toBe(false);
    piscarAsBarras(ed.view, [pos(1)]);
    expect(folha.hasAttribute(MARCA_DAS_BARRAS)).toBe(true);
    tirarAsBarras(ed.view);
    const css = readFileSync("src/estilo/texto-do-editor.css", "utf-8");
    expect(css).toMatch(new RegExp(`\\[${MARCA_DAS_BARRAS}\\] > \\.alca,\\s*\\[${MARCA_DAS_BARRAS}\\] > \\.engrenagem \\{\\s*visibility: hidden;`));
  });

  it("uma barra para cada bloco, forte no selecionado e suave nos outros", () => {
    const { ed, div, pos } = abrir();
    mostrarAsBarras(ed.view, [pos(0)], [pos(2)]);
    const barras = Array.from(div.querySelectorAll<HTMLElement>(".barras-do-alcance__barra"));
    expect(barras).toHaveLength(2);
    expect(barras.map((b) => b.hasAttribute("data-suave"))).toEqual([false, true]);
  });

  it("depois de escolher, as barras ficam 1,5 s e somem", () => {
    vi.useFakeTimers();
    const { ed, pos } = abrir();
    piscarAsBarras(ed.view, [pos(1)]);
    expect(barrasAgora(ed.state)).toMatchObject({ fortes: [pos(1)], sumindo: true });
    vi.advanceTimersByTime(TEMPO_DAS_BARRAS + 1000);
    expect(barrasAgora(ed.state).fortes).toEqual([]);
  });

  it("o Ctrl+Z e o Ctrl+Y de uma mudança do menu mostram as barras de novo", () => {
    const { ed, pos } = abrir();
    // Uma mudança de texto como a do "só este" (um passo do histórico), com as barras guardadas pela marca dela.
    const tr = ed.state.tr.setNodeMarkup(pos(1), undefined, { ...ed.state.doc.child(1).attrs, excecoes: { tamanho: "14 pt" } });
    const marca = despacharComoPasso(ed.view, tr);
    guardarAsBarras(marca, [pos(1)]);
    tirarAsBarras(ed.view);
    desfazer(ed.view);
    expect(barrasAgora(ed.state)).toMatchObject({ fortes: [pos(1)], sumindo: true });
    tirarAsBarras(ed.view);
    refazer(ed.view);
    expect(barrasAgora(ed.state)).toMatchObject({ fortes: [pos(1)], sumindo: true });
  });
});
