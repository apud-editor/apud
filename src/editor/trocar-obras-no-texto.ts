// Trocar o código de uma obra no texto aberto (R6j): a juntada que só se aplica ao destravar (o trabalho estava travado
// quando as duas obras foram juntadas na Biblioteca) chega ao texto que está na tela, sem fechar o trabalho. Cada nó que
// guarda o código de uma obra muda: a citação e a nota (o `dados`), o bloco da obra (o `obra` e o `aMao`) e a lista de
// referências (o `aMao` e as `movidas`). A troca não entra no Ctrl+Z: ela acompanha a mudança das obras do trabalho,
// que o Ctrl+Z não desfaz.

import type { EditorState, Transaction } from "@tiptap/pm/state";
import { trocarNaLista, trocarNoValor, type TrocasDeObra } from "../biblioteca/trocar-obras";
import type { ListaDeReferencias } from "../documento/modelo";
import { NO_DA_LISTA_DE_REFERENCIAS, NO_DA_REFERENCIA_DA_OBRA } from "../documento/tiptap";

/** Os atributos do nó com os códigos trocados (os mesmos, se nada mudou). */
function atributosTrocados(tipo: string, attrs: Record<string, unknown>, trocas: TrocasDeObra): Record<string, unknown> {
  if (tipo === NO_DA_LISTA_DE_REFERENCIAS) {
    const lista = trocarNaLista(attrs as Pick<ListaDeReferencias, "aMao" | "movidas">, trocas);
    return lista === attrs ? attrs : { ...attrs, ...lista };
  }
  if (tipo === NO_DA_REFERENCIA_DA_OBRA) {
    const obra = typeof attrs.obra === "string" ? trocas[attrs.obra] : undefined;
    return obra ? { ...attrs, obra } : attrs;
  }
  return trocarNoValor(attrs, trocas);
}

/** A transação que troca os códigos no texto todo; nula se nenhum nó usa as obras que saem. */
export function trocarObrasNoTexto(state: EditorState, trocas: TrocasDeObra): Transaction | null {
  if (!Object.keys(trocas).length) return null;
  const tr = state.tr;
  state.doc.descendants((no, pos) => {
    if (!Object.keys(no.attrs).length) return;
    const novos = atributosTrocados(no.type.name, no.attrs as Record<string, unknown>, trocas);
    if (novos !== no.attrs) tr.setNodeMarkup(pos, undefined, novos, no.marks);
  });
  if (!tr.docChanged) return null;
  return tr.setMeta("addToHistory", false);
}
