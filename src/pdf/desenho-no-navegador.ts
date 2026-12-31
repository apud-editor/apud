// O desenho de uma página de um PDF no programa (6b-1c), dentro de um
// worker (o do Word e o do desenho, desenho.worker.ts): sem a página, o pdf.js
// desenha numa tela `OffscreenCanvas`, e o que ele pede de fora (as fontes que
// o PDF não embute, os decodificadores de imagens escaneadas) vem dos arquivos
// do próprio pdf.js, empacotados pelo Vite.

import { carregarPdfjs } from "./leitor";
import { desenhadorDePdf, pngDaTela, type Desenhista, type DesenharPdf, type OpcoesDoDesenho, type PaginaDesenhada, type WebpEmPng } from "./desenho";

/** Os arquivos que o pdf.js pede pelo nome: as fontes padrão do PDF (Helvetica, Times…) e os decodificadores (JBIG2, JPEG 2000, cores). */
const FONTES = import.meta.glob("../../node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}", { query: "?url", import: "default", eager: true, exhaustive: true }) as Record<string, string>;
const WASM = import.meta.glob("../../node_modules/pdfjs-dist/wasm/*.wasm", { query: "?url", import: "default", eager: true, exhaustive: true }) as Record<string, string>;
const peloNome = (arquivos: Record<string, string>) => new Map(Object.entries(arquivos).map(([caminho, url]) => [caminho.split("/").pop()!, url]));
const ARQUIVOS: Record<string, Map<string, string>> = { standardFontDataUrl: peloNome(FONTES), wasmUrl: peloNome(WASM) };

/** Onde o pdf.js busca o que pede (no lugar da busca por endereço, que precisa da página). */
class ArquivosDoPdfjs {
  async fetch({ kind, filename }: { kind: string; filename: string }): Promise<Uint8Array> {
    const url = ARQUIVOS[kind]?.get(filename);
    if (!url) throw new Error(`o pdf.js pediu um arquivo que o programa não tem: ${filename}`);
    return new Uint8Array(await (await fetch(url)).arrayBuffer());
  }
}

/** As telas do pdf.js fora da página (dentro de um worker não há `document`). */
class TelasForaDaPagina {
  create(largura: number, altura: number) {
    const canvas = new OffscreenCanvas(largura, altura);
    return { canvas, context: canvas.getContext("2d", { willReadFrequently: true }) };
  }
  reset(c: { canvas: OffscreenCanvas }, largura: number, altura: number) {
    c.canvas.width = largura;
    c.canvas.height = altura;
  }
  destroy(c: { canvas: OffscreenCanvas | null; context: unknown }) {
    if (c.canvas) c.canvas.width = c.canvas.height = 0;
    c.canvas = null;
    c.context = null;
  }
  getNoAlphaContext(canvas: OffscreenCanvas) {
    return canvas.getContext("2d", { alpha: false, willReadFrequently: true });
  }
}

const desenharSemGuardar = desenhadorDePdf(carregarPdfjs, {
  CanvasFactory: TelasForaDaPagina,
  BinaryDataFactory: ArquivosDoPdfjs,
  useSystemFonts: false,
});

/** Os últimos desenhos, pelo conteúdo do PDF: exportar de novo o mesmo trabalho não desenha a ficha outra vez. */
const guardados = new Map<string, PaginaDesenhada | undefined>();
/** Um trabalho com vinte gráficos em PDF (R27e-2) não se desenha de novo a cada vez; o limite é o que eles pesam. */
const GUARDADOS_NO_MAXIMO = 60;
const BYTES_NO_MAXIMO = 48 * 1024 * 1024;

async function chave(pdf: Uint8Array, { largura, pagina }: OpcoesDoDesenho = {}): Promise<string> {
  const resumo = new Uint8Array(await crypto.subtle.digest("SHA-256", pdf as BufferSource));
  // A miniatura e a página inteira do mesmo PDF são desenhos diferentes, e cada página, outro.
  return Array.from(resumo, (b) => b.toString(16).padStart(2, "0")).join("") + (largura ? `@${largura}` : "") + (pagina ? `#${pagina}` : "");
}

/** Desenha uma página de um PDF, no worker. */
export const desenharNoNavegador: DesenharPdf = async (pdf, opcoes) => {
  const k = await chave(pdf, opcoes);
  if (guardados.has(k)) {
    // O usado agora passa a ser o último a sair.
    const guardado = guardados.get(k);
    guardados.delete(k);
    guardados.set(k, guardado);
    return guardado;
  }
  const pagina = await desenharSemGuardar(pdf, opcoes);
  guardados.set(k, pagina);
  let pesam = [...guardados.values()].reduce((soma, p) => soma + (p?.png.length ?? 0), 0);
  for (const [velha, p] of guardados) {
    if (guardados.size <= 1 || (guardados.size <= GUARDADOS_NO_MAXIMO && pesam <= BYTES_NO_MAXIMO)) break;
    guardados.delete(velha);
    pesam -= p?.png.length ?? 0;
  }
  return pagina;
};

/** O WEBP em PNG, no worker: o navegador decodifica o WEBP e a mesma tela fora da página dá o PNG. */
export const webpNoNavegador: WebpEmPng = async (webp) => {
  try {
    const imagem = await createImageBitmap(new Blob([webp as BlobPart], { type: "image/webp" }));
    const tela = new OffscreenCanvas(imagem.width, imagem.height);
    tela.getContext("2d")!.drawImage(imagem, 0, 0);
    imagem.close();
    return { png: await pngDaTela(tela), largura: tela.width, altura: tela.height };
  } catch {
    return undefined;
  }
};

/** O desenhista do programa: o PDF e o WEBP. */
export const desenhistaDoNavegador: Desenhista = { pdf: desenharNoNavegador, webp: webpNoNavegador };
