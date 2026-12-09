// A orientação da seção (etapa 16d): um título que veio de um esqueleto de texto guarda uma frase de
// orientação (Titulo.dica), e o editor a mostra em cinza no parágrafo vazio logo embaixo dele, enquanto a
// seção não tem texto. Quando a pessoa começa a escrever, ela some; se apagar o texto, ela volta. A dica é só
// da tela: não sai no PDF, no Word nem no Markdown.
//
// Aqui também ficam as duas formas de pôr um esqueleto no texto: "Inserir aqui" (no lugar do cursor, sem
// partir o parágrafo em que ele está) e "Substituir o conteúdo". As duas são uma transação só: o Ctrl+Z desfaz.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, Selection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Bloco } from "../documento/modelo";
import { editorDosBlocos, NO_DA_LISTA_DE_REFERENCIAS, NO_DA_PARTE, NO_DO_GLOSSARIO, NO_DO_INDICE } from "../documento/tiptap";

/** Os blocos que fecham uma seção, como o próximo título: depois deles já não é o texto da seção. */
const FECHAM_A_SECAO = new Set([NO_DA_LISTA_DE_REFERENCIAS, NO_DA_PARTE, NO_DO_GLOSSARIO, NO_DO_INDICE]);

const paragrafoVazio = (no: NoPM) => no.type.name === "paragraph" && no.content.size === 0;

/**
 * Onde cada orientação aparece: a posição do primeiro parágrafo vazio de cada título com orientação cuja
 * seção está vazia (só parágrafos vazios até o próximo título ou o fim do texto). Um título logo seguido de
 * outro título não tem onde mostrar a dica.
 */
export function dicasDasSecoes(doc: NoPM): Array<{ pos: number; tamanho: number; dica: string }> {
  const filhos: Array<{ no: NoPM; pos: number }> = [];
  doc.forEach((no, pos) => filhos.push({ no, pos }));
  const saida: Array<{ pos: number; tamanho: number; dica: string }> = [];
  filhos.forEach(({ no }, i) => {
    const dica = no.type.name === "heading" && typeof no.attrs.dica === "string" ? no.attrs.dica : "";
    if (!dica) return;
    let primeiro: { no: NoPM; pos: number } | undefined;
    for (let j = i + 1; j < filhos.length; j++) {
      const f = filhos[j];
      if (f.no.type.name === "heading" || FECHAM_A_SECAO.has(f.no.type.name)) break;
      if (!paragrafoVazio(f.no)) return;
      primeiro ??= f;
    }
    if (primeiro) saida.push({ pos: primeiro.pos, tamanho: primeiro.no.nodeSize, dica });
  });
  return saida;
}

/** A orientação que o parágrafo vazio de `pos` mostra, se ele é o lugar dela. */
export function dicaDoParagrafo(doc: NoPM, pos: number): string | undefined {
  return dicasDasSecoes(doc).find((d) => d.pos === pos)?.dica;
}

const guardadas = new WeakMap<NoPM, DecorationSet>();

/** As decorações que põem a orientação no parágrafo vazio (a mesma forma da dica do bloco vazio: is-empty e data-placeholder). */
export function decoracoesDasDicas(doc: NoPM): DecorationSet {
  let conjunto = guardadas.get(doc);
  if (!conjunto) {
    const decoracoes = dicasDasSecoes(doc).map((d) => Decoration.node(d.pos, d.pos + d.tamanho, { class: "is-empty dica-da-secao", "data-placeholder": d.dica }));
    conjunto = decoracoes.length ? DecorationSet.create(doc, decoracoes) : DecorationSet.empty;
    guardadas.set(doc, conjunto);
  }
  return conjunto;
}

/** A extensão do editor: mostra as orientações das seções vazias. */
export const DicasDasSecoes = Extension.create({
  name: "dicasDasSecoes",
  addProseMirrorPlugins() {
    return [new Plugin({ key: new PluginKey("dicasDasSecoes"), props: { decorations: (state) => decoracoesDasDicas(state.doc) } })];
  },
});

export type ModoDoEsqueleto = "aqui" | "substituir";

/** O texto já tem a lista de referências? (um trabalho tem uma lista só) */
export function temListaDeReferencias(doc: NoPM): boolean {
  let tem = false;
  doc.forEach((no) => {
    if (no.type.name === NO_DA_LISTA_DE_REFERENCIAS) tem = true;
  });
  return tem;
}

/** O texto não tem nada escrito (só parágrafos vazios)? Então "Substituir o conteúdo" não perde nada e não precisa perguntar. */
export function textoSemNada(doc: NoPM): boolean {
  let vazio = true;
  doc.forEach((no) => {
    if (!paragrafoVazio(no)) vazio = false;
  });
  return vazio;
}

/**
 * Os blocos de um esqueleto no texto, numa transação só.
 * - "substituir": troca o texto todo pelo do esqueleto;
 * - "aqui": no lugar do cursor. O bloco do cursor, se é um parágrafo vazio, dá lugar ao esqueleto; senão, o
 *   esqueleto entra logo depois dele (nunca parte um parágrafo no meio).
 * O cursor vai para o primeiro parágrafo vazio do esqueleto, onde a pessoa começa a escrever.
 */
export function inserirEsqueleto(state: EditorState, blocos: Bloco[], modo: ModoDoEsqueleto): Transaction {
  const esquema = state.schema;
  const nos = (editorDosBlocos(blocos).content ?? []).map((j) => esquema.nodeFromJSON(j));
  // O texto não termina numa lista de referências (ou em outro bloco que não é para escrever): sobra um parágrafo.
  if (!nos.length || nos[nos.length - 1].type.name !== "paragraph") nos.push(esquema.nodes.paragraph.create());
  const tr = state.tr;
  let inicio: number;
  if (modo === "substituir") {
    tr.replaceWith(0, state.doc.content.size, nos);
    inicio = 0;
  } else {
    const $de = state.selection.$from;
    const alvo = $de.depth === 0 ? { no: $de.nodeAfter, de: $de.pos } : { no: $de.node(1), de: $de.before(1) };
    if (alvo.no && paragrafoVazio(alvo.no)) {
      tr.replaceWith(alvo.de, alvo.de + alvo.no.nodeSize, nos);
      inicio = alvo.de;
    } else {
      const depois = alvo.no ? alvo.de + alvo.no.nodeSize : $de.pos;
      tr.insert(depois, nos);
      inicio = depois;
    }
  }
  // O primeiro parágrafo vazio depois do primeiro título do esqueleto.
  let pos = inicio;
  let viuTitulo = false;
  let ondeEscrever = -1;
  for (const no of nos) {
    if (viuTitulo && no.type.name === "paragraph") {
      ondeEscrever = pos + 1;
      break;
    }
    if (no.type.name === "heading") viuTitulo = true;
    pos += no.nodeSize;
  }
  if (ondeEscrever < 0) ondeEscrever = inicio + 1;
  tr.setSelection(Selection.near(tr.doc.resolve(Math.min(ondeEscrever, tr.doc.content.size)), 1));
  return tr;
}
