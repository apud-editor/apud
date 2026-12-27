// A linha vazia que o Tiptap põe depois de um bloco que não é parágrafo (o `TrailingNode` do StarterKit, desligado lá).
// R14a: quando nenhuma das transações que a causaram mudou o texto (é o caso de abrir o trabalho), ela não entra no
// histórico, para o trabalho não abrir com o que desfazer.

import { Plugin } from "@tiptap/pm/state";
import { TrailingNode } from "@tiptap/extensions";
import { comoEsta } from "./pagina-deitada";

export const LinhaDoFim = TrailingNode.extend({
  addProseMirrorPlugins() {
    return (this.parent?.() ?? []).map(
      (original) =>
        new Plugin({
          ...original.spec,
          appendTransaction(transacoes, antes, depois) {
            const tr = original.spec.appendTransaction?.call(this, transacoes, antes, depois);
            // R26a: a linha do fim é em pé, também depois de uma página deitada.
            if (tr) comoEsta(tr);
            if (tr && !transacoes.some((t) => t.docChanged && t.getMeta("addToHistory") !== false)) tr.setMeta("addToHistory", false);
            return tr;
          },
        }),
    );
  },
});
