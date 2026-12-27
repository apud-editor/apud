// O Tab no meio do texto (R24). Antes ele passava o foco para um botão da margem, e o que se digitava em seguida se perdia: quem vem do
// Word aperta o Tab para recuar o parágrafo, e o recuo aqui é do modelo. Agora ele não faz nada, e o cursor fica onde está.
//
// Só vale onde ninguém mais usa o Tab: o item da lista que pode recuar, a tabela, as listas do "@" e da "/" e o aviso "Tab: transformar
// em citação" o atendem antes. Para sair do texto pelo teclado: Esc e depois Tab, o Shift+Tab ou o F6.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection, type EditorState } from "@tiptap/pm/state";
import { haAvisoDaCitacao } from "./aviso-da-citacao";
import { NO_DA_CITACAO_LONGA } from "../documento/tiptap";

const BLOCOS_DO_TEXTO = new Set(["paragraph", "heading", "bulletList", "orderedList", "listItem", NO_DA_CITACAO_LONGA]);

/** O cursor está escrevendo num parágrafo, título, lista ou citação longa (e não numa tabela, figura ou bloco selecionado)? */
function escrevendo({ selection, doc }: EditorState): boolean {
  if (!(selection instanceof TextSelection)) return selection.from === 0 && selection.to === doc.content.size;
  const { $from } = selection;
  for (let d = 1; d <= $from.depth; d++) if (!BLOCOS_DO_TEXTO.has($from.node(d).type.name)) return false;
  return true;
}

const SO_MODIFICAM = new Set(["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock"]);

export const TabNoTexto = Extension.create({
  name: "tabNoTexto",
  // Depois de todos os que usam o Tab.
  priority: 1,
  addProseMirrorPlugins() {
    // O Esc que não fechou nada deixa o próximo Tab sair do texto.
    let sair = false;
    return [
      new Plugin({
        key: new PluginKey("tabNoTexto"),
        props: {
          handleKeyDown: (view, ev) => {
            if (SO_MODIFICAM.has(ev.key)) return false;
            const saindo = sair;
            sair = ev.key === "Escape" && !haAvisoDaCitacao(view.dom.ownerDocument);
            if (ev.key !== "Tab" || ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey || saindo) return false;
            return escrevendo(view.state);
          },
          handleDOMEvents: {
            blur: () => {
              sair = false;
              return false;
            },
            mousedown: () => {
              sair = false;
              return false;
            },
          },
        },
      }),
    ];
  },
});
