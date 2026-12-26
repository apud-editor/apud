// A barra de cima acompanha o cursor na Abertura (R6c, M-10). A Abertura não é o editor do texto: cada página e cada peça tem
// os seus campos. Este lugar guarda onde o foco está nela (o nome do elemento, como "Capa" ou "Resumo (Português)", e o
// campo de texto com negrito e itálico, quando é um), para a barra de ferramentas mostrar o elemento no campo do tipo,
// formatar o campo e desfazer na Abertura. Ele sai quando o foco volta ao texto.

import type { Editor } from "@tiptap/core";

export interface FocoNaAbertura {
  /** O elemento da Abertura onde o foco está ("Capa", "Resumo (Português)"). */
  nome: string;
  /** O campo de texto do foco (o resumo, a dedicatória…): o negrito, o itálico, o sublinhado, o sobrescrito e o subscrito da barra valem nele. */
  campo: Editor | null;
  /** O Ctrl+Z e o Ctrl+Y da Abertura inteira. */
  desfazer: () => void;
  refazer: () => void;
  /** Há passo para desfazer e para refazer no histórico da Abertura? (R14b: sem passo, o botão fica apagado.) */
  podeDesfazer: boolean;
  podeRefazer: boolean;
}

let atual: FocoNaAbertura | null = null;
const quem = new Set<() => void>();

export const focoNaAbertura = {
  ler: (): FocoNaAbertura | null => atual,
  ouvir: (avisar: () => void) => {
    quem.add(avisar);
    return () => {
      quem.delete(avisar);
    };
  },
  /** O foco entrou num elemento (ou passou para outro campo dele). Nada muda quando é o mesmo. */
  pôr: (novo: FocoNaAbertura | null) => {
    if (atual === novo || (atual && novo && atual.nome === novo.nome && atual.campo === novo.campo && atual.desfazer === novo.desfazer && atual.podeDesfazer === novo.podeDesfazer && atual.podeRefazer === novo.podeRefazer)) return;
    atual = novo;
    quem.forEach((a) => a());
  },
  /** O histórico da Abertura mudou com o foco nela. */
  passos: (podeDesfazer: boolean, podeRefazer: boolean) => {
    if (!atual || (atual.podeDesfazer === podeDesfazer && atual.podeRefazer === podeRefazer)) return;
    atual = { ...atual, podeDesfazer, podeRefazer };
    quem.forEach((a) => a());
  },
};
