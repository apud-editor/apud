// O destaque seu da APA ("[ênfase adicionada]", 5g-1): onde a expressão entra
// no texto de uma citação com grifo. Neutro: o conversor do Typst (o PDF) e o
// do Word (6a-2) usam o mesmo lugar (até a 6a-2, em conversor/typst.ts).

import { ehCitacao, ehTexto, type Trecho, type TrechoDeTexto } from "../documento/modelo";
import { temGrifo } from "./motor";


/**
 * Põe a expressão de destaque (APA) logo depois do trecho destacado (o último
 * em itálico) de cada citação com grifo. O trecho citado fica entre a citação
 * e a anterior; na citação narrativa sem itálico antes ("Para Smith (2019),
 * “… *cuidado*”"), ele vem depois, até a próxima citação, e é lá que a
 * expressão entra (5g-1: antes, ela sumia). Sem trecho em itálico, nada muda.
 */
export function posicionarEnfase(trechos: Trecho[], enfase: string | undefined): Trecho[] {
  if (!enfase || !trechos.some((t) => ehCitacao(t) && temGrifo(t.citacao))) return trechos;
  const ehItalico = (t: Trecho) => ehTexto(t) && !!t.marcas?.includes("italico");
  const ultimoItalico = (de: number, ate: number) => {
    for (let j = ate - 1; j > de; j--) if (ehItalico(trechos[j])) return j;
    return -1;
  };
  const citacoes = trechos.flatMap((t, i) => (ehCitacao(t) ? [i] : []));
  // Os trechos em itálico que recebem a expressão depois deles.
  const marcados = new Set<number>();
  citacoes.forEach((i, k) => {
    const t = trechos[i];
    if (!ehCitacao(t) || !temGrifo(t.citacao)) return;
    const antes = ultimoItalico(k ? citacoes[k - 1] : -1, i);
    // Só a narrativa vem antes do trecho citado; a entre parênteses vem depois dele (e o itálico de depois é de outra citação).
    const depois = t.citacao.tipo === "narrativa" ? ultimoItalico(i, citacoes[k + 1] ?? trechos.length) : -1;
    const j = antes >= 0 ? antes : depois;
    if (j >= 0) marcados.add(j);
  });
  return trechos.flatMap((t, i) => (marcados.has(i) ? [t, { texto: ` ${enfase}` } as TrechoDeTexto] : [t]));
}

/**
 * A expressão de destaque (APA) nos parágrafos de uma citação longa, vistos
 * como um texto só: a chamada com grifo fica no último parágrafo, e o trecho
 * destacado pode estar num parágrafo antes (5g-1: antes, a expressão sumia).
 * Cada pedaço novo fica no parágrafo do trecho em itálico que ele segue.
 */
export function enfaseNosParagrafos<T extends Trecho>(paragrafos: T[][], enfase: string | undefined): Trecho[][] {
  const todos = paragrafos.flat();
  if (!enfase || !todos.some((t) => ehCitacao(t) && temGrifo(t.citacao))) return paragrafos;
  const doParagrafo = new Map<Trecho, number>(paragrafos.flatMap((p, i) => p.map((t) => [t, i] as const)));
  const saida: Trecho[][] = paragrafos.map(() => []);
  let atual = 0;
  for (const t of posicionarEnfase(todos, enfase)) {
    atual = doParagrafo.get(t) ?? atual;
    saida[atual].push(t);
  }
  return saida;
}
