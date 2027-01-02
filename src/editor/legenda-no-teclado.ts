// O teclado na legenda de uma figura, tabela, código ou algoritmo. O Enter e o Tab seguem em frente: do título para a fonte (num código e
// num algoritmo, para o que está entre os dois), da fonte para a nota, se há uma, e dela para o texto de baixo (R27o-1, item 6). O
// Shift+Tab volta pelo mesmo caminho (R27o-6, item 44). Dentro da grade da tabela, das legendas das partes de uma figura e do programa,
// eles continuam como eram, e no título o Shift+Tab continua saindo do texto.

import { Extension } from "@tiptap/core";
import { Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { NO_DA_FIGURA, NO_DA_FONTE_DA_ILUSTRACAO, NO_DA_NOTA_DA_ILUSTRACAO, NO_DA_TABELA, NO_DO_ALGORITMO, NO_DO_CODIGO, NO_DO_TITULO_DA_ILUSTRACAO } from "../documento/tiptap";
import { cursorDepois } from "./peca-no-texto";

const COM_GRADE_OU_IMAGEM: readonly string[] = [NO_DA_FIGURA, NO_DA_TABELA];
const COM_TEXTO_NO_MEIO: readonly string[] = [NO_DO_CODIGO, NO_DO_ALGORITMO];

/** As paradas do teclado na legenda. Null fora delas. */
export function seguirPelaLegenda(estado: EditorState, sentido: 1 | -1 = 1): Transaction | null {
  const { $from, $to } = estado.selection;
  // Uma citação ou uma fórmula selecionada na legenda: o Enter é dela (abre a janelinha).
  if (!(estado.selection instanceof TextSelection) || $from.depth < 2 || !$from.sameParent($to)) return null;
  const caixa = $from.node(-1);
  const comTexto = COM_TEXTO_NO_MEIO.includes(caixa.type.name);
  if (!comTexto && !COM_GRADE_OU_IMAGEM.includes(caixa.type.name)) return null;
  const aqui = $from.parent.type.name;
  if (aqui !== NO_DO_TITULO_DA_ILUSTRACAO && aqui !== NO_DA_FONTE_DA_ILUSTRACAO && aqui !== NO_DA_NOTA_DA_ILUSTRACAO) return null;

  const paradas: { tipo: string; inicio: number; fim: number }[] = [];
  caixa.forEach((parte, desvio, i) => {
    const tipo = parte.type.name;
    const inicio = $from.start(-1) + desvio;
    const daLegenda = tipo === NO_DO_TITULO_DA_ILUSTRACAO || tipo === NO_DA_FONTE_DA_ILUSTRACAO;
    // A nota vazia não aparece na página: só é parada quando tem texto ou quando o cursor está nela.
    const daNota = tipo === NO_DA_NOTA_DA_ILUSTRACAO && (parte.content.size > 0 || i === $from.index(-1));
    if (daLegenda || daNota) paradas.push({ tipo, inicio: inicio + 1, fim: inicio + 1 + parte.content.size });
    else if (comTexto && tipo !== NO_DA_NOTA_DA_ILUSTRACAO) {
      // O programa e os passos do algoritmo são uma parada só.
      const ultima = paradas.at(-1);
      if (ultima?.tipo === "meio") ultima.fim = inicio + parte.nodeSize;
      else paradas.push({ tipo: "meio", inicio, fim: inicio + parte.nodeSize });
    }
  });
  const alvo = paradas[paradas.findIndex((p) => p.tipo === aqui) + sentido];
  if (!alvo) return sentido === 1 ? cursorDepois(estado.tr, caixa, $from.after(-1)) : null;
  const { tr, doc } = estado;
  if (alvo.tipo === "meio") {
    const lugar = sentido === 1 ? Selection.findFrom(doc.resolve(alvo.inicio), 1, true) : Selection.findFrom(doc.resolve(alvo.fim), -1, true);
    return lugar && tr.setSelection(lugar).scrollIntoView();
  }
  // O cursor fica depois do que o campo já tem.
  return tr.setSelection(TextSelection.create(doc, alvo.fim)).scrollIntoView();
}

/** Entra no começo da lista das extensões, como o `TecladoDaCitacao`: depois de quem usa o Enter e o Tab (as listas do "@" e do "#", a citação aberta), antes dos de fábrica. */
export const LegendaNoTeclado = Extension.create({
  name: "legendaNoTeclado",
  addKeyboardShortcuts() {
    const ir = (sentido: 1 | -1) => () => {
      const tr = seguirPelaLegenda(this.editor.state, sentido);
      if (tr) this.editor.view.dispatch(tr);
      return !!tr;
    };
    return { Enter: ir(1), Tab: ir(1), "Shift-Tab": ir(-1) };
  },
});
