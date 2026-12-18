// A conta do "fora da norma" (etapa 3d): quais valores de um bloco, ou do
// trabalho inteiro, saem da norma, e por quê. Serve ao selo "Fora da norma"
// e ao painel completo (a tela é da 3e).
//
// A comparação é sempre com a norma (a cópia do modelo do trabalho, sem as
// escolhas dele), nunca com o trabalho: um parágrafo que voltou ao justificado
// com "só este", num trabalho que pôs todos à esquerda, está dentro da norma.
//
// Um valor sai da norma quando:
//   - a norma o fixa (situação confirmada, dada por uma norma, não pelo Em
//     branco) e o valor que vale é outro;
//   - a norma oferece uma escolha (a APA: "Times New Roman 12 pt, Arial 11 pt…")
//     e o valor que vale não é uma das opções.
// Os valores ajustáveis e os do Em branco nunca saem da norma. A frase de
// aviso é a mesma que a janelinha mostra na hora da mudança (excecoes.ts).
//
// Decisão do Francisco (29/11/2026): o selo de cada bloco conta só o "só
// este"; o que veio de "Todos os iguais" aparece uma vez, na lista do
// trabalho todo e no painel, linha a linha. As duas contas estão aqui.

import { textoDe } from "../documento/lista";
import { aberturaNaTela } from "../forma/abertura-na-lista";
import { ehFolhaMontada, FAIXAS, textosDosBlocos, type Documento, type Excecoes, type NomeDaFaixa } from "../documento/modelo";
import { normalizar } from "../perfis/texto";
import { ELEMENTO_DA_ABERTURA, ELEMENTO_DO_TITULO_REPETIDO } from "../forma/abertura";
import { elementoDaPeca } from "../forma/pecas";
import { atalho as definicaoDoAtalho, propriedade as definicaoDaPropriedade } from "./elementos";
import { avisoDeEscolha, avisoDeNorma, ELEMENTO_DA_NOTA, elementoDoBloco, valorNoBloco } from "./excecoes";
import { deOndeVem, valorEfetivo } from "./herdar";
import type { ModeloResolvido, ValorNoModelo } from "./tipos";
import { ehComoNoTexto } from "./valores";

/** De onde veio o valor que sai da norma. */
export type VeioDe = "só este" | "todos os iguais";

export interface ValorForaDaNorma {
  /** O elemento onde o valor vale ("paragrafo", "titulos.nivel2", "texto"). */
  elemento: string;
  /** A propriedade, ou o atalho quando a norma escolhe em par ("fonte e tamanho"). */
  propriedade: string;
  /** O valor que vale ("à esquerda", "Arial 14 pt"). */
  valor: string;
  /** O que a norma pede: o valor fixo, ou as opções que ela oferece. */
  pedido: string;
  /** O valor da norma que o "Voltar ao modelo" escreve: o fixo, ou, quando ela oferece opções, a primeira (o padrão dela). */
  daNorma: string;
  /** O modelo que pede ("ABNT", "APA"). */
  norma: string;
  /** A origem do que a norma pede ("NBR 14724:2024 (UFV 2026)"). */
  origem: string;
  veioDe: VeioDe;
  /** A frase para a pessoa, a mesma da janelinha. */
  aviso: string;
}

/**
 * Compara o valor que vale (`final`) com a norma. Quando a norma escolhe em
 * par por um atalho (a fonte e o tamanho da APA) e o valor veio do mesmo
 * atalho, a comparação é a do par; senão, a da propriedade.
 */
function comparar(base: ModeloResolvido, modelo: ModeloResolvido, elemento: string, propriedade: string, escrito: ValorNoModelo, veioDe: VeioDe): ValorForaDaNorma | undefined {
  const daNorma = valorEfetivo(base, elemento, propriedade);
  if (!daNorma) return undefined;
  // R6k-3: "como no texto" compara o número que vale (o do Texto), não a palavra: na ABNT, a citação longa "como no
  // texto" sai da norma com o texto em 12 pt (a norma pede 10 pt) e fica nela com o texto em 10 pt.
  const final = ehComoNoTexto(escrito.valor) ? (valorEfetivo(modelo, elemento, propriedade) ?? escrito) : escrito;
  if (final.atalho && daNorma.atalho === final.atalho) {
    const onde = deOndeVem(base, elemento, propriedade)!;
    const parDaNorma = base.atalhos.get(onde)?.get(final.atalho);
    const parFinal = modelo.atalhos.get(deOndeVem(modelo, elemento, propriedade) ?? onde)?.get(final.atalho);
    if (parDaNorma && parFinal) {
      const aviso = avisoDeEscolha(parDaNorma, parFinal.texto) ?? avisoDeNorma(base, parDaNorma, parFinal.texto);
      return aviso ? item(onde, final.atalho, parFinal.texto, parDaNorma, veioDe, aviso) : undefined;
    }
  }
  const aviso = avisoDeNorma(base, daNorma, final.texto) ?? avisoDeEscolha(daNorma, final.texto);
  return aviso ? item(elemento, propriedade, final.texto, daNorma, veioDe, aviso) : undefined;
}

function item(elemento: string, propriedade: string, valor: string, daNorma: ValorNoModelo, veioDe: VeioDe, aviso: string): ValorForaDaNorma {
  const pedido = daNorma.situacao.tipo === "escolha" ? daNorma.situacao.opcoes.join(", ") : daNorma.texto;
  return { elemento, propriedade, valor, pedido, daNorma: daNorma.texto, norma: daNorma.de, origem: daNorma.origem, veioDe, aviso };
}

/**
 * O que sai da norma num bloco, pelo "só este" dele (o selo do bloco).
 * `base` é a cópia do modelo do trabalho, sem as escolhas; `modelo`, com elas.
 */
export function foraDaNormaNoBloco(base: ModeloResolvido, modelo: ModeloResolvido, elemento: string, excecoes: Excecoes | undefined): ValorForaDaNorma[] {
  if (!excecoes) return [];
  const saida: ValorForaDaNorma[] = [];
  for (const propriedade of Object.keys(excecoes)) {
    const final = valorNoBloco(modelo, elemento, propriedade, excecoes);
    const fora = final && comparar(base, modelo, elemento, propriedade, final, "só este");
    if (fora) saida.push(fora);
  }
  return saida;
}

/**
 * O que sai da norma pelas escolhas do trabalho ("Todos os iguais"), uma vez
 * por escolha: uma escolha de atalho (a fonte e o tamanho em par) conta uma
 * vez só, mesmo escrevendo duas propriedades.
 */
export function foraDaNormaNasEscolhas(base: ModeloResolvido, modelo: ModeloResolvido, camada = "este trabalho"): ValorForaDaNorma[] {
  const saida: ValorForaDaNorma[] = [];
  const vistos = new Set<string>();
  for (const [elemento, props] of modelo.valores) {
    for (const [propriedade, final] of props) {
      if (final.de !== camada) continue;
      if (!definicaoDaPropriedade(elemento, propriedade) && !definicaoDoAtalho(elemento, propriedade)) continue;
      const fora = comparar(base, modelo, elemento, propriedade, final, "todos os iguais");
      if (!fora) continue;
      const chave = `${fora.elemento}|${normalizar(fora.propriedade)}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      saida.push(fora);
    }
  }
  return saida;
}

/** Onde fica o bloco de um valor fora da norma: no texto, na Abertura, numa peça ou numa nota. */
export type LugarDoBloco =
  | { parte: "texto"; bloco: number }
  | { parte: "nota"; bloco: number; nota: number }
  | { parte: "abertura"; bloco: number }
  | { parte: "peça"; bloco: number; faixa: NomeDaFaixa; peca: number }
  /** O título repetido no começo do texto (etapa 3j): fica antes do primeiro bloco. */
  | { parte: "tituloRepetido"; bloco: 0 };

export interface ForaDaNormaNoTrabalho {
  /** As escolhas do trabalho ("Todos os iguais") que saem da norma. */
  escolhas: ValorForaDaNorma[];
  /** Os blocos com "só este" fora da norma, cada um com o lugar dele. */
  blocos: Array<{ lugar: LugarDoBloco; elemento: string; itens: ValorForaDaNorma[] }>;
}

/** Tudo o que sai da norma no trabalho: as escolhas e o "só este" de cada bloco, da Abertura ao fim do texto. */
export function foraDaNormaNoTrabalho(base: ModeloResolvido, modelo: ModeloResolvido, documento: Documento): ForaDaNormaNoTrabalho {
  const blocos: ForaDaNormaNoTrabalho["blocos"] = [];
  const juntar = (lugar: LugarDoBloco, elemento: string, excecoes: Excecoes | undefined) => {
    const itens = foraDaNormaNoBloco(base, modelo, elemento, excecoes);
    if (itens.length) blocos.push({ lugar, elemento, itens });
  };
  // R3g-1: a Abertura como as telas de hoje a mostram (a quebra que foge da norma é o "só este: página nova" da peça).
  const naTela = aberturaNaTela(documento, modelo);
  naTela.abertura.blocos.forEach((b, i) => {
    juntar({ parte: "abertura", bloco: i }, ELEMENTO_DA_ABERTURA[b.tipo], b.excecoes);
    if (ehFolhaMontada(b) && b.faixas) {
      const folha = b.tipo === "paginaDeTitulo" ? "paginaDeTitulo" : "capa";
      for (const faixa of FAIXAS) b.faixas[faixa].forEach((p, k) => juntar({ parte: "peça", bloco: i, faixa, peca: k }, elementoDaPeca(p, folha), p.excecoes));
    }
  });
  // Etapa 3j: o "só este" do título repetido no começo do texto (na APA, "não repetir" sai da norma).
  juntar({ parte: "tituloRepetido", bloco: 0 }, ELEMENTO_DO_TITULO_REPETIDO, naTela.tituloRepetido?.excecoes);
  textoDe(documento).forEach((b, i) => {
    const elemento = elementoDoBloco(b);
    if (elemento && "excecoes" in b) juntar({ parte: "texto", bloco: i }, elemento, b.excecoes);
    let k = 0;
    for (const trechos of textosDosBlocos([b])) {
      for (const t of trechos) if ("nota" in t) juntar({ parte: "nota", bloco: i, nota: k++ }, ELEMENTO_DA_NOTA, t.nota.excecoes);
    }
  });
  return { escolhas: foraDaNormaNasEscolhas(base, modelo), blocos };
}
