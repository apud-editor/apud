// A marca da equação que não cabe na linha da página (R27o-6, item 49): uma frase pequena embaixo dela, desde que se escreve. Quem
// diz quais são é a tela do trabalho (telas/marcar-as-largas.ts), que pergunta ao motor do PDF; aqui fica só a marca, que
// acompanha a equação quando o texto muda e espera a resposta seguinte.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { NO_DA_EQUACAO } from "../documento/tiptap";

const CHAVE = new PluginKey<DecorationSet>("equacoesLargas");
const ESPECIE = "equacaoLarga";

/** As marcas dizem que esta equação não cabe na linha? */
export const ehLarga = (marcas: readonly Decoration[]): boolean => marcas.some((m) => (m.spec as Record<string, unknown>)[ESPECIE] === true);

/** Marca as equações que estão nestes lugares do texto, e desmarca as outras. */
export function marcarAsLargas(view: EditorView, lugares: readonly number[]): void {
  const quais = new Set(lugares);
  const { doc } = view.state;
  const marcas: Decoration[] = [];
  doc.forEach((no, pos, i) => {
    if (quais.has(i) && no.type.name === NO_DA_EQUACAO) marcas.push(Decoration.node(pos, pos + no.nodeSize, {}, { [ESPECIE]: true }));
  });
  const antes = CHAVE.getState(view.state)?.find() ?? [];
  if (antes.length === marcas.length && antes.every((a, i) => a.from === marcas[i].from)) return;
  view.dispatch(view.state.tr.setMeta(CHAVE, DecorationSet.create(doc, marcas)).setMeta("addToHistory", false));
}

export const EquacoesLargas = Extension.create({
  name: "equacoesLargas",
  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: CHAVE,
        state: {
          init: () => DecorationSet.empty,
          apply: (tr, antes) => (tr.getMeta(CHAVE) as DecorationSet | undefined) ?? antes.map(tr.mapping, tr.doc),
        },
        props: { decorations: (estado) => CHAVE.getState(estado) },
      }),
    ];
  },
});
