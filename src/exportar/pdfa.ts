// O que o PDF/A (6e) pede do trabalho, e o que o Apud faz para ele passar.
//
// Conferido com o veraPDF (o validador de PDF/A) no documento de prova, nos
// artigos de teste e no trabalho de teste, nas duas normas: o PDF/A-2b sai
// válido com as fontes embutidas (o Typst embute todas), a data da montagem,
// o título e os autores nas propriedades, imagens PNG, JPEG e SVG, a imagem de
// fundo e a transparência. **Uma coisa não passa: um PDF usado como imagem** (a
// ficha catalográfica ou uma capa que a pessoa trouxe em PDF; o Typst não
// põe um PDF dentro de um PDF/A). Desde a 6b-1c, cada um vira o desenho da
// primeira página dele, em PNG a 300 ppp (pdfs-desenhados.ts), no mesmo lugar e
// com o mesmo tamanho; o que não se desenha (um PDF estragado) sai em branco.

import type { Documento, Imagem } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { arquivosDasImagens, caminhoDaImagem, imagensDoTrabalho } from "../conversor/elementos";
import type { DesenharPdf } from "../pdf/desenho";
import { comOsPdfsDesenhados } from "./pdfs-desenhados";

/** Um PNG de 1 × 1 ponto, transparente: no lugar de um PDF usado como imagem. */
export const PNG_EM_BRANCO = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

export interface TrabalhoParaPdfa {
  doc: Documento;
  modelo: ModeloResolvido;
  /** Os nomes das imagens em PDF que o trabalho usa e que saem em branco no PDF/A (as que não se desenharam). */
  imagensEmPdf: string[];
}

const embranquecida = (i: Imagem): Imagem => (i.formato === "pdf" ? { ...i, formato: "png", dados: PNG_EM_BRANCO } : i);

/**
 * Os nomes das imagens em PDF que o trabalho usa (no texto, na Abertura e no
 * modelo: a logo e a imagem de fundo). Só as que de fato entram na montagem.
 */
export function imagensEmPdfUsadas(doc: Documento, modelo: ModeloResolvido): string[] {
  const usadas = new Set(arquivosDasImagens(doc, modelo).map((a) => a.caminho));
  return imagensDoTrabalho(doc, modelo).flatMap((im, i) => (im.formato === "pdf" && usadas.has(caminhoDaImagem(im, i)) ? [im.nome?.trim() || "imagem sem nome"] : []));
}

/** O trabalho como o PDF/A o aceita: cada PDF usado como imagem vira uma imagem em branco do mesmo tamanho. */
export function trabalhoParaPdfa(doc: Documento, modelo: ModeloResolvido): TrabalhoParaPdfa {
  const imagensEmPdf = imagensEmPdfUsadas(doc, modelo);
  if (!imagensEmPdf.length && !imagensDoTrabalho(doc, modelo).some((i) => i.formato === "pdf")) return { doc, modelo, imagensEmPdf };
  const inst = modelo.dadosDaInstituicao;
  return {
    doc: { ...doc, imagens: doc.imagens.map(embranquecida) },
    modelo: inst
      ? { ...modelo, dadosDaInstituicao: { ...inst, ...(inst.logo ? { logo: embranquecida(inst.logo) } : {}), ...(inst.imagemDeFundo ? { imagemDeFundo: embranquecida(inst.imagemDeFundo) } : {}) } }
      : modelo,
    imagensEmPdf,
  };
}

/** O trabalho como o PDF/A o aceita, com cada PDF usado como imagem desenhado (6b-1c); o que não se desenha sai em branco. */
export async function trabalhoDesenhadoParaPdfa(doc: Documento, modelo: ModeloResolvido, desenhar: DesenharPdf): Promise<TrabalhoParaPdfa> {
  // O WEBP o Typst aceita: só o PDF é desenhado.
  const desenhado = await comOsPdfsDesenhados(doc, modelo, { pdf: desenhar });
  return trabalhoParaPdfa(desenhado.doc, desenhado.modelo);
}
