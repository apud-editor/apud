import { describe, expect, it } from "vitest";
import { FIM_DA_ABERTURA, type BlocoDoTrabalho } from "./modelo";
import { aberturaDe, comAbertura, comTexto, fimDaAbertura, pecasDe, textoDe } from "./lista";

// R3g-1: a Abertura e o texto numa lista só. A Abertura vai até o título repetido; sem ele, até o
// último bloco que só a Abertura tem.
const capa: BlocoDoTrabalho = { tipo: "capa" };
const quebra: BlocoDoTrabalho = { tipo: "quebra" };
const resumo: BlocoDoTrabalho = { tipo: "resumo", idioma: "pt-BR", paragrafos: [], palavrasChave: [] };
const titulo: BlocoDoTrabalho = { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] };
const paragrafo: BlocoDoTrabalho = { tipo: "paragrafo", trechos: [{ texto: "Texto." }] };

describe("onde a Abertura acaba", () => {
  it("no título repetido, com ele", () => {
    const blocos = [capa, quebra, resumo, { ...FIM_DA_ABERTURA }, titulo, quebra, paragrafo];
    expect(fimDaAbertura(blocos)).toBe(4);
    expect(textoDe({ blocos })).toEqual([titulo, quebra, paragrafo]);
    expect(pecasDe({ blocos })).toEqual([capa, resumo]);
  });

  it("sem o título repetido, no último bloco que só a Abertura tem (a quebra do texto não entra)", () => {
    expect(fimDaAbertura([capa, quebra, resumo, quebra, titulo])).toBe(3);
    expect(fimDaAbertura([titulo, paragrafo])).toBe(0);
    expect(fimDaAbertura([])).toBe(0);
  });

  it("trocar o texto ou a Abertura mantém a outra parte", () => {
    const doc = { blocos: [capa, { ...FIM_DA_ABERTURA }, titulo] };
    expect(comTexto(doc, [paragrafo]).blocos).toEqual([capa, { ...FIM_DA_ABERTURA }, paragrafo]);
    expect(comAbertura(doc, [resumo, { ...FIM_DA_ABERTURA }]).blocos).toEqual([resumo, { ...FIM_DA_ABERTURA }, titulo]);
    expect(aberturaDe(doc)).toEqual([capa, { ...FIM_DA_ABERTURA }]);
  });
});
