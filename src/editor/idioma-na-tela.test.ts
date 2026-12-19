// @vitest-environment jsdom
// Marcar o idioma de um trecho no texto (3n-4d): as contas puras de pôr, trocar e tirar a marca.

import { getSchema } from "@tiptap/core";
import { DOMSerializer, Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { marcarIdioma, tirarIdioma, trechoDoIdioma } from "./idioma-na-tela";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const abrir = (blocos: Bloco[]) => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) });
const volta = (e: EditorState) => blocosDoEditor(e.doc.toJSON());
const paragrafo = (...trechos: Extract<Bloco, { tipo: "paragrafo" }>["trechos"]): Bloco => ({ tipo: "paragrafo", trechos });
const selecionar = (e: EditorState, de: number, ate = de) => e.apply(e.tr.setSelection(TextSelection.create(e.doc, de, ate)));
/** A posição (no documento) do `i`-ésimo caractere do primeiro bloco. */
const pos = (i: number) => 1 + i;

describe("o trecho que a marca cobre", () => {
  const base = () => abrir([paragrafo({ texto: "O cuidado, le soin, vem de longe." })]);

  it("com seleção, é o que está selecionado, sem os espaços das pontas", () => {
    const r = trechoDoIdioma(selecionar(base(), pos(10), pos(18)));
    expect(r).toMatchObject({ ok: true, trecho: { texto: "le soin", idioma: null } });
  });

  it("sem seleção, é a palavra do cursor", () => {
    expect(trechoDoIdioma(selecionar(base(), pos(5)))).toMatchObject({ ok: true, trecho: { texto: "cuidado" } });
  });

  it("o cursor num espaço sem palavra não tem trecho", () => {
    const e = abrir([paragrafo({ texto: "a  b" })]);
    expect(trechoDoIdioma(selecionar(e, pos(2)))).toMatchObject({ ok: false });
  });

  it("onde a marca já está, o cursor acha o trecho inteiro e o idioma dele", () => {
    const e = abrir([paragrafo({ texto: "O " }, { texto: "le soin", idioma: "fr" }, { texto: " vem." })]);
    expect(trechoDoIdioma(selecionar(e, pos(5)))).toMatchObject({ ok: true, trecho: { texto: "le soin", idioma: "fr" } });
  });

  it("o cursor no começo ou no fim do trecho marcado também acha o trecho inteiro", () => {
    const e = abrir([paragrafo({ texto: "O " }, { texto: "le soin", idioma: "fr" }, { texto: " vem." })]);
    expect(trechoDoIdioma(selecionar(e, pos(2)))).toMatchObject({ ok: true, trecho: { texto: "le soin", idioma: "fr" } });
    expect(trechoDoIdioma(selecionar(e, pos(9)))).toMatchObject({ ok: true, trecho: { texto: "le soin", idioma: "fr" } });
    const sozinho = abrir([paragrafo({ texto: "\"We know\"", idioma: "en" })]);
    expect(trechoDoIdioma(selecionar(sozinho, 1))).toMatchObject({ ok: true, trecho: { texto: "\"We know\"", idioma: "en" } });
  });

  it("dois trechos vizinhos de idiomas diferentes não se misturam", () => {
    const e = abrir([paragrafo({ texto: "le soin", idioma: "fr" }, { texto: "care", idioma: "en" })]);
    expect(trechoDoIdioma(selecionar(e, pos(3)))).toMatchObject({ ok: true, trecho: { texto: "le soin", idioma: "fr" } });
    expect(trechoDoIdioma(selecionar(e, pos(9)))).toMatchObject({ ok: true, trecho: { texto: "care", idioma: "en" } });
  });

  it("uma seleção pode atravessar dois parágrafos (uma citação em outro idioma tem mais de um)", () => {
    const e = abrir([paragrafo({ texto: "Um parágrafo." }), paragrafo({ texto: "Outro parágrafo." })]);
    const r = trechoDoIdioma(selecionar(e, 1, e.doc.content.size - 1));
    expect(r).toMatchObject({ ok: true });
    if (!r.ok) return;
    const tr = marcarIdioma(e, r.trecho, "en")!;
    expect(volta(e.apply(tr))).toEqual([paragrafo({ texto: "Um parágrafo.", idioma: "en" }), paragrafo({ texto: "Outro parágrafo.", idioma: "en" })]);
  });
});

describe("pôr, trocar e tirar a marca", () => {
  const base = () => abrir([paragrafo({ texto: "O cuidado, " }, { texto: "le soin", idioma: "fr" }, { texto: ", vem de longe." })]);

  it("marca um trecho, e o arquivo guarda o idioma dele", () => {
    const e = abrir([paragrafo({ texto: "O cuidado, le soin, vem de longe." })]);
    const r = trechoDoIdioma(selecionar(e, pos(11), pos(18)));
    if (!r.ok) throw new Error("sem trecho");
    expect(volta(e.apply(marcarIdioma(e, r.trecho, "fr")!))).toEqual([paragrafo({ texto: "O cuidado, " }, { texto: "le soin", idioma: "fr" }, { texto: ", vem de longe." })]);
  });

  it("troca o idioma de um trecho já marcado", () => {
    const e = selecionar(base(), pos(14));
    const r = trechoDoIdioma(e);
    if (!r.ok) throw new Error("sem trecho");
    expect(volta(e.apply(marcarIdioma(e, r.trecho, "it")!))[0]).toEqual(paragrafo({ texto: "O cuidado, " }, { texto: "le soin", idioma: "it" }, { texto: ", vem de longe." }));
  });

  it("tira a marca", () => {
    const e = selecionar(base(), pos(14));
    const r = trechoDoIdioma(e);
    if (!r.ok) throw new Error("sem trecho");
    expect(volta(e.apply(tirarIdioma(e, r.trecho)!))).toEqual([paragrafo({ texto: "O cuidado, le soin, vem de longe." })]);
  });

  it("um código fora dos seis não marca nada", () => {
    const e = selecionar(base(), pos(14));
    const r = trechoDoIdioma(e);
    if (!r.ok) throw new Error("sem trecho");
    expect(marcarIdioma(e, r.trecho, "pt-PT")).toBeNull();
    expect(marcarIdioma(e, r.trecho, "")).toBeNull();
  });

  it("convive com o itálico e com o termo do índice no mesmo trecho", () => {
    const e = abrir([paragrafo({ texto: "Sorge", marcas: ["italico"], indice: { forma: "Sorge" } })]);
    const r = trechoDoIdioma(selecionar(e, 1, 6));
    if (!r.ok) throw new Error("sem trecho");
    expect(volta(e.apply(marcarIdioma(e, r.trecho, "de")!))).toEqual([paragrafo({ texto: "Sorge", marcas: ["italico"], indice: { forma: "Sorge" }, idioma: "de" })]);
  });

  it("vale na epígrafe do texto (onde o termo do índice não vale)", () => {
    const e = abrir([{ tipo: "epigrafe", paragrafos: [[{ texto: "No one escapes the dream." }]], autoria: "Rubem Alves" }]);
    const r = trechoDoIdioma(selecionar(e, 2, 8));
    expect(r).toMatchObject({ ok: true });
    if (!r.ok) return;
    const novo = volta(e.apply(marcarIdioma(e, r.trecho, "en")!));
    expect(novo[0]).toMatchObject({ tipo: "epigrafe", paragrafos: [[{ texto: "No one", idioma: "en" }, { texto: " escapes the dream." }]] });
  });
});

describe("a forma à vista", () => {
  it("o trecho marcado é um span com a classe do traço e o nome do idioma na dica", () => {
    const doc = NoPM.fromJSON(esquema, editorDosBlocos([paragrafo({ texto: "le soin", idioma: "fr" }, { texto: "Sorge", idioma: "de", indice: { forma: "Sorge" } })]));
    const caixa = document.createElement("div");
    caixa.append(DOMSerializer.fromSchema(esquema).serializeFragment(doc.content, { document }));
    const spans = Array.from(caixa.querySelectorAll<HTMLElement>("span.trecho-em-outro-idioma"));
    expect(spans.map((s) => [s.getAttribute("data-dica"), s.getAttribute("lang")])).toEqual([
      ["Idioma do trecho: Francês", "fr"],
      ["Idioma do trecho: Alemão", "de"],
    ]);
    // O termo do índice continua sendo o span dele, um dentro do outro (o traço em cima e o pontilhado embaixo coexistem).
    expect(spans[1].querySelector("span.termo-do-indice") ?? spans[1].closest("span.termo-do-indice")).not.toBeNull();
  });
});
