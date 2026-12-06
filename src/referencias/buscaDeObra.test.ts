// A parte 5f-4c: o campo único (DOI, ISBN ou título) e o que a busca diz sobre a origem e as obras repetidas.

import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { buscarObra, identificadorNoTexto, pareceIsbnComErro, resolverIdentificador } from "./buscaDeObra";
import { enderecoDaBrasilApi, enderecoDaBuscaPorTitulo, enderecoDaOpenLibrary, MENSAGEM_DO_ISBN_INVALIDO, MENSAGEM_DO_TITULO_SEM_RESULTADO } from "./buscaIsbn";
import type { RespostaDaConsulta } from "./rede";

let n = 0;
const sorteio = () => (n++ % 997) / 997;
const sinal = () => new AbortController().signal;

const pedidos = (respostas: Record<string, RespostaDaConsulta>) => {
  const feitos: string[] = [];
  const pedir = async (endereco: string): Promise<RespostaDaConsulta> => {
    feitos.push(endereco);
    return respostas[endereco] ?? { ok: false, erro: "nao-existe" };
  };
  return { pedir, feitos };
};

const BRASIL_API = { isbn: "9788535914849", title: "O cortiço", authors: ["ALUÍSIO AZEVEDO"], publisher: "Companhia das Letras", year: 2009, page_count: 280, location: "São Paulo" };
const OPEN_LIBRARY = {
  "ISBN:9788535914849": { title: "O cortiço", authors: [{ name: "Aluísio Azevedo" }], publishers: [{ name: "Companhia das Letras" }], publish_date: "2009" },
};
const item = (titulo: string, doi: string, ano = 1996) => ({
  DOI: doi,
  type: "book",
  title: [titulo],
  author: [{ given: "Paulo", family: "Freire" }],
  issued: { "date-parts": [[ano]] },
  publisher: "Paz e Terra",
});

describe("o que foi colado", () => {
  it("o ISBN com um número errado é um ISBN com erro; o título e o ano, não", () => {
    expect(pareceIsbnComErro("978-85-359-1484-8")).toBe(true);
    expect(pareceIsbnComErro("ISBN 85-359-1484-5")).toBe(true);
    expect(pareceIsbnComErro("1984")).toBe(false);
    expect(pareceIsbnComErro("Pedagogia do oprimido")).toBe(false);
    expect(pareceIsbnComErro("pedagogia 1987")).toBe(false);
  });

  it("o identificador no texto inteiro: DOI, endereço do doi.org e ISBN com ou sem a palavra ISBN", () => {
    expect(identificadorNoTexto("10.1590/S1517-97022003000100005")).toEqual({ tipo: "doi", doi: "10.1590/s1517-97022003000100005" });
    expect(identificadorNoTexto("https://doi.org/10.1037/abc")).toMatchObject({ tipo: "doi" });
    expect(identificadorNoTexto("ISBN 978-85-359-1484-9")).toEqual({ tipo: "isbn", isbn: "9788535914849" });
    expect(identificadorNoTexto("85-359-1484-6")).toEqual({ tipo: "isbn", isbn: "9788535914849" });
    // Um nome e um número não são identificador: "silva 9788535914849" é busca e localizador.
    expect(identificadorNoTexto("silva 9788535914849")).toBeNull();
    expect(identificadorNoTexto("silva 15")).toBeNull();
    expect(identificadorNoTexto("freire")).toBeNull();
  });
});

describe("buscarObra", () => {
  it("um ISBN: a BrasilAPI, e o desfecho diz a origem", async () => {
    const { pedir, feitos } = pedidos({ [enderecoDaBrasilApi("9788535914849")]: { ok: true, json: BRASIL_API } });
    const r = await buscarObra("978-85-359-1484-9", [], sinal(), { pedir, sorteio });
    expect(r).toMatchObject({ tipo: "achou", origem: "BrasilAPI" });
    expect(feitos).toEqual([enderecoDaBrasilApi("9788535914849")]);
  });

  it("um ISBN que a BrasilAPI não acha: a Open Library, com a origem dela", async () => {
    const { pedir } = pedidos({ [enderecoDaOpenLibrary("9788535914849")]: { ok: true, json: OPEN_LIBRARY } });
    expect(await buscarObra("85-359-1484-6", [], sinal(), { pedir, sorteio })).toMatchObject({ tipo: "achou", origem: "Open Library" });
  });

  it("um ISBN com número errado não vira busca por título", async () => {
    const { pedir, feitos } = pedidos({});
    expect(await buscarObra("978-85-359-1484-8", [], sinal(), { pedir })).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_ISBN_INVALIDO });
    expect(feitos).toEqual([]);
  });

  it("um DOI vai ao Crossref e a origem é o Crossref", async () => {
    const consultar = async () => ({ ok: true as const, json: { message: item("Pedagogia do oprimido", "10.1590/abc") } });
    expect(await buscarObra("https://doi.org/10.1590/abc", [], sinal(), { consultar, sorteio })).toMatchObject({ tipo: "achou", origem: "Crossref" });
  });

  it("um título: a lista de obras, sem escolher a primeira", async () => {
    const endereco = enderecoDaBuscaPorTitulo("pedagogia do oprimido", "");
    const { pedir } = pedidos({ [endereco]: { ok: true, json: { message: { items: [item("Pedagogia do oprimido", "10.1/a"), item("Pedagogia da autonomia", "10.1/b")] } } } });
    const r = await buscarObra("pedagogia do oprimido", [], sinal(), { pedir, sorteio, email: "" });
    expect(r.tipo).toBe("lista");
    if (r.tipo === "lista") expect(r.obras).toHaveLength(2);
  });

  it("nenhuma obra: a mensagem aponta o ISBN para livros", async () => {
    const { pedir } = pedidos({ [enderecoDaBuscaPorTitulo("livro sem fama", "")]: { ok: true, json: { message: { items: [] } } } });
    const r = await buscarObra("livro sem fama", [], sinal(), { pedir, email: "" });
    expect(r).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_TITULO_SEM_RESULTADO });
    expect(MENSAGEM_DO_TITULO_SEM_RESULTADO).toContain("ISBN");
  });
});

describe("a obra que o trabalho já tem", () => {
  const existente = (): Referencia =>
    ({ id: "r1", tipo: "livro", titulo: "Pedagogia do oprimido", autores: [{ sobrenome: "Freire", prenomes: "Paulo" }], data: { ano: 1996 }, editora: "Paz e Terra" }) as unknown as Referencia;

  it("na lista, vem marcada pela regra de repetida (título, autor e ano), mesmo sem DOI", async () => {
    const { pedir } = pedidos({ [enderecoDaBuscaPorTitulo("pedagogia", "")]: { ok: true, json: { message: { items: [item("Pedagogia do oprimido", "10.1/a")] } } } });
    const r = await buscarObra("pedagogia", [existente()], sinal(), { pedir, sorteio, email: "" });
    expect(r.tipo === "lista" && r.obras[0].jaNoTrabalho?.id).toBe("r1");
  });

  it("no ISBN, o livro achado que o trabalho já tem (sem ISBN) é repetido", async () => {
    const { pedir } = pedidos({ [enderecoDaBrasilApi("9788535914849")]: { ok: true, json: { ...BRASIL_API, title: "Pedagogia do oprimido", authors: ["Paulo Freire"], year: 1996 } } });
    const r = await buscarObra("9788535914849", [existente()], sinal(), { pedir, sorteio });
    expect(r).toMatchObject({ tipo: "repetida", existente: { id: "r1" } });
  });
});

describe("resolverIdentificador (colar no @)", () => {
  const livro = (id: string, extra: object = {}): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome: "Azevedo", prenomes: "Aluísio" }], titulo: "O cortiço", data: { ano: 2009 }, ...extra }) as unknown as Referencia;
  const biblioteca = (...obras: Referencia[]) => ({ obras: obras.map((o) => ({ codigo: o.id, revisao: 1, cadastradaEm: "", modificadaEm: "", obra: o })) });
  const isbn = { tipo: "isbn", isbn: "9788535914849" } as const;
  const doi = { tipo: "doi", doi: "10.1590/abc" } as const;

  it("a obra do trabalho com o mesmo ISBN ou DOI é citada sem buscar", async () => {
    const { pedir, feitos } = pedidos({});
    const r = await resolverIdentificador(isbn, [livro("r1", { isbn: "85-359-1484-6" })], null, sinal(), { pedir });
    expect(r).toMatchObject({ tipo: "no-trabalho", obra: { id: "r1" } });
    expect(feitos).toEqual([]);
    expect(await resolverIdentificador(doi, [livro("r2", { doi: "10.1590/ABC" })], null, sinal(), {})).toMatchObject({ tipo: "no-trabalho", obra: { id: "r2" } });
  });

  it("a obra só da biblioteca entra no trabalho, também sem buscar", async () => {
    const { pedir, feitos } = pedidos({});
    const r = await resolverIdentificador(isbn, [], biblioteca(livro("b1", { isbn: "9788535914849" })), sinal(), { pedir });
    expect(r).toMatchObject({ tipo: "na-biblioteca", obra: { codigo: "b1" } });
    expect(feitos).toEqual([]);
  });

  it("a obra de fora é buscada e fica para a pessoa conferir (nada salvo)", async () => {
    const { pedir } = pedidos({ [enderecoDaBrasilApi("9788535914849")]: { ok: true, json: BRASIL_API } });
    expect(await resolverIdentificador(isbn, [], biblioteca(), sinal(), { pedir, sorteio })).toMatchObject({ tipo: "achou", origem: "BrasilAPI" });
  });

  it("achada com título, autor e ano que a biblioteca já tem, usa a da biblioteca", async () => {
    const { pedir } = pedidos({ [enderecoDaBrasilApi("9788535914849")]: { ok: true, json: BRASIL_API } });
    const r = await resolverIdentificador(isbn, [], biblioteca(livro("b1")), sinal(), { pedir, sorteio });
    expect(r).toMatchObject({ tipo: "na-biblioteca", obra: { codigo: "b1" } });
  });

  it("sem internet ou sem achar: o erro das buscas, para o texto ficar como estava", async () => {
    const { pedir } = pedidos({});
    expect(await resolverIdentificador(isbn, [], null, sinal(), { pedir })).toMatchObject({ tipo: "erro" });
  });
});
