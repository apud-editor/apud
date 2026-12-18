// A seleção do texto todo (R6k-4): com o Ctrl+A, o menu do tamanho, da entrelinha e do alinhamento não pergunta o
// alcance: vale para o trabalho todo.

import { AllSelection, Selection, type EditorState } from "@tiptap/pm/state";

/** A seleção pega o texto inteiro (o Ctrl+A, ou arrastar do começo ao fim)? Um texto vazio não conta. */
export function textoTodoSelecionado(state: EditorState): boolean {
  const { selection, doc } = state;
  if (selection.empty) return false;
  if (selection instanceof AllSelection) return true;
  return selection.from <= Selection.atStart(doc).from && selection.to >= Selection.atEnd(doc).to;
}
