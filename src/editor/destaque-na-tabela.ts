// O contorno na tabela do que cada parte da janelinha "Propriedades da tabela" muda (revisão das fotos da R6c): com o mouse
// (ou o foco do teclado) numa parte ("Tabela toda", "Esta coluna", "Esta linha", "Células selecionadas"), as células que ela
// muda ganham o fundo de item marcado. Fica fora do documento: é só uma decoração, que some quando a janelinha fecha.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

const chave = new PluginKey<readonly number[]>("destaqueNaTabela");

/** As células em destaque agora (onde cada uma começa), para o teste. */
export function celulasEmDestaque(view: EditorView): readonly number[] {
  return chave.getState(view.state) ?? [];
}

/** Põe o destaque nestas células (onde cada uma começa), ou tira, com uma lista vazia. Não entra no Ctrl+Z. */
export function destacarNaTabela(view: EditorView, celulas: readonly number[]): void {
  const agora = chave.getState(view.state) ?? [];
  if (agora.length === celulas.length && agora.every((p, k) => p === celulas[k])) return;
  view.dispatch(view.state.tr.setMeta(chave, celulas).setMeta("addToHistory", false));
}

export const DestaqueNaTabela = Extension.create({
  name: "destaqueNaTabela",
  addProseMirrorPlugins() {
    return [
      new Plugin<readonly number[]>({
        key: chave,
        state: {
          init: () => [],
          // Qualquer outra mudança no texto tira o destaque (as posições poderiam ter andado).
          apply: (tr, valor) => {
            const novo = tr.getMeta(chave) as readonly number[] | undefined;
            if (novo) return novo;
            return tr.docChanged ? [] : valor;
          },
        },
        props: {
          decorations(state) {
            const celulas = chave.getState(state) ?? [];
            if (!celulas.length) return null;
            const marcas = celulas.flatMap((p) => {
              const no = state.doc.nodeAt(p);
              return no ? [Decoration.node(p, p + no.nodeSize, { class: "celula-em-destaque" })] : [];
            });
            return DecorationSet.create(state.doc, marcas);
          },
        },
      }),
    ];
  },
});
