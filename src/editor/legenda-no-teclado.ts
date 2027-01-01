// O teclado na legenda de uma figura ou tabela (R27o-1, item 6): do título, o Enter e o Tab vão para a fonte; da fonte (e da nota),
// para o texto de baixo. Antes só a seta para baixo fazia isso. Dentro da grade da tabela e das legendas das partes de uma figura,
// eles continuam como eram.

import { Extension } from "@tiptap/core";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { NO_DA_FIGURA, NO_DA_FONTE_DA_ILUSTRACAO, NO_DA_NOTA_DA_ILUSTRACAO, NO_DA_TABELA, NO_DO_TITULO_DA_ILUSTRACAO } from "../documento/tiptap";
import { cursorDepois } from "./peca-no-texto";

/** Do título à fonte, e da fonte ou da nota ao texto de baixo. Null fora delas. */
export function seguirPelaLegenda(estado: EditorState): Transaction | null {
  const { $from, $to } = estado.selection;
  // Uma citação ou uma fórmula selecionada na legenda: o Enter é dela (abre a janelinha).
  if (!(estado.selection instanceof TextSelection) || $from.depth < 2 || !$from.sameParent($to)) return null;
  const caixa = $from.node(-1);
  if (caixa.type.name !== NO_DA_FIGURA && caixa.type.name !== NO_DA_TABELA) return null;
  const aqui = $from.parent.type.name;
  if (aqui === NO_DA_FONTE_DA_ILUSTRACAO || aqui === NO_DA_NOTA_DA_ILUSTRACAO) return cursorDepois(estado.tr, caixa, $from.after(-1));
  if (aqui !== NO_DO_TITULO_DA_ILUSTRACAO) return null;
  let alvo: number | null = null;
  // O cursor fica depois do que a fonte já tem.
  caixa.forEach((parte, desvio) => {
    if (parte.type.name === NO_DA_FONTE_DA_ILUSTRACAO) alvo = $from.start(-1) + desvio + 1 + parte.content.size;
  });
  return alvo === null ? null : estado.tr.setSelection(TextSelection.create(estado.doc, alvo)).scrollIntoView();
}

/** Entra no começo da lista das extensões, como o `TecladoDaCitacao`: depois de quem usa o Enter e o Tab (as listas do "@" e do "#", a citação aberta), antes dos de fábrica. */
export const LegendaNoTeclado = Extension.create({
  name: "legendaNoTeclado",
  addKeyboardShortcuts() {
    const seguir = () => {
      const tr = seguirPelaLegenda(this.editor.state);
      if (tr) this.editor.view.dispatch(tr);
      return !!tr;
    };
    return { Enter: seguir, Tab: seguir };
  },
});
