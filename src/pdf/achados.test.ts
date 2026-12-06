// Parte 5f-5a: o que se acha no texto de um PDF (DOI, ISBN, título) e a conferência do título.

import { describe, expect, it } from "vitest";
import { avisoDaConferenciaDoDoi, AVISO_DO_DOI_DE_OUTRA_OBRA, doisNoTexto, isbnsNoTexto, tituloBateComAPagina, tituloDosDados } from "./achados";

describe("o DOI no texto", () => {
  it("acha o DOI marcado, com o endereço, com o doi: e solto", () => {
    expect(doisNoTexto("Recebido em 2020. DOI: 10.1590/s0102-311x2019000100001")).toEqual(["10.1590/s0102-311x2019000100001"]);
    expect(doisNoTexto("https://doi.org/10.1037/0033-295X.84.2.191")).toEqual(["10.1037/0033-295x.84.2.191"]);
    expect(doisNoTexto("doi:10.1234/abc")).toEqual(["10.1234/abc"]);
    expect(doisNoTexto("Cite como 10.5555/12345678.")).toEqual(["10.5555/12345678"]);
  });

  it("tira a pontuação da frase e fica com o parêntese que é do DOI", () => {
    expect(doisNoTexto("(doi 10.1234/abc.2020).")).toEqual(["10.1234/abc.2020"]);
    expect(doisNoTexto("10.1016/S0140-6736(20)30183-5, Lancet")).toEqual(["10.1016/s0140-6736(20)30183-5"]);
  });

  it("o DOI marcado vem antes do solto, e nada se repete", () => {
    const texto = "Veja também 10.9999/outra.obra\nDOI: 10.1590/proprio.2020\nhttps://doi.org/10.1590/proprio.2020";
    expect(doisNoTexto(texto)).toEqual(["10.1590/proprio.2020", "10.9999/outra.obra"]);
  });

  it("acha o DOI dentro de uma marca do XMP, parando no sinal de menor", () => {
    expect(doisNoTexto("<prism:doi>10.1007/s00000-020-1234-5</prism:doi>")).toEqual(["10.1007/s00000-020-1234-5"]);
  });

  it("não confunde um número comum com um DOI", () => {
    expect(doisNoTexto("pág. 10.5 e 2010.1234/abc, tel 10.1234")).toEqual([]);
    expect(doisNoTexto("")).toEqual([]);
  });
});

describe("o ISBN no texto", () => {
  it("acha o ISBN-13 e o ISBN-10 (que vira ISBN-13) escritos depois da palavra ISBN", () => {
    expect(isbnsNoTexto("ISBN 978-85-359-1484-9 (impresso)")).toEqual(["9788535914849"]);
    expect(isbnsNoTexto("ISBN: 85-359-1484-6")).toEqual(["9788535914849"]);
    expect(isbnsNoTexto("ISBN-13: 978-85-359-1484-9\nISBN-10: 8535914846")).toEqual(["9788535914849"]);
  });

  it("só vale o ISBN que passa na conferência do dígito", () => {
    expect(isbnsNoTexto("ISBN 978-85-359-1484-8")).toEqual([]);
    expect(isbnsNoTexto("ISBN")).toEqual([]);
  });

  it("um número sem a palavra ISBN não vale", () => {
    expect(isbnsNoTexto("Código 978-85-359-1484-9")).toEqual([]);
  });

  it("o ISBN do e-book e o do impresso: os dois, na ordem", () => {
    expect(isbnsNoTexto("ISBN 978-85-359-1484-9 (impresso)\nISBN 978-0-306-40615-7 (e-book)")).toEqual(["9788535914849", "9780306406157"]);
  });
});

describe("o título dos dados do PDF", () => {
  it("vale um título de verdade", () => {
    expect(tituloDosDados("Pedagogia da autonomia: saberes necessários", "freire.pdf")).toBe("Pedagogia da autonomia: saberes necessários");
  });

  it.each([
    ["vazio", ""],
    ["só espaços", "   "],
    ["o do Word", "Microsoft Word - artigo.docx"],
    ["o do PowerPoint", "Microsoft PowerPoint - slides"],
    ["sem título", "Sem título"],
    ["Untitled", "Untitled"],
    ["termina em .docx", "capitulo final.docx"],
    ["termina em .pdf", "relatorio.pdf"],
    ["um endereço", "https://exemplo.org/artigo"],
    ["um DOI", "10.1234/abc"],
    ["o nome do arquivo", "relatorio final"],
    ["uma palavra só", "Hamlet"],
    ["sem letras", "1234 5678"],
  ])("não vale: %s", (_, titulo) => {
    expect(tituloDosDados(titulo, "relatorio final.pdf")).toBeUndefined();
  });

  it("o nome do arquivo com outra caixa e acento também não vale", () => {
    expect(tituloDosDados("Relatório Final", "relatorio-final.pdf")).toBeUndefined();
  });
});

describe("a conferência do título com a primeira página", () => {
  const pagina = "REVISTA BRASILEIRA DE EDUCAÇÃO\nPedagogia da autonomia: saberes necessários à prática educativa\nPaulo Freire";

  it("o título que aparece na página bate, mesmo com acento e caixa diferentes", () => {
    expect(tituloBateComAPagina("Pedagogia da Autonomia", pagina)).toBe(true);
    expect(tituloBateComAPagina("PEDAGOGIA DA AUTONOMIA: SABERES NECESSARIOS", pagina)).toBe(true);
  });

  it("o título de outra obra não bate", () => {
    expect(tituloBateComAPagina("Letramento digital na formação docente", pagina)).toBe(false);
  });

  it("sem texto na página (PDF só imagem) ou sem palavras no título, não dá para julgar, e vale", () => {
    expect(tituloBateComAPagina("Qualquer título longo", "")).toBe(true);
    expect(tituloBateComAPagina("a e o", pagina)).toBe(true);
  });

  it("o aviso só aparece quando não bate", () => {
    expect(avisoDaConferenciaDoDoi({ titulo: "Pedagogia da autonomia" }, pagina)).toBeNull();
    expect(avisoDaConferenciaDoDoi({ titulo: "Letramento digital na formação docente" }, pagina)).toBe(AVISO_DO_DOI_DE_OUTRA_OBRA);
  });
});
