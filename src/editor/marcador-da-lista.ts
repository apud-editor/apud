// O marcador de verdade de uma lista, na tela (R27c): "(i)", "a)", "1.". As listas do texto mostram o "1." e o "•" do navegador, seja
// qual for o do modelo. Duas mostram o que sai na página: a de um enunciado, porque uma referência diz "item (iii) do teorema 2.1", e a
// que tem um marcador só dela, porque a pessoa acabou de o escolher no ⚙.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Excecoes } from "../documento/modelo";
import { formaDaLista, type FormaDaLista } from "../forma/listas";
import { temAMarca } from "./enunciado";
import type { TitulosDoTrabalho } from "./titulos";

const LISTAS = new Set(["bulletList", "orderedList"]);
const mostra = (no: NoPM) =>
  LISTAS.has(no.type.name) && (temAMarca(no) || Object.keys((no.attrs.excecoes as Excecoes | null) ?? {}).some((k) => k.startsWith("marcador")));

function marcar(no: NoPM, pos: number, forma: FormaDaLista, sequencia: boolean, nivel: number, marcas: Decoration[]) {
  let ordem = 0;
  no.forEach((item, desloc) => {
    const de = pos + 1 + desloc;
    marcas.push(Decoration.node(de, de + item.nodeSize, { "data-marcador": `${forma.marcador(sequencia, nivel, ordem)} ` }));
    // O item vazio não sai na página: o de baixo fica com o número dele.
    if (item.textContent.trim() || item.firstChild?.childCount) ordem++;
    item.forEach((filho, d) => LISTAS.has(filho.type.name) && marcar(filho, de + 1 + d, forma, sequencia, nivel + 1, marcas));
  });
}

function desenhar(doc: NoPM, titulos: TitulosDoTrabalho): DecorationSet {
  const { modelo } = titulos;
  const marcas: Decoration[] = [];
  if (modelo)
    doc.forEach((no, pos) => {
      // Os subitens seguem o tipo da lista de fora, como no PDF.
      if (mostra(no)) marcar(no, pos, formaDaLista(modelo, (no.attrs.excecoes as Excecoes | null) ?? undefined), no.type.name === "orderedList", 0, marcas);
    });
  return marcas.length ? DecorationSet.create(doc, marcas) : DecorationSet.empty;
}

const CHAVE = new PluginKey<DecorationSet>("marcadorDaLista");

export const marcadorDaListaNoTexto = (titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "marcadorDaLista",
    addProseMirrorPlugins() {
      const asListas = (doc: NoPM) => doc.content.content.filter(mostra);
      return [
        new Plugin<DecorationSet>({
          key: CHAVE,
          state: {
            init: (_, estado) => desenhar(estado.doc, titulos),
            apply(tr, antes, velho) {
              if (tr.getMeta(CHAVE)) return desenhar(tr.doc, titulos);
              if (!tr.docChanged) return antes;
              const [a, b] = [asListas(velho.doc), asListas(tr.doc)];
              return a.length === b.length && a.every((no, i) => no === b[i]) ? antes.map(tr.mapping, tr.doc) : desenhar(tr.doc, titulos);
            },
          },
          props: { decorations: (estado) => CHAVE.getState(estado) },
          view(v) {
            const parar = titulos.ouvir(() => !v.isDestroyed && v.dispatch(v.state.tr.setMeta(CHAVE, true).setMeta("addToHistory", false)));
            return { destroy: parar };
          },
        }),
      ];
    },
  });
