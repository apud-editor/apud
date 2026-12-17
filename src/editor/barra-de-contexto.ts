// A barra de contexto (R6c, M-14): com o cursor numa tabela ou numa figura, ou com a página em branco ou o índice remissivo
// selecionados, a barra de ferramentas troca os botões de inserir pelas opções do bloco. Até a R6c, essas barras flutuavam
// sobre o alto do texto e tapavam o que estava embaixo delas; agora moram na própria barra de ferramentas.

import { NodeSelection, type EditorState } from "@tiptap/pm/state";
import { NO_DA_PAGINA_EM_BRANCO, NO_DO_INDICE } from "../documento/tiptap";
import { ilustracaoDoCursor } from "./ilustracoes";

/** Se o bloco do cursor tem barra de contexto (e a barra de ferramentas deixa os botões de inserir de lado). */
export function haBarraDeContexto(state: EditorState): boolean {
  if (ilustracaoDoCursor(state)) return true;
  const s = state.selection;
  return s instanceof NodeSelection && (s.node.type.name === NO_DA_PAGINA_EM_BRANCO || s.node.type.name === NO_DO_INDICE);
}
