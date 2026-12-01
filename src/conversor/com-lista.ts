// O conversor com a lista de referências (e, num estilo importado, as citações
// do texto, 4a-3b) montada na hora, no mesmo fio.
//
// No programa, a lista é montada no worker (citacoes/lista-no-worker.ts), para
// a tela não parar enquanto o citeproc-js lê o estilo. Nos scripts e nos
// testes, que rodam no Node, não há tela para travar: este atalho monta a lista
// ali mesmo e chama o conversor.

import { itensDoTrabalho } from "../citacoes/dados-da-lista";
import { montarCitacoes, montarLista, type ListaPronta } from "../citacoes/lista";
import { citacoesDoEstilo, pedidoAoEstilo } from "../citacoes/do-estilo";
import { origemDasCitacoes, type CitacaoMontada } from "../citacoes/motor";
import { perfilDeCitacoes } from "../modelos/ponte";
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

/**
 * O que o conversor precisa do processador, montado agora: a lista e, num
 * estilo importado (4a-3b), as citações do texto, do mesmo processador.
 */
export function doProcessador(doc: Documento, modelo: ModeloResolvido, csl: string): { lista?: ListaPronta; citacoes?: CitacaoMontada[] } {
  const perfil = perfilDeCitacoes(modelo);
  if (origemDasCitacoes(perfil) === "apud") return { lista: listaDoTrabalho(doc, modelo, csl) };
  const pedido = pedidoAoEstilo(doc, perfil, csl);
  const pronto = montarCitacoes(csl, pedido.itens, pedido.chamadas);
  const temLista = doc.blocos.some((b) => b.tipo === "referencias") && pedido.itens.length > 0;
  return { ...(temLista ? { lista: pronto.lista } : {}), citacoes: citacoesDoEstilo(doc, perfil, csl, pronto.citacoes) };
}

/** documentoParaTypst com a lista de referências (e, num estilo importado, as citações) montada na hora (a partir do estilo CSL). */
export function documentoParaTypstComLista(doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesComEstilo = {}): string {
  const { csl, ...resto } = opcoes;
  const pronto = csl && (!resto.lista || (!resto.citacoes && origemDasCitacoes(perfilDeCitacoes(modelo)) === "estilo")) ? doProcessador(doc, modelo, csl) : {};
  return documentoParaTypst(doc, modelo, { ...resto, lista: resto.lista ?? pronto.lista, citacoes: resto.citacoes ?? pronto.citacoes });
}
