// Todo bloco tem um código, e nunca há dois iguais (R15c). É por ele que a loja sabe qual anotação é qual: um bloco novo com o
// código de outro impede a página de ser gravada, e um código que muda de bloco esvazia a anotação nos trabalhos em que ela
// aparece. Os comandos deste editor já dão os códigos certos; isto cobre o que vier de fora deles.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { novoCodigo } from "../modelo";
import { linhaVazia } from "./conversao";

/** Onde cada bloco de cima começa. */
export function blocosDeCima(doc: NoPM): { no: NoPM; pos: number }[] {
  const lista: { no: NoPM; pos: number }[] = [];
  doc.forEach((no, pos) => void lista.push({ no, pos }));
  return lista;
}

/**
 * Dá um código a quem não tem e a quem repete o de outro. De dois com o mesmo código, fica com ele o que não mudou; senão, o que
 * tem texto; senão, o primeiro.
 */
export function acertarOsCodigos(antes: NoPM, tr: Transaction): Transaction {
  const conhecidos = new Set<NoPM>();
  antes.forEach((no) => void conhecidos.add(no));
  const donos = new Map<string, { no: NoPM; pos: number }>();
  const semCodigo: number[] = [];
  const nota = (no: NoPM) => (conhecidos.has(no) ? 2 : no.content.size > 0 ? 1 : 0);
  for (const b of blocosDeCima(tr.doc)) {
    const codigo = b.no.attrs.codigo as string | null;
    const dono = codigo ? donos.get(codigo) : undefined;
    if (!codigo) semCodigo.push(b.pos);
    else if (!dono) donos.set(codigo, b);
    else if (nota(b.no) > nota(dono.no)) {
      semCodigo.push(dono.pos);
      donos.set(codigo, b);
    } else semCodigo.push(b.pos);
  }
  for (const pos of semCodigo) tr.setNodeAttribute(pos, "codigo", novoCodigo("a"));
  return tr;
}

/** Depois do último bloco há sempre uma linha de texto: sem ela, não haveria onde escrever depois de uma citação. */
function comLinhaNoFim(tr: Transaction): Transaction {
  const ultimo = tr.doc.lastChild;
  if (ultimo?.type.name === "linha" && ultimo.attrs.tipo === "texto" && !ultimo.attrs.anotacao) return tr;
  return tr.insert(tr.doc.content.size, linhaVazia(tr.doc.type.schema, novoCodigo("a")));
}

/** Um comentário vazio, sem o cursor nele, sai: volta o "Comentar". */
function semComentariosVazios(tr: Transaction): Transaction {
  const { from, to } = tr.selection;
  for (const { no, pos } of blocosDeCima(tr.doc).reverse()) {
    if (no.type.name !== "citacao" || no.childCount < 2 || no.child(1).content.size) continue;
    const inicio = pos + 1 + no.child(0).nodeSize;
    if (to <= inicio || from >= inicio + 2) tr.delete(inicio, inicio + 2);
  }
  return tr;
}

export const CodigosDosBlocos = Extension.create({
  name: "codigosDosBlocos",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("codigosDosBlocos"),
        appendTransaction(transacoes, antes: EditorState, depois: EditorState) {
          const mudou = transacoes.some((t) => t.docChanged);
          if (!mudou && !transacoes.some((t) => t.selectionSet)) return null;
          const tr = depois.tr;
          semComentariosVazios(tr);
          if (mudou) acertarOsCodigos(antes.doc, comLinhaNoFim(tr));
          return tr.docChanged ? tr : null;
        },
      }),
    ];
  },
});
