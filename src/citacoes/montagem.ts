// Uma montagem só (R0c-7, A-M6): o que o conversor precisa do processador de
// citações (o citeproc-js), montado da mesma forma para o PDF, a Prévia, a
// lista no editor, o Word e o Markdown.
//
// O processador roda em dois lugares: no programa, num worker
// (citacoes/lista-no-worker.ts), para a tela não parar enquanto ele lê o
// estilo; nos scripts e nos testes, no mesmo fio (conversor/com-lista.ts), sem
// esperar. Até a R0c-7, a montagem estava escrita duas vezes, uma para cada
// lugar, e só a do mesmo fio tinha teste (A-D21).
//
// Agora a montagem é uma só e não sabe onde o processador roda: ela é um
// gerador que pede ao processador (`yield` de um PedidoAoProcessador) e
// continua com a resposta. Quem roda a montagem é que leva o pedido ao
// processador: `noMesmoFio` responde na hora; `esperandoAResposta` espera a
// resposta do worker.

import { modeloNoIdioma } from "../modelos/idiomas";
import { perfilDeCitacoes } from "../modelos/ponte";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { planoDasListas, temOQueMontar, type PlanoDasListas } from "./dados-da-lista";
import { citacoesDoEstilo, pedidoAoEstilo } from "./do-estilo";
import {
  comOsBlocosDaObra,
  estiloSemTraco,
  listaDaPrincipal,
  listasNaOrdem,
  montarCitacoes,
  montarLista,
  obrasSoltasDosBlocos,
  type CitacoesDoEstilo,
  type ItemCsl,
  type ListaPronta,
  type ListasProntas,
  type ObraNaChamada,
} from "./lista";
import { origemDasCitacoes, type CitacaoMontada } from "./motor";

/** O que a montagem pede ao processador. */
export type PedidoAoProcessador =
  /** Uma lista pronta para cada lista de obras, na mesma ordem. */
  | { tipo: "listas"; csl: string; listas: ItemCsl[][] }
  /** Num estilo importado (4a-3b): as citações do texto e, com `comLista`, a lista, do mesmo processador. */
  | { tipo: "citar"; csl: string; itens: ItemCsl[]; chamadas: ObraNaChamada[][]; comLista: boolean; notas: number[] };

/** A resposta do processador a cada pedido. */
export type RespostaDoProcessador<P extends PedidoAoProcessador> = P extends { tipo: "listas" } ? ListaPronta[] : CitacoesDoEstilo;

/** Uma montagem que dá um T: pede ao processador e recebe a resposta, quantas vezes precisar. */
export type Montagem<T> = Generator<PedidoAoProcessador, T, unknown>;

/** O que o conversor precisa do processador: as listas e, num estilo importado, as citações do texto. */
export interface DoProcessador {
  listas?: ListasProntas;
  citacoes?: CitacaoMontada[];
}

/** Um pedido ao processador, com a resposta do tipo certo. */
function* pedir<P extends PedidoAoProcessador>(pedido: P): Montagem<RespostaDoProcessador<P>> {
  return (yield pedido) as RespostaDoProcessador<P>;
}

/**
 * As listas do plano (citacoes/dados-da-lista.ts): a de cada bloco, as
 * consultadas e a referência de cada bloco "Referência da obra" (5f-3) que
 * não está numa lista. Num estilo importado, a lista do fim do trabalho (e,
 * num estilo que numera, a de cada capítulo) sai da lista principal do
 * processador das citações (`principal`), para os números e as letras baterem.
 */
function* montarAsListas(csl: string, plano: PlanoDasListas, principal?: ListaPronta, semTraco?: ListaPronta): Montagem<ListasProntas> {
  const daPrincipal = plano.listas.map((l) => listaDaPrincipal(csl, plano, l.itens, principal, semTraco));
  // As que não saem da principal e as consultadas vão num pedido só.
  const pedidas = [...plano.listas.flatMap((l, k) => (daPrincipal[k] ? [] : [l.itens])), ...(plano.consultadas.length ? [plano.consultadas] : [])];
  const feitas = pedidas.length ? yield* pedir({ tipo: "listas", csl, listas: pedidas }) : [];
  let k = 0;
  const porBloco = plano.listas.map((l, i) => ({ bloco: l.bloco, lista: daPrincipal[i] ?? feitas[k++] }));
  const consultadas = plano.consultadas.length ? feitas[k++] : undefined;
  const listas = listasNaOrdem(csl, plano, porBloco, consultadas);
  // A obra de um bloco "Referência da obra" que não está numa lista: montada sozinha.
  const soltas = obrasSoltasDosBlocos(plano, listas);
  const prontas = soltas.length ? yield* pedir({ tipo: "listas", csl, listas: soltas.map((i) => [i]) }) : [];
  return comOsBlocosDaObra(listas, plano, prontas);
}

/**
 * O que o conversor precisa do processador: as listas (5d-1b: uma por
 * capítulo, se o modelo pede, e as consultadas à parte) e, num estilo
 * importado (4a-3b), as citações do texto, do mesmo processador.
 */
export function* montagemDoProcessador(doc: Documento, modelo: ModeloResolvido, csl: string): Montagem<DoProcessador> {
  modelo = modeloNoIdioma(modelo, doc.dados.idioma); // 3n-3a: as regras no idioma do trabalho
  const perfil = perfilDeCitacoes(modelo);
  const plano = planoDasListas(doc, modelo);
  const temListas = temOQueMontar(plano);
  if (origemDasCitacoes(perfil) === "apud") return temListas ? { listas: yield* montarAsListas(csl, plano) } : {};
  const pedido = pedidoAoEstilo(doc, perfil, csl);
  // Sem obras, o processador não tem o que citar: as citações saem só com o que é do Apud.
  const pronto: CitacoesDoEstilo = pedido.itens.length ? yield* pedir({ tipo: "citar", csl, itens: pedido.itens, chamadas: pedido.chamadas, comLista: true, notas: pedido.notas ?? [] }) : { citacoes: [] };
  // Uma lista em cada bloco, num estilo que troca o autor repetido por um traço: a mesma lista sem o traço, para nenhuma começar por ele (R27o-8).
  const cslSemTraco = plano.umaPorBloco && temListas && pronto.lista ? estiloSemTraco(csl) : undefined;
  const semTraco = cslSemTraco ? (yield* pedir({ tipo: "citar", csl: cslSemTraco, itens: pedido.itens, chamadas: pedido.chamadas, comLista: true, notas: pedido.notas ?? [] })).lista : undefined;
  return { ...(temListas ? { listas: yield* montarAsListas(csl, plano, pronto.lista, semTraco) } : {}), citacoes: citacoesDoEstilo(doc, perfil, csl, pronto.citacoes) };
}

/**
 * Num estilo importado (4a-3b, decisão 17): só as citações do texto, com o que
 * é do Apud por cima (citacoes/do-estilo.ts), na ordem do texto. É o que o
 * editor pede: a lista custa tanto quanto as citações (14a-2).
 */
export function* montagemDasCitacoes(doc: Documento, modelo: ModeloResolvido, csl: string): Montagem<CitacaoMontada[]> {
  modelo = modeloNoIdioma(modelo, doc.dados.idioma); // 3n-3a: as regras no idioma do trabalho
  const perfil = perfilDeCitacoes(modelo);
  const pedido = pedidoAoEstilo(doc, perfil, csl);
  const pronto: CitacoesDoEstilo = pedido.itens.length ? yield* pedir({ tipo: "citar", csl, itens: pedido.itens, chamadas: pedido.chamadas, comLista: false, notas: pedido.notas ?? [] }) : { citacoes: [] };
  return citacoesDoEstilo(doc, perfil, csl, pronto.citacoes);
}

/** O processador no mesmo fio: responde na hora. */
function respostaAqui(pedido: PedidoAoProcessador): ListaPronta[] | CitacoesDoEstilo {
  if (pedido.tipo === "listas") return pedido.listas.map((itens) => montarLista(pedido.csl, itens));
  return montarCitacoes(pedido.csl, pedido.itens, pedido.chamadas, pedido.comLista, pedido.notas);
}

/** Roda a montagem com o processador no mesmo fio (os scripts e os testes, no Node). */
export function noMesmoFio<T>(montagem: Montagem<T>): T {
  let passo = montagem.next();
  while (!passo.done) passo = montagem.next(respostaAqui(passo.value));
  return passo.value;
}

/** Roda a montagem com um processador que responde depois (o worker, no programa). */
export async function esperandoAResposta<T>(montagem: Montagem<T>, responder: (pedido: PedidoAoProcessador) => Promise<ListaPronta[] | CitacoesDoEstilo>): Promise<T> {
  let passo = montagem.next();
  while (!passo.done) passo = montagem.next(await responder(passo.value));
  return passo.value;
}
