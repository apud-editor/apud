// O conversor com a lista de referências montada na hora, no mesmo fio.
//
// No programa, a lista é montada no worker (citacoes/lista-no-worker.ts), para
// a tela não parar enquanto o citeproc-js lê o estilo. Nos scripts e nos
// testes, que rodam no Node, não há tela para travar: este atalho monta a lista
// ali mesmo e chama o conversor.

import { itensDoTrabalho } from "../citacoes/dados-da-lista";
import { montarLista, type ListaPronta } from "../citacoes/lista";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { documentoParaTypst, type OpcoesDoConversor } from "./typst";

export interface OpcoesComEstilo extends OpcoesDoConversor {
  /** O estilo CSL do modelo, já ajustado (modelos/norma.ts): monta a lista quando ela não vem pronta. */
  csl?: string;
}

/** A lista de referências do trabalho, montada agora; undefined quando não há o que listar. */
export function listaDoTrabalho(doc: Documento, modelo: ModeloResolvido, csl: string): ListaPronta | undefined {
  const itens = itensDoTrabalho(doc, modelo);
  return itens.length ? montarLista(csl, itens) : undefined;
}

/** documentoParaTypst com a lista de referências montada na hora (a partir do estilo CSL). */
export function documentoParaTypstComLista(doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesComEstilo = {}): string {
  const { csl, ...resto } = opcoes;
  const lista = resto.lista ?? (csl ? listaDoTrabalho(doc, modelo, csl) : undefined);
  return documentoParaTypst(doc, modelo, { ...resto, lista });
}
