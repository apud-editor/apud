// As escolhas da página em branco do texto (3n-4b): "mostrar o número" e "não contar na numeração". São dados do bloco
// (e não regras do modelo), como o "Elaborado pelo próprio autor" da figura: a barra de baixo da de ferramentas, com o
// bloco selecionado.

import { useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { NO_DA_PAGINA_EM_BRANCO } from "../documento/tiptap";

export default function BarraDaPaginaEmBranco({ editor, soDeFrente }: { editor: Editor | null; soDeFrente: boolean }) {
  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const s = e?.state.selection;
      if (!s || !(s instanceof NodeSelection) || s.node.type.name !== NO_DA_PAGINA_EM_BRANCO) return null;
      return { pos: s.from, contar: s.node.attrs.contar !== false, mostrarNumero: s.node.attrs.mostrarNumero === true };
    },
  });
  if (!editor || !estado) return null;
  const mudar = (parcial: { contar?: boolean; mostrarNumero?: boolean }) => {
    const no = editor.state.doc.nodeAt(estado.pos);
    if (!no) return;
    editor.view.dispatch(editor.state.tr.setNodeMarkup(estado.pos, undefined, { ...no.attrs, ...parcial }));
  };
  return (
    <div className="ferramentas contexto" role="toolbar" aria-label="Opções da página em branco">
      <strong className="contexto-rotulo">Página em branco</strong>
      <label className="marcar-simples" title="Por padrão, a página conta na numeração e não mostra o número.">
        <input type="checkbox" checked={estado.mostrarNumero} onChange={(ev) => mudar({ mostrarNumero: ev.target.checked })} />
        Mostrar o número
      </label>
      {/* Em frente e verso, toda folha conta: a escolha só aparece na impressão só de frente (ou se o bloco já a tem ligada, para desligar). */}
      {(soDeFrente || !estado.contar) && (
        <label className="marcar-simples" title="A página não entra na contagem: a seguinte ganha o número que seria dela. Só vale na impressão só de frente.">
          <input type="checkbox" checked={!estado.contar} onChange={(ev) => mudar({ contar: !ev.target.checked })} />
          Não contar na numeração
        </label>
      )}
    </div>
  );
}
