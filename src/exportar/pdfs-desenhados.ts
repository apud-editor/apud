// As imagens em PDF e em SVG desenhadas (6b-1c; as das figuras, R27e-2): antes de montar o Word ou o PDF/A, cada
// PDF que o trabalho usa como imagem (a capa, a folha de rosto, a ficha
// catalográfica e a página em branco prontas, a logo e a imagem de fundo do
// modelo, uma figura) vira uma imagem PNG da página dele (src/pdf/desenho.ts). O
// conversor do Word e o do Typst recebem o trabalho com o PNG no lugar e seguem
// pelo caminho das outras imagens, sem saber que veio de um PDF. Só no Word,
// o WEBP e o SVG também viram PNG (o Word não os aceita; o Typst, sim).
//
// A imagem de uma figura se desenha na largura em que ela sai no papel, a 300 ppp:
// um gráfico pequeno, esticado, sairia sem nitidez se o desenho fosse do tamanho
// da página dele. A figura não muda de tamanho por isso: o desenho leva a medida
// que ela já tinha, e nunca volta para o .apud.
//
// O código da imagem continua o mesmo (a figura e a folha a acham por ele), e o
// tamanho guardado continua na proporção da página: a ficha que já vem numa A4
// continua uma página inteira. Um PDF que não se desenha (estragado, com senha)
// fica como estava: no Word e no PDF/A, ele sai em branco, e a figura diz o que
// houve no lugar da imagem.

import type { Documento, Imagem } from "../documento/modelo";
import { imagensUsadas } from "../documento/modelo";
import { formaResolvida } from "../forma";
import { arranjoDasPartes } from "../forma/figura-com-partes";
import { larguraDaArea } from "../forma/ilustracoes";
import { formaDeitada } from "../forma/pagina-deitada";
import type { ModeloResolvido } from "../modelos/tipos";
import { deBase64, imagensDoTrabalho, larguraDaFigura, paraBase64 } from "../conversor/elementos";
import { PONTOS_POR_POLEGADA, type DesenharPdf, type Desenhista, type PaginaDesenhada } from "../pdf/desenho";

export interface TrabalhoDesenhado {
  doc: Documento;
  modelo: ModeloResolvido;
  /** Os nomes das imagens que não se desenharam (ficam em branco). */
  naoDesenhadas: string[];
}

/** Os códigos das imagens que o trabalho usa (no texto, na Abertura e no modelo: a logo e a imagem de fundo). */
function idsUsados(doc: Documento, modelo: ModeloResolvido): Set<string> {
  const usadas = imagensUsadas(doc.blocos);
  for (const im of [modelo.dadosDaInstituicao?.logo, modelo.dadosDaInstituicao?.imagemDeFundo]) if (im) usadas.add(im.id);
  return usadas;
}

/** A menor largura do desenho de uma figura, em pixels: a pequena continua nítida quando se aumenta a página na tela. */
const LARGURA_MINIMA = 1200;
/** A largura de uma A4 a 300 ppp: a do desenho do que não é de uma figura (um SVG no modelo, a folha pronta). */
const LARGURA_DA_FOLHA = 2480;

/** A largura do desenho da imagem de cada figura, em pixels: a do papel, a 300 ppp. A mesma imagem em dois tamanhos leva a maior. */
export function largurasDasFiguras(doc: Documento, modelo: ModeloResolvido): Map<string, number> {
  const saida = new Map<string, number>();
  const figuras = doc.blocos.flatMap((b) => (b.tipo === "figura" ? [b] : []));
  if (!figuras.length) return saida;
  const emPe = formaResolvida(modelo, doc.dados.idioma);
  const deitada = formaDeitada(emPe);
  const imagens = new Map(doc.imagens.map((im) => [im.id, im]));
  const guardar = (id: string, cm: number) => saida.set(id, Math.max(saida.get(id) ?? LARGURA_MINIMA, Math.ceil((cm / 2.54) * PONTOS_POR_POLEGADA)));
  for (const b of figuras) {
    const forma = b.deitada ? deitada : emPe;
    if (b.partes) {
      const { imagem } = arranjoDasPartes(b, b.partes.map((p) => imagens.get(p.imagem)), forma);
      for (const p of b.partes) guardar(p.imagem, imagem);
    } else guardar(b.imagem, (larguraDaFigura(b, imagens.get(b.imagem), forma) / 100) * larguraDaArea(b, forma));
  }
  return saida;
}

/**
 * O trabalho com cada PDF usado como imagem trocado pelo desenho da página
 * dele, e cada WEBP e cada SVG pelo PNG: só o que o desenhista sabe fazer.
 */
export async function comOsPdfsDesenhados(doc: Documento, modelo: ModeloResolvido, desenhista: Desenhista, quais: (im: Imagem) => boolean = () => true): Promise<TrabalhoDesenhado> {
  const usadas = idsUsados(doc, modelo);
  const trocar = imagensDoTrabalho(doc, modelo).filter((im) => usadas.has(im.id) && (im.formato === "pdf" || im.formato === "webp" || im.formato === "svg") && desenhista[im.formato] && quais(im));
  if (!trocar.length) return { doc, modelo, naoDesenhadas: [] };
  const desenhadas = new Map<string, Imagem>();
  const naoDesenhadas: string[] = [];
  const daFigura = largurasDasFiguras(doc, modelo);
  // O mesmo arquivo também numa folha inteira (a capa pronta) ou no modelo: a largura da folha, e não a da figura.
  for (const id of idsUsados({ ...doc, blocos: doc.blocos.filter((b) => b.tipo !== "figura") }, modelo)) if (daFigura.has(id)) daFigura.set(id, Math.max(daFigura.get(id)!, LARGURA_DA_FOLHA));
  // Um de cada vez: cada página desenhada ocupa dezenas de MB de memória enquanto vira PNG.
  for (const im of trocar) {
    const bytes = deBase64(im.dados);
    const largura = daFigura.get(im.id);
    let pagina: PaginaDesenhada | undefined;
    if (im.formato === "pdf") pagina = await desenhista.pdf!(bytes, { ...(largura ? { largura } : {}), ...(im.pagina ? { pagina: im.pagina } : {}) });
    else if (im.formato === "svg") pagina = await desenhista.svg!(bytes, largura ?? LARGURA_DA_FOLHA);
    else pagina = await desenhista.webp!(bytes);
    if (!pagina) {
      naoDesenhadas.push(im.nome?.trim() || "imagem sem nome");
      continue;
    }
    // A medida da figura continua a de antes (num PDF, os pontos da página viram os pixels de uma foto do mesmo tamanho).
    const vezes = im.formato === "pdf" ? 96 / 72 : 1;
    const medida = largura || im.formato === "svg" ? (im.largura && im.altura ? { largura: im.largura * vezes, altura: im.altura * vezes } : {}) : { largura: pagina.largura, altura: pagina.altura };
    const { largura: _l, altura: _a, pagina: _p, ...resto } = im;
    desenhadas.set(im.id, { ...resto, formato: "png", dados: paraBase64(pagina.png), ...medida });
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

/** O motor só põe dentro de um PDF os de até a versão 1.7. */
export const PDF_NOVO_DEMAIS = /version of the PDF is too high/i;

/** Se o arquivo diz que é um PDF 2.0 ou mais novo: no começo dele ou, quando foi atualizado depois, no catálogo. */
function ehPdfNovo(im: Imagem): boolean {
  if (im.formato !== "pdf") return false;
  const texto = new TextDecoder("latin1").decode(deBase64(im.dados));
  return /%PDF-[2-9]/.test(texto.slice(0, 1024)) || /\/Version\s*\/[2-9]/.test(texto);
}

/**
 * Monta o PDF do trabalho. Se o motor recusa um PDF por ser de uma versão nova demais, monta de novo com ele desenhado, como no
 * PDF/A: um gráfico não pode impedir o trabalho de sair. Os outros continuam inteiros.
 */
export async function montarComOsPdfsNovos<T>(doc: Documento, modelo: ModeloResolvido, desenhar: DesenharPdf, montar: (t: { doc: Documento; modelo: ModeloResolvido }) => Promise<T>): Promise<T> {
  try {
    return await montar({ doc, modelo });
  } catch (e) {
    if (!PDF_NOVO_DEMAIS.test(e instanceof Error ? e.message : String(e))) throw e;
    // O catálogo pode estar comprimido, e o arquivo não dizer nada: aí se desenham todos.
    const algum = imagensDoTrabalho(doc, modelo).some(ehPdfNovo);
    return montar(await comOsPdfsDesenhados(doc, modelo, { pdf: desenhar }, algum ? ehPdfNovo : undefined));
  }
}
