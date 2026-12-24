// O Ctrl+Z de uma página de anotações (R15c): o histórico firme (`src/editor/historico-firme.ts`), com os comandos do editor e o
// "Desfazer" do menu do botão direito.

import { UndoRedo } from "@tiptap/extensions";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { historicoFirme, voltar } from "../../editor/historico-firme";

export { doHistorico, voltar } from "../../editor/historico-firme";

export const HistoricoDaPagina = UndoRedo.extend({
  addCommands() {
    const comando =
      (qual: "desfazer" | "refazer") =>
      () =>
      ({ editor, tr, dispatch }: { editor: { state: EditorState; view: { dispatch(t: Transaction): void } }; tr: Transaction; dispatch?: unknown }) => {
        const volta = voltar(editor.state, qual);
        if (!volta) return false;
        if (dispatch) {
          tr.setMeta("preventDispatch", true);
          editor.view.dispatch(volta);
        }
        return true;
      };
    return { undo: comando("desfazer"), redo: comando("refazer") };
  },
  addProseMirrorPlugins() {
    return [
      historicoFirme(this.options, {
        handleDOMEvents: {
          // "Desfazer" pelo menu do botão direito.
          beforeinput(view, e) {
            const tipo = (e as InputEvent).inputType;
            const qual = tipo === "historyUndo" ? "desfazer" : tipo === "historyRedo" ? "refazer" : null;
            if (!qual || !view.editable) return false;
            e.preventDefault();
            const tr = voltar(view.state, qual);
            if (tr) view.dispatch(tr);
            return true;
          },
        },
      }),
    ];
  },
});
