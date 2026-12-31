// A forma resolvida (etapa 6a-1, decisão 33): os tipos comuns a todos os
// grupos de regras. A forma resolvida é o modelo já lido, em medidas e
// escolhas, sem nada de um formato de saída: o conversor do Typst (PDF) e o
// do Word leem os mesmos valores, e uma regra nova vale para os dois de uma vez.
//
// As medidas guardam a unidade em que o modelo as escreve (cm ou pt): o Typst
// as escreve como estão, e o Word as converte com emPontos e emCm.

import type { TamanhoDoEspaco } from "../documento/modelo";

export type { TamanhoDoEspaco };

/** Uma medida do modelo, na unidade dele: "2,5 cm" é { numero: 2.5, unidade: "cm" }. */
export interface Medida {
  numero: number;
  unidade: "cm" | "pt";
}

/** O parágrafo sem recuo na primeira linha. */
export const SEM_RECUO: Medida = { numero: 0, unidade: "cm" };

/** Negrito, itálico, sublinhado e maiúsculas de um destaque do modelo. */
export interface Destaque {
  maiusculas: boolean;
  negrito: boolean;
  italico: boolean;
  sublinhado: boolean;
}

/**
 * Altura da linha simples, em vezes o tamanho da fonte, como no Word: com
 * Times 12 pt, a linha simples mede 13,8 pt, e 1,5 linha mede 20,7 pt.
 */
export const LINHA_SIMPLES = 1.15;

export const PONTOS_POR_CM = 72 / 2.54;

/** Uma medida em pontos (1 cm = 28,35 pt). */
export function emPontos(m: Medida): number {
  return m.unidade === "pt" ? m.numero : m.numero * PONTOS_POR_CM;
}

/** Uma medida em cm. */
export function emCm(m: Medida): number {
  return m.unidade === "cm" ? m.numero : m.numero / PONTOS_POR_CM;
}

/** Uma medida arredondada em três casas, como as saídas a escrevem. Zero é zero em qualquer unidade. */
const chave = (m: Medida) => (m.numero === 0 ? "0" : `${Math.round(m.numero * 1000) / 1000}${m.unidade}`);

/** Se duas medidas são a mesma, como escritas (12 pt e 0,42 cm contam como diferentes; zero é zero). */
export function mesmaMedida(a: Medida, b: Medida): boolean {
  return chave(a) === chave(b);
}

/** Um espaço do modelo que não acrescenta nada (zero linhas ou zero pontos). */
export { semEspaco } from "../modelos/valores";
