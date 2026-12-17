// O modo foco no texto (R6d): o parágrafo do cursor, a frase dele, e a conta das posições com uma citação no meio.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, NodeSelection, TextSelection } from "@tiptap/pm/state";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { marcasDoFoco, textoDoParagrafo } from "./modo-foco";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const citacao = { citacao: { tipo: "parenteses" as const, obras: [{ referencia: "costa2021" }] } };
const estadoCom = (blocos: Bloco[]) => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), schema: esquema });

/** O texto de cada marca do foco (o que ela cobre), por classe. */
function coberto(estado: EditorState): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const m of marcasDoFoco(estado)) {
    const classe = (m as unknown as { type: { attrs: { class: string } } }).type.attrs.class;
    resultado[classe] = estado.doc.textBetween(m.from, m.to, undefined, "￼");
  }
  return resultado;
}

const comCursorEm = (estado: EditorState, pos: number) => estado.apply(estado.tr.setSelection(TextSelection.create(estado.doc, pos)));

describe("o parágrafo e a frase do cursor", () => {
  const p = (t: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: t }] });

  it("marca o parágrafo do cursor e a frase dele, e nada mais", () => {
    const e = estadoCom([p("Primeira frase. Segunda frase aqui? Terceira."), p("Outro parágrafo. Com duas frases.")]);
    // O cursor dentro de "Segunda" (o parágrafo começa na posição 1).
    const c = comCursorEm(e, 1 + 20);
    expect(coberto(c)).toEqual({ "foco-paragrafo": "Primeira frase. Segunda frase aqui? Terceira.", "foco-frase": "Segunda frase aqui?" });
  });

  it("o cursor em outro parágrafo leva as marcas para lá", () => {
    const e = estadoCom([p("Primeira frase. Segunda frase aqui? Terceira."), p("Outro parágrafo. Com duas frases.")]);
    const c = comCursorEm(e, 1 + 45 + 2 + 20);
    expect(coberto(c)).toEqual({ "foco-paragrafo": "Outro parágrafo. Com duas frases.", "foco-frase": "Com duas frases." });
  });

  it("um parágrafo vazio não tem marca (os outros parágrafos ficam todos apagados)", () => {
    const e = estadoCom([p(""), p("Outro.")]);
    expect(marcasDoFoco(comCursorEm(e, 1))).toEqual([]);
  });

  it("uma peça selecionada (a citação, por exemplo) não tem parágrafo de cursor", () => {
    const e = estadoCom([{ tipo: "paragrafo", trechos: [{ texto: "Veja " }, citacao, { texto: "." }] }]);
    const sel = e.apply(e.tr.setSelection(NodeSelection.create(e.doc, 6)));
    expect(marcasDoFoco(sel)).toEqual([]);
  });

  it("a citação é uma peça só: a frase passa por cima dela e o ponto depois dela acaba a frase", () => {
    const e = estadoCom([{ tipo: "paragrafo", trechos: [{ texto: "Como mostra " }, citacao, { texto: ", o vínculo importa. Outra frase." }] }]);
    const c = comCursorEm(e, 4);
    // O que o parágrafo mostra: texto, a citação (1 caractere) e o resto.
    expect(coberto(c)["foco-frase"]).toBe("Como mostra ￼, o vínculo importa.");
    expect(coberto(comCursorEm(e, e.doc.content.size - 3))["foco-frase"]).toBe("Outra frase.");
  });

  it("a frase cobre a citação inteira, mesmo quando é a primeira ou a última coisa dela", () => {
    const e = estadoCom([{ tipo: "paragrafo", trechos: [citacao, { texto: " começa a frase. Fim " }, citacao] }]);
    const marcas = coberto(comCursorEm(e, 5));
    expect(marcas["foco-frase"]).toBe("￼ começa a frase.");
    const fim = coberto(comCursorEm(e, e.doc.content.size - 3));
    expect(fim["foco-frase"]).toBe("Fim ￼");
  });
});

describe("o texto do parágrafo como a frase o lê", () => {
  it("cada peça vale um caractere e as posições voltam para o documento", () => {
    const e = estadoCom([{ tipo: "paragrafo", trechos: [{ texto: "ab" }, citacao, { texto: "cd" }] }]);
    const pai = e.doc.child(0);
    const { texto, posicoes, tamanhos } = textoDoParagrafo(pai);
    expect(texto).toBe("ab￼cd");
    expect(posicoes).toEqual([0, 1, 2, 3 + pai.child(1).nodeSize - 1, 3 + pai.child(1).nodeSize]);
    expect(tamanhos[2]).toBe(pai.child(1).nodeSize);
    expect(tamanhos[0]).toBe(1);
  });
});
