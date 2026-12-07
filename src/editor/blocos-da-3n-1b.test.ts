// A epígrafe no texto e a página em branco no editor (3n-1b): por enquanto, só o
// nó, para os blocos irem e voltarem do arquivo sem se perder. A tela é da 3n-4b.

import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { describe, expect, it } from "vitest";
import type { Bloco } from "../documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "./extensoes";

const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
/** Os blocos passam pelo esquema de verdade do editor (um nó que o editor não conhece daria erro aqui). */
const idaEVolta = (blocos: Bloco[]) => blocosDoEditor(NoPM.fromJSON(esquema, editorDosBlocos(blocos)).toJSON());

describe("os blocos novos da 3n-1b no editor", () => {
  it("a epígrafe vai e volta com os parágrafos, as marcas e a autoria", () => {
    const blocos: Bloco[] = [
      { tipo: "paragrafo", trechos: [{ texto: "Antes." }] },
      { tipo: "epigrafe", paragrafos: [[{ texto: "Uma frase " }, { texto: "em itálico", marcas: ["italico"] }], [{ texto: "Outra." }]], autoria: "Clarice Lispector" },
    ];
    expect(idaEVolta(blocos)).toEqual(blocos);
  });

  it("a página em branco vai e volta nas quatro formas (contar e mostrar o número)", () => {
    const blocos: Bloco[] = [
      { tipo: "paginaEmBranco" },
      { tipo: "paginaEmBranco", contar: false },
      { tipo: "paginaEmBranco", mostrarNumero: true },
      { tipo: "paginaEmBranco", contar: false, mostrarNumero: true },
    ];
    expect(idaEVolta(blocos)).toEqual(blocos);
  });

  it("o nó da epígrafe só entrega ao arquivo o que vale: trechos de texto e marcas conhecidas, na ordem", () => {
    const json = {
      type: "doc",
      content: [{ type: "epigrafeNoTexto", attrs: { paragrafos: [[{ texto: "a", marcas: ["italico", "negrito", "riscado"] }, { citacao: {} }, 3], "x"], autoria: 7 } }],
    };
    expect(blocosDoEditor(json)).toEqual([{ tipo: "epigrafe", paragrafos: [[{ texto: "a", marcas: ["negrito", "italico"] }]], autoria: "" }]);
  });
});
