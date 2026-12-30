// A fórmula na frase e a equação em linha própria no editor (R27a-1): por enquanto, só os nós, para as duas irem e voltarem do
// arquivo, da cópia e do desfazer sem se perder. O editor de equações, com a fórmula desenhada, é da R27a-2: até lá, a tela
// mostra a fórmula em texto legível ("E = mc²").
//
// - Copiado para outro programa, vai o código, como a pessoa o escreveu. O HTML da cópia leva o código também dentro da etiqueta:
//   onde o nó não existe (a dedicatória, por exemplo), ele entra como texto, e nada some.
// - Numa nota e no resumo não cabe uma equação em linha própria: a colada ali vira a fórmula na frase.

import { Node } from "@tiptap/core";
import { Fragment, Slice, type Node as NoPM, type ResolvedPos } from "@tiptap/pm/model";
import type { Equacao, NumeracaoDaEquacao } from "../documento/modelo";
import { NUMERACOES_DA_EQUACAO } from "../documento/modelo";
import { linhasDaEquacaoDoNo, NO_DA_EPIGRAFE, NO_DA_EQUACAO, NO_DA_FORMULA } from "../documento/tiptap";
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

/** Se o lugar do cursor não aceita fórmula: o termo do glossário e a epígrafe, que são só texto. */
export function semFormulaAqui($de: ResolvedPos): boolean {
  if (!$de.parent.type.contentMatch.matchType($de.doc.type.schema.nodes[NO_DA_FORMULA])) return true;
  for (let d = $de.depth; d > 0; d--) if ($de.node(d).type.name === NO_DA_EPIGRAFE) return true;
  return false;
}

/** O que se cola onde fórmula não cabe: cada uma vira o código dela, em texto, em vez de sumir calada. */
export function comFormulasEmTexto(slice: Slice): Slice {
  const { nodes, text } = slice.content.firstChild?.type.schema ?? {};
  if (!nodes || !text) return slice;
  let mudou = false;
  const trocar = (pedaco: Fragment): Fragment => {
    const nos: NoPM[] = [];
    pedaco.forEach((no) => {
      const codigo = no.type.name === NO_DA_FORMULA || no.type.name === NO_DA_EQUACAO ? codigoDaFormula(no) : null;
      if (codigo === null) return void nos.push(no.isLeaf ? no : no.copy(trocar(no.content)));
      mudou = true;
      const texto = codigo.trim() ? slice.content.firstChild!.type.schema.text(codigo.replace(/\s+/g, " ")) : null;
      if (no.isBlock) nos.push(nodes.paragraph.create(null, texto));
      else if (texto) nos.push(texto);
    });
    return Fragment.from(nos);
  };
  const content = trocar(slice.content);
  return mudou ? new Slice(content, slice.openStart, slice.openEnd) : slice;
}

/** Onde só cabe uma linha (a célula, a legenda), a equação em linha própria que se cola vira a fórmula na frase. */
export function comEquacoesNaFrase(slice: Slice): Slice {
  if (!slice.content.content.some((no) => no.type.name === NO_DA_EQUACAO)) return slice;
  const { nodes } = slice.content.firstChild!.type.schema;
  return new Slice(Fragment.from(slice.content.content.map((no) => (no.type.name === NO_DA_EQUACAO ? nodes.paragraph.create(null, codigoDaFormula(no).trim() ? nodes[NO_DA_FORMULA].create({ formula: codigoDaFormula(no) }) : null) : no))), slice.openStart, slice.openEnd);
}
