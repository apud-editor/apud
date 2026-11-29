// O painel completo para os blocos da Abertura e as peças das folhas (etapa 3e-3):
// qual elemento o painel mostra e onde se grava o "só este". Funções puras; a
// tela (TelaDoTrabalho) só liga isto ao painel. O que cada elemento aceita é da
// norma (modelos/excecoes.ts); aqui só se acha o bloco e se devolve a abertura
// com as exceções dele trocadas.

import { ehFolhaMontada, type Abertura, type Excecoes, type NomeDaFaixa, type PecaDaFolha } from "../documento/modelo";
import { elementoDaPeca } from "../conversor/pecas";
import { ELEMENTO_DA_ABERTURA } from "../conversor/abertura";
import type { ModeloResolvido } from "../modelos/tipos";
import { nomeDoBlocoDaAbertura } from "./abertura";
import { comFaixas, copiaDasFaixas, ehFolhaEmFaixas, nomeDaPeca } from "./pecas";

/** Um bloco da abertura, ou uma peça de uma folha dela (capa, folha de rosto). */
export type LugarNaAbertura = { tipo: "bloco"; bloco: number } | { tipo: "peça"; bloco: number; faixa: NomeDaFaixa; peca: number };

export interface AlvoNaAbertura {
  /** O elemento da árvore: "abertura.capa", "abertura.resumo", "abertura.pecas.autor". */
  elemento: string;
  nome: string;
  frase: string;
  excecoes?: Excecoes;
}

/** O que o painel mostra para o lugar, ou null se o bloco já não existe (a pessoa o tirou). */
export function alvoNaAbertura(abertura: Abertura, modelo: ModeloResolvido, lugar: LugarNaAbertura): AlvoNaAbertura | null {
  const b = abertura.blocos[lugar.bloco];
  if (!b) return null;
  if (lugar.tipo === "bloco") {
    return { elemento: ELEMENTO_DA_ABERTURA[b.tipo], nome: nomeDoBlocoDaAbertura(b), frase: "este bloco", excecoes: b.excecoes };
  }
  if (!ehFolhaMontada(b) || !ehFolhaEmFaixas(b.tipo)) return null;
  const peca = copiaDasFaixas(modelo, b.tipo, b.faixas)[lugar.faixa][lugar.peca];
  if (!peca) return null;
  return { elemento: elementoDaPeca(peca), nome: `${nomeDoBlocoDaAbertura(b)} · ${nomeDaPeca(peca)}`, frase: "esta peça", excecoes: peca.excecoes };
}

function comExcecoes<T extends { excecoes?: Excecoes }>(x: T, excecoes: Excecoes | undefined): T {
  const novo = { ...x };
  if (excecoes && Object.keys(excecoes).length) novo.excecoes = excecoes;
  else delete novo.excecoes;
  return novo;
}

/** A abertura com as exceções do lugar trocadas (undefined: sem exceção). Lugar que não existe: a mesma abertura. */
export function aberturaComExcecoes(abertura: Abertura, modelo: ModeloResolvido, lugar: LugarNaAbertura, excecoes: Excecoes | undefined): Abertura {
  const b = abertura.blocos[lugar.bloco];
  if (!b) return abertura;
  let novo = b;
  if (lugar.tipo === "bloco") novo = comExcecoes(b, excecoes);
  else {
    if (!ehFolhaMontada(b) || !ehFolhaEmFaixas(b.tipo)) return abertura;
    const faixas = copiaDasFaixas(modelo, b.tipo, b.faixas);
    const peca = faixas[lugar.faixa][lugar.peca];
    if (!peca) return abertura;
    faixas[lugar.faixa][lugar.peca] = comExcecoes<PecaDaFolha>(peca, excecoes);
    novo = comFaixas(b, faixas, modelo);
  }
  return { ...abertura, blocos: abertura.blocos.map((x, i) => (i === lugar.bloco ? novo : x)) };
}
