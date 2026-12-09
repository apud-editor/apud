// As imagens em PDF desenhadas (6b-1c): antes de montar o Word ou o PDF/A, cada
// PDF que o trabalho usa como imagem (a capa, a folha de rosto, a ficha
// catalográfica e a página em branco prontas, a logo e a imagem de fundo do
// modelo) vira uma imagem PNG da primeira página dele (src/pdf/desenho.ts). O
// conversor do Word e o do Typst recebem o trabalho com o PNG no lugar e seguem
// pelo caminho das outras imagens, sem saber que veio de um PDF. Só no Word,
// o WEBP também vira PNG (o Word não o aceita; o Typst, sim).
//
// O código da imagem continua o mesmo (a figura e a folha a acham por ele), e o
// tamanho guardado continua na proporção da página: a ficha que já vem numa A4
// continua uma página inteira. Um PDF que não se desenha (estragado, com senha)
// fica como estava: no Word e no PDF/A, ele sai em branco.

import type { Documento, Imagem } from "../documento/modelo";
import { imagensUsadas } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { deBase64, imagensDoTrabalho, paraBase64 } from "../conversor/elementos";
import type { Desenhista } from "../pdf/desenho";

export interface TrabalhoDesenhado {
  doc: Documento;
  modelo: ModeloResolvido;
  /** Os nomes das imagens que não se desenharam (ficam em branco). */
  naoDesenhadas: string[];
}

/** Os códigos das imagens que o trabalho usa (no texto, na Abertura e no modelo: a logo e a imagem de fundo). */
function idsUsados(doc: Documento, modelo: ModeloResolvido): Set<string> {
  const usadas = imagensUsadas(doc.blocos, doc.abertura);
  for (const im of [modelo.dadosDaInstituicao?.logo, modelo.dadosDaInstituicao?.imagemDeFundo]) if (im) usadas.add(im.id);
  return usadas;
}

/**
 * O trabalho com cada PDF usado como imagem trocado pelo desenho da primeira
 * página dele (e cada WEBP pelo PNG, quando o desenhista sabe fazer isso).
 */
export async function comOsPdfsDesenhados(doc: Documento, modelo: ModeloResolvido, desenhista: Desenhista): Promise<TrabalhoDesenhado> {
  const usadas = idsUsados(doc, modelo);
  const { webp } = desenhista;
  const trocar = imagensDoTrabalho(doc, modelo).filter((im) => usadas.has(im.id) && (im.formato === "pdf" || (im.formato === "webp" && webp)));
  if (!trocar.length) return { doc, modelo, naoDesenhadas: [] };
  const desenhadas = new Map<string, Imagem>();
  const naoDesenhadas: string[] = [];
  // Um de cada vez: cada página desenhada ocupa dezenas de MB de memória enquanto vira PNG.
  for (const im of trocar) {
    const bytes = deBase64(im.dados);
    const pagina = im.formato === "pdf" ? await desenhista.pdf(bytes) : await webp!(bytes);
    if (!pagina) {
      naoDesenhadas.push(im.nome?.trim() || "imagem sem nome");
      continue;
    }
    desenhadas.set(im.id, { ...im, formato: "png", dados: paraBase64(pagina.png), largura: pagina.largura, altura: pagina.altura });
  }
  if (!desenhadas.size) return { doc, modelo, naoDesenhadas };
  const trocada = (im: Imagem): Imagem => desenhadas.get(im.id) ?? im;
  const inst = modelo.dadosDaInstituicao;
  return {
    doc: { ...doc, imagens: doc.imagens.map(trocada) },
    modelo: inst
      ? { ...modelo, dadosDaInstituicao: { ...inst, ...(inst.logo ? { logo: trocada(inst.logo) } : {}), ...(inst.imagemDeFundo ? { imagemDeFundo: trocada(inst.imagemDeFundo) } : {}) } }
      : modelo,
    naoDesenhadas,
  };
}
