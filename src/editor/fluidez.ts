// Etapa 3m-1 (escrever com fluidez): as peças do editor.
//
// - O Espaço entre blocos (decisão 20): um bloco visível, como a quebra de
//   página, com o tamanho em linhas ("Espaço · 2 linhas"), que se apaga com
//   Delete. Entra pelo menu Inserir, pela "/" e por Ctrl+Shift+Enter; com ele
//   selecionado, as teclas 1 a 5 mudam o tamanho (as telas dele vêm na 3m-2).
// - A citação longa de vários parágrafos (uma lei, com o artigo e os
//   parágrafos) e o item de lista de vários parágrafos: Shift+Enter cria um
//   parágrafo novo no mesmo bloco, como no Notion (escolha do Francisco).
//   O Enter sai da citação, como antes.
//
// A conversão com o modelo do Apud fica em documento/tiptap.ts; a forma no PDF,
// em conversor/typst.ts; o que vai para o Word, em conversor/fluidez.ts.

import { canInsertNode, Extension, isNodeSelection, Node } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { LINHAS_DO_ESPACO } from "../documento/modelo";
import { NO_DA_CITACAO_LONGA, NO_DO_ESPACO } from "../documento/tiptap";
import { aoApertarEnter } from "./localizador-digitado";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    espaco: {
      /** Insere um Espaço de 1 linha onde está o cursor (o texto depois do cursor fica depois dele). */
      inserirEspaco: () => ReturnType;
    };
  }
}

/** "Espaço · 1 linha", "Espaço · 3 linhas". */
export const rotuloDoEspaco = (linhas: number) => `Espaço · ${linhas} ${linhas === 1 ? "linha" : "linhas"}`;

const linhasDoNo = (no: NoPM) => {
  const n = Number(no.attrs.linhas);
  return (LINHAS_DO_ESPACO as readonly number[]).includes(n) ? n : 1;
};

/** O Espaço selecionado (clique ou setas), se a seleção for um. */
export function espacoSelecionado(state: EditorState): { pos: number; linhas: number } | null {
  const sel = state.selection;
  if (!isNodeSelection(sel) || (sel as NodeSelection).node.type.name !== NO_DO_ESPACO) return null;
  return { pos: sel.from, linhas: linhasDoNo((sel as NodeSelection).node) };
}

/** Muda o tamanho do Espaço selecionado; null se não houver um selecionado ou o tamanho for o mesmo. */
export function mudarEspaco(state: EditorState, linhas: number): Transaction | null {
  const e = espacoSelecionado(state);
  if (!e || e.linhas === linhas || !(LINHAS_DO_ESPACO as readonly number[]).includes(linhas)) return null;
  const tr = state.tr.setNodeMarkup(e.pos, undefined, { linhas });
  return tr.setSelection(NodeSelection.create(tr.doc, e.pos));
}

export const EspacoEntreBlocos = Node.create({
  name: NO_DO_ESPACO,
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      linhas: {
        default: 1,
        parseHTML: (el) => Number(el.getAttribute("data-linhas")) || 1,
        renderHTML: (attrs) => ({ "data-linhas": String(attrs.linhas) }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-espaco]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const linhas = linhasDoNo(node);
    return [
      "div",
      { ...HTMLAttributes, "data-espaco": "", class: `quebra espaco linhas-${linhas}`, contenteditable: "false", title: "Espaço entre blocos. Com ele selecionado, 1 a 5 mudam o tamanho; Delete apaga." },
      ["span", {}, rotuloDoEspaco(linhas)],
    ];
  },
  // Ao copiar para fora do Apud, o Espaço vira uma linha em branco.
  renderText() {
    return "\n";
  },
  addCommands() {
    return {
      inserirEspaco:
        () =>
        ({ chain, state }) => {
          if (!canInsertNode(state, state.schema.nodes[this.name])) return false;
          const { selection } = state;
          // No fim de um parágrafo (ou num vazio), o texto continua num parágrafo novo depois do Espaço,
          // e não no começo do bloco de baixo (um título, por exemplo).
          const noFim = !isNodeSelection(selection) && selection.empty && selection.$from.parent.isTextblock && selection.$from.parentOffset === selection.$from.parent.content.size;
          const conteudo = { type: this.name, attrs: { linhas: 1 } };
          const c = chain();
          if (isNodeSelection(selection)) c.insertContentAt(selection.$to.pos, conteudo);
          else c.insertContent(conteudo);
          return c
            .command(({ tr, dispatch }) => {
              if (!dispatch) return true;
              // O cursor vai para depois do Espaço; no fim do texto, um parágrafo novo para continuar.
              const { $to } = tr.selection;
              const vazioDepois = $to.nodeAfter?.type.name === "paragraph" && $to.nodeAfter.content.size === 0;
              if (noFim && !vazioDepois && $to.depth === 0) {
                tr.insert($to.pos, tr.doc.type.schema.nodes.paragraph.create());
                tr.setSelection(TextSelection.create(tr.doc, $to.pos + 1));
              } else if ($to.nodeAfter?.isTextblock) tr.setSelection(TextSelection.create(tr.doc, $to.pos + 1));
              else if ($to.nodeAfter?.isBlock) tr.setSelection(NodeSelection.create(tr.doc, $to.pos));
              else if (!$to.nodeAfter) {
                const fim = $to.end();
                tr.insert(fim, tr.doc.type.schema.nodes.paragraph.create());
                tr.setSelection(TextSelection.create(tr.doc, fim + 1));
              }
              tr.scrollIntoView();
              return true;
            })
            .run();
        },
    };
  },
  addKeyboardShortcuts() {
    const tamanho = (n: number) => () => {
      const tr = mudarEspaco(this.editor.state, n);
      if (!tr) return !!espacoSelecionado(this.editor.state);
      this.editor.view.dispatch(tr);
      return true;
    };
    return {
      // Irmão do Ctrl+Enter da quebra de página.
      "Mod-Shift-Enter": () => this.editor.commands.inserirEspaco(),
      ...Object.fromEntries(LINHAS_DO_ESPACO.map((n) => [String(n), tamanho(n)])),
    };
  },
});

// ---------------------------------------------------------------------------
// Vários parágrafos na citação longa e no item de lista

/**
 * Shift+Enter dentro da citação longa ou de um item de lista: o parágrafo se
 * divide no cursor, e o resto vai para um parágrafo novo do mesmo bloco (como
 * no Notion). Null quando o cursor não está num deles.
 */
export function novoParagrafoNoMesmoBloco(state: EditorState): Transaction | null {
  const { $from, $to } = state.selection;
  if (!$from.sameParent($to) || $from.parent.type.name !== "paragraph" || $from.depth < 2) return null;
  const dono = $from.node($from.depth - 1).type.name;
  if (dono !== NO_DA_CITACAO_LONGA && dono !== "listItem") return null;
  const tr = state.tr.deleteSelection();
  const pos = tr.selection.from;
  tr.split(pos);
  return tr.setSelection(TextSelection.create(tr.doc, pos + 2));
}

/**
 * O Enter dentro da citação longa sai dela, como antes da 3m-1:
 *   - no fim do último parágrafo, um parágrafo de Texto depois da citação;
 *   - num último parágrafo vazio, ele sai da citação e vira o Texto de baixo
 *     (a citação só com ele vira Texto), como numa lista;
 *   - no começo do primeiro parágrafo, um parágrafo de Texto antes dela;
 *   - no meio, a citação se divide em duas, no cursor (as duas com o "só este").
 * Null quando o cursor não está numa citação longa.
 */
export function enterNaCitacao(state: EditorState): Transaction | null {
  const { $from, $to } = state.selection;
  if (!$from.sameParent($to) || $from.parent.type.name !== "paragraph" || $from.depth !== 2) return null;
  const citacao = $from.node(1);
  if (citacao.type.name !== NO_DA_CITACAO_LONGA) return null;
  const tr = state.tr.deleteSelection();
  // As posições daqui para a frente são as do texto depois de apagar a seleção.
  const daqui = tr.steps.length;
  const mapa = (pos: number) => tr.mapping.slice(daqui).map(pos);
  const $c = tr.doc.resolve(tr.selection.from);
  const cit = $c.node(1);
  const [inicio, fim] = [$c.before(1), $c.after(1)];
  const indice = $c.index(1);
  const ultimo = indice === cit.childCount - 1;
  const paragrafo = $c.parent;
  const novo = () => tr.doc.type.schema.nodes.paragraph.create();

  if (ultimo && paragrafo.content.size === 0) {
    if (cit.childCount === 1) {
      tr.replaceWith(inicio, fim, novo());
      return tr.setSelection(TextSelection.create(tr.doc, inicio + 1));
    }
    // Tira o parágrafo vazio do fim e põe um de Texto depois da citação.
    tr.delete($c.before(2), $c.after(2));
    const depois = mapa(fim);
    tr.insert(depois, novo());
    return tr.setSelection(TextSelection.create(tr.doc, depois + 1));
  }
  if (ultimo && $c.parentOffset === paragrafo.content.size) {
    tr.insert(fim, novo());
    return tr.setSelection(TextSelection.create(tr.doc, fim + 1));
  }
  if (indice === 0 && $c.parentOffset === 0) {
    tr.insert(inicio, novo());
    return tr.setSelection(TextSelection.create(tr.doc, mapa($c.pos)));
  }
  // No meio: duas citações. Entre dois parágrafos, a divisão fica entre eles.
  if ($c.parentOffset === paragrafo.content.size) tr.split($c.after(2));
  else if ($c.parentOffset === 0) tr.split($c.before(2));
  else tr.split($c.pos, 2);
  const segunda = inicio + tr.doc.nodeAt(inicio)!.nodeSize;
  return tr.setSelection(TextSelection.create(tr.doc, segunda + 2));
}

/** O que a citação vazia diz (o mesmo de antes da 3m-1). */
export const DICA_DA_CITACAO_VAZIA = "Escreva ou cole a citação longa, sem aspas. A norma põe o recuo.";

/**
 * A dica da citação longa vazia, com o cursor nela. O Placeholder do TipTap só
 * olha os blocos de cima que são texto, e a citação agora tem parágrafos
 * dentro; a dica vai no parágrafo vazio dela, com a mesma classe (is-empty).
 */
export function dicaDaCitacaoVazia(state: EditorState): DecorationSet {
  const { $from } = state.selection;
  if ($from.depth < 2) return DecorationSet.empty;
  const citacao = $from.node(1);
  if (citacao.type.name !== NO_DA_CITACAO_LONGA || citacao.childCount !== 1 || citacao.firstChild!.content.size !== 0) return DecorationSet.empty;
  const pos = $from.before(1) + 1;
  return DecorationSet.create(state.doc, [Decoration.node(pos, pos + citacao.firstChild!.nodeSize, { class: "is-empty", "data-placeholder": DICA_DA_CITACAO_VAZIA })]);
}

/**
 * O Enter da citação longa. Fica antes dos atalhos de fábrica (que criariam um
 * parágrafo dentro da citação) e depois dos outros do Apud: a barra "/", o "@"
 * e o localizador digitado (", 15" e Enter fecha o localizador antes).
 */
export const TecladoDaCitacao = Extension.create({
  name: "tecladoDaCitacao",
  addProseMirrorPlugins() {
    return [new Plugin({ key: new PluginKey("dicaDaCitacaoVazia"), props: { decorations: dicaDaCitacaoVazia } })];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        if (!enterNaCitacao(editor.state)) return false;
        aoApertarEnter(editor.view);
        const tr = enterNaCitacao(editor.state);
        if (!tr) return false;
        editor.view.dispatch(tr.scrollIntoView());
        return true;
      },
    };
  },
});
