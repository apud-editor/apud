// A parte 5f-2c: o ISBN (BrasilAPI, com a Open Library de reserva) e a busca por título no Crossref,
// com respostas de exemplo (sem internet).

import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { autorDoNome, AVISO_DA_EDICAO, AVISO_DOS_NOMES_EM_MAIUSCULAS, converterBrasilApi, converterOpenLibrary, normalizarIsbn } from "./isbn";
import {
  buscarPorIsbn,
  buscarPorTitulo,
  enderecoDaBrasilApi,
  enderecoDaBuscaPorTitulo,
  enderecoDaOpenLibrary,
  MENSAGEM_DO_ISBN_INVALIDO,
  MENSAGEM_DO_ISBN_NAO_ACHADO,
  MENSAGEM_DO_ISBN_SEM_INTERNET,
  MENSAGEM_DO_TITULO_CURTO,
  MENSAGEM_DO_TITULO_SEM_RESULTADO,
  oQueFoiColado,
} from "./buscaIsbn";
import { pedirJson, type RespostaDaConsulta } from "./rede";

let n = 0;
const sorteio = () => (n++ % 997) / 997;
const sinal = () => new AbortController().signal;
const opcoes = { existentes: [] as string[], sorteio };

/** Um "pedir" de exemplo: a resposta de cada endereço, e a lista dos endereços pedidos. */
function pedidos(respostas: Record<string, RespostaDaConsulta>) {
  const pedidos: string[] = [];
  const pedir = async (endereco: string) => {
    pedidos.push(endereco);
    return respostas[endereco] ?? ({ ok: false, erro: "nao-existe" } as const);
  };
  return { pedir, pedidos };
}

const BRASIL_API = {
  isbn: "9788535914849",
  title: "O cortiço",
  subtitle: null,
  authors: ["ALUÍSIO AZEVEDO"],
  publisher: "Companhia das Letras",
  synopsis: "Romance naturalista.",
  dimensions: null,
  year: 2009,
  format: "PHYSICAL",
  page_count: 280,
  subjects: ["Ficção brasileira"],
  location: "São Paulo",
  retail_price: null,
  cover_url: null,
  provider: "cbl",
};

const OPEN_LIBRARY = {
  "ISBN:9788535914849": {
    title: "O cortiço",
    authors: [{ name: "Aluísio Azevedo", url: "https://openlibrary.org/authors/OL1A" }],
    publishers: [{ name: "Companhia das Letras" }],
    publish_places: [{ name: "São Paulo" }],
    publish_date: "March 2009",
    number_of_pages: 280,
  },
};

describe("o ISBN", () => {
  it("confere pelo dígito verificador e vira o de 13 números", () => {
    expect(normalizarIsbn("978-85-359-1484-9")).toBe("9788535914849");
    expect(normalizarIsbn("ISBN 85-359-1484-6")).toBe("9788535914849");
    expect(normalizarIsbn("0-8044-2957-X")).toBe("9780804429573");
    expect(normalizarIsbn("978-85-359-1484-0")).toBeNull();
    expect(normalizarIsbn("123")).toBeNull();
  });

  it("o que foi colado: um DOI, um ISBN ou um texto para buscar pelo título", () => {
    expect(oQueFoiColado("https://doi.org/10.1037/ABC")).toEqual({ tipo: "doi", doi: "10.1037/abc" });
    expect(oQueFoiColado(" 85-359-1484-6 ")).toEqual({ tipo: "isbn", isbn: "9788535914849" });
    expect(oQueFoiColado("o cortiço  azevedo")).toEqual({ tipo: "texto", texto: "o cortiço azevedo" });
  });
});

describe("os nomes, que vêm como um texto só", () => {
  it("o último nome é o sobrenome (com o sufixo), a partícula fica nos prenomes, e as maiúsculas saem", () => {
    expect(autorDoNome("ALUÍSIO AZEVEDO")).toEqual({ autor: { sobrenome: "Azevedo", prenomes: "Aluísio" }, maiusculas: true });
    expect(autorDoNome("MACHADO DE ASSIS")?.autor).toEqual({ sobrenome: "Assis", prenomes: "Machado de" });
    expect(autorDoNome("Walter Salles Júnior")?.autor).toEqual({ sobrenome: "Salles Júnior", prenomes: "Walter" });
    expect(autorDoNome("Holanda, Sérgio Buarque de")?.autor).toEqual({ sobrenome: "Holanda", prenomes: "Sérgio Buarque de" });
    expect(autorDoNome("Toquinho")?.autor).toEqual({ sobrenome: "Toquinho" });
    expect(autorDoNome("IBGE")).toEqual({ autor: { sobrenome: "IBGE" }, maiusculas: false });
    expect(autorDoNome("Instituto Brasileiro de Geografia e Estatística")?.autor).toEqual({ instituicao: "Instituto Brasileiro de Geografia e Estatística" });
  });
});

describe("a ficha do livro", () => {
  it("da BrasilAPI: o livro, com a editora, a cidade, o ano, as páginas, o ISBN e o resumo; e os avisos", () => {
    const r = converterBrasilApi(BRASIL_API, "9788535914849", opcoes);
    if (!r.ok) throw new Error(r.motivo);
    expect(r.referencia).toMatchObject({
      tipo: "livro",
      autores: [{ sobrenome: "Azevedo", prenomes: "Aluísio" }],
      titulo: "O cortiço",
      editora: "Companhia das Letras",
      cidade: "São Paulo",
      data: { ano: 2009 },
      numeroDePaginas: "280",
      isbn: "9788535914849",
      resumo: "Romance naturalista.",
    });
    expect(r.referencia.subtitulo).toBeUndefined();
    expect(r.avisos).toEqual([AVISO_DOS_NOMES_EM_MAIUSCULAS, AVISO_DA_EDICAO]);
    expect(converterBrasilApi({ isbn: "1" }, "9788535914849", opcoes)).toEqual({ ok: false, motivo: "fora-do-esperado" });
  });

  it("da Open Library: o ano do texto da data; sem a chave do ISBN, o livro não está lá", () => {
    const r = converterOpenLibrary(OPEN_LIBRARY, "9788535914849", opcoes);
    if (!r.ok) throw new Error(r.motivo);
    expect(r.referencia).toMatchObject({ autores: [{ sobrenome: "Azevedo", prenomes: "Aluísio" }], editora: "Companhia das Letras", cidade: "São Paulo", data: { ano: 2009 }, numeroDePaginas: "280" });
    expect(converterOpenLibrary({}, "9788535914849", opcoes)).toEqual({ ok: false, motivo: "nao-existe" });
  });
});

describe("a busca pelo ISBN", () => {
  const isbn = "9788535914849";

  it("acha na BrasilAPI, sem pedir à Open Library", async () => {
    const { pedir, pedidos: feitos } = pedidos({ [enderecoDaBrasilApi(isbn)]: { ok: true, json: BRASIL_API } });
    const d = await buscarPorIsbn("85-359-1484-6", [], sinal(), pedir, sorteio);
    expect(d).toMatchObject({ tipo: "achou", referencia: { titulo: "O cortiço" } });
    expect(feitos).toEqual([enderecoDaBrasilApi(isbn)]);
  });

  it("sem o livro na BrasilAPI (ou sem resposta dela), a Open Library", async () => {
    for (const erro of ["nao-existe", "servico", "demorou"] as const) {
      const { pedir, pedidos: feitos } = pedidos({ [enderecoDaBrasilApi(isbn)]: { ok: false, erro }, [enderecoDaOpenLibrary(isbn)]: { ok: true, json: OPEN_LIBRARY } });
      expect(await buscarPorIsbn(isbn, [], sinal(), pedir, sorteio)).toMatchObject({ tipo: "achou", referencia: { titulo: "O cortiço" } });
      expect(feitos).toEqual([enderecoDaBrasilApi(isbn), enderecoDaOpenLibrary(isbn)]);
    }
  });

  it("nenhuma das duas acha; sem internet; o ISBN que não confere; o livro que o trabalho já tem", async () => {
    const naoAcha = pedidos({ [enderecoDaOpenLibrary(isbn)]: { ok: true, json: {} } });
    expect(await buscarPorIsbn(isbn, [], sinal(), naoAcha.pedir)).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_ISBN_NAO_ACHADO });
    const semRede = async (): Promise<RespostaDaConsulta> => ({ ok: false, erro: "sem-internet" });
    expect(await buscarPorIsbn(isbn, [], sinal(), semRede)).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_ISBN_SEM_INTERNET });
    expect(await buscarPorIsbn("978-85-359-1484-0", [], sinal(), semRede)).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_ISBN_INVALIDO });
    const tenho: Referencia = { id: "c", tipo: "livro", autores: [], titulo: "O cortiço", isbn: "85-359-1484-6" };
    expect(await buscarPorIsbn(isbn, [tenho], sinal(), semRede)).toEqual({ tipo: "repetida", existente: tenho });
  });

  it("cancelada no meio, não pede a reserva", async () => {
    const controle = new AbortController();
    const feitos: string[] = [];
    const pedir = async (endereco: string): Promise<RespostaDaConsulta> => {
      feitos.push(endereco);
      controle.abort();
      return { ok: false, erro: "cancelada" };
    };
    expect(await buscarPorIsbn(isbn, [], controle.signal, pedir)).toEqual({ tipo: "cancelada" });
    expect(feitos).toHaveLength(1);
  });
});

describe("a busca por título, com a lista para escolher", () => {
  const item = (doi: string, titulo: string, ano: number) => ({
    type: "journal-article",
    DOI: doi,
    title: [titulo],
    author: [{ family: "Lane", given: "Silvia" }],
    "container-title": ["Psicologia & Sociedade"],
    issued: { "date-parts": [[ano]] },
  });

  it("até 10 obras, nunca a primeira sozinha; a que o trabalho já tem vem marcada", async () => {
    const endereco = enderecoDaBuscaPorTitulo("psicologia social compromisso");
    const lista = { status: "ok", "message-type": "work-list", message: { items: [item("10.1000/a", "Psicologia social e compromisso", 2006), item("10.1000/b", "Psicologia social", 2001)] } };
    const { pedir } = pedidos({ [endereco]: { ok: true, json: lista } });
    const tenho: Referencia = { id: "t", tipo: "artigo", autores: [], titulo: "Psicologia social", doi: "10.1000/b" };
    const d = await buscarPorTitulo("  psicologia social   compromisso ", [tenho], sinal(), pedir, sorteio, "");
    if (d.tipo !== "lista") throw new Error(d.tipo);
    expect(d.obras.map((o) => o.referencia.titulo)).toEqual(["Psicologia social e compromisso", "Psicologia social"]);
    expect(d.obras.map((o) => o.jaNoTrabalho?.id)).toEqual([undefined, "t"]);
    expect(new Set(d.obras.map((o) => o.referencia.id)).size).toBe(2);
  });

  it("o endereço: o texto, 10 obras e o e-mail de contato, quando há", () => {
    expect(enderecoDaBuscaPorTitulo("o cortiço", "eu@exemplo.org")).toBe("https://api.crossref.org/works?query.bibliographic=o%20corti%C3%A7o&rows=10&mailto=eu%40exemplo.org");
  });

  it("sem resultado, o texto curto demais e o Crossref fora do ar", async () => {
    const vazia = async (): Promise<RespostaDaConsulta> => ({ ok: true, json: { message: { items: [] } } });
    expect(await buscarPorTitulo("nada parecido", [], sinal(), vazia, sorteio, "")).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_TITULO_SEM_RESULTADO });
    expect(await buscarPorTitulo("ab", [], sinal(), vazia, sorteio, "")).toEqual({ tipo: "erro", mensagem: MENSAGEM_DO_TITULO_CURTO });
    const fora = async (): Promise<RespostaDaConsulta> => ({ ok: false, erro: "servico" });
    expect(await buscarPorTitulo("o cortiço", [], sinal(), fora, sorteio, "")).toMatchObject({ tipo: "erro", mensagem: expect.stringMatching(/não está respondendo/) });
  });
});

describe("o pedido à internet (rede.ts)", () => {
  it("404 é “não existe”; outro erro do serviço, “servico”; o JSON vem quando dá certo", async () => {
    const com = (status: number, corpo = "{}") => (async () => new Response(corpo, { status })) as unknown as typeof fetch;
    expect(await pedirJson("https://x", sinal(), { buscar: com(404) })).toEqual({ ok: false, erro: "nao-existe" });
    expect(await pedirJson("https://x", sinal(), { buscar: com(503) })).toEqual({ ok: false, erro: "servico" });
    expect(await pedirJson("https://x", sinal(), { buscar: com(200, '{"a":1}') })).toEqual({ ok: true, json: { a: 1 } });
  });
});
