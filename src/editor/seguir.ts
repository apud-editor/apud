// As contas de lugar das janelinhas presas a um pedaço do texto (a da citação e a da referência da lista): onde fica o
// retângulo da âncora e onde começa a parte livre da tela (logo abaixo do cabeçalho, da barra e
// das faixas de aviso), para nenhuma janelinha ficar embaixo deles. Quem acompanha a âncora quando a tela rola, e fecha a
// janelinha quando ela sai da vista, é a `useFlutuar` (escolha do Francisco, 02/12/2026: "a janelinha deve ser vinculada à
// citação").

import type { Posicao } from "./posicao";

/** O respiro entre a janelinha e as bordas da parte livre da tela. */
export const MARGEM_DA_TELA = 8;

/** Embaixo e em cima de um retângulo da tela (a citação, a referência). */
export const posicaoDoRetangulo = (r: { left: number; top: number; bottom: number }): Posicao => ({ x: r.left, y: r.bottom + 6, acima: r.top - 6 });

/**
 * Onde começa a parte livre da tela: o alto da folha que rola (o cabeçalho, a
 * barra de ferramentas e as faixas ficam acima dela), mais o respiro.
 */
export function topoLivre(): number {
  const folha = typeof document === "undefined" ? null : document.querySelector("main.folha");
  return (folha?.getBoundingClientRect().top ?? 0) + MARGEM_DA_TELA;
}
