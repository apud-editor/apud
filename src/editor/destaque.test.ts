// Quais blocos aparecem em destaque (etapa 2d): o do cursor, os da seleção.

import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import type { DecorationSet } from "@tiptap/pm/view";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { editorDosBlocos } from "../documento/tiptap";
import type { Bloco } from "../documento/modelo";
import { blocosDaSelecao, destaqueDosBlocos, rotuloDasPalavras } from "./destaque";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const p = (t: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: t }] });
const estado = () => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos([p("um"), p("dois"), p("três")])), schema: esquema });

describe("os blocos em destaque", () => {
  it("o cursor destaca o bloco em que está", () => {
    const e = estado();
    expect(blocosDaSelecao(e.apply(e.tr.setSelection(TextSelection.create(e.doc, 2))))).toEqual([0]);
    expect(blocosDaSelecao(e.apply(e.tr.setSelection(TextSelection.create(e.doc, 8))))).toEqual([1]);
  });

  it("uma seleção destaca todos os blocos que ela cobre", () => {
    const e = estado();
    expect(blocosDaSelecao(e.apply(e.tr.setSelection(TextSelection.create(e.doc, 2, 9))))).toEqual([0, 1]);
    expect(blocosDaSelecao(e.apply(e.tr.setSelection(TextSelection.create(e.doc, 2, 15))))).toEqual([0, 1, 2]);
  });
});

describe("a contagem de palavras do bloco selecionado (R6b)", () => {
  it("diz “1 palavra” ou “N palavras”, sem contar espaços a mais", () => {
    expect(rotuloDasPalavras("um")).toBe("1 palavra");
    expect(rotuloDasPalavras("  um   dois três ")).toBe("3 palavras");
    expect(rotuloDasPalavras("")).toBe("0 palavras");
  });
});

describe("a contagem não toma o lugar da dica do bloco vazio (R14a)", () => {
  const marcas = (blocos: Bloco[]) => {
    const plugin = destaqueDosBlocos.config.addProseMirrorPlugins!.call({} as never)[0];
    const e = EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), schema: esquema, plugins: [plugin] });
    const comCursor = e.apply(e.tr.setSelection(TextSelection.create(e.doc, 1)));
    const decoracoes = (plugin.props.decorations!.call(plugin, comCursor) as DecorationSet).find();
    return decoracoes.map((d) => (d as unknown as { type: { attrs: Record<string, string> } }).type.attrs);
  };

  it("o bloco vazio escolhido não tem data-palavras", () => {
    const [bloco] = marcas([p("")]);
    expect(bloco.class).toContain("bloco-selecionado");
    expect(bloco["data-palavras"]).toBeUndefined();
  });

  it("com texto, a contagem volta", () => {
    expect(marcas([p("um")])[0]["data-palavras"]).toBe("1 palavra");
  });
});
