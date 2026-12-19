// As escolhas da página em branco do texto (3n-4b): "mostrar o número" e "não contar na numeração". São dados do bloco
// (e não regras do modelo), como o "Elaborado pelo próprio autor" da figura: na barra de ferramentas, no lugar dos botões
// de inserir (R6c, M-14), com o bloco selecionado.

import { useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { NO_DA_PAGINA_EM_BRANCO } from "../documento/tiptap";
import { Botao } from "../pecas/Botao";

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
  // Botões que ligam e desligam (R6c): o ligado fica com o fundo `marcado` e a letra em `destaque`, como "Ver elementos".
  return (
    <span className="md-contexto" role="group" aria-label="Opções da página em branco">
      <Botao variante="quieto" aria-pressed={estado.mostrarNumero} data-dica="Por padrão, a página conta na numeração e não mostra o número." onMouseDown={(ev) => ev.preventDefault()} onClick={() => mudar({ mostrarNumero: !estado.mostrarNumero })}>
        Com número
      </Botao>
      {/* Em frente e verso, toda folha conta: a escolha só aparece na impressão só de frente (ou se o bloco já a tem ligada, para desligar). */}
      {(soDeFrente || !estado.contar) && (
        <Botao variante="quieto" aria-pressed={!estado.contar} data-dica="A página não entra na contagem: a seguinte ganha o número que seria dela. Só vale na impressão só de frente." onMouseDown={(ev) => ev.preventDefault()} onClick={() => mudar({ contar: !estado.contar })}>
          Não contar
        </Botao>
      )}
    </span>
  );
}
