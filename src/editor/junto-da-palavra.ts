// O número da citação e o da nota de rodapé ficam na linha da palavra de antes (R18a), como no PDF.
//
// O espaço que a pessoa deixou antes do número (a citação entra depois de um espaço) é um lugar em que o navegador pode
// quebrar a linha, e quem decide isso é a caixa do próprio espaço. Aqui ele ganha uma marca, só de desenho, e o CSS não
// deixa quebrar nela quando o que vem depois é um número (texto-do-editor.css). A citação de autor e data continua
// podendo descer sozinha.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { NO_DA_CITACAO, NO_DA_NOTA } from "../documento/tiptap";

export const CLASSE_DO_ESPACO = "espaco-antes-da-chamada";

/** Os espaços logo antes de uma citação ou de uma nota. */
export function espacosAntesDasChamadas(doc: NoPM): { de: number; ate: number }[] {
  const saida: { de: number; ate: number }[] = [];
  doc.descendants((no, pos, pai, indice) => {
    if ((no.type.name !== NO_DA_CITACAO && no.type.name !== NO_DA_NOTA) || !pai || !indice) return;
    const antes = pai.child(indice - 1);
    const espacos = antes.isText ? (/\s+$/.exec(antes.text!)?.[0].length ?? 0) : 0;
    if (espacos) saida.push({ de: pos - espacos, ate: pos });
  });
  return saida;
}

const desenhar = (doc: NoPM) => DecorationSet.create(doc, espacosAntesDasChamadas(doc).map(({ de, ate }) => Decoration.inline(de, ate, { class: CLASSE_DO_ESPACO })));

export const JuntoDaPalavra = Extension.create({
  name: "juntoDaPalavra",
  addProseMirrorPlugins() {
    const chave = new PluginKey<DecorationSet>("juntoDaPalavra");
    return [
      new Plugin<DecorationSet>({
        key: chave,
        state: { init: (_c, estado) => desenhar(estado.doc), apply: (tr, atual) => (tr.docChanged ? desenhar(tr.doc) : atual) },
        props: { decorations: (estado) => chave.getState(estado) },
      }),
    ];
  },
});
