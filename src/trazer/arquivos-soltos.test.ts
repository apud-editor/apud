// Parte 5f-5a: o que a pessoa traz por arrastar ou pela janela "Abrir": arquivo de obras ou PDFs, nunca os dois.

import { describe, expect, it } from "vitest";
import { desempacotarEscolha, escolhaDeArquivos, ehPdf, MENSAGEM_DE_VARIOS_ARQUIVOS, MENSAGEM_DOS_DOIS_TIPOS, mensagemDePdfsDemais } from "./arquivos-soltos";
import { PDFS_DE_UMA_VEZ } from "../pdf/obra-do-pdf";

const arquivo = (nome: string, conteudo: string | Uint8Array = "x", tipo = "") => new File([conteudo as BlobPart], nome, { type: tipo });

describe("escolher entre arquivo de obras e PDFs", () => {
  it("um arquivo de obras: o texto, como na 5f-4b", async () => {
    expect(await escolhaDeArquivos([arquivo("refs.bib", "@book{a}")])).toEqual({ tipo: "arquivo", arquivo: { arquivo: "refs.bib", conteudo: "@book{a}" } });
  });

  it("um arquivo que não é UTF-8 (o Windows-1252 de programas antigos) entra com os acentos certos (R17d)", async () => {
    const bytes = new Uint8Array([0x7b, 0xe7, 0xe3, 0x6f, 0x7d]);
    expect(await escolhaDeArquivos([arquivo("refs.bib", bytes)])).toEqual({ tipo: "arquivo", arquivo: { arquivo: "refs.bib", conteudo: "{ção}" } });
    // O UTF-8 com um byte estragado no fim continua UTF-8.
    const cortado = new Uint8Array([...new TextEncoder().encode("ação e coração"), 0xe7]);
    expect(await escolhaDeArquivos([arquivo("refs.bib", cortado)])).toMatchObject({ arquivo: { conteudo: "ação e coração\uFFFD" } });
  });

  it("um ou vários PDFs: os bytes de cada um, na ordem", async () => {
    const r = await escolhaDeArquivos([arquivo("a.pdf", new Uint8Array([37, 80, 68, 70])), arquivo("B.PDF", new Uint8Array([1, 2]))]);
    expect(r).toMatchObject({ tipo: "pdfs", pdfs: [{ nome: "a.pdf", bytes: new Uint8Array([37, 80, 68, 70]) }, { nome: "B.PDF", bytes: new Uint8Array([1, 2]) }] });
  });

  it("o PDF que o navegador diz ser PDF, mesmo sem a extensão no nome", async () => {
    expect(ehPdf("artigo", "application/pdf")).toBe(true);
    expect(ehPdf("artigo.txt")).toBe(false);
  });

  it("nada escolhido: nulo", async () => {
    expect(await escolhaDeArquivos([])).toBeNull();
  });

  it("PDFs e arquivo de obras juntos, ou vários arquivos de obras: recusados, com a frase em português", async () => {
    await expect(escolhaDeArquivos([arquivo("a.pdf"), arquivo("refs.bib")])).rejects.toThrow(MENSAGEM_DOS_DOIS_TIPOS);
    await expect(escolhaDeArquivos([arquivo("a.bib"), arquivo("b.ris")])).rejects.toThrow(MENSAGEM_DE_VARIOS_ARQUIVOS);
  });

  it("um arquivo que não é de obras nem PDF", async () => {
    await expect(escolhaDeArquivos([arquivo("foto.png")])).rejects.toThrow("“foto.png” não é um arquivo de obras (.json, .bib ou .ris) nem um PDF.");
  });

  it("PDFs demais de uma vez", async () => {
    const muitos = Array.from({ length: PDFS_DE_UMA_VEZ + 1 }, (_, i) => arquivo(`${i}.pdf`));
    await expect(escolhaDeArquivos(muitos)).rejects.toThrow(mensagemDePdfsDemais(PDFS_DE_UMA_VEZ + 1));
  });
});

describe("desempacotar o que o programa devolve ao escolher", () => {
  const buffer = (bytes: number[]) => new Uint8Array(bytes).buffer;

  it("o bloco vazio é a pessoa que cancelou", () => {
    expect(desempacotarEscolha(new ArrayBuffer(0))).toBeNull();
  });

  // O mesmo bloco está no teste do Rust (src-tauri/arquivos/src/lib.rs, empacotar_escolha_tem_o_formato_que_a_interface_desempacota).
  it("um PDF grande demais chega sem bytes e com o motivo", () => {
    const r = desempacotarEscolha(buffer([1, 0, 0, 0, 6, 0, 0, 0, 0xc3, 0xa7, 0x2e, 0x70, 0x64, 0x66, 1, 3, 0, 0, 0, 7, 8, 9]));
    expect(r).toEqual({ tipo: "pdfs", pdfs: [{ nome: "ç.pdf", bytes: new Uint8Array(0), erro: "“ç.pdf” é grande demais para o programa ler (mais de 40 MB)." }] });
  });

  it("vários PDFs, um deles que não abriu, com o motivo que o programa mandou", () => {
    const enc = new TextEncoder();
    const motivo = enc.encode("não consegui abrir “b.pdf”: o arquivo não foi encontrado");
    const bloco = [
      2, 0, 0, 0,
      5, 0, 0, 0, ...enc.encode("a.pdf"), 0, 2, 0, 0, 0, 37, 80,
      5, 0, 0, 0, ...enc.encode("b.pdf"), 2, motivo.length, 0, 0, 0, ...motivo,
    ];
    expect(desempacotarEscolha(buffer(bloco))).toEqual({
      tipo: "pdfs",
      pdfs: [
        { nome: "a.pdf", bytes: new Uint8Array([37, 80]) },
        { nome: "b.pdf", bytes: new Uint8Array(0), erro: "não consegui abrir “b.pdf”: o arquivo não foi encontrado" },
      ],
    });
  });

  it("um arquivo de obras volta como texto (UTF-8)", () => {
    const enc = new TextEncoder();
    const texto = enc.encode("@book{ç}");
    const r = desempacotarEscolha(buffer([1, 0, 0, 0, 8, 0, 0, 0, ...enc.encode("refs.bib"), 0, texto.length, 0, 0, 0, ...texto]));
    expect(r).toEqual({ tipo: "arquivo", arquivo: { arquivo: "refs.bib", conteudo: "@book{ç}" } });
  });
});
