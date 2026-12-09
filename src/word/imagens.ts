// As imagens no Word (6b-1a: a imagem de fundo; a 6b-2 usa o mesmo para as
// figuras). A biblioteca `docx` aceita png, jpeg e gif (e svg com um png
// junto); o tamanho em pixels vem da imagem guardada ou do cabeçalho do
// próprio arquivo.

import type { Imagem } from "../documento/modelo";
import { deBase64 } from "../conversor/elementos";

/** O tipo da imagem como a `docx` o escreve; undefined quando ela não aceita o formato (webp, svg, pdf). */
export function tipoNoWord(formato: Imagem["formato"]): "png" | "jpg" | "gif" | undefined {
  if (formato === "png") return "png";
  if (formato === "jpeg") return "jpg";
  if (formato === "gif") return "gif";
  return undefined;
}

/** A largura e a altura em pixels, do cabeçalho do arquivo (png, jpeg, gif); undefined quando não dá para ler. */
export function tamanhoNoArquivo(bytes: Uint8Array): { largura: number; altura: number } | undefined {
  const u16 = (k: number) => (bytes[k] << 8) | bytes[k + 1];
  const u32 = (k: number) => ((bytes[k] << 24) >>> 0) + (bytes[k + 1] << 16) + (bytes[k + 2] << 8) + bytes[k + 3];
  // PNG: a assinatura e, no IHDR, a largura e a altura.
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { largura: u32(16), altura: u32(20) };
  // GIF: "GIF8", e a largura e a altura em little-endian.
  if (bytes.length >= 10 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return { largura: bytes[6] | (bytes[7] << 8), altura: bytes[8] | (bytes[9] << 8) };
  // JPEG: os segmentos até o SOF (o quadro), que traz a altura e a largura.
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let k = 2;
    while (k + 9 < bytes.length) {
      if (bytes[k] !== 0xff) return undefined;
      const marca = bytes[k + 1];
      const tamanho = u16(k + 2);
      if (marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc) return { altura: u16(k + 5), largura: u16(k + 7) };
      k += 2 + tamanho;
    }
  }
  return undefined;
}

/** Os bytes e o tamanho de uma imagem que o Word aceita; undefined quando o formato não sai no Word. */
export function imagemNoWord(imagem: Imagem): { tipo: "png" | "jpg" | "gif"; dados: Uint8Array; largura?: number; altura?: number } | undefined {
  const tipo = tipoNoWord(imagem.formato);
  if (!tipo) return undefined;
  const dados = deBase64(imagem.dados);
  const lido = imagem.largura && imagem.altura ? { largura: imagem.largura, altura: imagem.altura } : tamanhoNoArquivo(dados);
  return { tipo, dados, ...(lido ?? {}) };
}
