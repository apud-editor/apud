// R8c (linha 56 da lista final): o Enter num item vazio, o último de uma lista, cria um parágrafo novo logo depois da lista
// (como no Word e no Google Docs; decisão de 19/12/2026, que troca a da R0c-6). A frase seguinte nunca entra num título nem
// no começo de um parágrafo que já tem texto.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { ControleDaBarra, extensoesDoApud, sairDaListaParaOTexto } from "./extensoes";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import type { Bloco, Trecho } from "../documento/modelo";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const t = (texto: string): Trecho[] => [{ texto }];
const lista = (...itens: string[]): Bloco => ({ tipo: "lista", sequencia: false, itens: itens.map((i) => ({ trechos: t(i) })) });
const paragrafo = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: t(texto) });
const titulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: t(texto) });

/** O estado com o cursor no primeiro item vazio (um parágrafo sem nada dentro de um item de lista). */
function comCursorNoItemVazio(blocos: Bloco[]): EditorState {
  const doc = NoPM.fromJSON(esquema, editorDosBlocos(blocos));
  let alvo = -1;
  doc.descendants((no, pos) => {
    if (alvo < 0 && no.type.name === "paragraph" && no.content.size === 0 && doc.resolve(pos + 1).node(-1)?.type.name === "listItem") alvo = pos + 1;
  });
  if (alvo < 0) throw new Error("não achei o item vazio");
  return EditorState.create({ doc, schema: esquema, selection: TextSelection.create(doc, alvo) });
}

const nomes = (s: EditorState) => s.doc.content.content.map((n) => n.type.name);

describe("o Enter num item vazio, o último da lista", () => {
  it("cria um parágrafo novo logo depois da lista, com o cursor nele, e não entra no título de baixo", () => {
    const s = comCursorNoItemVazio([lista("um", "dois", ""), titulo("Introdução")]);
    const depois = s.apply(sairDaListaParaOTexto(s)!);
    expect(nomes(depois)).toEqual(["bulletList", "paragraph", "heading"]);
    expect(depois.doc.child(0).childCount).toBe(2);
    expect(depois.selection.$from.parent).toBe(depois.doc.child(1));
    expect(depois.selection.$from.parent.content.size).toBe(0);
    // a frase seguinte entra no parágrafo novo, e o título fica como estava
    const escrito = depois.apply(depois.tr.insertText("depois"));
    expect(blocosDoEditor(escrito.doc.toJSON())).toEqual([lista("um", "dois"), paragrafo("depois"), titulo("Introdução")]);
  });

  it("não entra no começo de um parágrafo que já tem texto", () => {
    const s = comCursorNoItemVazio([lista("um", ""), paragrafo("Texto de baixo.")]);
    const depois = s.apply(sairDaListaParaOTexto(s)!);
    expect(nomes(depois)).toEqual(["bulletList", "paragraph", "paragraph"]);
    expect(depois.doc.child(2).textContent).toBe("Texto de baixo.");
    expect(depois.selection.$from.parent).toBe(depois.doc.child(1));
  });

  it("no fim do trabalho, cria o parágrafo também", () => {
    const s = comCursorNoItemVazio([lista("um", "")]);
    const depois = s.apply(sairDaListaParaOTexto(s)!);
    expect(nomes(depois)).toEqual(["bulletList", "paragraph"]);
    expect(depois.selection.$from.parent).toBe(depois.doc.child(1));
  });

  it("se já há um parágrafo vazio logo embaixo, o cursor vai para ele e não nasce outro", () => {
    const s = comCursorNoItemVazio([lista("um", ""), paragrafo(""), paragrafo("Fim.")]);
    const depois = s.apply(sairDaListaParaOTexto(s)!);
    expect(nomes(depois)).toEqual(["bulletList", "paragraph", "paragraph"]);
    expect(depois.selection.$from.parent).toBe(depois.doc.child(1));
    expect(depois.doc.child(2).textContent).toBe("Fim.");
  });

  it("numa lista de um item só, ou fora do último item, o Enter de sempre age (null)", () => {
    expect(sairDaListaParaOTexto(comCursorNoItemVazio([lista("")]))).toBeNull();
    expect(sairDaListaParaOTexto(comCursorNoItemVazio([lista("", "dois")]))).toBeNull();
  });
});
