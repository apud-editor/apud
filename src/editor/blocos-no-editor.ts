// Os blocos do trabalho no editor (R6k-4): o motor do alcance (`src/modelos/alcance.ts`) fala pelos índices de
// `documento.blocos`, com a Abertura na frente; o editor só tem o texto, e cada nó do topo dá nenhum bloco ou um
// (`blocosDoNo`). Aqui se acha o nó de cada índice e se escrevem as exceções ("só este") de vários blocos de uma vez,
// dentro de uma transação que a tela junta ao passo da configuração (um Ctrl+Z só).

import type { Node as NoDoPM } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import type { Excecoes } from "../documento/modelo";
import { blocosDoNo } from "../documento/tiptap";

/** Onde fica, no editor, cada bloco do texto: o índice em `documento.blocos` e a posição do nó. */
export function posicoesDosBlocos(doc: NoDoPM, inicioDoTexto: number): Map<number, number> {
  const saida = new Map<number, number>();
  let indice = inicioDoTexto;
  doc.forEach((no, pos) => {
    const quantos = blocosDoNo(no.toJSON()).length;
    if (quantos === 1) saida.set(indice, pos);
    indice += quantos;
  });
  return saida;
}

/** Os índices (em `documento.blocos`) dos nós do topo entre `de` e `ate` (a seleção, com todos os blocos tocados). */
export function indicesNaSelecao(doc: NoDoPM, inicioDoTexto: number, de: number, ate: number): number[] {
  const saida: number[] = [];
  let indice = inicioDoTexto;
  doc.forEach((no, pos) => {
    const quantos = blocosDoNo(no.toJSON()).length;
    const fim = pos + no.nodeSize;
    // O nó tocado: a seleção começa antes do fim dele e termina depois do começo (o cursor parado também conta).
    if (quantos === 1 && de < fim && (ate > pos || (de === ate && de >= pos))) saida.push(indice);
    indice += quantos;
  });
  return saida;
}

/** Uma mudança de "só este" num bloco: as exceções novas (undefined tira todas). */
export interface ExcecoesDoBloco {
  indice: number;
  excecoes: Excecoes | undefined;
}

/** Escreve as exceções de cada bloco na transação. Devolve false (sem escrever nada) se algum índice não tem nó. */
export function escreverExcecoesNosBlocos(tr: Transaction, inicioDoTexto: number, mudancas: readonly ExcecoesDoBloco[]): boolean {
  const posicoes = posicoesDosBlocos(tr.doc, inicioDoTexto);
  const lugares = mudancas.map((m) => ({ ...m, pos: posicoes.get(m.indice) }));
  if (lugares.some((l) => l.pos === undefined)) return false;
  for (const { pos, excecoes } of lugares) {
    const no = tr.doc.nodeAt(pos!);
    if (!no) return false;
    const vazias = !excecoes || Object.keys(excecoes).length === 0;
    tr.setNodeMarkup(pos!, undefined, { ...no.attrs, excecoes: vazias ? null : excecoes });
  }
  return true;
}

/** O "só este" que mudou de um documento para o outro (o "Igualar" e o "Iguais" tiram o dos blocos), bloco a bloco. */
export function excecoesQueMudaram(antes: { blocos: readonly unknown[] }, depois: { blocos: readonly unknown[] }): ExcecoesDoBloco[] {
  const saida: ExcecoesDoBloco[] = [];
  const de = (b: unknown) => (b && typeof b === "object" && "excecoes" in b ? ((b as { excecoes?: Excecoes }).excecoes ?? undefined) : undefined);
  depois.blocos.forEach((b, indice) => {
    const novas = de(b);
    if (JSON.stringify(de(antes.blocos[indice]) ?? null) !== JSON.stringify(novas ?? null)) saida.push({ indice, excecoes: novas });
  });
  return saida;
}

/** Os nós do topo que a seleção toca, na ordem (o cursor parado: o nó dele). */
export function nosTocados(doc: NoDoPM, de: number, ate: number): NoDoPM[] {
  const saida: NoDoPM[] = [];
  doc.forEach((no, pos) => {
    const fim = pos + no.nodeSize;
    if (de < fim && (ate > pos || (de === ate && de >= pos))) saida.push(no);
  });
  return saida;
}
