// Pôr uma equação no texto e trocá-la de lugar (R27a-2): em linha própria num parágrafo vazio, na frase no meio de um texto, e de
// uma para a outra pelo "⋯". São mudanças do texto, sem tela.

import type { Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { atributosDaEquacao, NO_DA_EQUACAO, NO_DA_FORMULA } from "../documento/tiptap";
import { formulaVazia, lerFormula } from "../equacoes/ler";
import { equacaoNova } from "../modelos/equacoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { equacaoAberta } from "./equacao-aberta";
import { abrirAFormulaEm, codigoDaFormula, semFormulaAqui } from "./equacoes-no-texto";
import { despacharComoPasso } from "./historico-unico";
import { modeloDoTexto } from "./numeros-das-equacoes";

/** A equação nova no lugar do cursor: a mudança e onde ela ficou. Nulo onde não cabe nenhuma. */
export function equacaoNoCursor(estado: EditorState, modelo: ModeloResolvido | null): { tr: Transaction; pos: number } | null {
  const { selection, schema, doc } = estado;
  const { [NO_DA_FORMULA]: formula, [NO_DA_EQUACAO]: equacao } = schema.nodes;
  if (!formula) return null;
  const nova = (codigo: string, antes?: NoPM | null) => equacao.create({ ...(modelo ? atributosDaEquacao(equacaoNova(modelo, codigo)) : { formula: codigo }), ...(antes?.attrs.deitada ? { deitada: true } : {}) });
  const tr = estado.tr;
  const { $from, $to } = selection;
  const naFrase = selection instanceof TextSelection && $from.sameParent($to) && !semFormulaAqui($from);
  if (naFrase) {
    // O que está selecionado vira a fórmula, se é uma ("x^2" e Alt+=, como no Word).
    const escolhido = selection.empty ? "" : doc.textBetween(selection.from, selection.to, "\n", "\n");
    const codigo = escolhido.trim() && !escolhido.includes("\n") && !lerFormula(escolhido).erro ? escolhido.trim() : "";
    const [de, ate] = codigo ? [selection.from, selection.to] : [selection.to, selection.to];
    const paragrafoInteiro = $from.depth === 1 && $from.parent.type.name === "paragraph" && (!$from.parent.content.size || (!!codigo && de === $from.start() && ate === $from.end()));
    if (paragrafoInteiro && equacao) {
      const pos = $from.before(1);
      tr.replaceWith(pos, $from.after(1), nova(codigo, $from.parent));
      return { tr: tr.setSelection(NodeSelection.create(tr.doc, pos)), pos };
    }
    const marcas = $from.marks();
    tr.replaceWith(de, ate, formula.create({ formula: codigo }, null, marcas.filter((m) => formula.allowsMarkType(m.type) && $from.parent.type.allowsMarkType(m.type))));
    return { tr: tr.setSelection(TextSelection.create(tr.doc, de + 1)), pos: de };
  }
  if (!equacao) return null;
  // Numa peça (a figura, a quebra, o glossário), ela entra depois.
  const no = $to.depth ? $to.node(1) : selection instanceof NodeSelection ? selection.node : null;
  const pos = $to.depth ? $to.after(1) : selection.to;
  tr.insert(pos, nova("", no));
  return { tr: tr.setSelection(NodeSelection.create(tr.doc, pos)), pos };
}

/** Põe a equação e a abre, com o cursor nela. */
export function porEquacao(view: EditorView): boolean {
  if (!view.editable) return false;
  if (equacaoAberta()?.vista.view === view) return equacaoAberta()?.focar(), true;
  const nova = equacaoNoCursor(view.state, modeloDoTexto(view));
  if (!nova) return false;
  const marca = despacharComoPasso(view, nova.tr);
  const no = view.state.doc.nodeAt(nova.pos);
  return !!no && abrirAFormulaEm(view, nova.pos, "fim", formulaVazia(codigoDaFormula(no)) ? marca : null);
}

const semEspacoNoFim = /\s+$/;
const semEspacoNoComeco = /^\s+/;

/** Se a fórmula da frase pode ir para uma linha própria: só num parágrafo do texto corrido. */
export const cabeEmLinhaPropria = (estado: EditorState, pos: number): boolean => {
  const $pos = estado.doc.resolve(pos);
  return !!estado.schema.nodes[NO_DA_EQUACAO] && $pos.depth === 1 && $pos.parent.type.name === "paragraph";
};

/** "Pôr em linha própria": a frase se divide, e a equação fica entre as duas partes. */
export function emLinhaPropria(estado: EditorState, pos: number, modelo: ModeloResolvido | null): { tr: Transaction; pos: number } | null {
  if (!cabeEmLinhaPropria(estado, pos)) return null;
  const { schema, doc } = estado;
  const $pos = doc.resolve(pos);
  const { parent } = $pos;
  const no = doc.nodeAt(pos) as NoPM;
  const formula = codigoDaFormula(no);
  const cortar = (de: number, ate: number) => {
    const pedaco = parent.cut(de, ate);
    const texto = pedaco.textBetween(0, pedaco.content.size, undefined, "\ufffc");
    const a = texto.length - texto.replace(semEspacoNoComeco, "").length;
    const b = texto.length - texto.replace(semEspacoNoFim, "").length;
    // Os espaços da emenda ficariam soltos na ponta dos parágrafos.
    return a >= texto.length ? null : pedaco.cut(de === 0 ? 0 : a, pedaco.content.size - (ate === parent.content.size ? 0 : b));
  };
  const antes = cortar(0, $pos.parentOffset);
  const depois = cortar($pos.parentOffset + no.nodeSize, parent.content.size);
  const equacao = schema.nodes[NO_DA_EQUACAO].create({ ...(modelo ? atributosDaEquacao(equacaoNova(modelo, formula)) : { formula }), ...(parent.attrs.deitada ? { deitada: true } : {}) });
  const blocos = [...(antes ? [antes] : []), equacao, ...(depois ? [depois] : [])];
  const inicio = $pos.before(1);
  const tr = estado.tr.replaceWith(inicio, $pos.after(1), blocos);
  const novaPos = inicio + (antes?.nodeSize ?? 0);
  return { tr: tr.setSelection(NodeSelection.create(tr.doc, novaPos)), pos: novaPos };
}

/** O parágrafo de baixo continua a frase: começa com letra minúscula ou com pontuação. */
export function continuaAFrase(texto: string): boolean {
  const c = [...texto.trimStart()][0] ?? "";
  return /^[,.;:)!?]$/.test(c) || (c !== c.toUpperCase() && c === c.toLowerCase());
}

/** "Pôr na frase": a equação entra no fim do parágrafo de cima, e o de baixo se junta, se continua a frase. */
export function naFrase(estado: EditorState, pos: number): { tr: Transaction; pos: number } | null {
  const { schema, doc } = estado;
  const no = doc.nodeAt(pos);
  if (!no || !schema.nodes[NO_DA_FORMULA]) return null;
  const $pos = doc.resolve(pos);
  const paragrafo = (x: NoPM | null | undefined) => (x?.type.name === "paragraph" && !!x.attrs.deitada === !!no.attrs.deitada ? x : null);
  const acima = paragrafo($pos.nodeBefore);
  const abaixo = paragrafo(doc.resolve(pos + no.nodeSize).nodeAfter);
  const juntarAbaixo = abaixo && abaixo.content.size && (continuaAFrase(abaixo.textContent) || !acima?.content.size);
  const formula = schema.nodes[NO_DA_FORMULA].create({ formula: codigoDaFormula(no) });
  const conteudo: NoPM[] = [];
  let onde = 0;
  if (acima?.content.size) {
    conteudo.push(...acima.content.content);
    if (!/\s$/.test(acima.textBetween(0, acima.content.size, undefined, "\ufffc"))) conteudo.push(schema.text(" "));
    onde = conteudo.reduce((s, x) => s + x.nodeSize, 0);
  }
  conteudo.push(formula);
  if (juntarAbaixo) {
    if (!/^[\s,.;:)!?]/.test(abaixo.textBetween(0, abaixo.content.size, undefined, "\ufffc"))) conteudo.push(schema.text(" "));
    conteudo.push(...abaixo.content.content);
  }
  const base = acima ?? (juntarAbaixo ? abaixo : null);
  const junto = base ? base.type.create(base.attrs, conteudo, base.marks) : schema.nodes.paragraph.create(no.attrs.deitada ? { deitada: true } : null, conteudo);
  const inicio = acima ? pos - acima.nodeSize : pos;
  const tr = estado.tr.replaceWith(inicio, pos + no.nodeSize + (juntarAbaixo ? abaixo.nodeSize : 0), junto);
  const novaPos = inicio + 1 + onde;
  return { tr: tr.setSelection(TextSelection.create(tr.doc, novaPos + 1)), pos: novaPos };
}

/** Troca a equação aberta de lugar e a abre de novo, com o cursor no fim. */
export function trocarDeLugar(view: EditorView, pos: number, paraAFrase: boolean): void {
  const r = paraAFrase ? naFrase(view.state, pos) : emLinhaPropria(view.state, pos, modeloDoTexto(view));
  if (!r) return;
  despacharComoPasso(view, r.tr);
  abrirAFormulaEm(view, r.pos, "fim");
}
