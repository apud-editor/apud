// O sobrescrito e o subscrito (R23): as duas marcas mudam a altura da letra, e um trecho só pode ter uma delas. Ligar
// uma desliga a outra. O atalho do subscrito, Ctrl+Shift+., lê o código da tecla: com o Shift, o ponto escreve outro
// sinal, que muda de um teclado para outro. O do sobrescrito, Ctrl+., é o que o TipTap já traz.

import { Mark } from "@tiptap/core";
import Superscript from "@tiptap/extension-superscript";
import { Plugin, PluginKey } from "@tiptap/pm/state";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    subscrito: {
      /** Liga ou desliga o subscrito no trecho escolhido. */
      toggleSubscript: () => ReturnType;
    };
  }
}

/** O atalho do subscrito, para a barra e a lista de atalhos. */
export const ATALHO_DO_SUBSCRITO = { codigo: "Period", texto: "Ctrl+Shift+." } as const;

type Tecla = Pick<KeyboardEvent, "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">;
export const ehAtalhoDoSubscrito = (t: Tecla): boolean => (t.ctrlKey || t.metaKey) && t.shiftKey && !t.altKey && t.code === ATALHO_DO_SUBSCRITO.codigo;

const Sobrescrito = Superscript.extend({ excludes: "superscript subscript" });

const Subscrito = Mark.create({
  name: "subscript",
  excludes: "subscript superscript",

  parseHTML() {
    return [{ tag: "sub" }, { style: "vertical-align", getAttrs: (valor) => (valor === "sub" ? null : false) }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["sub", HTMLAttributes, 0];
  },

  addCommands() {
    return {
      toggleSubscript:
        () =>
        ({ commands }) =>
          commands.toggleMark(this.name),
    };
  },

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("atalhoDoSubscrito"),
        props: {
          handleKeyDown: (_view, ev) => {
            if (!ehAtalhoDoSubscrito(ev)) return false;
            ev.preventDefault();
            // Segurar a tecla não fica ligando e desligando.
            if (!ev.repeat) editor.commands.toggleSubscript();
            return true;
          },
        },
      }),
    ];
  },
});

/** As duas marcas, sempre juntas, em todo editor que aceita texto com marcas. */
export const MARCAS_DA_ALTURA = [Sobrescrito, Subscrito];
