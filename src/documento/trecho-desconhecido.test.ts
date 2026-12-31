// @vitest-environment jsdom
// Um trecho que alguém não conhece some calado: ao salvar, ao copiar, ao exportar (R27a-1). Este teste passa um trecho de cada
// tipo por todos os caminhos e confere que ele chegou.
//
// Um tipo novo em `Trecho` quebra este arquivo já na conferência dos tipos (falta a linha dele em UM_DE_CADA); posta a linha, os
// testes abaixo dizem em que caminhos ele ainda se perde.

import { getSchema } from "@tiptap/core";
import { DOMParser, DOMSerializer, Node as NoPM } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { gabaritoDo } from "../../scripts/word-lib";
import { escreverArquivo, lerArquivo } from "../arquivos/formato";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { ControleDaBarra, extensoesDoApud } from "../editor/extensoes";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { contarTrabalho } from "./contagem";
import { documentoVazio, type Bloco, type Documento, type Trecho } from "./modelo";
import { blocosDoEditor, editorDosBlocos } from "./tiptap";

type Chaves<T> = T extends unknown ? keyof T : never;
/** O que diz de que tipo é um trecho: "texto", "citacao", "nota"... As marcas do texto e o que vale um atalho não são tipos. */
type TipoDoTrecho = Exclude<Chaves<Trecho>, "marcas" | "indice" | "idioma" | "vale">;

/** Um trecho de cada tipo e o que ele deixa em cada saída. */
const UM_DE_CADA: { [T in TipoDoTrecho]: { trecho: Trecho; pdf: string; word: string; markdown: string; palavras: number } } = {
  texto: { trecho: { texto: "palavra", marcas: ["negrito"] }, pdf: "palavra", word: "palavra", markdown: "**palavra**", palavras: 1 },
  citacao: { trecho: { citacao: { tipo: "sem-referencia", texto: "Silva, 2020" } }, pdf: "Silva\\, 2020", word: "Silva, 2020", markdown: "Silva, 2020", palavras: 2 },
  nota: { trecho: { nota: { trechos: [{ texto: "explicação" }] } }, pdf: "explicação", word: "footnoteReference", markdown: "[^1]", palavras: 0 },
  referenciaCruzada: { trecho: { referenciaCruzada: { alvo: "sec-1" } }, pdf: "seção 1", word: "REF ", markdown: "seção 1", palavras: 2 },
  formula: { trecho: { formula: "x^2 + \\alpha" }, pdf: "alpha", word: "<m:sSup>", markdown: "$x^2 + \\alpha$", palavras: 1 },
};
const TIPOS = Object.keys(UM_DE_CADA) as TipoDoTrecho[];

const abnt = carregarNorma("abnt.txt");
const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
const paragrafo = (t: Trecho): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: "Antes " }, t, { texto: " depois." }] });
const documento = (t: Trecho): Documento => ({ ...documentoVazio(), blocos: [{ tipo: "titulo", nivel: 1, id: "sec-1", trechos: [{ texto: "Título" }] }, paragrafo(t)] });

describe("nenhum trecho se perde no caminho", () => {
  it.each(TIPOS)("%s: vai ao editor e volta igual", (tipo) => {
    const blocos = [paragrafo(UM_DE_CADA[tipo].trecho)];
    expect(blocosDoEditor(NoPM.fromJSON(esquema, editorDosBlocos(blocos)).toJSON())).toEqual(blocos);
  });

  it.each(TIPOS)("%s: copiado e colado dentro do programa, volta igual", (tipo) => {
    const blocos = [paragrafo(UM_DE_CADA[tipo].trecho)];
    const casa = document.createElement("div");
    casa.append(DOMSerializer.fromSchema(esquema).serializeFragment(NoPM.fromJSON(esquema, editorDosBlocos(blocos)).content));
    const outra = document.createElement("div");
    outra.innerHTML = casa.innerHTML;
    expect(blocosDoEditor(DOMParser.fromSchema(esquema).parse(outra).toJSON())).toEqual(blocos);
  });

  it.each(TIPOS)("%s: salvo e aberto de novo, volta igual", (tipo) => {
    const doc = documento(UM_DE_CADA[tipo].trecho);
    const lido = lerArquivo(escreverArquivo({ nome: "Teste", documento: doc, modelo: abnt.modelo, ajustes: {}, criadoEm: "2026-12-30T10:00:00.000Z", modificadoEm: "2026-12-30T10:00:00.000Z" }));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento.blocos).toEqual(doc.blocos);
  });

  it.each(TIPOS)("%s: sai no PDF, no Word e no Markdown", async (tipo) => {
    const { trecho, pdf, word, markdown } = UM_DE_CADA[tipo];
    const doc = documento(trecho);
    const depois = (texto: string) => texto.slice(texto.lastIndexOf("Antes"));
    expect(depois(documentoParaTypstComLista(doc, abnt.modelo, { titulo: "T" }))).toContain(pdf);
    expect(depois(await gabaritoDo({ doc, modelo: abnt.modelo, opcoes: { csl: abnt.csl } }))).toContain(word);
    expect(depois(documentoParaMarkdownComLista(doc, abnt.modelo).texto)).toContain(markdown);
  });

  it.each(TIPOS)("%s: entra na contagem de palavras", (tipo) => {
    const blocos = [paragrafo(UM_DE_CADA[tipo].trecho)];
    const { texto } = contarTrabalho({ abertura: { blocos: [] }, blocos, titulo: "", citacao: () => ({ corpo: "(Silva, 2020)" }), referenciaCruzada: () => "seção 1", rotuloDoResumo: () => "", referencias: null });
    expect(texto.palavras).toBe(2 + UM_DE_CADA[tipo].palavras);
  });
});
