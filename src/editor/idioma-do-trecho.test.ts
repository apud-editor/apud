// @vitest-environment jsdom
// O trecho em outro idioma no editor (3n-3b): a marca vai e volta do arquivo
// pelo esquema de verdade de cada editor (o do texto, o da nota e o dos textos
// da Abertura), sem forma na tela (a forma é da 3n-4d).

import { getSchema } from "@tiptap/core";
import { DOMParser as ParserPM, DOMSerializer, Node as NoPM } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import type { Bloco, NotaDeRodape, TrechoDeTexto } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos, normalizar } from "../documento/tiptap";
import { campoParaParagrafos, paragrafosParaCampo } from "./campo";
import { extensoesDoCampo } from "./CampoDeParagrafos";
import { ControleDaBarra, extensoesDaNota, extensoesDoApud } from "./extensoes";
import { campoParaNota, notaParaCampo } from "./notas";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
/** Os blocos passam pelo esquema de verdade do editor (uma marca que o editor não conhece daria erro aqui). */
const idaEVolta = (blocos: Bloco[]) => blocosDoEditor(NoPM.fromJSON(esquema, editorDosBlocos(blocos)).toJSON());

const PARAGRAFO: Bloco = {
  tipo: "paragrafo",
  trechos: [
    { texto: "O cuidado, " },
    { texto: "le soin", idioma: "fr" },
    { texto: ", e o " },
    { texto: "care", marcas: ["italico"], idioma: "en" },
    { texto: " vêm de longe (" },
    { texto: "Sorge", idioma: "de", indice: { forma: "Sorge" } },
    { texto: ")." },
  ],
};

describe("o trecho em outro idioma no editor (3n-3b)", () => {
  it("vai e volta no texto, com as outras marcas e com o termo do índice", () => {
    expect(idaEVolta([PARAGRAFO])).toEqual([PARAGRAFO]);
  });

  it("vai e volta na epígrafe do texto e num título", () => {
    const blocos: Bloco[] = [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "O " }, { texto: "care", idioma: "en" }] },
      { tipo: "epigrafe", paragrafos: [[{ texto: "No one escapes the dream of flying.", idioma: "en" }]], autoria: "Rubem Alves" },
    ];
    expect(idaEVolta(blocos)).toEqual(blocos);
  });

  it("vizinhos com idiomas diferentes ficam separados; com o mesmo idioma e as mesmas marcas, juntam", () => {
    expect(normalizar([{ texto: "le ", idioma: "fr" }, { texto: "soin", idioma: "fr" }, { texto: " care", idioma: "en" }, { texto: " e" }])).toEqual([
      { texto: "le soin", idioma: "fr" },
      { texto: " care", idioma: "en" },
      { texto: " e" },
    ]);
  });

  it("vai e volta no editor da nota", () => {
    const nota: NotaDeRodape = { trechos: [{ texto: "Em francês, " }, { texto: "le soin", idioma: "fr" }, { texto: "." }] };
    const esquemaDaNota = getSchema(extensoesDaNota());
    expect(campoParaNota(NoPM.fromJSON(esquemaDaNota, notaParaCampo(nota)).toJSON())).toEqual(nota);
  });

  it("vai e volta num texto da Abertura (a epígrafe em inglês)", () => {
    const paragrafos: TrechoDeTexto[][] = [[{ texto: "No one escapes ", idioma: "en" }, { texto: "the dream", marcas: ["italico"], idioma: "en" }, { texto: " (tradução minha)" }]];
    const esquemaDoCampo = getSchema(extensoesDoCampo(""));
    expect(campoParaParagrafos(NoPM.fromJSON(esquemaDoCampo, paragrafosParaCampo(paragrafos)).toJSON())).toEqual(paragrafos);
  });

  it("no HTML, o trecho é um span com o lang dele; copiado e colado, a marca vem junto", () => {
    const doc = NoPM.fromJSON(esquema, editorDosBlocos([PARAGRAFO]));
    const caixa = document.createElement("div");
    caixa.append(DOMSerializer.fromSchema(esquema).serializeFragment(doc.content, { document }));
    expect(Array.from(caixa.querySelectorAll("span[data-idioma]")).map((s) => [s.getAttribute("lang"), s.textContent])).toEqual([
      ["fr", "le soin"],
      ["en", "care"],
      ["de", "Sorge"],
    ]);
    expect(blocosDoEditor(ParserPM.fromSchema(esquema).parse(caixa).toJSON())).toEqual([PARAGRAFO]);
  });

  it("um texto colado de uma página com lang (sem a marca do Apud) não ganha a marca", () => {
    const caixa = document.createElement("div");
    caixa.innerHTML = '<p>O <span lang="en">care</span> e o <i lang="fr">soin</i>.</p>';
    expect(blocosDoEditor(ParserPM.fromSchema(esquema).parse(caixa).toJSON())).toEqual([
      { tipo: "paragrafo", trechos: [{ texto: "O care e o " }, { texto: "soin", marcas: ["italico"] }, { texto: "." }] },
    ]);
  });
});
