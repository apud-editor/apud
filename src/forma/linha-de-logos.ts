// A linha de logos da capa e das outras folhas (R27o-4, item 35): a logo da universidade à esquerda e a do instituto à
// direita, na mesma linha, na margem do texto ou mais perto da beira da folha. A conta é uma só para o PDF, o Word e a tela.

import type { PecaDaFolha } from "../documento/modelo";

/** A propriedade da largura de uma logo: a que nasceu ao lado de outra tem a dela. */
export const larguraDaLogo = (p: PecaDaFolha): "largura" | "largura da segunda logo" => (p.tipo === "logo" && p.aoLado ? "largura da segunda logo" : "largura");

/** Duas logos seguidas ficam na mesma linha quando uma delas nasceu ao lado da outra (as de antes da R27o-4 ficam uma embaixo da outra). */
const naMesmaLinha = (a: PecaDaFolha | undefined, b: PecaDaFolha | undefined) => a?.tipo === "logo" && b?.tipo === "logo" && !!(a.aoLado || b.aoLado);

/** As peças de uma faixa, com as logos da mesma linha juntas (cada grupo tem uma peça só, menos o das logos). */
export function emLinhas(pecas: readonly PecaDaFolha[]): PecaDaFolha[][] {
  const grupos: PecaDaFolha[][] = [];
  pecas.forEach((p, i) => {
    if (i && naMesmaLinha(pecas[i - 1], p)) grupos[grupos.length - 1].push(p);
    else grupos.push([p]);
  });
  return grupos;
}

/** Onde a logo está na linha dela: "à esquerda", "no centro"...; undefined quando está sozinha. */
export function ladoDaLogo(pecas: readonly PecaDaFolha[], indice: number): string | undefined {
  let inicio = 0;
  for (const g of emLinhas(pecas)) {
    if (indice < inicio + g.length) {
      if (g.length < 2) return undefined;
      const k = indice - inicio;
      return k === 0 ? "à esquerda" : k === g.length - 1 ? "à direita" : g.length === 3 ? "no centro" : `a ${k + 1}ª da linha`;
    }
    inicio += g.length;
  }
  return undefined;
}

/** O menor vão entre duas logos da mesma linha, em cm. */
const VAO = 0.3;

/**
 * O lugar de cada logo numa linha de `total` cm: a primeira no começo, a última no fim e, com três, a do meio no
 * centro. As que não cabem encolhem juntas. Uma logo só fica onde a posição dela diz.
 */
export function lugaresDasLogos(larguras: readonly number[], total: number, posicao: string): { x: number; largura: number }[] {
  const livre = Math.max(0.1, total - VAO * (larguras.length - 1));
  const soma = larguras.reduce((s, l) => s + l, 0);
  const ls = soma > livre ? larguras.map((l) => (l * livre) / soma) : [...larguras];
  if (ls.length === 1) return [{ largura: ls[0], x: posicao === "centralizada" ? (total - ls[0]) / 2 : posicao === "à direita" ? total - ls[0] : 0 }];
  const vao = (total - ls.reduce((s, l) => s + l, 0)) / (ls.length - 1);
  let x = 0;
  const lugares = ls.map((largura) => {
    const daqui = { x, largura };
    x += largura + vao;
    return daqui;
  });
  // Com três, a do meio vai para o centro da linha, se nenhuma das outras chega lá.
  if (ls.length === 3) {
    const meio = (total - ls[1]) / 2;
    if (meio >= ls[0] + VAO && meio + ls[1] + VAO <= total - ls[2]) lugares[1].x = meio;
  }
  return lugares;
}
