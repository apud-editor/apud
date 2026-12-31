// O desenho da primeira página de um PDF no Node (6b-1c): o gabarito do Word, o
// script do PDF/A e os testes. O pdf.js "legacy" (o que roda no Node) desenha
// na tela do `@napi-rs/canvas`, que vem com ele, e lê do disco as fontes que o
// PDF não embute. O WEBP vira PNG na mesma tela.

import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { desenhadorDePdf, type Desenhista, type SvgEmPng, type WebpEmPng } from "./desenho";
import type { Pdfjs } from "./leitor";

const pasta = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"));

export const desenharNoNode = desenhadorDePdf(() => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>, {
  standardFontDataUrl: join(pasta, "standard_fonts") + "/",
  wasmUrl: join(pasta, "wasm") + "/",
});

/** O WEBP em PNG, no Node, pela tela do `@napi-rs/canvas`. */
export const webpNoNode: WebpEmPng = async (webp) => {
  try {
    const { createCanvas, loadImage } = await import("@napi-rs/canvas");
    const imagem = await loadImage(Buffer.from(webp));
    const tela = createCanvas(imagem.width, imagem.height);
    tela.getContext("2d").drawImage(imagem, 0, 0);
    return { png: new Uint8Array(tela.toBuffer("image/png")), largura: imagem.width, altura: imagem.height };
  } catch {
    return undefined;
  }
};

/** O SVG em PNG, no Node, na mesma tela. */
export const svgNoNode: SvgEmPng = async (svg, largura) => {
  try {
    const { createCanvas, loadImage } = await import("@napi-rs/canvas");
    const imagem = await loadImage(Buffer.from(svg));
    const altura = Math.max(1, Math.round((largura * imagem.height) / imagem.width));
    imagem.width = largura;
    imagem.height = altura;
    const tela = createCanvas(largura, altura);
    tela.getContext("2d").drawImage(imagem, 0, 0, largura, altura);
    return { png: new Uint8Array(tela.toBuffer("image/png")), largura, altura };
  } catch {
    return undefined;
  }
};

/** O desenhista do Node: o PDF, o WEBP e o SVG. */
export const desenhistaDoNode = { pdf: desenharNoNode, webp: webpNoNode, svg: svgNoNode } satisfies Desenhista;
