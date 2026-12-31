// O desenho de um SVG em PNG (R27e-2), para o Word, que não o aceita sozinho. Só a página sabe desenhá-lo, com uma imagem e uma
// tela: num worker, onde o Word se monta, o navegador recusa o SVG. Por isso ele é desenhado antes de o trabalho ir para lá.
//
// Numa imagem, o SVG não roda programas nem busca nada de fora.

import { PIXELS_NO_MAXIMO, pngDaTela, type SvgEmPng } from "./desenho";

const medida = (v: string | null): number => (v && /^\s*[\d.]+\s*(?:px|pt|pc|mm|cm|in|em|ex)?\s*$/i.test(v) ? parseFloat(v) : 0);

/** O SVG com um tamanho escrito: sem ele (só com o `viewBox`, ou em porcentagem), cada navegador escolhe um. */
export function comTamanho(svg: Uint8Array): Uint8Array {
  const doc = new DOMParser().parseFromString(new TextDecoder().decode(svg), "image/svg+xml");
  const raiz = doc.documentElement;
  if (raiz.localName !== "svg" || doc.getElementsByTagName("parsererror").length) return svg;
  if (medida(raiz.getAttribute("width")) && medida(raiz.getAttribute("height"))) return svg;
  const [, , largura, altura] = (raiz.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  if (!(largura > 0) || !(altura > 0)) return svg;
  raiz.setAttribute("width", String(largura));
  raiz.setAttribute("height", String(altura));
  return new TextEncoder().encode(new XMLSerializer().serializeToString(doc));
}

export const svgNaPagina: SvgEmPng = async (svg, largura) => {
  const endereco = URL.createObjectURL(new Blob([comTamanho(svg) as BlobPart], { type: "image/svg+xml" }));
  try {
    const imagem = new Image();
    imagem.src = endereco;
    await imagem.decode();
    if (!imagem.naturalWidth || !imagem.naturalHeight) return undefined;
    const tela = document.createElement("canvas");
    const proporcao = imagem.naturalHeight / imagem.naturalWidth;
    tela.width = Math.max(1, Math.round(Math.min(largura, Math.sqrt(PIXELS_NO_MAXIMO / proporcao))));
    tela.height = Math.max(1, Math.round(tela.width * proporcao));
    tela.getContext("2d")!.drawImage(imagem, 0, 0, tela.width, tela.height);
    return { png: await pngDaTela(tela), largura: tela.width, altura: tela.height };
  } catch {
    return undefined;
  } finally {
    URL.revokeObjectURL(endereco);
  }
};
