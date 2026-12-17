// A largura da janela, para a moldura decidir o que cabe (R6a): a barra encolhe abaixo de 1360 px, as colunas da direita
// ficam com 340 px e a Estrutura sai do lado do texto (reforma-decisoes-visual.md, seção 7).

import { useSyncExternalStore } from "react";

const ouvir = (avisar: () => void) => {
  window.addEventListener("resize", avisar);
  return () => window.removeEventListener("resize", avisar);
};
const ler = () => window.innerWidth;

export function useLarguraDaJanela(): number {
  return useSyncExternalStore(ouvir, ler, () => 1400);
}
