// A fonte de uma figura ou tabela ligada a uma obra cadastrada (5e-5, ideia 27): o botão "Fonte da
// obra…" da barra escolhe a obra, a página e "Adaptado de", e a linha da fonte ganha a citação. Aqui
// ficam só as contas sobre o estado do editor (ProseMirror), para testar sem navegador.
//
// A citação entra no texto como as outras (uma peça dentro da linha da fonte): acompanha a obra,
// entra na lista de referências e muda de forma com a norma. "Adaptado de" é texto da pessoa antes
// dela: "Fonte: Adaptado de Silva (2019, p. 15)".

import { Selection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { Node as NoPM } from "@tiptap/pm/model";
import { NO_DA_CITACAO, NO_DA_FIGURA, NO_DA_FONTE_DA_ILUSTRACAO, NO_DA_TABELA } from "../documento/tiptap";
import type { Citacao } from "../documento/modelo";

export const TEXTO_ADAPTADO_DE = "Adaptado de ";

/**
 * A citação da fonte: o autor entra na frase ("Silva (2019, p. 15)"), que é como se escreve uma
 * fonte na ABNT e na APA; a pessoa pode trocar para a forma entre parênteses clicando nela.
 */
export function citacaoDaFonte(referencia: string, pagina: string): Citacao {
  const p = pagina.trim();
  return { tipo: "narrativa", obra: { referencia, ...(p ? { localizador: { tipo: "pagina" as const, valor: p } } : {}) } };
}

/** Onde a linha da fonte da figura ou tabela que começa em `pos` fica, e o nó dela. */
function fonteDe(ilustracao: NoPM, pos: number): { no: NoPM; pos: number } | null {
  let achada: { no: NoPM; pos: number } | null = null;
  ilustracao.forEach((filho, desvio) => {
    if (filho.type.name === NO_DA_FONTE_DA_ILUSTRACAO) achada = { no: filho, pos: pos + 1 + desvio };
  });
  return achada;
}

/** O que separa o que já está na linha da fonte da obra nova: nada se já termina em espaço, um espaço depois de ";", senão "; ". */
function separador(fonte: NoPM): string {
  const tamanho = fonte.content.size;
  if (tamanho === 0) return "";
  const ultimo = fonte.textBetween(tamanho - 1, tamanho, undefined, "￼");
  if (/^\s$/u.test(ultimo)) return "";
  return ultimo === ";" ? " " : "; ";
}

export interface FonteNova {
  citacao: Citacao;
  /** Escrever "Adaptado de " antes da citação. */
  adaptado: boolean;
}

/**
 * Acrescenta a obra ao fim da linha da fonte da figura ou tabela que começa em `pos`. Se a linha já
 * tem texto, a obra vem depois, separada por ";". Se a figura estava marcada "Elaborado pelo próprio
 * autor", a marca sai (a fonte guardada não sairia no PDF). Devolve null se `pos` não é uma figura
 * nem uma tabela.
 */
export function acrescentarFonte(state: EditorState, pos: number, nova: FonteNova): Transaction | null {
  const ilustracao = state.doc.nodeAt(pos);
  if (!ilustracao || (ilustracao.type.name !== NO_DA_FIGURA && ilustracao.type.name !== NO_DA_TABELA)) return null;
  const fonte = fonteDe(ilustracao, pos);
  if (!fonte) return null;
  const { schema } = state;
  const texto = `${separador(fonte.no)}${nova.adaptado ? TEXTO_ADAPTADO_DE : ""}`;
  const pecas: NoPM[] = [];
  if (texto) pecas.push(schema.text(texto));
  pecas.push(schema.nodes[NO_DA_CITACAO].create({ dados: nova.citacao }));
  const tamanho = pecas.reduce((soma, p) => soma + p.nodeSize, 0);
  const fim = fonte.pos + 1 + fonte.no.content.size;
  const tr = state.tr.insert(fim, pecas);
  // O começo do bloco não se mexe com o que entra lá dentro: a marca "do próprio autor" sai pela mesma posição.
  if (ilustracao.attrs.fontePropria) tr.setNodeMarkup(pos, undefined, { ...ilustracao.attrs, fontePropria: false });
  return tr.setSelection(Selection.near(tr.doc.resolve(fim + tamanho), -1)).scrollIntoView();
}
