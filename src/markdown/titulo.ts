// O título com aparência no Markdown (R27e-3): a fórmula entre cifrões, o itálico com asteriscos e os índices em `<sub>` e `<sup>`,
// como no resto do texto. Um título só de texto sai como a pessoa o escreveu, sem barra nenhuma, como sempre saiu; a exceção é o que
// voltaria mudado.

import { ehFormula, type TrechoDoTitulo } from "../documento/modelo";
import { semEspacosNasPontas, temAparencia } from "../documento/titulo-com-forma";
import { formulaNaFraseEmMarkdown } from "./equacoes";
import { escrever, pecaDeTexto, type Peca } from "./inline";

/** Os trechos do título como pedaços do Markdown. */
export const pecasDoTitulo = (trechos: readonly TrechoDoTitulo[]): Peca[] =>
  semEspacosNasPontas(trechos).flatMap((t) => {
    if (ehFormula(t)) return formulaNaFraseEmMarkdown(t) ?? [];
    return pecaDeTexto(t.texto, { ...(t.marcas?.includes("italico") ? { italico: true } : {}), ...(t.marcas?.includes("sobrescrito") ? { sobrescrito: true } : {}), ...(t.marcas?.includes("subscrito") ? { subscrito: true } : {}) });
  });

/** O que um leitor de Markdown tiraria de um título só de texto: um itálico ("M*A*S*H"), uma marca ("List<T>"), uma fórmula ou uma barra. */
const LIDO_COMO_MARCA = /\*[^\s*](?:[^*]*[^\s*])?\*|(?<![\p{L}\p{N}_])_[^\s_](?:[^_]*[^\s_])?_(?![\p{L}\p{N}_])|\*\*|__|<(?:[!?]|\/?[a-z][a-z0-9-]*[\s/>:]|[^\s<>@]+@[^\s<>]+>)|\$[^\s$](?:[^$]*[^\s$])?\$(?!\d)|\\[!-/:-@[-`{-~]/iu;

/** O título para o alto do arquivo (`title:`). Os sinais de um título só de texto ganham a barra quando, sem ela, ele voltaria outro. */
export function tituloEmMarkdown(trechos: readonly TrechoDoTitulo[]): string {
  const soTexto = trechos.map((t) => (ehFormula(t) ? "" : t.texto)).join("").trim();
  return temAparencia(trechos) || LIDO_COMO_MARCA.test(soTexto) ? escrever(pecasDoTitulo(trechos), { quebra: " ", comecoDeLinha: false }) : soTexto;
}
