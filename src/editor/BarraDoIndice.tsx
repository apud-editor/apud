// As escolhas do bloco do índice remissivo (3n-4c-2): qual lista ele monta e as remissivas. São dados do bloco (e não
// regras do modelo), como a espécie da figura: a barra de baixo da de ferramentas, com o bloco selecionado.

import { useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { LISTAS_DO_INDICE, type ListaDoIndice, type Remissiva } from "../documento/modelo";
import { NO_DO_INDICE } from "../documento/tiptap";

/** O nome de cada lista na barra. */
export const NOME_DA_LISTA_DO_INDICE: Record<ListaDoIndice, string> = { todos: "Assuntos e nomes", assuntos: "Só assuntos", nomes: "Só nomes" };

export default function BarraDoIndice({ editor, aoAbrirRemissivas }: { editor: Editor | null; aoAbrirRemissivas: (pos: number) => void }) {
  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const s = e?.state.selection;
      if (!s || !(s instanceof NodeSelection) || s.node.type.name !== NO_DO_INDICE) return null;
      const lista = LISTAS_DO_INDICE.find((l) => l === s.node.attrs.lista) ?? "todos";
      const remissivas = Array.isArray(s.node.attrs.remissivas) ? (s.node.attrs.remissivas as Remissiva[]).length : 0;
      return { pos: s.from, lista, remissivas };
    },
  });
  if (!editor || !estado) return null;
  const mudarLista = (lista: ListaDoIndice) => {
    const no = editor.state.doc.nodeAt(estado.pos);
    if (no) editor.view.dispatch(editor.state.tr.setNodeMarkup(estado.pos, undefined, { ...no.attrs, lista }));
  };
  return (
    <div className="ferramentas contexto" role="toolbar" aria-label="Opções do índice remissivo">
      <strong className="contexto-rotulo">Índice remissivo</strong>
      <label className="campo-simples" title="O que o índice lista: os assuntos e os nomes juntos, só os assuntos ou só os nomes (o índice onomástico). Pode haver dois índices no trabalho.">
        Lista
        <select className="seletor" value={estado.lista} onChange={(ev) => mudarLista(ev.target.value as ListaDoIndice)}>
          {LISTAS_DO_INDICE.map((l) => (
            <option key={l} value={l}>
              {NOME_DA_LISTA_DO_INDICE[l]}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="btn" title="“Ver” e “ver também”: de um termo para outro" onMouseDown={(ev) => ev.preventDefault()} onClick={() => aoAbrirRemissivas(estado.pos)}>
        {estado.remissivas ? `Remissivas (${estado.remissivas})…` : "Remissivas…"}
      </button>
    </div>
  );
}
