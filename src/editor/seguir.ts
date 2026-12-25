// As contas de lugar das janelinhas presas a um pedaço do texto (a da citação e a da referência da lista): onde fica o
// retângulo da âncora e onde começa a parte livre da tela (logo abaixo do cabeçalho, da barra e
// das faixas de aviso), para nenhuma janelinha ficar embaixo deles. Quem acompanha a âncora quando a tela rola, e fecha a
// janelinha quando ela sai da vista, é a `useFlutuar` (escolha do Francisco, 02/12/2026: "a janelinha deve ser vinculada à
// citação").

import type { EditorView } from "@tiptap/pm/view";
import type { AncoraNoTexto } from "../pecas/useFlutuar";
import type { Posicao } from "./posicao";

/** O respiro entre a janelinha e as bordas da parte livre da tela. */
export const MARGEM_DA_TELA = 8;

/** Embaixo e em cima de um retângulo da tela (a citação, a referência). */
export const posicaoDoRetangulo = (r: { left: number; top: number; bottom: number }): Posicao => ({ x: r.left, y: r.bottom + 6, acima: r.top - 6 });

/** Um lugar do texto a que uma janelinha se prende (R20b): do começo ao fim do trecho, medido de novo a cada vez. */
export const ancoraNoTexto = (view: EditorView, de: number, ate = de): AncoraNoTexto => ({
  dentroDe: () => (view.isDestroyed ? null : view.dom),
  medir: () => {
    try {
      const ini = view.coordsAtPos(de);
      const fim = ate === de ? ini : view.coordsAtPos(ate);
      return { left: ini.left, top: ini.top, right: ini.right, bottom: Math.max(ini.bottom, fim.bottom) };
    } catch {
      // Sem medida (os testes, ou o texto mudou): a janelinha fica onde está.
      return null;
    }
  },
});

/**
 * Onde começa a parte livre da tela: o alto da folha que rola (o cabeçalho, a
 * barra de ferramentas e as faixas ficam acima dela), mais o respiro.
 */
export function topoLivre(): number {
  const folha = typeof document === "undefined" ? null : document.querySelector("main.folha");
  return (folha?.getBoundingClientRect().top ?? 0) + MARGEM_DA_TELA;
}
