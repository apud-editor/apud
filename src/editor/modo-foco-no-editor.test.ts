// @vitest-environment jsdom
// O modo foco dentro do editor de verdade (R6d): liga e desliga, marca a frase com o cursor e acompanha o cursor.

import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { focoLigado, ligarOFoco } from "./modo-foco";
import { podeDesfazer } from "./historico-unico";

const citacao = { citacao: { tipo: "parenteses" as const, obras: [{ referencia: "costa2021" }] } };
const blocos: Bloco[] = [
  { tipo: "paragrafo", trechos: [{ texto: "Primeira frase do trabalho. Segunda frase com " }, citacao, { texto: " dentro. Terceira." }] },
  { tipo: "paragrafo", trechos: [{ texto: "Outro parágrafo, bem longe. Fim." }] },
];

describe("o modo foco no editor", () => {
  let editor: Editor;
  beforeEach(() => {
    editor = new Editor({ element: document.createElement("div"), extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
  });
  afterEach(() => editor.destroy());

  const frase = () => Array.from(editor.view.dom.querySelectorAll(".foco-frase")).map((e) => e.textContent).join("");
  const paragrafos = () => Array.from(editor.view.dom.querySelectorAll(".foco-paragrafo")).length;
  const cursorEm = (pos: number) => editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, pos)));

  it("desligado, o texto não leva marca nenhuma", () => {
    expect(focoLigado(editor.state)).toBe(false);
    expect(editor.view.dom.classList.contains("modo-foco")).toBe(false);
    expect(paragrafos()).toBe(0);
  });

  it("ligado, o texto leva a classe do modo foco e a frase do cursor fica marcada", () => {
    cursorEm(3);
    ligarOFoco(editor.view, true);
    expect(focoLigado(editor.state)).toBe(true);
    expect(editor.view.dom.classList.contains("modo-foco")).toBe(true);
    expect(frase()).toBe("Primeira frase do trabalho.");
    expect(paragrafos()).toBeGreaterThan(0);
  });

  it("a marca anda com o cursor, sem mexer no documento nem no Ctrl+Z", () => {
    cursorEm(3);
    ligarOFoco(editor.view, true);
    const antes = editor.state.doc.toJSON();
    cursorEm(40);
    expect(frase()).toContain("Segunda frase com");
    expect(frase()).toContain("dentro.");
    cursorEm(editor.state.doc.content.size - 4);
    expect(frase()).toBe("Fim.");
    expect(editor.state.doc.toJSON()).toEqual(antes);
    // Ligar e desligar não entra no histórico: o Ctrl+Z não tem o que desfazer.
    expect(podeDesfazer(editor.state)).toBe(false);
  });

  it("a citação da frase do cursor leva a marca da frase (a cor `destaque`); a de outra frase, não", () => {
    cursorEm(40);
    ligarOFoco(editor.view, true);
    const nasFrases = editor.view.dom.querySelectorAll(".citacao.foco-frase");
    expect(nasFrases.length).toBe(1);
    cursorEm(3);
    expect(editor.view.dom.querySelectorAll(".citacao.foco-frase").length).toBe(0);
    expect(editor.view.dom.querySelectorAll(".citacao.foco-paragrafo").length).toBe(1);
  });

  it("desligar tira tudo", () => {
    cursorEm(3);
    ligarOFoco(editor.view, true);
    ligarOFoco(editor.view, false);
    expect(editor.view.dom.classList.contains("modo-foco")).toBe(false);
    expect(frase()).toBe("");
    expect(paragrafos()).toBe(0);
  });
});
