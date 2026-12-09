// As folhas da Abertura na página (6b-1a): onde cada elemento começa (na
// página do elemento de cima, numa página nova ou, em frente e verso, numa
// página ímpar), onde a contagem das páginas recomeça e quais páginas não
// mostram o número. Até a 6b-1a, estas regras moravam dentro do conversor do
// Typst (`aberturaParaTypst`); agora o Typst e o Word leem as mesmas, e o
// Word faz de cada folha uma seção dele.
//
// Fica de fora, por enquanto: a ficha catalográfica que não conta (a 6b-1b a
// põe aqui, para o Word; o Typst a trata em `fichaParaTypst`).

import type { Documento, Excecoes, TipoDeTrabalho } from "../documento/modelo";
import { entraNaListaDeIlustracoes, numerarIlustracoes } from "../modelos/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { comecaEmPaginaNovaNaAbertura, elementosDaAbertura, ocupaAFolha, paginaDeTituloPropria, paginaNovaPodeSair, type ElementoDaAbertura } from "./abertura";
import type { FormaResolvida } from "./index";

/** Um elemento da Abertura na página. */
export interface FolhaDaAbertura {
  elemento: ElementoDaAbertura;
  /** Fica na página do elemento de cima, sem página nova antes (dois resumos na mesma página). O primeiro, não. */
  naMesmaPagina: boolean;
  /** Em frente e verso, começa numa página ímpar (a página nova antes dele é "página ímpar"). */
  emPaginaImpar: boolean;
  /** A contagem das páginas recomeça em 1 nele (depois da capa que não conta; a folha de rosto depois da página em branco solta). */
  recomecaEm1: boolean;
  /** A página dele não mostra o número, nem quando a parte o mostra (a capa que não conta, a página em branco). */
  semNumero: boolean;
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
export function elementosQueSaem(doc: Documento, modelo: ModeloResolvido): ElementoDaAbertura[] {
  const numeros = numerarIlustracoes(doc.blocos, modelo);
  return elementosDaAbertura(doc.abertura).filter(
    (el) =>
      (el.tipo !== "listaDeIlustracoes" || numeros.some((n) => entraNaListaDeIlustracoes(n, el.especie))) &&
      (el.tipo !== "listaDeTabelas" || numeros.some((n) => n.lista === "tabelas")),
  );
}

/** O "só este" de um elemento que pode ficar sem página nova. */
export function excecoesDoElemento(el: ElementoDaAbertura): Excecoes | undefined {
  switch (el.tipo) {
    case "resumo":
      return el.resumo.excecoes;
    case "agradecimentos":
    case "listaDeSiglas":
    case "listaDeSimbolos":
      return el.bloco.excecoes;
    case "sumario":
    case "listaDeIlustracoes":
    case "listaDeTabelas":
      return el.excecoes;
    default:
      return undefined;
  }
}

/** As folhas da Abertura na página, e como o texto começa depois dela. */
export function paginasDaAbertura(elementos: ElementoDaAbertura[], forma: FormaResolvida, tipoDoTrabalho: TipoDeTrabalho): PaginasDaAbertura {
  const modelo = forma.modelo;
  const frenteEVerso = forma.pagina.impressa.frenteEVerso;
  const contarACapa = forma.pagina.numeracao.contarACapa;
  const n = elementos.length;

  // Um elemento sem página nova ("só este") fica logo depois do anterior, se o anterior não ocupa a folha inteira.
  const naMesmaPagina = elementos.map(
    (el, i) => i > 0 && paginaNovaPodeSair(elementos[i - 1].tipo, el.tipo, modelo) && !comecaEmPaginaNovaNaAbertura(modelo, el.tipo, excecoesDoElemento(el)),
  );

  // O texto em página nova, menos depois da página de título no alto da página (MLA) e, no artigo em ABNT
  // (NBR 6022), depois de um elemento que não ocupa a folha (o resumo).
  const ultimo = elementos[n - 1];
  const textoEmPaginaNova = forma.abertura.textoEmPaginaNova;
  const semPaginaNova = textoEmPaginaNova === "não" || (textoEmPaginaNova === "menos em artigo" && tipoDoTrabalho === "artigo");
  const textoNaMesmaPagina = !!ultimo && ((ultimo.tipo === "paginaDeTitulo" && !paginaDeTituloPropria(modelo)) || (semPaginaNova && !ocupaAFolha(ultimo.tipo, modelo)));

  // Frente e verso: cada elemento começa no anverso (página ímpar); a ficha fica no verso da folha de rosto (NBR 14724).
  const impar = (i: number, quebra: boolean) => frenteEVerso && quebra && !(elementos[i - 1]?.tipo === "folhaDeRosto" && elementos[i]?.tipo === "fichaCatalografica");

  // A capa não conta (NBR 14724): a página seguinte é a 1. A página em branco solta antes da folha de rosto também
  // não conta: a folha de rosto volta a ser a 1.
  const rostoDepois = (i: number) => elementos.slice(i + 1).some((x) => x.tipo === "folhaDeRosto");
  let brancaAntesDoRosto = false;
  const folhas = elementos.map((el, i): FolhaDaAbertura => {
    const depoisDaCapa = !contarACapa && elementos[i - 1]?.tipo === "capa";
    const rostoDepoisDaBranca = el.tipo === "folhaDeRosto" && brancaAntesDoRosto;
    if (el.tipo === "paginaEmBranco" && !contarACapa && rostoDepois(i)) brancaAntesDoRosto = true;
    return {
      elemento: el,
      naMesmaPagina: naMesmaPagina[i],
      emPaginaImpar: i > 0 && impar(i, !naMesmaPagina[i]),
      recomecaEm1: depoisDaCapa || rostoDepoisDaBranca,
      semNumero: (el.tipo === "capa" && !contarACapa) || el.tipo === "paginaEmBranco",
    };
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
