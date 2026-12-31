// O marcador de verdade de uma lista, na tela (R27c; em todas desde a R27f): "a)", "1.", "•", "(i)", como sai na página, com o do modelo ou
// o que a pessoa escolheu só para ela no ⚙. Antes, a tela mostrava o "1." e o "•" do navegador, e o PDF da ABNT saía com "a)" e "—".

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Excecoes } from "../documento/modelo";
import { formaDaLista, type FormaDaLista } from "../forma/listas";
import type { TitulosDoTrabalho } from "./titulos";

const LISTAS = new Set(["bulletList", "orderedList"]);
const eLista = (no: NoPM) => LISTAS.has(no.type.name);

function marcar(no: NoPM, pos: number, forma: FormaDaLista, sequencia: boolean, nivel: number, marcas: Decoration[]) {
  let ordem = 0;
  no.forEach((item, desloc) => {
    const de = pos + 1 + desloc;
    marcas.push(Decoration.node(de, de + item.nodeSize, { "data-marcador": `${forma.marcador(sequencia, nivel, ordem)} ` }));
    // O item vazio não sai na página: o de baixo fica com o número dele.
    if (item.textContent.trim() || item.firstChild?.childCount) ordem++;
    item.forEach((filho, d) => eLista(filho) && marcar(filho, de + 1 + d, forma, sequencia, nivel + 1, marcas));
  });
}

function desenhar(doc: NoPM, titulos: TitulosDoTrabalho): DecorationSet {
  const { modelo } = titulos;
  const marcas: Decoration[] = [];
  if (modelo)
    doc.forEach((no, pos) => {
      // Os subitens seguem o tipo da lista de fora, como no PDF.
      if (eLista(no)) marcar(no, pos, formaDaLista(modelo, (no.attrs.excecoes as Excecoes | null) ?? undefined), no.type.name === "orderedList", 0, marcas);
    });
  return marcas.length ? DecorationSet.create(doc, marcas) : DecorationSet.empty;
}

const CHAVE = new PluginKey<DecorationSet>("marcadorDaLista");

export const marcadorDaListaNoTexto = (titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "marcadorDaLista",
    addProseMirrorPlugins() {
      const asListas = (doc: NoPM) => doc.content.content.filter(eLista);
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
