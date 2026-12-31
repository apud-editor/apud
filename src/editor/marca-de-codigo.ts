// O código no meio de uma frase (R27d-1): "a consulta `SELECT *`". Uma marca, como o negrito e o itálico, e junto com eles.
//
// Três jeitos de pôr: o Ctrl+E (o do Notion), o botão da barra e fechar o trecho entre crases. A troca dos asteriscos ao digitar está
// desligada (kit.ts, R24), porque o asterisco é texto num trabalho; a das crases vale, só para o código.
//
// Não se usa a marca de fábrica do TipTap: ela tira o negrito e o itálico do trecho.

import { InputRule, Mark } from "@tiptap/core";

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

/** O trecho entre crases (uma ou duas de cada lado) e, se veio junto, a letra seguinte. O que fica entre elas não começa nem acaba com
 *  espaço: "`a` e `b`" são dois trechos, e o " e " do meio é texto. */
const ENTRE_CRASES = /(?<!`)(`{1,2})([^`\s](?:[^`]*[^`\s])?)(`{1,2})([^`]?)$/;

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
    return [
      new InputRule({
        find: ENTRE_CRASES,
        handler: ({ state, range, match }) => {
          const [tudo, abre, dentro, fecha, depois] = match;
          // Quantas letras chegaram de uma vez. No teclado brasileiro a crase espera a tecla seguinte, e as duas chegam juntas: a
          // crase e o ponto, ou duas crases. Num teclado que manda uma por uma, o trecho só fecha quando as crases são iguais.
          const deUmaVez = tudo.length - (this.editor.state.selection.from - range.from);
          if (deUmaVez > fecha.length + depois.length || (deUmaVez < 2 && (depois || abre !== fecha))) return null;
          const { tr } = state;
          const comeco = range.from + abre.length;
          const fim = comeco + dentro.length;
          // O que se digitou já pode estar no texto, ou não: depende de quem chama a regra.
          const jaEsta = range.to - range.from === tudo.length;
          tr.delete(fim, jaEsta ? fim + fecha.length : range.to).delete(range.from, comeco);
          const acaba = range.from + dentro.length;
          tr.addMark(range.from, acaba, this.type.create());
          if (depois && !jaEsta) tr.insert(acaba, state.schema.text(depois, tr.doc.resolve(acaba).marks().filter((m) => m.type !== this.type)));
          tr.removeStoredMark(this.type);
        },
      }),
    ];
  },
});
