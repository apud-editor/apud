// "Inserir as listas que faltam" (parte 5d-2): com a lista de referências ao fim
// de cada capítulo (5d-1b), cada capítulo com citações precisa do bloco da lista
// no fim. Esta conta acha o fim de cada capítulo que tem citações e não tem o
// bloco, no texto do editor, para a tela inseri-los de uma vez. É a mesma regra
// do aviso do texto (citacoes/todas.ts, capitulosSemLista): o capítulo vai do
// título de nível 1 até o próximo (o título do trabalho no começo do texto não é
// um capítulo; R14h).

import type { Node as NoPM } from "@tiptap/pm/model";
import { NO_DA_CITACAO, NO_DA_LISTA_DE_REFERENCIAS } from "../documento/tiptap";
import { obrasDaCitacao, type Citacao } from "../documento/modelo";
import { tituloDoComecoNoEditor } from "./titulo-do-comeco";

/** Onde inserir o bloco da lista (a posição no texto, no fim do capítulo), de baixo para cima, para as posições continuarem valendo. */
export function posicoesDasListasQueFaltam(doc: NoPM, tituloDoTrabalho: string): number[] {
  const doComeco = tituloDoComecoNoEditor(doc, tituloDoTrabalho)?.no;
  const posicoes: number[] = [];
  let capitulo: { cita: boolean; tem: boolean; fim: number } | null = null;
  const fechar = () => {
    if (capitulo && capitulo.cita && !capitulo.tem) posicoes.push(capitulo.fim);
  };
  doc.forEach((no, deslocamento) => {
    if (no.type.name === "heading" && no.attrs.level === 1 && no !== doComeco) {
      fechar();
      capitulo = { cita: false, tem: false, fim: deslocamento + no.nodeSize };
      return;
    }
    if (!capitulo) return;
    capitulo.fim = deslocamento + no.nodeSize;
    if (no.type.name === NO_DA_LISTA_DE_REFERENCIAS) capitulo.tem = true;
    no.descendants((filho) => {
      if (filho.type.name === NO_DA_CITACAO && filho.attrs.dados && obrasDaCitacao(filho.attrs.dados as Citacao).length > 0) capitulo!.cita = true;
      return true;
    });
  });
  fechar();
  return posicoes.reverse();
}
