// Desenhar uma página de um PDF numa imagem (6b-1c; a primeira, ou a que uma figura mostra, R27e-2). O Word não aceita um
// PDF como imagem, e o PDF/A não aceita um PDF dentro dele: a capa, a folha de
// rosto, a ficha catalográfica, a página em branco e a imagem de fundo que a
// pessoa trouxe em PDF viram uma imagem PNG da primeira página, a 300 pontos por
// polegada (a resolução de impressão), e entram pelo mesmo caminho das imagens.
//
// Quem desenha é o pdf.js, o mesmo que já lê o texto dos PDFs (leitor.ts). Aqui
// fica só o desenho, sem saber onde ele roda: no programa, dentro de um worker
// (sem a página, numa tela `OffscreenCanvas`; desenho-no-navegador.ts); no Node
// (o gabarito e os testes), na tela do `@napi-rs/canvas`, que o pdf.js já traz.
//
// As letras: `disableFontFace` faz o pdf.js desenhar cada letra pelo contorno
// dela, sem instalar a fonte na página (dentro de um worker, não há onde
// instalar). As fontes que o PDF não embute (o Helvetica de um gerador de ficha,
// por exemplo) vêm dos arquivos de fontes do pdf.js.

import type { Pdfjs } from "./leitor";

/** A resolução do desenho: a de impressão. */
export const PONTOS_POR_POLEGADA = 300;

/**
 * O maior desenho, em pixels (uma A3 a 300 ppp tem uns 17 milhões; uma A4,
 * 8,7). Uma página maior (um pôster) é desenhada numa resolução menor, para a
 * memória da tela não acabar.
 */
export const PIXELS_NO_MAXIMO = 20_000_000;

/** A primeira página desenhada: o PNG e o tamanho dele em pixels. */
export interface PaginaDesenhada {
  png: Uint8Array;
  largura: number;
  altura: number;
}

/**
 * Como desenhar: sem opções, a 300 ppp (a página que vai para o Word e o PDF/A);
 * com `largura`, com essa largura em pixels (17b: a miniatura da capa, da folha
 * de rosto e da página em branco em PDF, na tela da Abertura; R27e-2: a figura,
 * na largura em que ela sai no papel). `pagina`: qual, quando não é a primeira.
 */
export interface OpcoesDoDesenho {
  largura?: number;
  pagina?: number;
}

/** Desenha uma página de um PDF (sem dizer qual, a primeira); undefined quando não dá (o arquivo estragado, com senha, sem página). */
export type DesenharPdf = (pdf: Uint8Array, opcoes?: OpcoesDoDesenho) => Promise<PaginaDesenhada | undefined>;

/** A largura da miniatura da primeira página do PDF, em pixels: o dobro dos 84 px que ela ocupa na tela, para ficar nítida. */
export const LARGURA_DA_MINIATURA = 168;

/** Passa uma imagem WEBP para PNG, com a transparência (o Word não aceita WEBP; 6b-1c); undefined quando não dá. */
export type WebpEmPng = (webp: Uint8Array) => Promise<PaginaDesenhada | undefined>;

/** Desenha um SVG com esta largura em pixels, com a transparência (o Word não o aceita sozinho; R27e-2); undefined quando não dá. */
export type SvgEmPng = (svg: Uint8Array, largura: number) => Promise<PaginaDesenhada | undefined>;

/** Quem desenha: o PDF e, só para o Word, o WEBP e o SVG. O SVG só se desenha na página, e o resto, num worker: são dois desenhistas. */
export interface Desenhista {
  pdf?: DesenharPdf;
  webp?: WebpEmPng;
  svg?: SvgEmPng;
}

/** A tela onde o pdf.js desenha e o jeito de tirar o PNG dela (o do navegador ou o do Node). */
type Tela = { width: number; height: number } & (
  | { convertToBlob(o: { type: string }): Promise<Blob> }
  | { toBlob(f: (b: Blob | null) => void, tipo: string): void }
  | { toBuffer(tipo: "image/png"): Uint8Array }
);

/** O PNG de uma tela: o `OffscreenCanvas` (worker), o `<canvas>` (a página) ou a tela do Node. */
export async function pngDaTela(tela: Tela): Promise<Uint8Array> {
  if ("convertToBlob" in tela) return new Uint8Array(await (await tela.convertToBlob({ type: "image/png" })).arrayBuffer());
  if ("toBlob" in tela) {
    const blob = await new Promise<Blob | null>((r) => tela.toBlob(r, "image/png"));
    if (!blob) throw new Error("a tela não deu o PNG");
    return new Uint8Array(await blob.arrayBuffer());
  }
  return new Uint8Array(tela.toBuffer("image/png"));
}

/** A escala do desenho: 300 ppp, ou menos numa página grande demais (pontos do PDF: 72 por polegada). */
export function escalaDoDesenho(larguraEmPontos: number, alturaEmPontos: number): number {
  return naMemoria(PONTOS_POR_POLEGADA / 72, larguraEmPontos, alturaEmPontos);
}

/** A escala pedida, ou a maior que cabe na memória da tela. */
function naMemoria(escala: number, largura: number, altura: number): number {
  const pixels = largura * altura * escala * escala;
  return pixels <= PIXELS_NO_MAXIMO ? escala : escala * Math.sqrt(PIXELS_NO_MAXIMO / pixels);
}

/**
 * O desenhador de PDFs com este pdf.js e estas opções de abertura (a fábrica de
 * telas do worker, onde estão as fontes que o PDF não embute).
 */
export function desenhadorDePdf(carregar: () => Promise<Pdfjs>, opcoes: Record<string, unknown> = {}): DesenharPdf {
  return async (bytes, desenho) => {
    let tarefa: ReturnType<Pdfjs["getDocument"]> | null = null;
    try {
      const pdfjs = await carregar();
      // O pdf.js toma os bytes para si (os passa ao worker dele): ele recebe uma cópia.
      tarefa = pdfjs.getDocument({ data: bytes.slice(), verbosity: 0, disableFontFace: true, ...opcoes });
      const pdf = await tarefa.promise;
      const qual = desenho?.pagina ?? 1;
      if (qual > pdf.numPages) return undefined;
      const pagina = await pdf.getPage(qual);
      // A página como ela se mostra: o tamanho do recorte (CropBox) e a rotação.
      const inteira = pagina.getViewport({ scale: 1 });
      const escala = desenho?.largura ? naMemoria(desenho.largura / inteira.width, inteira.width, inteira.height) : escalaDoDesenho(inteira.width, inteira.height);
      const vista = pagina.getViewport({ scale: escala });
      const largura = Math.max(1, Math.round(vista.width));
      const altura = Math.max(1, Math.round(vista.height));
      const fabrica = (pdf as unknown as { canvasFactory: { create(w: number, h: number): { canvas: Tela }; destroy(x: unknown): void } }).canvasFactory;
      const tela = fabrica.create(largura, altura);
      // O fundo branco: a página de um PDF é um papel branco (uma área sem nada não fica transparente).
      await pagina.render({ canvas: tela.canvas as never, viewport: vista, background: "#ffffff" }).promise;
      const png = await pngDaTela(tela.canvas);
      fabrica.destroy(tela);
      pagina.cleanup();
      return { png, largura, altura };
    } catch {
      return undefined;
    } finally {
      await tarefa?.destroy().catch(() => {});
    }
  };
}
