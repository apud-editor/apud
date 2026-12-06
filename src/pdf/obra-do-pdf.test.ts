// Parte 5f-5a: do PDF até a obra (DOI no Crossref, ISBN na BrasilAPI), com respostas de exemplo: a rede daqui barra os serviços.

import { describe, expect, it } from "vitest";
import { enderecoDaBrasilApi } from "../referencias/buscaIsbn";
import type { Consultador } from "../referencias/buscaDoi";
import type { RespostaDaConsulta } from "../referencias/rede";
import { AVISO_DO_DOI_DE_OUTRA_OBRA } from "./achados";
import { buscarObraDoPdf, buscarObrasDosPdfs, BUSCAS_AO_MESMO_TEMPO, emFila, MENSAGEM_DO_PDF_SEM_IDENTIFICADOR, MENSAGEM_DO_PDF_SO_IMAGEM } from "./obra-do-pdf";
import { pdfDeProva } from "./pdf-de-prova";
import type { Pdfjs } from "./leitor";

const carregar = () => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>;
let n = 0;
const sorteio = () => (n++ % 997) / 997;
const sinal = () => new AbortController().signal;

const artigoCrossref = (titulo: string, doi: string) => ({
  DOI: doi,
  type: "journal-article",
  title: [titulo],
  author: [{ given: "Paulo", family: "Freire" }],
  issued: { "date-parts": [[2003]] },
  "container-title": ["Revista de Prova"],
});

const comCrossref = (respostas: Record<string, unknown>) => {
  const feitos: string[] = [];
  const consultar: Consultador = async (doi): Promise<RespostaDaConsulta> => {
    feitos.push(doi);
    return doi in respostas ? { ok: true, json: { message: respostas[doi] } } : { ok: false, erro: "nao-existe" };
  };
  return { consultar, feitos };
};

const artigo = (titulo: string, doi?: string) => pdfDeProva({ paginas: [[{ texto: titulo, tamanho: 20 }, { texto: "Paulo Freire" }, ...(doi ? [{ texto: `DOI: ${doi}` }] : [])]] });

describe("buscar a obra de um PDF", () => {
  it("o DOI achado no PDF busca no Crossref e a obra vem para conferir", async () => {
    const { consultar, feitos } = comCrossref({ "10.1590/prova.1": artigoCrossref("Pedagogia da autonomia", "10.1590/prova.1") });
    const r = await buscarObraDoPdf({ nome: "freire.pdf", bytes: artigo("Pedagogia da autonomia", "10.1590/prova.1") }, sinal(), { carregar, consultar, sorteio });
    expect(feitos).toEqual(["10.1590/prova.1"]);
    expect(r).toMatchObject({ tipo: "achou", nome: "freire.pdf", via: "doi", origem: "Crossref", referencia: { titulo: "Pedagogia da autonomia", doi: "10.1590/prova.1" } });
    if (r.tipo === "achou") expect(r.avisos).not.toContain(AVISO_DO_DOI_DE_OUTRA_OBRA);
  });

  it("o título da obra que não bate com a primeira página vem com o aviso de que o DOI pode ser de outra obra", async () => {
    const { consultar } = comCrossref({ "10.1590/prova.2": artigoCrossref("Química orgânica dos solventes", "10.1590/prova.2") });
    const r = await buscarObraDoPdf({ nome: "a.pdf", bytes: artigo("Pedagogia da autonomia", "10.1590/prova.2") }, sinal(), { carregar, consultar, sorteio });
    expect(r).toMatchObject({ tipo: "achou", referencia: { titulo: "Química orgânica dos solventes" } });
    if (r.tipo === "achou") expect(r.avisos).toContain(AVISO_DO_DOI_DE_OUTRA_OBRA);
  });

  it("o ISBN achado no PDF busca na BrasilAPI", async () => {
    const pdf = pdfDeProva({ paginas: [[{ texto: "O cortiço", tamanho: 24 }], [{ texto: "ISBN 978-85-359-1484-9" }]] });
    const pedidos: string[] = [];
    const pedir = async (endereco: string): Promise<RespostaDaConsulta> => {
      pedidos.push(endereco);
      return endereco === enderecoDaBrasilApi("9788535914849")
        ? { ok: true, json: { isbn: "9788535914849", title: "O cortiço", authors: ["ALUÍSIO AZEVEDO"], publisher: "Companhia das Letras", year: 2009 } }
        : { ok: false, erro: "nao-existe" };
    };
    const r = await buscarObraDoPdf({ nome: "livro.pdf", bytes: pdf }, sinal(), { carregar, pedir, sorteio });
    expect(r).toMatchObject({ tipo: "achou", via: "isbn", origem: "BrasilAPI", referencia: { titulo: "O cortiço" } });
    expect(pedidos).toEqual([enderecoDaBrasilApi("9788535914849")]);
  });

  it("sem DOI e sem ISBN: não achou, com o palpite do título para a busca preenchida", async () => {
    const r = await buscarObraDoPdf({ nome: "relatorio.pdf", bytes: artigo("A escola e o letramento nas séries iniciais") }, sinal(), { carregar });
    expect(r).toMatchObject({ tipo: "sem-obra", motivo: MENSAGEM_DO_PDF_SEM_IDENTIFICADOR, titulo: "A escola e o letramento nas séries iniciais" });
  });

  it("o PDF só de imagem diz isso, e não 'sem DOI'", async () => {
    const r = await buscarObraDoPdf({ nome: "escaneado.pdf", bytes: pdfDeProva({ paginas: [[]] }) }, sinal(), { carregar });
    expect(r).toMatchObject({ tipo: "sem-obra", motivo: MENSAGEM_DO_PDF_SO_IMAGEM });
  });

  it("o DOI que o Crossref não conhece vira 'não achei', com o motivo e o título para buscar", async () => {
    const { consultar } = comCrossref({});
    const r = await buscarObraDoPdf({ nome: "a.pdf", bytes: artigo("Pedagogia da autonomia", "10.1590/nao.existe") }, sinal(), { carregar, consultar });
    expect(r).toMatchObject({ tipo: "sem-obra", titulo: "Pedagogia da autonomia" });
    if (r.tipo === "sem-obra") expect(r.motivo).toMatch(/^Achei o DOI 10\.1590\/nao\.existe no PDF, mas a busca não deu certo\. O Crossref não achou esse DOI/);
  });

  it("o arquivo que não abre (senha, estragado, não é PDF) vira 'não achei' com a mensagem dele", async () => {
    const r = await buscarObraDoPdf({ nome: "notas.pdf", bytes: new TextEncoder().encode("texto") }, sinal(), { carregar });
    expect(r).toEqual({ tipo: "sem-obra", nome: "notas.pdf", motivo: "“notas.pdf” não é um PDF." });
  });

  it("cancelar antes da busca devolve cancelada, sem consultar nada", async () => {
    const { consultar, feitos } = comCrossref({});
    const controle = new AbortController();
    controle.abort();
    const r = await buscarObraDoPdf({ nome: "a.pdf", bytes: artigo("Pedagogia da autonomia", "10.1590/x") }, controle.signal, { carregar, consultar });
    expect(r).toEqual({ tipo: "cancelada", nome: "a.pdf" });
    expect(feitos).toEqual([]);
  });
});

describe("vários PDFs", () => {
  it("emFila roda poucos de cada vez e devolve na ordem", async () => {
    let juntos = 0;
    let maximo = 0;
    const r = await emFila([1, 2, 3, 4, 5, 6], 2, async (x) => {
      maximo = Math.max(maximo, ++juntos);
      await new Promise((ok) => setTimeout(ok, 5));
      juntos--;
      return x * 10;
    });
    expect(r).toEqual([10, 20, 30, 40, 50, 60]);
    expect(maximo).toBe(2);
  });

  it("lê e busca quatro PDFs, na ordem, no máximo 2 consultas juntas, e conta os prontos", async () => {
    const todos = { "10.1590/a.1": artigoCrossref("Pedagogia da autonomia", "10.1590/a.1"), "10.1590/b.2": artigoCrossref("Letramento digital", "10.1590/b.2") };
    let juntos = 0;
    let maximo = 0;
    const consultar: Consultador = async (doi) => {
      maximo = Math.max(maximo, ++juntos);
      await new Promise((ok) => setTimeout(ok, 10));
      juntos--;
      return doi in todos ? { ok: true, json: { message: (todos as Record<string, unknown>)[doi] } } : { ok: false, erro: "nao-existe" };
    };
    const prontos: number[] = [];
    const r = await buscarObrasDosPdfs(
      [
        { nome: "1.pdf", bytes: artigo("Pedagogia da autonomia", "10.1590/a.1") },
        { nome: "2.pdf", bytes: artigo("Sem identificador nenhum aqui") },
        { nome: "3.pdf", bytes: artigo("Letramento digital", "10.1590/b.2") },
        { nome: "4.pdf", bytes: new TextEncoder().encode("não é pdf") },
      ],
      sinal(),
      { carregar, consultar, sorteio },
      (p) => prontos.push(p),
    );
    expect(r.map((x) => [x.nome, x.tipo])).toEqual([["1.pdf", "achou"], ["2.pdf", "sem-obra"], ["3.pdf", "achou"], ["4.pdf", "sem-obra"]]);
    expect(maximo).toBeLessThanOrEqual(BUSCAS_AO_MESMO_TEMPO);
    expect(prontos).toEqual([1, 2, 3, 4]);
  });

  it("cancelar no meio deixa os que faltam como cancelados", async () => {
    const controle = new AbortController();
    const consultar: Consultador = async () => {
      controle.abort();
      return { ok: false, erro: "cancelada" };
    };
    const r = await buscarObrasDosPdfs(
      ["a", "b", "c", "d"].map((x) => ({ nome: `${x}.pdf`, bytes: artigo("Título qualquer de prova", `10.1590/${x}`) })),
      controle.signal,
      { carregar, consultar },
    );
    expect(r.every((x) => x.tipo === "cancelada")).toBe(true);
  });
});
