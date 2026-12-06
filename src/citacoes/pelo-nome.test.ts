// Citar pelo nome (5g-3): os nomes da obra, o tipo e o número escritos de
// vários jeitos, e a forma que o que foi escrito pede.

import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { chaveDaObra, citaPeloNome, designacao, designacaoNoFim, formaDoNomeDigitado, formaDoNomeEscrito, nomeNaForma, nomesDaObra, temNomeCurto } from "./pelo-nome";

const lei: Referencia = { id: "brasil2019", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "Lei nº 13.840, de 5 de junho de 2019", data: { ano: 2019 } };
const penha: Referencia = { id: "brasil2006", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "Lei nº 11.340, de 7 de agosto de 2006", nomeConhecido: "Lei Maria da Penha", data: { ano: 2006 } };
const cf: Referencia = { id: "brasil1988", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "[Constituição (1988)]. Constituição da República Federativa do Brasil", nomeConhecido: "Constituição Federal", data: { ano: 1988 } };
const decreto: Referencia = { id: "brasil1990", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "Decreto nº 8.080, de 1 de janeiro de 1990.", data: { ano: 1990 } };
const sus: Referencia = { id: "brasil1990b", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "Lei nº 8.080, de 19 de setembro de 1990", nomeConhecido: "Lei Orgânica da Saúde", data: { ano: 1990 } };
const re: Referencia = { id: "stf2006", tipo: "jurisprudencia", autores: [{ instituicao: "Supremo Tribunal Federal", jurisdicao: "Brasil" }], titulo: "Recurso Extraordinário 313060/SP", data: { ano: 2006 } };
const nbr: Referencia = { id: "abnt2018", tipo: "norma-tecnica", autores: [{ instituicao: "Associação Brasileira de Normas Técnicas", sigla: "ABNT" }], numero: "ABNT NBR 6023:2018", titulo: "Informação e documentação", data: { ano: 2018 } };
const livro: Referencia = { id: "silva2019", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Lei nº 13.840 comentada", data: { ano: 2019 } };

describe("os nomes da obra", () => {
  it("só a lei, a jurisprudência e a norma técnica se citam pelo nome", () => {
    expect([lei, re, nbr].every(citaPeloNome)).toBe(true);
    expect(citaPeloNome(livro)).toBe(false);
    expect(nomesDaObra(livro)).toBeNull();
  });

  it("completo, curto e popular", () => {
    expect(nomesDaObra(lei)).toEqual({ completo: "Lei nº 13.840, de 5 de junho de 2019", curto: "Lei nº 13.840" });
    expect(nomesDaObra(penha)).toEqual({ completo: "Lei nº 11.340, de 7 de agosto de 2006", curto: "Lei nº 11.340", popular: "Lei Maria da Penha" });
    // O ponto do fim do título não entra no nome.
    expect(nomesDaObra(decreto)?.completo).toBe("Decreto nº 8.080, de 1 de janeiro de 1990");
  });

  it("a Constituição: sem o “[Constituição (1988)].” da ABNT; o curto é o mesmo nome", () => {
    const n = nomesDaObra(cf)!;
    expect(n.completo).toBe("Constituição da República Federativa do Brasil");
    expect(temNomeCurto(n)).toBe(false);
  });

  it("a norma técnica: pelo número; o curto sem o ano", () => {
    const n = nomesDaObra(nbr)!;
    expect(n).toEqual({ completo: "ABNT NBR 6023:2018", curto: "ABNT NBR 6023" });
    expect(temNomeCurto(n)).toBe(true);
    // Sem o número, o título.
    expect(nomesDaObra({ ...nbr, numero: undefined })?.completo).toBe("Informação e documentação");
  });

  it("a decisão: o nome sem data tem só o completo", () => {
    expect(temNomeCurto(nomesDaObra(re)!)).toBe(false);
  });

  it("o nome na forma; sem o nome popular, o completo", () => {
    expect(nomeNaForma(penha, "nome popular da obra")).toBe("Lei Maria da Penha");
    expect(nomeNaForma(lei, "nome popular da obra")).toBe("Lei nº 13.840, de 5 de junho de 2019");
    expect(nomeNaForma(lei, "nome curto da obra")).toBe("Lei nº 13.840");
    expect(nomeNaForma(livro, "nome da obra")).toBeNull();
  });
});

describe("o tipo e o número", () => {
  it("todas as grafias do prompt dão a mesma lei", () => {
    for (const t of ["Lei nº 13.840", "Lei n. 13.840", "Lei 13.840", "Lei nº 13.840/2019", "Lei 13840", "lei n° 13.840", "LEI Nº 13.840, DE 5 DE JUNHO DE 2019"]) {
      expect(designacao(t)?.chave, t).toBe("lei|13840");
    }
    expect(designacao("Lei nº 13.840, de 5 de junho de 2019")).toEqual({ chave: "lei|13840", comData: true });
    expect(designacao("Lei nº 13.840")).toEqual({ chave: "lei|13840", comData: false });
  });

  it("norma técnica, súmula e decisões", () => {
    expect(designacao("NBR 6023")?.chave).toBe("nbr|6023");
    expect(designacao("ABNT NBR 6023:2018")?.chave).toBe("nbr|6023");
    expect(designacao("Súmula 333")?.chave).toBe("sumula|333");
    expect(designacao("Súmula Vinculante 13")?.chave).toBe("sv|13");
    expect(designacao("RE 313060/SP")?.chave).toBe("re|313060");
    expect(designacao("Recurso Extraordinário 313.060")?.chave).toBe("re|313060");
    expect(designacao("Decreto-Lei 2.848")?.chave).toBe("dl|2848");
    expect(designacao("Lei Complementar 101")?.chave).toBe("lc|101");
  });

  it("a Lei 8.080 não é o Decreto 8.080", () => {
    expect(chaveDaObra(sus)).toBe("lei|8080");
    expect(chaveDaObra(decreto)).toBe("decreto|8080");
    expect(formaDoNomeEscrito(sus, "Decreto 8.080")).toBeNull();
    expect(formaDoNomeEscrito(decreto, "Lei 8.080")).toBeNull();
  });

  it("o que não é só o tipo e o número não é designação", () => {
    expect(designacao("Lei nº 13.840 comentada")).toBeNull();
    expect(designacao("a lei")).toBeNull();
    expect(designacao("13.840")).toBeNull();
  });

  it("no fim do texto, com onde começa", () => {
    const t = "como diz a Lei nº 13.840";
    expect(designacaoNoFim(t)).toEqual({ chave: "lei|13840", comData: false, de: t.indexOf("Lei") });
    const u = "segundo a Súmula 333";
    expect(designacaoNoFim(u)?.de).toBe(u.indexOf("Súmula"));
    // "Lei" grudada noutra palavra não conta.
    expect(designacaoNoFim("a Superlei 13840")).toBeNull();
  });
});

describe("a forma que o escrito pede", () => {
  it("popular, completo e curto; com ou sem acento e maiúscula", () => {
    expect(formaDoNomeEscrito(penha, "lei maria da penha")).toBe("nome popular da obra");
    expect(formaDoNomeEscrito(penha, "Lei nº 11.340, de 7 de agosto de 2006")).toBe("nome da obra");
    expect(formaDoNomeEscrito(penha, "Lei nº 11.340")).toBe("nome curto da obra");
    // Pelo número, de outro jeito.
    expect(formaDoNomeEscrito(penha, "Lei 11340")).toBe("nome curto da obra");
    expect(formaDoNomeEscrito(penha, "lei 11.340, de 7 de agosto de 2006")).toBe("nome da obra");
    expect(formaDoNomeEscrito(cf, "CONSTITUICAO FEDERAL")).toBe("nome popular da obra");
    expect(formaDoNomeEscrito(cf, "Constituição da República Federativa do Brasil")).toBe("nome da obra");
    expect(formaDoNomeEscrito(nbr, "NBR 6023")).toBe("nome curto da obra");
    expect(formaDoNomeEscrito(nbr, "ABNT NBR 6023:2018")).toBe("nome da obra");
    // O nome sem data não tem o curto: pelo número, o completo.
    expect(formaDoNomeEscrito(re, "RE 313060")).toBe("nome da obra");
  });

  it("outro número, outra obra ou um livro: nada", () => {
    expect(formaDoNomeEscrito(penha, "Lei 11.341")).toBeNull();
    expect(formaDoNomeEscrito(penha, "Maria da Penha")).toBeNull();
    expect(formaDoNomeEscrito(livro, "Lei nº 13.840 comentada")).toBeNull();
  });

  it("no @, um pedaço do nome popular também vale; o que está no nome completo, não", () => {
    expect(formaDoNomeDigitado(penha, "maria da penha")).toBe("nome popular da obra");
    expect(formaDoNomeDigitado(penha, "maria pen")).toBe("nome popular da obra");
    expect(formaDoNomeDigitado(penha, "lei 11340")).toBe("nome curto da obra");
    expect(formaDoNomeDigitado(penha, "lei")).toBeNull();
    expect(formaDoNomeDigitado(penha, "2006")).toBeNull();
    expect(formaDoNomeDigitado(lei, "maria da penha")).toBeNull();
  });
});
