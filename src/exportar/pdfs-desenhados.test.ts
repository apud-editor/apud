// As imagens em PDF desenhadas antes do Word e do PDF/A (6b-1c), com o desenho
// do Node (o mesmo pdf.js do programa, pelo caminho do Node).

import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import { pedidoDoCaso } from "../../scripts/word-lib";
import { deBase64, paraBase64 } from "../conversor/elementos";
import { aberturaDe, comAbertura } from "../documento/lista";
import type { Documento, Imagem } from "../documento/modelo";
import type { Desenhista } from "../pdf/desenho";
import { desenharNoNode, desenhistaDoNode } from "../pdf/desenho-no-node";
import { pdfDeProva } from "../pdf/pdf-de-prova";
import { trabalhoDesenhadoParaPdfa } from "./pdfa";
import { comOsPdfsDesenhados } from "./pdfs-desenhados";

const PDF = paraBase64(pdfDeProva({ paginas: [[{ texto: "Ficha catalografica", tamanho: 20 }]] }));
const QUEBRADO = "JVBERi0xLjcK";

const abnt = carregarNorma("abnt.txt", {});

/** O documento de prova com a ficha catalográfica (do caso ficha-pagina-inteira-abnt) numa imagem dada. */
function comAFicha(imagem: Imagem): Documento {
  const { doc } = pedidoDoCaso("ficha-pagina-inteira-abnt");
  const abertura = aberturaDe(doc).map((b) => (b.tipo === "fichaCatalografica" ? { ...b, imagem: imagem.id } : b));
  expect(abertura.some((b) => b.tipo === "fichaCatalografica")).toBe(true);
  return { ...comAbertura(doc, abertura), imagens: [...doc.imagens, imagem] };
}

const ficha = (dados = PDF): Imagem => ({ id: "ficha", formato: "pdf", dados, largura: 595, altura: 842, nome: "Ficha.pdf" });

describe("as imagens em PDF desenhadas (6b-1c)", () => {
  it("a ficha em PDF vira o PNG da primeira página, com o mesmo código e o tamanho do desenho (na proporção da A4)", async () => {
    const { doc, naoDesenhadas } = await comOsPdfsDesenhados(comAFicha(ficha()), abnt.modelo, desenhistaDoNode);
    expect(naoDesenhadas).toEqual([]);
    const im = doc.imagens.find((i) => i.id === "ficha")!;
    expect(im.formato).toBe("png");
    expect([...deBase64(im.dados).slice(1, 4)].map((c) => String.fromCharCode(c)).join("")).toBe("PNG");
    expect(im.largura! / im.altura!).toBeCloseTo(595 / 842, 3);
  });

  it("um PDF que não se desenha fica como estava e entra na lista, pelo nome", async () => {
    const entrada = comAFicha(ficha(QUEBRADO));
    const { doc, naoDesenhadas } = await comOsPdfsDesenhados(entrada, abnt.modelo, desenhistaDoNode);
    expect(naoDesenhadas).toEqual(["Ficha.pdf"]);
    expect(doc).toBe(entrada);
  });

  it("só as imagens que o trabalho usa: um PDF guardado e não usado não se desenha", async () => {
    const doc = comoNaNorma(documentoDeProva().documento, abnt.modelo);
    const pedidos: number[] = [];
    const contar: Desenhista = { pdf: async (b) => (pedidos.push(b.length), undefined) };
    await comOsPdfsDesenhados({ ...doc, imagens: [...doc.imagens, ficha()] }, abnt.modelo, contar);
    expect(pedidos).toEqual([]);
  });

  it("a logo e a imagem de fundo do modelo também; o WEBP só quando o desenhista sabe passá-lo para PNG (o Word)", async () => {
    const p = pedidoDoCaso("imagem-de-fundo-abnt");
    const inst = p.modelo.dadosDaInstituicao!;
    const modelo = { ...p.modelo, dadosDaInstituicao: { ...inst, imagemDeFundo: { ...inst.imagemDeFundo!, formato: "pdf" as const, dados: PDF } } };
    const d = await comOsPdfsDesenhados(p.doc, modelo, desenhistaDoNode);
    expect(d.modelo.dadosDaInstituicao!.imagemDeFundo!.formato).toBe("png");
    const webp: Imagem = { ...inst.imagemDeFundo!, formato: "webp" };
    const comWebp = { ...p.modelo, dadosDaInstituicao: { ...inst, imagemDeFundo: webp } };
    // Sem o WEBP no desenhista (o PDF/A: o Typst aceita o WEBP), nada muda.
    expect((await comOsPdfsDesenhados(p.doc, comWebp, { pdf: desenharNoNode })).modelo).toBe(comWebp);
  });

  it("o PDF/A: o PDF desenhado no lugar do branco; o que não se desenha continua em branco, com o nome na lista", async () => {
    const desenhado = await trabalhoDesenhadoParaPdfa(comAFicha(ficha()), abnt.modelo, desenharNoNode);
    expect(desenhado.imagensEmPdf).toEqual([]);
    expect(desenhado.doc.imagens.find((i) => i.id === "ficha")!.formato).toBe("png");
    const branco = await trabalhoDesenhadoParaPdfa(comAFicha(ficha(QUEBRADO)), abnt.modelo, desenharNoNode);
    expect(branco.imagensEmPdf).toEqual(["Ficha.pdf"]);
    expect(branco.doc.imagens.find((i) => i.id === "ficha")!.dados).not.toBe(QUEBRADO);
  });
});
