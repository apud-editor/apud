// O sublinhado (R15a) fica só nas letras que a pessoa escreveu. Sublinhar uma frase com uma citação, uma nota ou uma
// referência cruzada no meio não sublinha essas peças: quem as escreve é a norma, e o traço também não sai nelas no PDF
// nem no Word. O traço de fora passa por cima do que está dentro dele, e nenhum estilo o tira; por isso a marca sai da peça.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";

/** Tira a marca das peças do trecho que mudou; null quando não há o que tirar. */
export function tirarDasPecas(antes: EditorState, depois: EditorState): Transaction | null {
  const marca = depois.schema.marks.underline;
  const de = antes.doc.content.findDiffStart(depois.doc.content);
  const fim = de === null ? null : antes.doc.content.findDiffEnd(depois.doc.content);
  if (!marca || de === null || !fim) return null;
  const tr = depois.tr;
  depois.doc.nodesBetween(Math.min(de, fim.b), Math.max(de, fim.b), (no, pos) => {
    if (no.isInline && !no.isText && marca.isInSet(no.marks)) tr.removeNodeMark(pos, marca);
  });
  if (!tr.docChanged) return null;
  // Quem escreve sublinhado e põe uma citação continua sublinhado depois dela.
  const { empty, $from } = depois.selection;
  const doCursor = depois.storedMarks ?? (empty ? $from.marks() : null);
  return doCursor && marca.isInSet(doCursor) ? tr.setStoredMarks(doCursor) : tr;
}

export const SublinhadoSoNasLetras = Extension.create({
  name: "sublinhadoSoNasLetras",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("sublinhadoSoNasLetras"),
        appendTransaction: (transacoes, antes, depois) => (transacoes.some((t) => t.docChanged) ? tirarDasPecas(antes, depois) : null),
      }),
    ];
  },
});
