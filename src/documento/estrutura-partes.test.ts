// Etapa 3g-2: a Estrutura mostra o glossário, os apêndices e os anexos, e os
// títulos de dentro de cada parte ficam embaixo dela, sem número.

import { describe, expect, it } from "vitest";
import type { Bloco } from "./modelo";
import { avisosDeNumeracao, estrutura } from "./estrutura";

const t = (texto: string) => [{ texto }];
const titulo = (nivel: 1 | 2, texto: string): Bloco => ({ tipo: "titulo", nivel, trechos: t(texto) });

const BLOCOS: Bloco[] = [
  titulo(1, "Introdução"),
  { tipo: "paragrafo", trechos: t("a") },
  { tipo: "referencias" },
  { tipo: "glossario", termos: [] },
  { tipo: "apendice", trechos: t("Roteiro") },
  titulo(2, "Parte 1"),
  { tipo: "anexo", trechos: t("Termo") },
  { tipo: "apendice", trechos: t("Fichas") },
  titulo(1, "Dentro do segundo"),
];

describe("a Estrutura com as partes do trabalho", () => {
  it("tem o glossário, cada apêndice com a letra dele e cada anexo, na ordem do texto", () => {
    const e = estrutura(BLOCOS);
    expect(e.map((x) => [x.indice, x.referencias ? "referências" : x.glossario ? "glossário" : x.parte ? `${x.parte.tipo} ${x.parte.letra}` : "título", x.texto])).toEqual([
      [0, "título", "Introdução"],
      [2, "referências", ""],
      [3, "glossário", ""],
      [4, "apendice A", "Roteiro"],
      [5, "título", "Parte 1"],
      [6, "anexo A", "Termo"],
      [7, "apendice B", "Fichas"],
      [8, "título", "Dentro do segundo"],
    ]);
  });

  it("os títulos de dentro de uma parte vêm marcados (ficam recuados, sem número); o do texto, não", () => {
    expect(estrutura(BLOCOS).map((x) => !!x.dentroDeParte)).toEqual([false, false, false, false, true, false, false, true]);
  });

  it("conta quantos apêndices e anexos há (a APA tira a letra de um só)", () => {
    const e = estrutura(BLOCOS);
    expect(e.find((x) => x.parte?.tipo === "anexo")!.parte).toEqual({ tipo: "anexo", letra: "A", quantas: 1 });
    expect(e.filter((x) => x.parte?.tipo === "apendice").map((x) => x.parte!.quantas)).toEqual([2, 2]);
  });

  it("o título de dentro de uma parte não entra na conta dos números escritos à mão (1, 1.1, 2…)", () => {
    const blocos: Bloco[] = [titulo(1, "1 Introdução"), { tipo: "apendice", trechos: t("Roteiro") }, titulo(1, "7 Qualquer número aqui")];
    expect(avisosDeNumeracao(estrutura(blocos)).size).toBe(0);
    // Fora de uma parte, o mesmo número avisa.
    expect(avisosDeNumeracao(estrutura([titulo(1, "1 Introdução"), titulo(1, "7 Qualquer")])).size).toBe(1);
  });
});
