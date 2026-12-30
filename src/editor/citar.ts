// A citação dentro do editor: onde o "@" pode abrir a janela, como a citação
// entra, troca e sai do texto, e o que a colagem guarda. Funções puras sobre o
// estado do editor (ProseMirror), para poderem ser testadas sem navegador.

import { NodeSelection, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { Node as NoPM } from "@tiptap/pm/model";
import { blocosDoEditor, NO_DA_CITACAO, NO_DA_NOTA } from "../documento/tiptap";
import { ehCitacao, obrasDaCitacao, type Bloco, type Citacao, type NotaDeRodape } from "../documento/modelo";
import { temAMarcaDaCopia } from "./copia-do-apud";
import { lugarNaLegenda } from "./partes-da-figura";

/** As citações de dentro de uma nota de rodapé (14c), na ordem. */
export const citacoesDaNota = (nota: NotaDeRodape): Citacao[] => nota.trechos.flatMap((t) => (ehCitacao(t) ? [t.citacao] : []));

/**
 * O "@" abre a janela no começo de um parágrafo ou depois de um espaço. Em
 * qualquer outro lugar ("ana@exemplo.org") ele é só um @. Mesma regra da barra "/".
 */
export function podeAbrirAqui(doc: NoPM, pos: number): boolean {
  const $p = doc.resolve(pos);
  if (!$p.parent.isTextblock) return false;
  if ($p.parentOffset === 0) return true;
  const antes = $p.parent.textBetween($p.parentOffset - 1, $p.parentOffset, undefined, "￼");
  return /^\s$/u.test(antes);
}

/** Coloca a citação no lugar do trecho de..ate (um ponto, quando de == ate) e leva o cursor para depois dela. */
export function inserirCitacao(state: EditorState, de: number, ate: number, c: Citacao): Transaction {
  const no = state.schema.nodes[NO_DA_CITACAO].create({ dados: c });
  const [la, fim] = lugarNaLegenda(state.doc, de, ate);
  const tr = state.tr.replaceWith(la, fim, no);
  return tr.setSelection(Selection.near(tr.doc.resolve(la + no.nodeSize), 1)).scrollIntoView();
}

/** Troca os dados da citação que está em pos. Com null, apaga a citação. Devolve null se pos não tem uma citação. */
export function trocarCitacao(state: EditorState, pos: number, c: Citacao | null): Transaction | null {
  const no = state.doc.nodeAt(pos);
  if (no?.type.name !== NO_DA_CITACAO) return null;
  if (c === null) {
    const tr = state.tr.delete(pos, pos + no.nodeSize);
    return tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)), -1)).scrollIntoView();
  }
  return state.tr.setNodeMarkup(pos, undefined, { dados: c }).scrollIntoView();
}

/** Escreve o texto "@" no lugar do trecho (quando a pessoa quer mesmo um @, e não uma citação). */
export function escreverArroba(state: EditorState, de: number, ate: number): Transaction {
  return state.tr.insertText("@", de, ate);
}

/** Se a seleção é uma citação (por exemplo, depois de um clique ou de setas), onde ela está. */
export function citacaoSelecionada(state: EditorState): { pos: number; citacao: Citacao } | null {
  const s = state.selection;
  if (!(s instanceof NodeSelection) || s.node.type.name !== NO_DA_CITACAO || !s.node.attrs.dados) return null;
  return { pos: s.from, citacao: s.node.attrs.dados as Citacao };
}

/**
 * O que foi copiado leva uma peça que só o programa conhece: uma citação, um
 * termo do índice, o bloco do índice (3n-4c-2), uma nota, uma referência cruzada
 * ou um trecho em outro idioma (R17b)? Então o colar é o do próprio editor,
 * também numa linha só (a célula da tabela, o título da figura).
 */
export function colagemComPecas(html: string): boolean {
  if (/\sdata-(citacao|termo-do-indice|indice-remissivo)\s*=/i.test(html)) return true;
  // (Uma página da internet pode ter um "data-nota" dela: aqui vale a etiqueta certa, e só no que um editor copiou.)
  return /\sdata-(apud|pm-slice)\s*=/i.test(html) && /<(sup[^>]*\sdata-nota|span[^>]*\sdata-(referencia-cruzada|idioma|formula)|div[^>]*\sdata-equacao)\s*=/i.test(html);
}

/** O que foi copiado veio do texto do próprio programa? O resto (Word, Docs, páginas da internet) passa pela porta de entrada. */
export function colagemDoApud(html: string): boolean {
  return temAMarcaDaCopia(html) || colagemComPecas(html);
}

/** Uma citação do editor: um nó de citação, ou (14c) a citação `naNota` de dentro de um nó de nota de rodapé. */
export interface CitacaoNoEditor {
  no: NoPM;
  pos: number;
  /** A citação é a de número `naNota` (contando de 0) dentro da nota que está em `no`. */
  naNota?: number;
}

/**
 * As citações do documento, na ordem do texto, com o lugar de cada uma. Citação sem dados (arquivo
 * estragado) fica de fora, como no modelo. As de uma nota de rodapé contam no ponto do número dela
 * (14c), na mesma ordem de citacoesDoTexto.
 */
export function citacoesDoEditor(doc: NoPM): CitacaoNoEditor[] {
  const achadas: CitacaoNoEditor[] = [];
  doc.descendants((no, pos) => {
    if (no.type.name === NO_DA_CITACAO && no.attrs.dados) achadas.push({ no, pos });
    else if (no.type.name === NO_DA_NOTA && no.attrs.dados) {
      citacoesDaNota(no.attrs.dados as NotaDeRodape).forEach((_c, naNota) => achadas.push({ no, pos, naNota }));
    }
    return true;
  });
  return achadas;
}

/**
 * As citações que apontam para uma obra que não está mais no trabalho (R9a, W6): as que o motor escreve como "(referência
 * apagada)". Na ordem do texto, com as das notas no ponto do número delas.
 */
export function citacoesDeObraApagada(doc: NoPM, existem: ReadonlySet<string>): CitacaoNoEditor[] {
  return citacoesDoEditor(doc).filter(({ no, naNota }) => {
    const c = naNota === undefined ? (no.attrs.dados as Citacao) : citacoesDaNota(no.attrs.dados as NotaDeRodape)[naNota];
    return !!c && obrasDaCitacao(c).some((o) => !existem.has(o.referencia));
  });
}

/** Onde a citação da janela vai ficar: um lugar novo (de..ate) ou a citação que já está em pos. */
export type OndeEntraACitacao = { modo: "inserir"; de: number; ate: number } | { modo: "editar"; pos: number };

/** O texto como ficaria com a citação no lugar dela, e a posição dela entre as citações (14e). */
export interface LugarDaPrevia {
  blocos: Bloco[];
  indice: number;
}

/**
 * A prévia da citação precisa dela no lugar certo do texto: a nota da vez
 * depende do que vem antes (a primeira vez de uma obra é a referência
 * completa; depois, a forma das seguintes) e a nota que o Apud guarda como
 * "automática" é a mesma que o motor monta no texto. Só calcula: não despacha.
 * Devolve null se o lugar não é achado (a prévia volta a ser a do fim do texto).
 */
export function lugarDaPrevia(state: EditorState, onde: OndeEntraACitacao, c: Citacao): LugarDaPrevia | null {
  const tr = onde.modo === "editar" ? trocarCitacao(state, onde.pos, c) : inserirCitacao(state, onde.de, onde.ate, c);
  if (!tr) return null;
  const pos = onde.modo === "editar" ? onde.pos : onde.de;
  const indice = citacoesDoEditor(tr.doc).findIndex((x) => x.naNota === undefined && x.pos === pos);
  if (indice < 0) return null;
  return { blocos: blocosDoEditor(tr.doc.toJSON()), indice };
}
