// O título com aparência no Markdown (R27e-3): a fórmula entre cifrões, o itálico com asteriscos e os índices em `<sub>` e `<sup>`,
// como no resto do texto. Um título só de texto sai como a pessoa o escreveu, sem barra nenhuma, como sempre saiu.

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

/** O título para o alto do arquivo (`title:`). */
export const tituloEmMarkdown = (trechos: readonly TrechoDoTitulo[]): string =>
  temAparencia(trechos) ? escrever(pecasDoTitulo(trechos), { quebra: " ", comecoDeLinha: false }) : trechos.map((t) => (ehFormula(t) ? "" : t.texto)).join("").trim();
