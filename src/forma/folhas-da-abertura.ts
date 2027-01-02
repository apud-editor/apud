// As folhas da Abertura na página (6b-1a): onde cada elemento começa (na
// página do elemento de cima, numa página nova ou, em frente e verso, numa
// página ímpar), onde a contagem das páginas recomeça e quais páginas não
// mostram o número. Até a 6b-1a, estas regras moravam dentro do conversor do
// Typst (`aberturaParaTypst`); agora o Typst e o Word leem as mesmas, e o
// Word faz de cada folha uma seção dele.
//
// A ficha catalográfica que não conta: o Typst a tira da contagem dentro da
// página dela (`fichaParaTypst`); o Word, que não tem como tirar uma página da
// contagem, recomeça a seção seguinte no número da ficha (`seguinteEm`).

import { textoDe } from "../documento/lista";
import type { Documento, TipoDeTrabalho } from "../documento/modelo";
import { comoArtigo } from "../documento/tipos-de-trabalho";
import {
  entraNaListaDeIlustracoes,
  numerarIlustracoes,
} from "../modelos/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";
import {
  elementosDaAbertura,
  ocupaAFolha,
  paginaDeTituloPropria,
  paginaNovaPodeSair,
  type ElementoDaAbertura,
} from "./abertura";
import type { FormaResolvida } from "./index";
import { paginaNaoContadaSai } from "./pagina";

/**
 * As partes da Abertura que levam número nas linhas quando ele começa na primeira página (R27o-8): o título com os autores e os
 * resumos. A capa, a folha de rosto, o sumário e as outras folhas não levam.
 */
export const levaNumeroNasLinhas = (tipo: ElementoDaAbertura["tipo"]): boolean => tipo === "paginaDeTitulo" || tipo === "resumo";

/** Um elemento da Abertura na página. */
export interface FolhaDaAbertura {
  elemento: ElementoDaAbertura;
  /** Fica na página do elemento de cima, sem página nova antes (dois resumos na mesma página). O primeiro, não. */
  naMesmaPagina: boolean;
  /** Algo vem embaixo dele na mesma página (o elemento seguinte ou o texto): o espaço depois das palavras-chave só sai aí (R27o-2). */
  temAlgoEmbaixo: boolean;
  /** Em frente e verso, começa numa página ímpar (a página nova antes dele é "página ímpar"). */
  emPaginaImpar: boolean;
  /** A contagem das páginas recomeça em 1 nele (depois da capa que não conta; a folha de rosto depois da página em branco solta). */
  recomecaEm1: boolean;
  /** A página dele não mostra o número, nem quando a parte o mostra (a capa que não conta, a página em branco, a ficha que não conta). */
  semNumero: boolean;
  /**
   * A ficha catalográfica que não conta (só de frente): a folha seguinte recomeça neste número, o que a ficha
   * teria. Só quando cada folha antes dela ocupa uma página (a capa, a página em branco, a folha de rosto), como
   * sempre acontece: o número é contado aqui.
   */
  seguinteEm?: number;
}

export interface PaginasDaAbertura {
  folhas: FolhaDaAbertura[];
  /** Como o texto começa depois da Abertura (sem Abertura: na primeira página, sem página nova). */
  texto: {
    /** Numa página nova (no artigo, o texto pode seguir o resumo na mesma página). */
    paginaNova: boolean;
    emPaginaImpar: boolean;
    /** A contagem recomeça em 1 no texto porque a Abertura terminou na capa que não conta (a regra "recomeça em 1" do texto é outra). */
    recomecaEm1: boolean;
  };
}

/**
 * Os elementos da Abertura que saem: os de `elementosDaAbertura`, menos a
 * lista de ilustrações (de uma espécie) ou de tabelas sem nada para listar.
 */
export function elementosQueSaem(
  doc: Documento,
  modelo: ModeloResolvido,
): ElementoDaAbertura[] {
  const numeros = numerarIlustracoes(textoDe(doc), modelo);
  return elementosDaAbertura(doc, modelo).filter(
    (el) =>
      (el.tipo !== "listaDeIlustracoes" ||
        numeros.some((n) => entraNaListaDeIlustracoes(n, el.especie))) &&
      (el.tipo !== "listaDeTabelas" ||
        numeros.some((n) => n.lista === "tabelas")),
  );
}

/** As folhas que ocupam sempre uma página só (as que podem vir antes da ficha). */
const FOLHA_DE_UMA_PAGINA = new Set<ElementoDaAbertura["tipo"]>([
  "capa",
  "paginaEmBranco",
  "folhaDeRosto",
]);

/** As folhas da Abertura na página, e como o texto começa depois dela. */
export function paginasDaAbertura(
  elementos: ElementoDaAbertura[],
  forma: FormaResolvida,
  tipoDoTrabalho: TipoDeTrabalho,
): PaginasDaAbertura {
  const modelo = forma.modelo;
  const frenteEVerso = forma.pagina.impressa.frenteEVerso;
  const contarACapa = forma.pagina.numeracao.contarACapa;
  const n = elementos.length;

  // R3g-1: um elemento sem a quebra antes dele na lista fica logo depois do anterior, se a norma deixa (o
  // anterior não ocupa a folha inteira e ele pode dividir a página). Até a versão 48, era o "só este: página nova".
  const naMesmaPagina = elementos.map(
    (el, i) => i > 0 && !el.quebraAntes && paginaNovaPodeSair(elementos[i - 1].tipo, el.tipo, modelo),
  );

  // O texto em página nova, menos depois da página de título no alto da página (MLA) e, no artigo em ABNT
  // (NBR 6022), depois de um elemento que não ocupa a folha (o resumo).
  const ultimo = elementos[n - 1];
  const textoEmPaginaNova = forma.abertura.textoEmPaginaNova;
  const semPaginaNova =
    textoEmPaginaNova === "não" ||
    (textoEmPaginaNova === "menos em artigo" && comoArtigo(tipoDoTrabalho));
  const textoNaMesmaPagina =
    !!ultimo &&
    ((ultimo.tipo === "paginaDeTitulo" && !paginaDeTituloPropria(modelo)) ||
      (semPaginaNova && !ocupaAFolha(ultimo.tipo, modelo)));

  // Frente e verso: cada elemento começa no anverso (página ímpar); a ficha fica no verso da folha de rosto (NBR 14724).
  const impar = (i: number, quebra: boolean) =>
    frenteEVerso &&
    quebra &&
    !(
      elementos[i - 1]?.tipo === "folhaDeRosto" &&
      elementos[i]?.tipo === "fichaCatalografica"
    );

  // A capa não conta (NBR 14724): a página seguinte é a 1. A página em branco solta antes da folha de rosto também
  // não conta: a folha de rosto volta a ser a 1.
  const rostoDepois = (i: number) =>
    elementos.slice(i + 1).some((x) => x.tipo === "folhaDeRosto");
  let brancaAntesDoRosto = false;
  // A ficha que não conta (NBR 14724; só de frente: em frente e verso, ela é o verso da folha de rosto e conta).
  const fichaNaoConta = paginaNaoContadaSai(
    modelo,
    forma.abertura.ficha.contada,
  );
  // O número da página de cada folha, enquanto todas as de antes ocupam uma página só.
  let numero: number | undefined = 1;
  const folhas = elementos.map((el, i): FolhaDaAbertura => {
    const depoisDaCapa = !contarACapa && elementos[i - 1]?.tipo === "capa";
    const rostoDepoisDaBranca =
      el.tipo === "folhaDeRosto" && brancaAntesDoRosto;
    if (el.tipo === "paginaEmBranco" && !contarACapa && rostoDepois(i))
      brancaAntesDoRosto = true;
    const recomecaEm1 = depoisDaCapa || rostoDepoisDaBranca;
    if (recomecaEm1 && numero !== undefined) numero = 1;
    const naoConta = el.tipo === "fichaCatalografica" && fichaNaoConta;
    const folha: FolhaDaAbertura = {
      elemento: el,
      naMesmaPagina: naMesmaPagina[i],
      temAlgoEmbaixo: i < n - 1 ? naMesmaPagina[i + 1] : textoNaMesmaPagina,
      emPaginaImpar: i > 0 && impar(i, !naMesmaPagina[i]),
      recomecaEm1,
      semNumero:
        (el.tipo === "capa" && !contarACapa) ||
        el.tipo === "paginaEmBranco" ||
        naoConta,
      ...(naoConta && numero !== undefined ? { seguinteEm: numero } : {}),
    };
    numero =
      numero !== undefined && !naoConta && FOLHA_DE_UMA_PAGINA.has(el.tipo)
        ? numero + 1
        : undefined;
    return folha;
  });
  return {
    folhas,
    texto: {
      paginaNova: n > 0 && !textoNaMesmaPagina,
      emPaginaImpar: n > 0 && frenteEVerso && !textoNaMesmaPagina,
      recomecaEm1: !contarACapa && ultimo?.tipo === "capa",
    },
  };
}
