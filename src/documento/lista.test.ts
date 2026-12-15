import { describe, expect, it } from "vitest";
import { TITULO_REPETIDO, type BlocoDoTrabalho } from "./modelo";
import { aberturaDe, comAbertura, comTexto, fimDaAbertura, pecasDe, textoDe, tituloRepetidoDe } from "./lista";

// R3g-1: a Abertura e o texto numa lista só. A Abertura vai até o título repetido; sem ele, até o
// último bloco que só a Abertura tem.
const capa: BlocoDoTrabalho = { tipo: "capa" };
const quebra: BlocoDoTrabalho = { tipo: "quebra" };
const resumo: BlocoDoTrabalho = { tipo: "resumo", idioma: "pt-BR", trechos: [], palavrasChave: [] };
const titulo: BlocoDoTrabalho = { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] };
const paragrafo: BlocoDoTrabalho = { tipo: "paragrafo", trechos: [{ texto: "Texto." }] };

describe("onde a Abertura acaba", () => {
  it("no título repetido, com ele", () => {
    const blocos = [capa, quebra, resumo, { ...TITULO_REPETIDO }, titulo, quebra, paragrafo];
    expect(fimDaAbertura(blocos)).toBe(4);
    expect(textoDe({ blocos })).toEqual([titulo, quebra, paragrafo]);
    expect(pecasDe({ blocos })).toEqual([capa, resumo]);
    expect(tituloRepetidoDe({ blocos })).toEqual(TITULO_REPETIDO);
  });

  it("sem o título repetido, no último bloco que só a Abertura tem (a quebra do texto não entra)", () => {
    expect(fimDaAbertura([capa, quebra, resumo, quebra, titulo])).toBe(3);
    expect(fimDaAbertura([titulo, paragrafo])).toBe(0);
    expect(fimDaAbertura([])).toBe(0);
    expect(tituloRepetidoDe({ blocos: [capa, titulo] })).toBeUndefined();
  });

  it("trocar o texto ou a Abertura mantém a outra parte", () => {
    const doc = { blocos: [capa, { ...TITULO_REPETIDO }, titulo] };
    expect(comTexto(doc, [paragrafo]).blocos).toEqual([capa, { ...TITULO_REPETIDO }, paragrafo]);
    expect(comAbertura(doc, [resumo, { ...TITULO_REPETIDO }]).blocos).toEqual([resumo, { ...TITULO_REPETIDO }, titulo]);
    expect(aberturaDe(doc)).toEqual([capa, { ...TITULO_REPETIDO }]);
  });
});
