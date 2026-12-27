// O conjunto de fábrica do TipTap (StarterKit) como o Apud o usa (R24), no texto, na nota de rodapé e nos campos da Abertura:
//   - o negrito tem duas teclas: Ctrl+B e Ctrl+N, a do Word em português;
//   - "*x*", "_x_", "**x**" e "__x__" ficam como foram digitados: num trabalho, o asterisco e o "_" são texto (uma nota de tabela, o
//     nome de uma variável), e o sinal some sem a pessoa pedir. O itálico e o negrito saem pelas teclas e pela barra.
// O colar não muda. A ordem das peças é a de fábrica: ela é a ordem das marcas no documento.

import type { AnyExtension, Editor, KeyboardShortcutCommand } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";

const semDigitacao = { addInputRules: () => [] };

export const KitDoApud = StarterKit.extend({
  addExtensions() {
    return ((this.parent?.() ?? []) as AnyExtension[]).map((e) => {
      if (e.name === "italic") return e.extend(semDigitacao);
      if (e.name !== "bold") return e;
      return e.extend({
        ...semDigitacao,
        addKeyboardShortcuts(this: { editor: Editor; parent?: () => Record<string, KeyboardShortcutCommand> }) {
          const negrito = () => this.editor.commands.toggleMark("bold");
          // Com o Shift é o Parágrafo (tipo-do-bloco.ts), e não o negrito, também ao segurar a tecla e onde não há tipos de bloco.
          const nada = () => true;
          return { ...this.parent?.(), "Mod-n": negrito, "Mod-N": negrito, "Mod-Shift-n": nada, "Mod-Shift-N": nada };
        },
      });
    });
  },
});
