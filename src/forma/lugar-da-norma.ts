// O lugar da norma de cada peça da Abertura (R3g-1). Desde a versão 49, a
// Abertura é a parte de cima da lista do trabalho, e a pessoa pode, um dia (a
// tela é da etapa 6), pôr uma peça fora da ordem da norma ou tirar uma quebra
// de página: o motor monta a Abertura na ordem dos blocos
// (forma/abertura.ts, elementosDaAbertura), e daqui sai o que a norma faria,
// para a marca de "diferente" no "Ver elementos" e para o lugar em que uma
// peça nova entra ("Lugar da norma", "+ Adicionar").
//
// A ordem da norma é a da NBR 14724:2024, 4.2.1 (ORDEM_DA_ABERTURA), a mesma
// em todos os modelos: a APA só pede a página de título e os resumos, que
// ficam nessa mesma ordem. A página em branco não tem lugar: ela fica presa à
// peça de cima (3n-1b). A página nova antes de cada peça vem do modelo
// (Abertura › página nova); onde a norma a força (antes da capa, depois da
// dedicatória...), a quebra é fixa: com ou sem ela na lista, a página nova sai.

import {
  ORDEM_DA_ABERTURA,
  ondeEntraNaOrdem,
  type BlocoNaAbertura,
  type PecaDaAbertura,
  type TipoDaAbertura,
  type TipoDeTrabalho,
} from "../documento/modelo";
import { ehPecaDaAbertura, ehTituloRepetido } from "../documento/lista";
import type { ModeloResolvido } from "../modelos/tipos";
import { comecaEmPaginaNovaNaAbertura, paginaNovaPodeSair, PODEM_FICAR_SEM_PAGINA_NOVA } from "./abertura";

/** Onde a norma põe uma peça da Abertura. */
export interface LugarDaNorma {
  /** A posição na ordem da norma (ORDEM_DA_ABERTURA). Ausente: a peça solta (a página em branco), presa à de cima. */
  ordem?: number;
  /** A norma põe a peça numa página nova (a quebra antes dela, na lista). */
  paginaNova: boolean;
  /** A página nova antes dela sai sempre: a quebra não se tira (a peça nunca divide a página com a de cima). */
  quebraFixa: boolean;
}

/** O lugar da norma de uma peça, no modelo do trabalho (R8f: com o tipo do trabalho, para a página nova "menos em artigo"). */
export function lugarDaNorma(modelo: ModeloResolvido, tipo: TipoDaAbertura, tipoDoTrabalho?: TipoDeTrabalho): LugarDaNorma {
  const ordem = (ORDEM_DA_ABERTURA as readonly string[]).indexOf(tipo);
  return {
    ...(ordem >= 0 ? { ordem } : {}),
    paginaNova: comecaEmPaginaNovaNaAbertura(modelo, tipo, undefined, tipoDoTrabalho),
    quebraFixa: !PODEM_FICAR_SEM_PAGINA_NOVA.has(tipo),
  };
}

/**
 * A quebra entre duas peças seguidas é fixa: a página nova sai mesmo sem ela,
 * porque a de cima ocupa a folha inteira (a capa, a folha de rosto, a
 * dedicatória, a epígrafe...) ou a de baixo não divide a página (a errata, a
 * folha de aprovação...).
 */
export function quebraFixa(anterior: TipoDaAbertura, tipo: TipoDaAbertura, modelo: ModeloResolvido): boolean {
  return !paginaNovaPodeSair(anterior, tipo, modelo);
}

/** As peças da Abertura da lista, com o índice de cada uma na lista e se há uma quebra logo antes dela. */
function pecasComLugar(abertura: readonly BlocoNaAbertura[]): { peca: PecaDaAbertura; indice: number; quebraAntes: boolean }[] {
  const saida: { peca: PecaDaAbertura; indice: number; quebraAntes: boolean }[] = [];
  abertura.forEach((b, indice) => {
    if (ehPecaDaAbertura(b)) saida.push({ peca: b, indice, quebraAntes: abertura[indice - 1]?.tipo === "quebra" });
  });
  return saida;
}

/**
 * As peças fora da ordem da norma (os índices na lista da Abertura): as que
 * vêm depois de uma peça que a norma põe depois delas. A página em branco não
 * tem lugar, e nunca está fora dele.
 */
export function foraDaOrdemDaNorma(abertura: readonly BlocoNaAbertura[]): number[] {
  const posicao = (tipo: string) => (ORDEM_DA_ABERTURA as readonly string[]).indexOf(tipo);
  let maior = -1;
  const fora: number[] = [];
  for (const { peca, indice } of pecasComLugar(abertura)) {
    const p = posicao(peca.tipo);
    if (p < 0) continue;
    if (p < maior) fora.push(indice);
    else maior = p;
  }
  return fora;
}

/**
 * As peças cuja página nova não é a da norma (os índices na lista da
 * Abertura): a quebra antes delas foi tirada onde a norma a põe, ou posta onde
 * a norma não a põe. A primeira peça e as de quebra fixa nunca contam.
 */
export function quebrasForaDaNorma(abertura: readonly BlocoNaAbertura[], modelo: ModeloResolvido, tipoDoTrabalho?: TipoDeTrabalho): number[] {
  const pecas = pecasComLugar(abertura);
  return pecas.flatMap(({ peca, indice, quebraAntes }, i) => {
    if (i === 0 || quebraFixa(pecas[i - 1].peca.tipo, peca.tipo, modelo)) return [];
    return quebraAntes !== lugarDaNorma(modelo, peca.tipo, tipoDoTrabalho).paginaNova ? [indice] : [];
  });
}

/**
 * A Abertura da lista com uma peça nova no lugar da norma: antes da primeira
 * peça que a norma põe depois dela (a página em branco, logo depois da capa),
 * com a quebra antes dela quando a norma pede página nova. O título repetido
 * continua no fim. `ordemDasListas`: as espécies das listas de ilustrações na
 * ordem do modelo (adicionarAAbertura).
 */
export function comPecaNoLugarDaNorma(abertura: readonly BlocoNaAbertura[], nova: PecaDaAbertura, modelo: ModeloResolvido, ordemDasListas?: readonly string[], tipoDoTrabalho?: TipoDeTrabalho): BlocoNaAbertura[] {
  const pecas = pecasComLugar(abertura);
  const n = ondeEntraNaOrdem(
    pecas.map((p) => p.peca),
    nova,
    ordemDasListas,
  );
  // O lugar na lista: antes da quebra da peça de baixo (ela é dessa peça), ou no fim das peças (antes do título repetido).
  const fim = abertura.findIndex(ehTituloRepetido);
  const lugar = n < pecas.length ? pecas[n].indice - (pecas[n].quebraAntes ? 1 : 0) : fim === -1 ? abertura.length : fim;
  const quebra: BlocoNaAbertura[] = n > 0 && lugarDaNorma(modelo, nova.tipo, tipoDoTrabalho).paginaNova ? [{ tipo: "quebra" }] : [];
  const saida = [...abertura.slice(0, lugar), ...quebra, nova, ...abertura.slice(lugar)];
  // Entrando no começo, a peça de baixo, que era a primeira, ganha a quebra que a norma põe antes dela.
  if (n === 0 && pecas.length && lugarDaNorma(modelo, pecas[0].peca.tipo, tipoDoTrabalho).paginaNova) saida.splice(lugar + 1, 0, { tipo: "quebra" });
  return saida;
}
