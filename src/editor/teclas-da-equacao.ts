// As teclas das fórmulas no texto (R27a-2): Alt+= põe uma, as setas entram nela pela ponta, e, com ela escolhida, Enter a abre e o
// que se digita vai para dentro (sem isto, a letra apagaria a equação). Vale no texto, na nota e no resumo.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, Plugin, TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { NO_DA_EQUACAO, NO_DA_FORMULA } from "../documento/tiptap";
import { ehAtalhoDaEquacao } from "../telas/atalhos";
import { equacaoAberta } from "./equacao-aberta";
import { abrirAFormulaEm } from "./equacoes-no-texto";
import { porEquacao } from "./por-equacao";

const ehFormula = (no: NoPM | null | undefined) => no?.type.name === NO_DA_FORMULA || no?.type.name === NO_DA_EQUACAO;
const aEscolhida = (view: EditorView): number | null => {
  const { selection } = view.state;
  return selection instanceof NodeSelection && ehFormula(selection.node) ? selection.from : null;
};

/** A fórmula em que a seta entra: a que está ao lado do cursor, ou a equação do bloco vizinho. */
function vizinha(view: EditorView, para: "esquerda" | "direita"): number | null {
  const { selection, doc } = view.state;
  if (!(selection instanceof TextSelection) || !selection.empty) return null;
  const { $from } = selection;
  const direita = para === "direita";
  const ao = direita ? $from.nodeAfter : $from.nodeBefore;
  if (ao) return ehFormula(ao) ? (direita ? $from.pos : $from.pos - ao.nodeSize) : null;
  if ($from.depth !== 1 || !(direita ? $from.parentOffset === $from.parent.content.size : $from.parentOffset === 0)) return null;
  const pos = direita ? $from.after() : $from.before();
  const $pos = doc.resolve(pos);
  const bloco = direita ? $pos.nodeAfter : $pos.nodeBefore;
  return bloco?.type.name === NO_DA_EQUACAO ? (direita ? pos : pos - bloco.nodeSize) : null;
}

export const TeclasDaEquacao = Extension.create({
  name: "teclasDaEquacao",
  priority: 1100,
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handleKeyDown(view, ev) {
            if (!view.editable || equacaoAberta()?.vista.view === view) return false;
            if (ehAtalhoDaEquacao(ev)) {
              ev.preventDefault();
              return porEquacao(view);
            }
            if (ev.shiftKey || ev.ctrlKey || ev.altKey || ev.metaKey || ev.isComposing) return false;
            if (ev.key === "Enter") {
              const pos = aEscolhida(view);
              return pos !== null && abrirAFormulaEm(view, pos, "fim");
            }
            if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return false;
            const pos = vizinha(view, ev.key === "ArrowRight" ? "direita" : "esquerda");
            return pos !== null && abrirAFormulaEm(view, pos, ev.key === "ArrowRight" ? "comeco" : "fim");
          },
          handleTextInput(view, _de, _ate, texto) {
            const pos = aEscolhida(view);
            if (pos === null || !abrirAFormulaEm(view, pos, "fim")) return false;
            equacaoAberta()?.digitar(texto);
            return true;
          },
        },
      }),
    ];
  },
});
