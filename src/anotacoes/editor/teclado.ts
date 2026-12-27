// O teclado de uma página de anotações (R15c), e os sinais do começo da linha ("# ", "- ", "[ ] "…).

import { Extension, InputRule } from "@tiptap/core";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection, Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { apagarASelecao, apagarNoFim, blocoDoCursor, blocosDaSelecao, irParaALinhaDeBaixo, moverUmLugar, partirALinha, porOTipo, transformar, voltarNoComeco, PASSO_INTEIRO, type TipoDoBloco } from "./comandos";
import { linhaVazia } from "./conversao";

/** Os sinais, que o menu dos tipos também mostra. */
export const SINAIS: Partial<Record<TipoDoBloco, string>> = { titulo: "#", subtitulo: "##", item: "-", "item-numerado": "1.", tarefa: "[ ]", citacao: ">", divisoria: "---" };
const REGRAS: [RegExp, TipoDoBloco][] = [
  [/^# $/, "titulo"],
  [/^## $/, "subtitulo"],
  [/^[-*] $/, "item"],
  [/^1[.)] $/, "item-numerado"],
  [/^\[ ?\] $/, "tarefa"],
  [/^> $/, "citacao"],
  [/^---$/, "divisoria"],
];

export interface OpcoesDoTeclado {
  /** Leva o cursor ao campo da página da citação (ou à pergunta da obra). Falso se não há o que preencher. */
  irParaAMarca: (codigo: string, soSeFalta: boolean) => boolean;
}

export const Teclado = Extension.create<OpcoesDoTeclado>({
  name: "tecladoDasAnotacoes",
  priority: 200,
  addOptions: () => ({ irParaAMarca: () => false }),

  addInputRules() {
    return REGRAS.map(
      ([find, tipo]) =>
        new InputRule({
          find,
          handler: ({ state, range }) => {
            const b = blocoDoCursor(state);
            if (b?.no.type.name !== "linha" || b.no.attrs.tipo === tipo) return null;
            // A divisória ocupa a linha inteira: só numa linha sem mais nada.
            if (tipo === "divisoria" && !/^--?-?$/.test(b.no.textContent)) return null;
            state.tr.delete(range.from, range.to);
            // O estado que o TipTap dá aqui só acompanha a mudança quando se pede o `tr` de novo.
            void state.tr;
            if (tipo === "divisoria" ? !porOTipo(state, b.pos, tipo) : !transformar(state, b.pos, tipo)) return null;
          },
        }),
    );
  },

  addKeyboardShortcuts() {
    const { irParaAMarca } = this.options;
    const estado = () => this.editor.state;
    /** `true` barra o de sempre sem fazer nada; nulo deixa o de sempre agir. */
    const fazer = (r: Transaction | true | null): boolean => {
      if (r && r !== true) this.editor.view.dispatch(r.scrollIntoView());
      return !!r;
    };
    const quebra = (e: EditorState) => e.tr.replaceSelectionWith(e.schema.nodes.quebra.create(), true).scrollIntoView();
    const mover = (sentido: "cima" | "baixo") => () => {
      const lista = blocosDaSelecao(estado());
      const b = blocoDoCursor(estado());
      if (!b) return false;
      fazer(moverUmLugar(estado(), lista[0]?.indice ?? b.indice, lista.at(-1)?.indice ?? b.indice, sentido));
      return true;
    };
    const enter = (): boolean => {
      const e = estado();
      const { selection } = e;
      if (selection instanceof NodeSelection) return fazer(irParaALinhaDeBaixo(e, selection.from));
      if (!selection.empty) {
        const sem = apagarASelecao(e);
        if (sem) return fazer(sem);
        this.editor.view.dispatch(e.tr.deleteSelection());
        return enter();
      }
      const b = blocoDoCursor(e);
      if (!b) return false;
      if (b.no.type.name === "linha") return fazer(partirALinha(e));
      const { $from } = selection;
      if (!b.no.textContent.trim()) return fazer(comCursor(e.tr.replaceWith(b.pos, b.pos + b.no.nodeSize, linhaVazia(e.schema, b.no.attrs.codigo as string)), b.pos + 1));
      if ($from.parentOffset < $from.parent.content.size) return fazer(quebra(e));
      if ($from.parent.type.name === "trecho" && irParaAMarca(b.no.attrs.codigo as string, true)) return true;
      return fazer(irParaALinhaDeBaixo(e, b.pos));
    };
    const marca = (nome: string) => () => this.editor.commands.toggleMark(nome);
    return {
      Enter: enter,
      "Shift-Enter": () => fazer(apagarASelecao(estado()) ?? quebra(estado())),
      Backspace: () => this.editor.commands.undoInputRule() || fazer(apagarASelecao(estado()) ?? voltarNoComeco(estado())),
      Delete: () => fazer(apagarASelecao(estado()) ?? apagarNoFim(estado())),
      Tab: () => {
        const b = blocoDoCursor(estado());
        return b?.no.type.name === "citacao" && estado().selection.$from.parent.type.name === "trecho" && irParaAMarca(b.no.attrs.codigo as string, false);
      },
      "Alt-ArrowUp": mover("cima"),
      "Alt-ArrowDown": mover("baixo"),
      "Mod-b": marca("negrito"),
      "Mod-n": marca("negrito"),
      "Mod-i": marca("italico"),
      "Mod-u": marca("sublinhado"),
      "Mod-B": marca("negrito"),
      "Mod-N": marca("negrito"),
      "Mod-Shift-N": () => true,
      "Mod-I": marca("italico"),
      "Mod-U": marca("sublinhado"),
    };
  },

  // Uma citação nova e o que se escreve nela são dois passos do Ctrl+Z: o primeiro tira o texto, e só o segundo, a citação.
  onTransaction({ transaction }) {
    if (transaction.getMeta(PASSO_INTEIRO) && transaction.docChanged) this.editor.view.dispatch(closeHistory(this.editor.state.tr));
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("escreverPorCima"),
        props: {
          // Escrever com vários blocos selecionados: saem os inteiros, e os das pontas ficam com o código deles.
          handleTextInput(view, _de, _ate, texto) {
            const tr = apagarASelecao(view.state);
            if (!tr) return false;
            view.dispatch(tr.insertText(texto).scrollIntoView());
            return true;
          },
          handleDOMEvents: {
            compositionstart(view) {
              const tr = apagarASelecao(view.state);
              if (tr) view.dispatch(tr);
              return false;
            },
          },
        },
      }),
    ];
  },
});

const comCursor = (tr: Transaction, pos: number) => tr.setSelection(TextSelection.create(tr.doc, pos));
