// O painel completo para os blocos da Abertura, as peças das folhas e a linha do
// cabeçalho da página de título (etapas 3e-3 e 3h-2): qual elemento o painel
// mostra e onde se grava o "só este". Funções puras; a
// tela (TelaDoTrabalho) só liga isto ao painel. O que cada elemento aceita é da
// norma (modelos/excecoes.ts); aqui só se acha o bloco e se devolve a abertura
// com as exceções dele trocadas.

import { ehFolhaMontada, FAIXAS, type Abertura, type DadosDoTrabalho, type Excecoes, type NomeDaFaixa, type PecaDaFolha } from "../documento/modelo";
import { elementoDaPeca } from "../forma/pecas";
import { ELEMENTO_DA_ABERTURA } from "../forma/abertura";
import type { ModeloResolvido } from "../modelos/tipos";
import { nomeDoBlocoDaAbertura } from "./abertura";
import { comFaixas, copiaDasFaixas, ehFolhaEmFaixas, nomeDaPeca } from "./pecas";

/**
 * Um bloco da abertura, uma peça de uma folha dela (capa, folha de rosto,
 * página de título) ou o cabeçalho das páginas (a linha do título curto, no
 * alto da página de título: o painel mostra Página › Cabeçalho, que não tem
 * "só este"). A página (as margens, o número) não é um lugar do painel desde
 * a 17d-2: Modelo › Página e numeração… abre a janela de configurações.
 */
export type LugarNaAbertura = { tipo: "bloco"; bloco: number } | { tipo: "peça"; bloco: number; faixa: NomeDaFaixa; peca: number } | { tipo: "cabeçalho" };

/** O elemento da linha do cabeçalho. */
export const ELEMENTO_DO_CABECALHO = "pagina.cabecalho";

export interface AlvoNaAbertura {
  /** O elemento da árvore: "abertura.capa", "abertura.resumo", "abertura.pecas.autor". */
  elemento: string;
  nome: string;
  frase: string;
  excecoes?: Excecoes;
}

/**
 * O que o painel mostra para o lugar, ou null se o bloco já não existe (a
 * pessoa o tirou). Os dados entram na conta da página de título: o tipo do
 * trabalho decide quais peças ela tem.
 */
export function alvoNaAbertura(abertura: Abertura, modelo: ModeloResolvido, lugar: LugarNaAbertura, dados?: DadosDoTrabalho): AlvoNaAbertura | null {
  if (lugar.tipo === "cabeçalho") return { elemento: ELEMENTO_DO_CABECALHO, nome: "Cabeçalho", frase: "o cabeçalho" };
  const b = abertura.blocos[lugar.bloco];
  if (!b) return null;
  if (lugar.tipo === "bloco") {
    return { elemento: ELEMENTO_DA_ABERTURA[b.tipo], nome: nomeDoBlocoDaAbertura(b), frase: "este bloco", excecoes: b.excecoes };
  }
  if (!ehFolhaMontada(b) || !ehFolhaEmFaixas(b.tipo)) return null;
  const peca = copiaDasFaixas(modelo, b.tipo, b.faixas, dados)[lugar.faixa][lugar.peca];
  if (!peca) return null;
  return { elemento: elementoDaPeca(peca, b.tipo), nome: `${nomeDoBlocoDaAbertura(b)} · ${nomeDaPeca(peca, b.tipo)}`, frase: "esta peça", excecoes: peca.excecoes };
}

/** Todas as peças das folhas do trabalho, na ordem da tela: as que a pessoa arrumou ou as do modelo. */
export function pecasDoTrabalho(abertura: Abertura, modelo: ModeloResolvido, dados?: DadosDoTrabalho): { elemento: string; nome: string; bloco: number }[] {
  return abertura.blocos.flatMap((b, bloco) => {
    if (!ehFolhaMontada(b) || !ehFolhaEmFaixas(b.tipo)) return [];
    const { tipo } = b;
    const faixas = copiaDasFaixas(modelo, tipo, b.faixas, dados);
    return FAIXAS.flatMap((f) => faixas[f].map((p) => ({ elemento: elementoDaPeca(p, tipo), nome: nomeDaPeca(p, tipo), bloco })));
  });
}

function comExcecoes<T extends { excecoes?: Excecoes }>(x: T, excecoes: Excecoes | undefined): T {
  const novo = { ...x };
  if (excecoes && Object.keys(excecoes).length) novo.excecoes = excecoes;
  else delete novo.excecoes;
  return novo;
}

/** A abertura com as exceções do lugar trocadas (undefined: sem exceção). Lugar que não existe, ou o cabeçalho (sem "só este"): a mesma abertura. */
export function aberturaComExcecoes(abertura: Abertura, modelo: ModeloResolvido, lugar: LugarNaAbertura, excecoes: Excecoes | undefined, dados?: DadosDoTrabalho): Abertura {
  if (lugar.tipo === "cabeçalho") return abertura;
  const b = abertura.blocos[lugar.bloco];
  if (!b) return abertura;
  let novo = b;
  if (lugar.tipo === "bloco") novo = comExcecoes(b, excecoes);
  else {
    if (!ehFolhaMontada(b) || !ehFolhaEmFaixas(b.tipo)) return abertura;
    const faixas = copiaDasFaixas(modelo, b.tipo, b.faixas, dados);
    const peca = faixas[lugar.faixa][lugar.peca];
    if (!peca) return abertura;
    faixas[lugar.faixa][lugar.peca] = comExcecoes<PecaDaFolha>(peca, excecoes);
    novo = comFaixas(b, faixas, modelo, dados);
  }
  return { ...abertura, blocos: abertura.blocos.map((x, i) => (i === lugar.bloco ? novo : x)) };
}
