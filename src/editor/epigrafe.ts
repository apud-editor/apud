// A epígrafe no começo de um capítulo, escrita no próprio lugar (3n-4b; o bloco é da 3n-1b).
//
// O nó guarda a frase (um ou mais parágrafos) e, por último, a autoria, como o termo do glossário guarda a palavra e a
// definição. O que vai ao arquivo não muda: o `Epigrafe` do modelo (documento/modelo.ts) tem os mesmos campos de antes.
// A conversão fica em documento/tiptap.ts.
//
// O teclado (o iA Writer escreve sem janela; nada interrompe a escrita):
//  - Enter na frase vai para a autoria; Enter na autoria sai do bloco, para o parágrafo de baixo;
//  - Backspace no começo da autoria volta para o fim da frase (nada se apaga); no começo da frase de uma epígrafe
//    vazia, o bloco vira um parágrafo; com texto, não faz nada (o Backspace não junta a epígrafe com o bloco de cima).

import { Extension, Node, type ChainedCommands } from "@tiptap/core";
import { Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { NO_DA_AUTORIA_DA_EPIGRAFE, NO_DA_EPIGRAFE } from "../documento/tiptap";
import { naMesmaFolha } from "./pagina-deitada";

/** A epígrafe do texto: os parágrafos da frase e, no fim, a autoria. */
export const EpigrafeNoEditor = Node.create({
  name: NO_DA_EPIGRAFE,
  group: "block",
  content: `paragraph+ ${NO_DA_AUTORIA_DA_EPIGRAFE}`,
  isolating: true,
  defining: true,
  parseHTML() {
    return [{ tag: "div[data-epigrafe]" }];
  },
  renderHTML() {
    return ["div", { "data-epigrafe": "", class: "epigrafe-no-texto" }, 0];
  },
});

export const AutoriaDaEpigrafe = Node.create({
  name: NO_DA_AUTORIA_DA_EPIGRAFE,
  content: "text*",
  defining: true,
  parseHTML() {
    return [{ tag: "div[data-autoria-da-epigrafe]" }];
  },
  renderHTML() {
    return ["div", { "data-autoria-da-epigrafe": "", class: "autoria-da-epigrafe", "data-dica": "Autoria" }, 0];
  },
});

/** O que o "/" e o menu Inserir põem: uma frase vazia e a autoria vazia. */
export const epigrafeNova = () => ({ type: NO_DA_EPIGRAFE, content: [{ type: "paragraph" }, { type: NO_DA_AUTORIA_DA_EPIGRAFE }] });

/** A epígrafe nova no texto, com o cursor na frase. */
export function inserirEpigrafe(c: ChainedCommands): ChainedCommands {
  return c.insertContent(epigrafeNova()).command(({ tr }) => {
    // Depois de inserir, o cursor fica depois do bloco: acha a epígrafe (a que o cursor toca ou a de cima) e entra na frase.
    const { $from } = tr.selection;
    const i = $from.index(0);
    for (const k of [i, i - 1]) {
      if (k < 0 || k >= tr.doc.childCount || tr.doc.child(k).type.name !== NO_DA_EPIGRAFE) continue;
      let pos = 0;
      for (let j = 0; j < k; j++) pos += tr.doc.child(j).nodeSize;
      tr.setSelection(TextSelection.create(tr.doc, pos + 2));
      return true;
    }
    return true;
  });
}

/** O bloco da epígrafe onde o cursor está: a epígrafe, o começo dela e a parte (a frase ou a autoria) em que ele está. */
function naEpigrafe(estado: EditorState) {
  const { $from, empty } = estado.selection;
  if (!empty || $from.depth < 2) return null;
  const epigrafe = $from.node($from.depth - 1);
  if (epigrafe.type.name !== NO_DA_EPIGRAFE) return null;
  return { $from, epigrafe, inicio: $from.before($from.depth - 1), eAutoria: $from.parent.type.name === NO_DA_AUTORIA_DA_EPIGRAFE };
}

/** Enter: da frase para a autoria; da autoria para fora do bloco (o parágrafo de baixo, ou um novo no fim do trabalho). */
export function enterNaEpigrafe(estado: EditorState): Transaction | null {
  const dentro = naEpigrafe(estado);
  if (!dentro) return null;
  const { epigrafe, inicio, eAutoria } = dentro;
  if (!eAutoria) {
    // O fim da autoria (a última parte do bloco): antes de fechar a autoria (-1) e de fechar o bloco (-1).
    return estado.tr.setSelection(TextSelection.create(estado.doc, inicio + epigrafe.nodeSize - 2)).scrollIntoView();
  }
  const fim = inicio + epigrafe.nodeSize;
  const abaixo = estado.doc.nodeAt(fim);
  if (abaixo?.type.name === "paragraph" && naMesmaFolha(abaixo, epigrafe)) return estado.tr.setSelection(Selection.near(estado.doc.resolve(fim + 1), 1)).scrollIntoView();
  const tr = estado.tr.insert(fim, estado.schema.nodes.paragraph.create());
  return tr.setSelection(TextSelection.create(tr.doc, fim + 1)).scrollIntoView();
}

/** Backspace: no começo da autoria, volta ao fim da frase; no começo da frase de uma epígrafe vazia, o bloco vira parágrafo. */
export function backspaceNaEpigrafe(estado: EditorState): Transaction | null {
  const dentro = naEpigrafe(estado);
  if (!dentro || dentro.$from.parentOffset !== 0) return null;
  const { $from, epigrafe, inicio, eAutoria } = dentro;
  if (eAutoria) {
    // O fim do último parágrafo da frase: antes da autoria (-1 fecha o parágrafo).
    const fimDaFrase = inicio + epigrafe.nodeSize - 1 - epigrafe.lastChild!.nodeSize - 1;
    return estado.tr.setSelection(TextSelection.create(estado.doc, fimDaFrase)).scrollIntoView();
  }
  if ($from.index($from.depth - 1) !== 0) return null;
  if (epigrafe.textContent !== "") return estado.tr;
  const tr = estado.tr.replaceWith(inicio, inicio + epigrafe.nodeSize, estado.schema.nodes.paragraph.create());
  return tr.setSelection(TextSelection.create(tr.doc, inicio + 1)).scrollIntoView();
}

const TecladoDaEpigrafe = Extension.create({
  name: "tecladoDaEpigrafe",
  // Antes do Enter das listas fáceis, do da citação e do StarterKit.
  priority: 1050,
  addKeyboardShortcuts() {
    const fazer = (que: (e: EditorState) => Transaction | null) => () => {
      const tr = que(this.editor.state);
      if (!tr) return false;
      this.editor.view.dispatch(tr);
      return true;
    };
    return { Enter: fazer(enterNaEpigrafe), Backspace: fazer(backspaceNaEpigrafe) };
  },
});

/** Os nós e o teclado da epígrafe do texto. */
export const nosDaEpigrafe = () => [EpigrafeNoEditor, AutoriaDaEpigrafe, TecladoDaEpigrafe];
