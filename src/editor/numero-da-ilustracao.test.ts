// O número da figura e da tabela antes do título, no editor (R18c): a mesma conta do PDF, sem entrar no texto.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { rotulosNoTitulo } from "./titulos";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const estado = (blocos: Bloco[]) => EditorState.create({ doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)), schema: esquema });
const figura = (titulo: string, especie?: "quadro"): Bloco => ({ tipo: "figura", imagem: "x", titulo: titulo ? [{ texto: titulo }] : [], fonte: [], ...(especie ? { especie } : {}) });
const tabela: Bloco = { tipo: "tabela", linhas: [[[{ texto: "a" }]], [[{ texto: "1" }]]], cabecalho: 1, titulo: [{ texto: "T" }], fonte: [] };
const textos = (blocos: Bloco[], modelo = abnt) => rotulosNoTitulo(estado(blocos).doc, modelo).map((r) => r.texto);
const capitulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });

describe("o número da figura e da tabela no editor", () => {
  it("ABNT: a palavra, o número e o traço, cada espécie na sua contagem", () => {
    expect(textos([figura("A"), figura("B", "quadro"), tabela, figura("C")])).toEqual(["Figura 1 – ", "Quadro 1 – ", "Tabela 1 – ", "Figura 2 – "]);
  });

  it("por capítulo, o número leva o do capítulo e se refaz quando o bloco muda de lugar", () => {
    const porCapitulo = carregarNorma("abnt.txt", { "Ilustrações › numeração": "por capítulo" }).modelo;
    const antes = [capitulo("Um"), figura("A"), capitulo("Dois"), figura("B")];
    expect(textos(antes, porCapitulo)).toEqual(["Figura 1.1 – ", "Figura 2.1 – "]);
    expect(textos([capitulo("Um"), figura("A"), figura("B"), capitulo("Dois")], porCapitulo)).toEqual(["Figura 1.1 – ", "Figura 1.2 – "]);
  });

  it("APA: o título fica na mesma linha depois do número, sem traço", () => {
    expect(textos([figura("A"), tabela], apa)).toEqual(["Figura 1 ", "Tabela 1 "]);
  });

  it("o título vazio leva o número, e o número não entra no texto nem no arquivo", () => {
    const e = estado([figura("")]);
    expect(rotulosNoTitulo(e.doc, abnt)).toMatchObject([{ texto: "Figura 1 – ", vazio: true }]);
    expect(e.doc.textContent).toBe("");
    expect(JSON.stringify(blocosDoEditor(e.doc.toJSON()))).not.toContain("Figura 1");
  });
});
