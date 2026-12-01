// As obras que vão para a lista de referências de um trabalho, no CSL-JSON,
// prontas para o citeproc-js (citacoes/lista.ts).
//
// Fica separado de lista.ts de propósito: a tela (a Prévia, a exportação)
// calcula os dados aqui, sem carregar o citeproc-js, e manda montar a lista no
// worker (lista-no-worker.ts).

import type { Documento } from "../documento/modelo";
import { perfilDeCitacoes } from "../modelos/ponte";
import type { ModeloResolvido } from "../modelos/tipos";
import { itensDaLista, type ItemCsl } from "./csl-json";
import { criarMotor } from "./motor";

/**
 * As obras citadas no trabalho, preparadas pelas regras do modelo, na ordem da
 * primeira citação. São as mesmas que o conversor põe na lista (o mesmo motor
 * de citações, com o mesmo modelo).
 */
export function itensDoTrabalho(doc: Documento, modelo: ModeloResolvido): ItemCsl[] {
  const temLista = doc.blocos.some((b) => b.tipo === "referencias");
  if (!temLista) return [];
  return itensDaLista(criarMotor(doc, perfilDeCitacoes(modelo)).referenciasDoTypst);
}
