// O conversor com a lista de referências (e, num estilo importado, as citações
// do texto, 4a-3b) montada na hora, no mesmo fio.
//
// No programa, a lista é montada no worker (citacoes/lista-no-worker.ts), para
// a tela não parar enquanto o citeproc-js lê o estilo. Nos scripts e nos
// testes, que rodam no Node, não há tela para travar: este atalho monta a lista
// ali mesmo e chama o conversor.

import { modeloNoIdioma } from "../modelos/idiomas";
import { itensDoTrabalho, planoDasListas, temOQueMontar } from "../citacoes/dados-da-lista";
import { montarCitacoes, montarLista, montarListas, type ListaPronta, type ListasProntas } from "../citacoes/lista";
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
 * O que o conversor precisa do processador, montado agora: as listas (5d-1b:
 * uma por capítulo, se o modelo pede, e as consultadas à parte) e, num estilo
 * importado (4a-3b), as citações do texto, do mesmo processador.
 */
export function doProcessador(doc: Documento, modelo: ModeloResolvido, csl: string): { listas?: ListasProntas; citacoes?: CitacaoMontada[] } {
  modelo = modeloNoIdioma(modelo, doc.dados.idioma); // 3n-3a: as regras no idioma do trabalho
  const perfil = perfilDeCitacoes(modelo);
  const plano = planoDasListas(doc, modelo);
  const temListas = temOQueMontar(plano);
  if (origemDasCitacoes(perfil) === "apud") return temListas ? { listas: montarListas(csl, plano) } : {};
  const pedido = pedidoAoEstilo(doc, perfil, csl);
  const pronto = montarCitacoes(csl, pedido.itens, pedido.chamadas, true, pedido.notas);
  return { ...(temListas ? { listas: montarListas(csl, plano, pronto.lista) } : {}), citacoes: citacoesDoEstilo(doc, perfil, csl, pronto.citacoes) };
}

/** documentoParaTypst com as listas de referências (e, num estilo importado, as citações) montadas na hora (a partir do estilo CSL). */
export function documentoParaTypstComLista(doc: Documento, modelo: ModeloResolvido, opcoes: OpcoesComEstilo = {}): string {
  modelo = modeloNoIdioma(modelo, doc.dados.idioma); // 3n-3a: as regras no idioma do trabalho
  const { csl, ...resto } = opcoes;
  const pronto = csl && (!resto.listas || (!resto.citacoes && origemDasCitacoes(perfilDeCitacoes(modelo)) === "estilo")) ? doProcessador(doc, modelo, csl) : {};
  return documentoParaTypst(doc, modelo, { ...resto, listas: resto.listas ?? pronto.listas, citacoes: resto.citacoes ?? pronto.citacoes });
}
