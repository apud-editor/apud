// O "+" da margem (R14g): com o mouse na margem esquerda, perto do vão entre dois blocos, ele põe um parágrafo ali.
// Aqui fica a conta (onde estão os vãos, qual está perto do mouse) e a mudança no texto; quem desenha é Ajustes.tsx.

import type { Editor as EditorTipTap } from "@tiptap/react";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { deslizar, medirAntes } from "./copia-do-arrasto";
import { despacharComoPasso } from "./historico-unico";
import { comoFicou, ehRotulo, temAMarca } from "./enunciado";
import { MEIA_MARGEM } from "./mover";
import { comoEsta, estaDeitado } from "./pagina-deitada";
import { zoomDe } from "../pecas/zoom";

/** A até quantos px da altura do vão o "+" aparece. */
export const PERTO_DO_VAO = 16;
/** O lado do círculo. */
export const LADO_DO_MAIS = 24;
/** Quanto os blocos de baixo levam para abrir o espaço, em ms. */
export const TEMPO_DE_ABRIR = 200;

/** Um vão: o parágrafo entra antes do bloco `indice` (o número de blocos, no vão depois do último). */
export interface Vao {
  indice: number;
  /** Onde o de cima acaba e o que vem depois dele começa, na medida do mouse. */
  de: number;
  ate: number;
}

const meio = (v: Vao) => (v.de + v.ate) / 2;

/** Um parágrafo pode entrar antes do bloco `indice` do topo? */
export function cabeUmParagrafo(estado: EditorState, indice: number): boolean {
  const { doc, schema } = estado;
  // Entre o rótulo de um enunciado e o texto dele não cabe nada (R27c).
  if (ehRotulo(doc.maybeChild(indice - 1))) return false;
  return indice > 0 && indice <= doc.childCount && doc.canReplaceWith(indice, indice, schema.nodes.paragraph);
}

/** O vão perto da altura `y`, ou null. Num vão alto (em volta de uma figura), ele inteiro conta. */
export function vaoPerto(vaos: readonly Vao[], y: number): Vao | null {
  let melhor: Vao | null = null;
  for (const v of vaos) {
    const longe = Math.abs(y - meio(v));
    if (longe > Math.max(PERTO_DO_VAO, (v.ate - v.de) / 2)) continue;
    if (!melhor || longe < Math.abs(y - meio(melhor))) melhor = v;
  }
  return melhor;
}

/**
 * Os vãos do texto como estão na tela. O de baixo pode não ser um bloco: a linha "Página nova", que o modelo põe antes de um
 * título, vem antes dele, e o parágrafo entra em cima dela.
 */
export function vaosDoTexto(editor: EditorTipTap): Vao[] {
  const vaos: Vao[] = [];
  const { doc } = editor.state;
  const margem = 2 * MEIA_MARGEM * zoomDe(editor.view.dom);
  let pos = 0;
  for (let i = 0; i < doc.childCount; i++) {
    const el = editor.view.nodeDOM(pos) as HTMLElement | null;
    pos += doc.child(i).nodeSize;
    if (!el?.getBoundingClientRect || !cabeUmParagrafo(editor.state, i + 1)) continue;
    const de = el.getBoundingClientRect().bottom;
    let vizinho = el.nextElementSibling;
    while (vizinho && vizinho.getBoundingClientRect().height === 0) vizinho = vizinho.nextElementSibling;
    vaos.push({ indice: i + 1, de, ate: vizinho && i + 1 < doc.childCount ? Math.max(de, vizinho.getBoundingClientRect().top) : de + margem });
  }
  return vaos;
}

/** A mudança que põe um parágrafo vazio antes do bloco `indice`, com o cursor dentro. Null onde ele não pode entrar. */
export function porParagrafo(estado: EditorState, indice: number): Transaction | null {
  if (!cabeUmParagrafo(estado, indice)) return null;
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += estado.doc.child(i).nodeSize;
  // Entre dois blocos de uma página deitada, o parágrafo é dela; na beirada, fica em pé (R26a: clicar embaixo é sair dela).
  const deitada = estaDeitado(estado.doc.child(indice - 1)) && estaDeitado(estado.doc.maybeChild(indice)) ? true : null;
  // O mesmo dentro de um enunciado (R27c).
  const noEnunciado = temAMarca(estado.doc.child(indice - 1)) && temAMarca(estado.doc.maybeChild(indice)) ? true : null;
  const tr = comoFicou(comoEsta(estado.tr.insert(pos, estado.schema.nodes.paragraph.create({ deitada, noEnunciado }))));
  return tr.setSelection(TextSelection.create(tr.doc, pos + 1)).scrollIntoView();
}

/** O clique no "+": o parágrafo entra (um passo só do Ctrl+Z), o cursor vai para ele e os de baixo deslizam. */
export function adicionarParagrafo(editor: EditorTipTap, indice: number): void {
  const tr = porParagrafo(editor.state, indice);
  if (!tr) return;
  // Tudo o que está na coluna, também as linhas "Página nova": cada elemento é a sua própria chave.
  const naColuna = () => Array.from(editor.view.dom.children).map((el) => [el, el] as const);
  const antes = medirAntes(naColuna());
  despacharComoPasso(editor.view, tr);
  editor.view.focus();
  deslizar(antes, naColuna(), new Set(), TEMPO_DE_ABRIR);
}
