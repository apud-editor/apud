// As contas da equação em linha própria (R27a-1) que não dependem do modelo nem da tela: o que cada linha do código guarda (o
// código de quem é apontada e "sem número") e como isso acompanha a linha quando a pessoa muda a fórmula. O número é outra conta,
// em modelos/equacoes.ts.

import { lerFormula, type FormulaEscrita } from "../equacoes/ler";
import { ehFormula, ehTexto, type Equacao, type LinhaDaEquacao, type Trecho } from "./modelo";

/** O começo do código das equações e das linhas delas: por ele, a referência cruzada sabe dizer o que foi apagado. */
export const CODIGO_DA_EQUACAO = "eq-";

/**
 * O parágrafo continua a frase da equação de cima ("onde x é…", ", com a > 0"): começa com letra minúscula ou com a pontuação
 * dela. A fórmula do começo não conta ("$x$ é…"): vale a primeira letra depois dela. O que começa com uma citação, uma
 * referência ou uma nota é uma frase nova.
 */
export function continuaAFrase(trechos: readonly Trecho[]): boolean {
  for (const t of trechos) {
    if (ehFormula(t)) continue;
    if (!ehTexto(t)) return false;
    const c = [...t.texto.trimStart()][0];
    if (c !== undefined) return /^[,.;:)!?]$/.test(c) || (c !== c.toUpperCase() && c === c.toLowerCase());
  }
  return false;
}

/** O que se guarda das linhas, sem as do fim que não guardam nada. */
export function semLinhasVazias(linhas: readonly LinhaDaEquacao[]): LinhaDaEquacao[] {
  let fim = linhas.length;
  while (fim > 0 && !linhas[fim - 1].id && !linhas[fim - 1].semNumero) fim--;
  return linhas.slice(0, fim);
}

/** O código de cada linha da fórmula, com os atalhos por extenso. A que o Apud não entende é uma linha só. */
export function linhasDoCodigo(f: FormulaEscrita): string[] {
  const { formula: lida } = lerFormula(f);
  return lida ? lida.linhas.map((l) => l.codigo) : [f.formula.trim()];
}

/** De cada linha de agora, qual era ela antes (ou -1): a maior sequência de linhas iguais, na ordem. */
function mesmasLinhas(antes: readonly string[], agora: readonly string[]): number[] {
  const n = antes.length;
  const m = agora.length;
  const maior = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) maior[i][j] = antes[i] === agora[j] ? maior[i + 1][j + 1] + 1 : Math.max(maior[i + 1][j], maior[i][j + 1]);
  const saida = new Array<number>(m).fill(-1);
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (antes[i] === agora[j]) saida[j++] = i++;
    else if (maior[i + 1][j] >= maior[i][j + 1]) i++;
    else j++;
  }
  return saida;
}

/**
 * A equação com a fórmula nova. O que cada linha guardava vai com ela: a referência à terceira linha continua nela quando outra
 * entra antes. As linhas iguais se acham pelo código; entre duas iguais, a linha que a pessoa mudou é a da mesma ordem, contada
 * do começo do pedaço. Uma linha apagada leva com ela o que guardava, e a referência avisa.
 */
export function comAFormula(b: Equacao, nova: FormulaEscrita): Equacao {
  const { linhas: guardadas, vale: _, ...antiga } = b;
  const formula: FormulaEscrita = { formula: nova.formula, ...(nova.vale === undefined ? {} : { vale: nova.vale }) };
  const resto = { ...antiga, ...formula };
  if (!guardadas?.length) return resto;
  // Um código que não se lê (a pessoa no meio da mudança) não diz quais são as linhas: fica tudo guardado como estava.
  if (lerFormula(formula).erro || lerFormula(b).erro) return { ...resto, linhas: guardadas };
  const antes = linhasDoCodigo(b);
  const agora = linhasDoCodigo(formula);
  const veioDe = mesmasLinhas(antes, agora);
  for (let j = 0; j < agora.length; ) {
    if (veioDe[j] >= 0) {
      j++;
      continue;
    }
    // O pedaço mudado: das linhas de agora, [j, fim); das de antes, [de, ate).
    let fim = j;
    while (fim < agora.length && veioDe[fim] < 0) fim++;
    const de = j ? veioDe[j - 1] + 1 : 0;
    const ate = fim < agora.length ? veioDe[fim] : antes.length;
    // Com o mesmo número de linhas dos dois lados, são as mesmas, mudadas. Com mais de um lado, as que se parecem mais.
    const pares = casarPedaco(antes.slice(de, ate), agora.slice(j, fim));
    pares.forEach((k, i) => void (veioDe[j + i] = k < 0 ? -1 : de + k));
    j = fim;
  }
  const linhas = semLinhasVazias(veioDe.map((k) => (k >= 0 && guardadas[k]) || {}));
  return { ...resto, ...(linhas.length ? { linhas } : {}) };
}

/** Quantas letras iguais há no começo e no fim das duas linhas: o quanto uma parece a outra mudada. */
function parecidas(a: string, b: string): number {
  const menor = Math.min(a.length, b.length);
  let comeco = 0;
  while (comeco < menor && a[comeco] === b[comeco]) comeco++;
  let fim = 0;
  while (fim < menor - comeco && a[a.length - 1 - fim] === b[b.length - 1 - fim]) fim++;
  return comeco + fim;
}

/** Entre as linhas mudadas, qual era qual: sem trocar a ordem, os pares que mais se parecem; no empate, os primeiros. */
function casarPedaco(antes: readonly string[], agora: readonly string[]): number[] {
  if (antes.length === agora.length) return antes.map((_, i) => i);
  const n = antes.length;
  const m = agora.length;
  // Cada par vale 1 mais o que as linhas têm em comum: todo par possível se faz.
  const vale = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const par = (i: number, j: number) => 1_000 + parecidas(antes[i], agora[j]) + vale[i + 1][j + 1];
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) vale[i][j] = Math.max(par(i, j), vale[i + 1][j], vale[i][j + 1]);
  const saida = new Array<number>(m).fill(-1);
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (vale[i][j] === par(i, j)) saida[j++] = i++;
    else if (vale[i][j] === vale[i + 1][j]) i++;
    else j++;
  }
  return saida;
}

/** A equação com o código `id` na linha `linha` (ou nela inteira, sem `linha`), para uma referência cruzada a apontar. */
export function comOCodigo<E extends Pick<Equacao, "id" | "linhas">>(b: E, id: string, linha?: number): E {
  if (linha === undefined) return { ...b, id };
  const linhas = Array.from({ length: Math.max(b.linhas?.length ?? 0, linha + 1) }, (_, i) => (i === linha ? { ...b.linhas?.[i], id } : (b.linhas?.[i] ?? {})));
  return { ...b, linhas };
}

/** A equação com o número da linha `linha` tirado, ou de volta. */
export function comONumeroNaLinha(b: Equacao, linha: number, sim: boolean): Equacao {
  const { linhas: antes = [], ...resto } = b;
  const linhas = semLinhasVazias(
    Array.from({ length: Math.max(antes.length, linha + 1) }, (_, i) => {
      const { semNumero, ...l } = antes[i] ?? {};
      return (i === linha ? !sim : semNumero) ? { ...l, semNumero: true as const } : l;
    }),
  );
  return { ...resto, ...(linhas.length ? { linhas } : {}) };
}
