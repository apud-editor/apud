// O Tab no meio do texto (R24). Antes ele passava o foco para um botão da margem, e o que se digitava em seguida se perdia: quem vem do
// Word aperta o Tab para recuar o parágrafo, e o recuo aqui é do modelo. Agora ele não faz nada, e o cursor fica onde está.
//
// Só vale onde ninguém mais usa o Tab: o item da lista que pode recuar, a tabela, as listas do "@" e da "/" e o aviso "Tab: transformar
// em citação" o atendem antes. Com um bloco selecionado, ele segue para os botões dele. Para sair do texto pelo teclado: Esc e depois
// Tab, o Shift+Tab ou o F6.

import { Extension } from "@tiptap/core";
import { AllSelection, Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { haAvisoDaCitacao } from "./aviso-da-citacao";

const NAO_ESCREVEM = new Set(["Escape", "Tab", "Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock"]);

export const TabNoTexto = Extension.create({
  name: "tabNoTexto",
  // Depois de todos os que usam o Tab.
  priority: 1,
  addProseMirrorPlugins() {
    // O Esc que não fechou nada deixa o próximo Tab sair do texto.
    let sair = false;
    const esquecer = () => {
      sair = false;
      return false;
    };
    return [
      new Plugin({
        key: new PluginKey("tabNoTexto"),
        props: {
          handleKeyDown: (view, ev) => {
            if (ev.key === "Escape") sair = !haAvisoDaCitacao(view.dom.ownerDocument);
            if (ev.key !== "Tab" || ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey) return false;
            const saindo = sair;
            sair = false;
            const { selection } = view.state;
            return !saindo && (selection instanceof TextSelection || selection instanceof AllSelection);
          },
          handleDOMEvents: {
            // Aqui chegam também as teclas que o editor atende antes (o Enter, o Ctrl+B): escrever depois do Esc o esquece.
            keydown: (_view, ev) => (NAO_ESCREVEM.has(ev.key) ? false : esquecer()),
            blur: esquecer,
            mousedown: esquecer,
          },
        },
      }),
    ];
  },
});
