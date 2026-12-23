// O localizador na hora de escrever (parte 3i, decisão 24): com o cursor logo
// depois de uma citação, o que a pessoa digita depois da vírgula entra sozinho
// na citação.
//
//   Silva (2019)|            →  ", 15" + espaço  →  Silva (2019, p. 15) |
//   (Silva, 2019)|           →  ", 3:20" + ponto →  (Silva, 2019, 3:20).
//   (Silva, 2019)|           →  ", art. 5" + espaço → (Silva, 2019, art. 5) |
//
// Quando depois da vírgula não vem número nem localizador ("(Silva, 2019), que
// afirma…"), é só pontuação e nada muda.
//
// Quando junta: no momento em que a pessoa fecha o localizador, com um espaço
// ou uma pontuação (o localizador de duas partes, como "art. 5", só se sabe
// completo depois do número). A juntada é UMA mudança à parte: o Ctrl+Z
// devolve a vírgula e o texto exatamente como foram escritos (com o espaço ou
// a pontuação que fechou o localizador) e a citação como estava.
//
// Funções sobre o estado do editor (ProseMirror), testadas sem navegador.

import { closeHistory } from "@tiptap/pm/history";
import type { Node as NoPM } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { NO_DA_CITACAO } from "../documento/tiptap";
import type { Citacao, Localizador } from "../documento/modelo";
import { comLocalizadorDigitado, localizadorDepoisDaVirgula, podeVirarLocalizador } from "../citacoes/leve";

/** O que fecha o localizador. O ":" não está aqui de propósito: ele é do tempo (3:20). */
export const FECHAM_O_LOCALIZADOR = [" ", ".", ",", ";", ")", "?", "!"];

/** Uma juntada que cabe agora: a citação, o trecho ", 15" a tirar e a citação como ficará. */
export interface Juncao {
  /** Onde a citação está. */
  pos: number;
  /** O trecho escrito: da vírgula até o cursor. */
  de: number;
  ate: number;
  localizador: Localizador;
  citacao: Citacao;
}

/**
 * Se o que está entre a citação e o cursor é uma vírgula e um localizador, e a
 * citação aceita o localizador, devolve a juntada. Senão, null.
 */
export function juncaoNoCursor(doc: NoPM, cursor: number): Juncao | null {
  const $c = doc.resolve(cursor);
  if (!$c.parent.isTextblock) return null;
  // Cada peça que não é texto (citação, nota) vale um caractere, como no resto do Apud.
  const antes = $c.parent.textBetween(0, $c.parentOffset, undefined, "￼");
  const i = antes.lastIndexOf("￼");
  if (i < 0) return null;
  const pos = $c.start() + i;
  const no = doc.nodeAt(pos);
  if (no?.type.name !== NO_DA_CITACAO || !no.attrs.dados) return null;
  const escrito = antes.slice(i + 1);
  // Só o que tem cara de localizador (R14g): ", com 5 pessoas" é texto, e não o lugar "com. 5" da obra.
  const localizador = podeVirarLocalizador(escrito) ? localizadorDepoisDaVirgula(escrito) : null;
  if (!localizador) return null;
  const citacao = comLocalizadorDigitado(no.attrs.dados as Citacao, localizador);
  if (!citacao) return null;
  return { pos, de: pos + no.nodeSize, ate: cursor, localizador, citacao };
}

/**
 * A mudança que junta: tira o ", 15" e põe o localizador na citação. Vai numa
 * mudança só, separada do que foi digitado (closeHistory), para o Ctrl+Z
 * desfazer só ela.
 */
export function transacaoDaJuncao(state: EditorState, j: Juncao): Transaction {
  const tr = state.tr.delete(j.de, j.ate).setNodeMarkup(j.pos, undefined, { dados: j.citacao });
  return closeHistory(tr);
}

/**
 * A pessoa vai digitar `texto` na posição `de..ate` do cursor. Se `texto` fecha
 * um localizador que veio depois de uma citação, devolve a juntada que valerá
 * depois que o caractere entrar; senão, null.
 */
export function juncaoAoDigitar(state: EditorState, de: number, ate: number, texto: string): Juncao | null {
  if (de !== ate || !state.selection.empty || !FECHAM_O_LOCALIZADOR.includes(texto)) return null;
  return juncaoNoCursor(state.doc, de);
}

/** O que a junção precisa do editor: o estado de agora e um jeito de aplicar uma mudança. */
export interface VisaoDoEditor {
  readonly state: EditorState;
  dispatch(tr: Transaction): void;
}

/**
 * A pessoa vai digitar `texto` em de..ate. Se isso fecha um localizador depois
 * de uma citação, o caractere entra como foi escrito e a juntada vem logo em
 * seguida, à parte. Devolve true se tratou a digitação (o editor não deve
 * escrever o caractere de novo).
 */
export function aoDigitar(view: VisaoDoEditor, de: number, ate: number, texto: string): boolean {
  const j = juncaoAoDigitar(view.state, de, ate, texto);
  if (!j) return false;
  view.dispatch(view.state.tr.insertText(texto, de, ate));
  view.dispatch(transacaoDaJuncao(view.state, j));
  return true;
}

/**
 * Enter logo depois de ", 15" também fecha o localizador. Junta e devolve
 * false: o Enter segue o caminho de sempre (um parágrafo novo).
 */
export function aoApertarEnter(view: VisaoDoEditor): boolean {
  if (!view.state.selection.empty) return false;
  const j = juncaoNoCursor(view.state.doc, view.state.selection.from);
  if (j) view.dispatch(transacaoDaJuncao(view.state, j));
  return false;
}
