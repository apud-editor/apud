// As listas que faltam ao fim de cada capítulo (5d-2).

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import type { Bloco, Citacao } from "../documento/modelo";
import { editorDosBlocos } from "../documento/tiptap";
import { avisosDoTexto } from "../citacoes/todas";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";
import { posicoesDasListasQueFaltam } from "./listas-que-faltam";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const cita: Citacao = { tipo: "parenteses", obras: [{ referencia: "silva" }] };
const titulo = (t: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto: t }] }) as Bloco;
const paragrafo = (comCitacao: boolean): Bloco => ({ tipo: "paragrafo", trechos: comCitacao ? [{ texto: "ver " }, { citacao: cita }] : [{ texto: "texto" }] }) as Bloco;
const lista: Bloco = { tipo: "referencias" };
const doc = (blocos: Bloco[]) => EditorState.create({ schema: esquema, doc: NoPM.fromJSON(esquema, editorDosBlocos(blocos)) }).doc;

describe("onde faltam as listas de cada capítulo", () => {
  it("o capítulo com citações e sem lista pede o bloco no fim dele; o de sem citações, não", () => {
    const d = doc([titulo("Um"), paragrafo(true), titulo("Dois"), paragrafo(false), titulo("Três"), paragrafo(true), lista]);
    const pos = posicoesDasListasQueFaltam(d, "");
    expect(pos).toHaveLength(1);
    // O fim do capítulo "Um": logo antes do título "Dois".
    expect(d.resolve(pos[0]).nodeAfter?.textContent).toBe("Dois");
  });

  it("de baixo para cima, para inserir um por um sem mexer nas posições", () => {
    const d = doc([titulo("Um"), paragrafo(true), titulo("Dois"), paragrafo(true), titulo("Três"), paragrafo(true)]);
    const pos = posicoesDasListasQueFaltam(d, "");
    expect(pos).toHaveLength(3);
    expect([...pos].sort((a, b) => b - a)).toEqual(pos);
    expect(pos[0]).toBe(d.content.size);
  });

  it("bate com o aviso do texto: a quantidade de listas que faltam é a de avisos de capítulo", () => {
    const blocos = [titulo("Um"), paragrafo(true), titulo("Dois"), paragrafo(true), lista, titulo("Três"), paragrafo(true)];
    const avisos = avisosDoTexto(blocos, { porCapitulo: true }).filter((a) => a.tipo === "capitulo-sem-lista");
    expect(posicoesDasListasQueFaltam(doc(blocos), "")).toHaveLength(avisos.length);
  });

  it("sem título de capítulo ou sem citações, nada falta", () => {
    expect(posicoesDasListasQueFaltam(doc([paragrafo(true)]), "")).toEqual([]);
    expect(posicoesDasListasQueFaltam(doc([titulo("Um"), paragrafo(false)]), "")).toEqual([]);
  });
});
