// Os arquivos da pasta do Markdown (6d) em bytes, para o Rust gravar ao lado do .md.

import { strToU8 } from "fflate";
import type { ArquivoDoMarkdown } from "./markdown";

/**
 * Os arquivos de uma pasta em bytes, para o Rust gravar: o número de arquivos
 * e, para cada um, o tamanho do caminho, o caminho (UTF-8), o tamanho dos dados
 * e os dados (números de 4 bytes, little-endian). O primeiro é o .md.
 */
export function empacotarArquivos(arquivos: ArquivoDoMarkdown[]): Uint8Array {
  const nomes = arquivos.map((a) => strToU8(a.caminho));
  const total = 4 + arquivos.reduce((s, a, i) => s + 8 + nomes[i].length + a.dados.length, 0);
  const saida = new Uint8Array(total);
  const vista = new DataView(saida.buffer);
  let p = 0;
  const numero = (n: number) => {
    vista.setUint32(p, n, true);
    p += 4;
  };
  numero(arquivos.length);
  arquivos.forEach((a, i) => {
    numero(nomes[i].length);
    saida.set(nomes[i], p);
    p += nomes[i].length;
    numero(a.dados.length);
    saida.set(a.dados, p);
    p += a.dados.length;
  });
  return saida;
}
