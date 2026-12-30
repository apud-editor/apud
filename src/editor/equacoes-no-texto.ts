// A fórmula na frase e a equação em linha própria no editor (R27a-1): por enquanto, só os nós, para as duas irem e voltarem do
// arquivo, da cópia e do desfazer sem se perder. O editor de equações, com a fórmula desenhada, é da R27a-2: até lá, a tela
// mostra a fórmula em texto legível ("E = mc²").
//
// - Copiado para outro programa, vai o código, como a pessoa o escreveu. O HTML da cópia leva o código também dentro da etiqueta:
//   onde o nó não existe (a dedicatória, por exemplo), ele entra como texto, e nada some.
// - Numa nota e no resumo não cabe uma equação em linha própria: a colada ali vira a fórmula na frase.

import { Node } from "@tiptap/core";
import { Fragment, Slice, type Node as NoPM } from "@tiptap/pm/model";
import type { Equacao, NumeracaoDaEquacao } from "../documento/modelo";
import { NUMERACOES_DA_EQUACAO } from "../documento/modelo";
import { linhasDaEquacaoDoNo, NO_DA_EQUACAO, NO_DA_FORMULA } from "../documento/tiptap";
import { formulaComoPalavra, formulaEmTexto } from "../equacoes/texto";
import { atributoNaCopia, idNaCopia } from "./copia-do-apud";

/** O código da fórmula de um nó, da frase ou em linha própria. */
export const codigoDaFormula = (no: { attrs: Record<string, unknown> }): string => (typeof no.attrs.formula === "string" ? no.attrs.formula : "");

/** O texto de um pedaço do editor, com cada fórmula na frase como uma palavra (para contar palavras). */
export const textoComAsFormulas = (no: NoPM): string => no.textBetween(0, no.content.size, undefined, (f) => (f.type.name === NO_DA_FORMULA ? formulaComoPalavra(codigoDaFormula(f)) : ""));

const atributoDaFormula = (etiqueta: string) => ({
  default: "",
  parseHTML: (el: HTMLElement) => el.getAttribute(etiqueta) ?? "",
  renderHTML: (a: Record<string, unknown>) => ({ [etiqueta]: String(a.formula ?? "") }),
});

const NA_FRASE = "data-formula";
const EM_LINHA_PROPRIA = "data-equacao";

/** O que um nó mostra na tela: a fórmula em texto. Um código sem nada legível mostra ele mesmo. */
const naTela = (no: NoPM) => formulaEmTexto(codigoDaFormula(no)) || codigoDaFormula(no);

const vista = (etiqueta: "span" | "div", classe: string) => () => ({ node }: { node: NoPM }) => {
  let atual = node;
  const dom = document.createElement(etiqueta);
  dom.className = classe;
  dom.contentEditable = "false";
  const desenhar = () => void (dom.textContent = naTela(atual));
  desenhar();
  return {
    dom,
    update(novo: NoPM) {
      if (novo.type !== atual.type) return false;
      atual = novo;
      desenhar();
      return true;
    },
    ignoreMutation: () => true,
  };
};

/** A fórmula na frase. `soNaFrase`: num campo sem a equação em linha própria, a colada entra como fórmula na frase. */
export const formulaNoEditor = ({ soNaFrase = false } = {}) =>
  Node.create({
    name: NO_DA_FORMULA,
    group: "inline",
    inline: true,
    atom: true,
    selectable: true,
    addAttributes() {
      return { formula: atributoDaFormula(NA_FRASE) };
    },
    parseHTML() {
      const comCodigo = (etiqueta: string) => (el: HTMLElement) => (el.getAttribute(etiqueta)?.trim() ? { formula: el.getAttribute(etiqueta) } : false);
      return [{ tag: `span[${NA_FRASE}]`, getAttrs: comCodigo(NA_FRASE) }, ...(soNaFrase ? [{ tag: `div[${EM_LINHA_PROPRIA}]`, getAttrs: comCodigo(EM_LINHA_PROPRIA) }] : [])];
    },
    renderHTML({ node, HTMLAttributes }) {
      return ["span", { ...HTMLAttributes, class: "formula" }, codigoDaFormula(node)];
    },
    renderText: ({ node }) => codigoDaFormula(node),
    addNodeView: vista("span", "formula"),
  });

/** A equação em linha própria. */
export const EquacaoNoEditor = Node.create({
  name: NO_DA_EQUACAO,
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      id: idNaCopia,
      formula: atributoDaFormula(EM_LINHA_PROPRIA),
      numeracao: atributoNaCopia<NumeracaoDaEquacao | null>("numeracao", null, (v) => NUMERACOES_DA_EQUACAO.find((n) => n === v)),
      linhas: atributoNaCopia<Equacao["linhas"] | null>("linhas", null, (v) => {
        const linhas = linhasDaEquacaoDoNo(v);
        return linhas.length ? linhas : undefined;
      }),
    };
  },
  parseHTML() {
    return [{ tag: `div[${EM_LINHA_PROPRIA}]` }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return ["div", { ...HTMLAttributes, class: "equacao" }, codigoDaFormula(node)];
  },
  renderText: ({ node }) => codigoDaFormula(node),
  addNodeView: vista("div", "equacao"),
});

/** Onde só cabe uma linha (a célula, a legenda), a equação em linha própria que se cola vira a fórmula na frase. */
export function comEquacoesNaFrase(slice: Slice): Slice {
  if (!slice.content.content.some((no) => no.type.name === NO_DA_EQUACAO)) return slice;
  const { nodes } = slice.content.firstChild!.type.schema;
  return new Slice(Fragment.from(slice.content.content.map((no) => (no.type.name === NO_DA_EQUACAO ? nodes.paragraph.create(null, codigoDaFormula(no).trim() ? nodes[NO_DA_FORMULA].create({ formula: codigoDaFormula(no) }) : null) : no))), slice.openStart, slice.openEnd);
}
