// O código no meio de uma frase (R27d-1): "a consulta `SELECT *`". Uma marca, como o negrito e o itálico, e junto com eles.
//
// Três jeitos de pôr: o Ctrl+E (o do Notion), o botão da barra e fechar o trecho entre crases. A troca dos asteriscos ao digitar está
// desligada (kit.ts, R24), porque o asterisco é texto num trabalho; a das crases vale, só para o código.
//
// Não se usa a marca de fábrica do TipTap: ela tira o negrito e o itálico do trecho.

import { Mark, markInputRule } from "@tiptap/core";

export const MARCA_DE_CODIGO = "code";

/** O atalho, para a barra, o menu e a lista de atalhos. */
export const ATALHO_DO_CODIGO = { codigo: "KeyE", texto: "Ctrl+E" } as const;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    codigoNaFrase: {
      /** Liga ou desliga o código no trecho escolhido. */
      alternarCodigo: () => ReturnType;
    };
  }
}

export const MarcaDeCodigo = Mark.create({
  name: MARCA_DE_CODIGO,
  // Quem lê o texto sabe que ali nada se troca sozinho (as regras de digitação do TipTap já olham isto).
  code: true,
  // A seta para a direita, no fim do parágrafo, sai do código.
  exitable: true,

  parseHTML() {
    return [{ tag: "code" }, { tag: "samp" }, { tag: "tt" }];
  },

  renderHTML() {
    return ["code", { class: "codigo-na-frase", spellcheck: "false", translate: "no" }, 0];
  },

  addCommands() {
    return {
      alternarCodigo:
        () =>
        ({ commands }) =>
          commands.toggleMark(this.name),
    };
  },

  addKeyboardShortcuts() {
    return { "Mod-e": () => this.editor.commands.alternarCodigo() || true };
  },

  addInputRules() {
    // O que fica entre as crases não começa nem acaba com espaço: "`a` e `b`" são dois trechos, e o " e " do meio é texto.
    return [markInputRule({ find: /(?:^|[^`])(`([^`\s](?:[^`]*[^`\s])?)`)$/, type: this.type })];
  },
});
