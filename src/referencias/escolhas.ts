// "Escolhas do autor": as regras de citação e referência que o modelo deixa
// como escolha (situação "escolha"). O modelo traz as opções e o padrão; o
// trabalho guarda só o que a pessoa trocou, em ajustes[norma] (no .apud).
// Funções puras, sem tela.
//
// Desde a 5c (decisão 11), as Escolhas do autor são parte da lista única de
// regras (modelos/citacoes.ts): o nome curto e a explicação de cada uma ficam
// junto da regra (`naTela`), e a tela segue a ordem da lista (os autores, o
// ano e a página, as expressões, a lista de referências), e não a ordem em
// que os modelos escrevem as regras. O Apud não escreve regra de norma aqui.

import type { AjustesDoTrabalho } from "../arquivos/formato";
import { REGRAS_DE_CITACAO } from "../modelos/citacoes";
import { notaDoEstilo } from "../modelos/notas-das-regras";
import { normalizar } from "../perfis/texto";
import type { PerfilResolvido } from "../perfis/tipos";

export interface EscolhaDoAutor {
  /** A chave da regra no perfil, como o .apud guarda. */
  chave: string;
  nome: string;
  explicacao: string;
  opcoes: string[];
  /** A opção do perfil. */
  padrao: string;
  /** A opção que vale hoje neste trabalho (o padrão, se a pessoa não trocou). */
  atual: string;
  /** Neste estilo, a regra não muda nada (5c-2; modelos/notas-das-regras.ts). */
  nota?: string;
  /** O que a pessoa lê em cada opção, quando não é a própria opção ("Como citar", 14b-2). */
  rotulos?: Record<string, string>;
  /** O grupo em que a escolha aparece na tela ("Notas", 14e): as escolhas seguidas do mesmo grupo ficam juntas. */
  grupo?: string;
  /** "texto": a escolha é um texto livre (o título das notas de fim), e não uma opção entre várias. `atual` é o texto. */
  tipo?: "texto";
}

/** A primeira letra em maiúscula, para a opção aparecer como "Por extenso". */
export const comInicialMaiuscula = (s: string) => s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1);

/**
 * As escolhas do autor de uma norma, na ordem da lista única de regras.
 * Recebe o perfil sem ajustes (o padrão) e os ajustes do trabalho para essa
 * norma. Um ajuste que não é uma das opções (arquivo editado à mão) é
 * ignorado: vale o padrão.
 */
export function escolhasDoAutor(base: PerfilResolvido, ajustes: Record<string, string> = {}): EscolhaDoAutor[] {
  const dados = new Map(Object.entries(ajustes).map(([k, v]) => [normalizar(k), v]));
  const saida: EscolhaDoAutor[] = [];
  // O estilo que vale no trabalho: o pronto que ele escolheu em "Como citar" (14b-2) ou o do modelo.
  const estilo = dados.get(normalizar("estilo csl")) ?? base.regras.get("estilo csl")?.texto;
  for (const definicao of REGRAS_DE_CITACAO) {
    const regra = base.regras.get(definicao.nome);
    if (!regra || regra.situacao.tipo !== "escolha") continue;
    const opcoes = regra.situacao.opcoes;
    const ajustado = dados.get(regra.chave);
    saida.push({
      chave: regra.chave,
      nome: definicao.naTela?.nome ?? comInicialMaiuscula(regra.chave),
      explicacao: definicao.naTela?.explicacao ?? "",
      opcoes,
      padrao: regra.texto,
      atual: ajustado !== undefined && opcoes.includes(ajustado) ? ajustado : regra.texto,
    });
    const nota = notaDoEstilo(regra.chave, estilo);
    if (nota) saida[saida.length - 1].nota = nota;
  }
  return saida;
}

/**
 * Os ajustes do trabalho depois de uma escolha. Escolher o padrão tira o
 * ajuste (o trabalho guarda só o que difere do perfil). Não muda o objeto
 * recebido, e as escolhas das outras normas ficam como estavam.
 */
export function ajustesComEscolha(ajustes: AjustesDoTrabalho, norma: string, chave: string, valor: string, padrao: string): AjustesDoTrabalho {
  const daNorma = { ...(ajustes[norma] ?? {}) };
  for (const k of Object.keys(daNorma)) if (normalizar(k) === normalizar(chave)) delete daNorma[k];
  if (valor !== padrao) daNorma[chave] = valor;
  const saida = { ...ajustes };
  if (Object.keys(daNorma).length) saida[norma] = daNorma;
  else delete saida[norma];
  return saida;
}
