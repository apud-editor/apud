// Parte 5f-5a: ler um PDF e achar a obra dele. Os PDFs de prova são feitos aqui (pdf-de-prova.ts); o
// pdf.js é a versão "legacy" dele, a que roda no Node (no programa vale a moderna, pelo mesmo código).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pdfDeProva, xmpComDoi } from "./pdf-de-prova";
import { lerObraDoPdf } from "./ler-obra";
import { abrirPdf, TAMANHO_MAXIMO_DO_PDF, type Pdfjs } from "./leitor";

const carregar = () => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>;
const ler = (nome: string, bytes: Uint8Array) => lerObraDoPdf(nome, bytes, carregar);

const TITULO = "Pedagogia da autonomia: saberes necessários";
const primeiraPaginaDeArtigo = [
  { texto: "REVISTA DE PROVA - v. 1, n. 1", tamanho: 9 },
  { texto: TITULO, tamanho: 20 },
  { texto: "Paulo Freire", tamanho: 12 },
  { texto: "Resumo: texto de prova do resumo do artigo." },
];

describe("achar o DOI", () => {
  it("no texto da primeira página, com o título pela letra maior e a primeira página guardada", async () => {
    const pdf = pdfDeProva({ paginas: [[...primeiraPaginaDeArtigo, { texto: "DOI: 10.1590/prova.2020.001" }]] });
    const r = await ler("artigo.pdf", pdf);
    expect(r).toMatchObject({ tipo: "lido", leitura: { identificador: { tipo: "doi", doi: "10.1590/prova.2020.001", onde: "texto" }, titulo: TITULO, semTexto: false } });
    if (r.tipo === "lido") expect(r.leitura.primeiraPagina).toContain("Paulo Freire");
  });

  it("no XMP, onde muitas revistas o gravam, mesmo sem DOI no texto", async () => {
    const pdf = pdfDeProva({ paginas: [primeiraPaginaDeArtigo], xmp: xmpComDoi("10.5555/do.xmp", TITULO) });
    const r = await ler("artigo.pdf", pdf);
    expect(r).toMatchObject({ tipo: "lido", leitura: { identificador: { tipo: "doi", doi: "10.5555/do.xmp", onde: "dados" } } });
  });

  it("nas informações do PDF (o assunto)", async () => {
    const pdf = pdfDeProva({ paginas: [primeiraPaginaDeArtigo], info: { Title: TITULO, Subject: "Revista de Prova, doi:10.7777/no.assunto" } });
    const r = await ler("artigo.pdf", pdf);
    expect(r).toMatchObject({ tipo: "lido", leitura: { identificador: { tipo: "doi", doi: "10.7777/no.assunto", onde: "dados" }, titulo: TITULO } });
  });

  it("os dados ganham do texto, e um DOI de referência citada na primeira página não ganha do marcado", async () => {
    const pdf = pdfDeProva({
      paginas: [[...primeiraPaginaDeArtigo, { texto: "Ver também 10.9999/citado.aqui" }, { texto: "https://doi.org/10.1590/proprio" }]],
      xmp: xmpComDoi("10.5555/dados"),
    });
    const r = await ler("a.pdf", pdf);
    expect(r).toMatchObject({ leitura: { identificador: { doi: "10.5555/dados" } } });
    const semDados = await ler("a.pdf", pdfDeProva({ paginas: [[...primeiraPaginaDeArtigo, { texto: "Ver também 10.9999/citado.aqui" }, { texto: "https://doi.org/10.1590/proprio" }]] }));
    expect(semDados).toMatchObject({ leitura: { identificador: { doi: "10.1590/proprio" } } });
  });

  it("na segunda página, quando a primeira não tem", async () => {
    const pdf = pdfDeProva({ paginas: [primeiraPaginaDeArtigo, [{ texto: "Continuação. DOI: 10.1234/na.segunda" }]] });
    expect(await ler("a.pdf", pdf)).toMatchObject({ leitura: { identificador: { tipo: "doi", doi: "10.1234/na.segunda" } } });
  });

  it("o DOI das referências, no fim do artigo, não vale: só as duas primeiras páginas são lidas", async () => {
    const pdf = pdfDeProva({
      paginas: [primeiraPaginaDeArtigo, [{ texto: "Corpo do artigo." }], [{ texto: "Referências" }, { texto: "SILVA, J. Obra citada. doi:10.1111/citada.no.fim" }]],
    });
    const r = await ler("sem-doi-proprio.pdf", pdf);
    expect(r).toMatchObject({ tipo: "lido", leitura: { identificador: undefined, titulo: TITULO } });
  });
});

describe("achar o ISBN", () => {
  it("na ficha catalográfica, depois da capa e da folha de rosto", async () => {
    const pdf = pdfDeProva({
      paginas: [[{ texto: "Metodologia da pesquisa", tamanho: 24 }], [{ texto: "Editora de Prova" }], [], [{ texto: "Dados de catalogação" }, { texto: "ISBN 978-85-359-1484-9" }]],
    });
    const r = await ler("livro.pdf", pdf);
    expect(r).toMatchObject({ tipo: "lido", leitura: { identificador: { tipo: "isbn", isbn: "9788535914849" }, titulo: "Metodologia da pesquisa" } });
  });

  it("o DOI ganha do ISBN quando os dois estão no PDF", async () => {
    const pdf = pdfDeProva({ paginas: [[{ texto: "Capítulo de prova do livro" , tamanho: 18}, { texto: "ISBN 978-85-359-1484-9" }, { texto: "DOI 10.1234/do.capitulo" }]] });
    expect(await ler("cap.pdf", pdf)).toMatchObject({ leitura: { identificador: { tipo: "doi", doi: "10.1234/do.capitulo" } } });
  });

  it("um ISBN com o dígito errado não vale", async () => {
    const pdf = pdfDeProva({ paginas: [[{ texto: "Livro com erro de digitação", tamanho: 18 }, { texto: "ISBN 978-85-359-1484-8" }]] });
    expect(await ler("livro.pdf", pdf)).toMatchObject({ leitura: { identificador: undefined } });
  });
});

describe("sem DOI e sem ISBN", () => {
  it("o título dos dados do PDF vale quando é um título de verdade", async () => {
    const pdf = pdfDeProva({ paginas: [[{ texto: "Outro texto qualquer da página", tamanho: 20 }]], info: { Title: "A escola e o letramento nas séries iniciais" } });
    expect(await ler("relatorio-final.pdf", pdf)).toMatchObject({ leitura: { identificador: undefined, titulo: "A escola e o letramento nas séries iniciais" } });
  });

  it("o título do Word e o nome do arquivo não valem: vale a linha de letra maior", async () => {
    const pdf = pdfDeProva({ paginas: [primeiraPaginaDeArtigo], info: { Title: "Microsoft Word - artigo.docx" } });
    expect(await ler("artigo.pdf", pdf)).toMatchObject({ leitura: { titulo: TITULO } });
    const comNome = pdfDeProva({ paginas: [primeiraPaginaDeArtigo], info: { Title: "artigo final" } });
    expect(await ler("artigo final.pdf", comNome)).toMatchObject({ leitura: { titulo: TITULO } });
  });

  it("um título quebrado em duas linhas da mesma letra volta inteiro", async () => {
    const pdf = pdfDeProva({ paginas: [[{ texto: "Revista de Prova", tamanho: 9 }, { texto: "A escola e o letramento", tamanho: 20 }, { texto: "nas séries iniciais", tamanho: 20 }, { texto: "Autor de Prova", tamanho: 12 }]] });
    expect(await ler("a.pdf", pdf)).toMatchObject({ leitura: { titulo: "A escola e o letramento nas séries iniciais" } });
  });

  it("sem nada confiável, nenhum palpite", async () => {
    const pdf = pdfDeProva({ paginas: [[{ texto: "oi" }]] });
    expect(await ler("a.pdf", pdf)).toMatchObject({ tipo: "lido", leitura: { identificador: undefined, titulo: undefined, semTexto: false } });
  });

  it("o PDF só de imagem (escaneado) é lido, e diz que não tem texto", async () => {
    const r = await ler("escaneado.pdf", pdfDeProva({ paginas: [[], []] }));
    expect(r).toMatchObject({ tipo: "lido", leitura: { identificador: undefined, titulo: undefined, semTexto: true, primeiraPagina: "" } });
  });

  it("o PDF só de imagem com o DOI nos dados ainda serve para buscar", async () => {
    const r = await ler("escaneado.pdf", pdfDeProva({ paginas: [[]], xmp: xmpComDoi("10.5555/escaneado") }));
    expect(r).toMatchObject({ leitura: { identificador: { tipo: "doi", doi: "10.5555/escaneado" }, semTexto: true } });
  });
});

describe("os casos difíceis, cada um com a mensagem em português", () => {
  it("o PDF protegido por senha", async () => {
    const r = await ler("protegido.pdf", new Uint8Array(readFileSync("testes/pdfs/com-senha.pdf")));
    expect(r).toEqual({ tipo: "erro", erro: { motivo: "senha", mensagem: "“protegido.pdf” está protegido por senha, e o Apud não abre PDF protegido. Tire a senha e tente de novo." } });
  });

  it("o arquivo que não é um PDF", async () => {
    const r = await ler("notas.pdf", new TextEncoder().encode("isto é só um texto"));
    expect(r).toEqual({ tipo: "erro", erro: { motivo: "nao-e-pdf", mensagem: "“notas.pdf” não é um PDF." } });
  });

  it("o PDF estragado (cortado no meio)", async () => {
    const inteiro = pdfDeProva({ paginas: [primeiraPaginaDeArtigo] });
    const r = await ler("cortado.pdf", inteiro.slice(0, Math.floor(inteiro.length / 2)));
    expect(r).toMatchObject({ tipo: "erro", erro: { motivo: "estragado" } });
    expect(r.tipo === "erro" && r.erro.mensagem).toBe("Não consegui abrir “cortado.pdf”: o arquivo está estragado ou incompleto.");
  });

  it("só o cabeçalho de PDF, sem nada dentro", async () => {
    const r = await ler("vazio.pdf", new TextEncoder().encode("%PDF-1.4\n"));
    expect(r).toMatchObject({ tipo: "erro", erro: { motivo: "estragado" } });
  });

  it("o PDF grande demais nem é aberto", async () => {
    const grande = new Uint8Array(TAMANHO_MAXIMO_DO_PDF + 1);
    const r = await abrirPdf("enorme.pdf", grande, () => Promise.reject(new Error("não devia carregar o pdf.js")));
    expect(r).toEqual({ erro: { motivo: "grande-demais", mensagem: "“enorme.pdf” é grande demais para o Apud ler (mais de 40 MB)." } });
  });

  it("o pdf.js que não carrega vira arquivo que não abriu, sem lançar erro", async () => {
    const r = await abrirPdf("a.pdf", pdfDeProva({ paginas: [primeiraPaginaDeArtigo] }), () => Promise.reject(new Error("sem rede")));
    expect(r).toMatchObject({ erro: { motivo: "estragado" } });
  });

  it("quem chamou continua com os bytes dele (o pdf.js recebe uma cópia)", async () => {
    const bytes = pdfDeProva({ paginas: [primeiraPaginaDeArtigo] });
    const antes = bytes.length;
    await ler("a.pdf", bytes);
    expect(bytes.length).toBe(antes);
    await ler("a.pdf", bytes);
  });
});
