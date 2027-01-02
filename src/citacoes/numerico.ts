// O sistema numérico (parte 14a): o Apud numera as obras.
//
// Na ABNT, o sistema de chamada é uma regra do modelo ("sistema de chamada":
// autor-data ou numérico; na 14d, notas). No numérico, cada obra ganha um
// número, pela ordem da primeira citação no texto, e a mesma obra repete o
// número (NBR 10520:2023). A lista sai na ordem dos números, com o número na
// frente de cada referência.
//
// Quem numera é o Apud, e não o estilo CSL (decisão da 14a): o motor de
// citações já tem as obras na ordem da primeira citação (Motor.citadas), e o
// número é a posição da obra ali. Assim a conta é síncrona, refeita a cada
// pausa do editor, e arrastar um parágrafo renumera tudo sozinho: tudo se
// remonta a partir do documento. O abnt.csl continua escrevendo o texto de
// cada referência, com as regras do modelo por cima.
//
// Vale nos estilos do Apud (abnt.csl e apa.csl). Num estilo importado de uma
// revista, quem numera é o próprio estilo (o Vancouver, o IEEE; parte 14a-2):
// o estilo manda, seja qual for a regra (`estiloNumerado`).
//
// Só conta, sem tela.

import type { PerfilResolvido } from "../perfis";
import { FORMAS_DO_NUMERO, LeitorDeCitacoes, SISTEMAS_DE_CHAMADA } from "../modelos/citacoes";
import { formaDosDados } from "./preparar";

export type FormaDoNumero = (typeof FORMAS_DO_NUMERO)[keyof typeof FORMAS_DO_NUMERO];

/** O modelo pede o sistema numérico (a regra, seja qual for o estilo). */
export const pedeONumerico = (regras: LeitorDeCitacoes): boolean => regras.e("sistema de chamada", SISTEMAS_DE_CHAMADA.numerico);

/**
 * O Apud numera as citações e a lista: o modelo pede o numérico e o estilo é
 * um dos do Apud. Num estilo importado, é o estilo que decide (14a-2).
 */
export function numeraPeloApud(perfil: PerfilResolvido): boolean {
  return formaDosDados(perfil) !== "csl" && pedeONumerico(new LeitorDeCitacoes(perfil));
}

/** O número de cada obra da lista: a posição dela na ordem da primeira citação, a partir de 1. */
export function numerosDasObras(naLista: readonly string[]): Map<string, number> {
  const numeros = new Map<string, number>();
  for (const id of naLista) if (!numeros.has(id)) numeros.set(id, numeros.size + 1);
  return numeros;
}

/** A forma do número na citação, pela regra. */
export function formaDoNumero(regras: LeitorDeCitacoes): FormaDoNumero {
  const valor = regras.texto("citação, forma do número");
  return (Object.values(FORMAS_DO_NUMERO) as string[]).includes(valor) ? (valor as FormaDoNumero) : FORMAS_DO_NUMERO.parenteses;
}

/** Os sinais em volta do número: "(" e ")", "[" e "]"; no sobrescrito, nenhum. */
export function sinaisDoNumero(forma: FormaDoNumero): [string, string] {
  if (forma === FORMAS_DO_NUMERO.colchetes) return ["[", "]"];
  if (forma === FORMAS_DO_NUMERO.sobrescrito) return ["", ""];
  return ["(", ")"];
}

/**
 * Os números de uma chamada com várias obras, em ordem crescente, sem repetir,
 * com os intervalos: três ou mais números seguidos viram "3-5"; dois seguidos
 * ficam separados, "1, 2". O traço é o da regra "citação, traço entre páginas".
 */
export function comIntervalos(numeros: readonly number[], traco: string): string {
  const ordenados = [...new Set(numeros)].sort((a, b) => a - b);
  const partes: string[] = [];
  for (let i = 0; i < ordenados.length; ) {
    let j = i;
    while (j + 1 < ordenados.length && ordenados[j + 1] === ordenados[j] + 1) j++;
    if (j - i >= 2) partes.push(`${ordenados[i]}${traco}${ordenados[j]}`);
    else for (let k = i; k <= j; k++) partes.push(String(ordenados[k]));
    i = j + 1;
  }
  return partes.join(", ");
}

/** O número na frente de uma referência da lista, na forma da regra "referências, forma do número": "1", "1.", "(1)", "[1]". */
export function numeroNaLista(numero: number, forma: string): string {
  return forma.replace("1", String(numero));
}

/**
 * O estilo CSL numera as obras (o Vancouver, o IEEE): a citação ou a lista usa
 * o número da citação (`citation-number`). Os estilos do Apud não o usam: neles
 * quem numera é o Apud.
 */
export function estiloNumerado(csl: string): boolean {
  return /\bvariable="citation-number"/.test(csl.replace(/<!--[\s\S]*?-->/g, ""));
}

/** O recado ao processador, num comentário do estilo: os números seguem a ordem das obras, e não a das citações (R27o-8). */
const NA_ORDEM_DAS_OBRAS = "<!-- números: na ordem das obras -->";
export const comOsNumerosNaOrdemDasObras = (csl: string): string => csl.replace(/<style\b[^>]*>/, (s) => `${s}\n  ${NA_ORDEM_DAS_OBRAS}`);
export const numerosNaOrdemDasObras = (csl: string): boolean => csl.includes(NA_ORDEM_DAS_OBRAS);

/**
 * O estilo numera as obras e põe o número da lista na margem da esquerda
 * (`second-field-align`, o Vancouver e o IEEE): o processador o devolve à parte
 * do resto da referência (ReferenciaPronta.margem). Num estilo que escreve o
 * número dentro do texto, o Apud não sabe onde ele acaba.
 */
export function numeraNaMargem(csl: string): boolean {
  const semComentarios = csl.replace(/<!--[\s\S]*?-->/g, "");
  return estiloNumerado(semComentarios) && /<bibliography\b[^>]*\bsecond-field-align="/.test(semComentarios);
}

/**
 * O trabalho sai no sistema numérico: nos estilos do Apud, pela regra "sistema
 * de chamada"; num estilo importado, pelo estilo (14a-2: o estilo manda). `csl`
 * é o estilo que monta (num dependente, o pai).
 */
export function saiNumerico(perfil: PerfilResolvido, csl?: string): boolean {
  if (formaDosDados(perfil) === "csl") return csl !== undefined && estiloNumerado(csl);
  return pedeONumerico(new LeitorDeCitacoes(perfil));
}

/**
 * O trabalho sai no numérico e o modelo não aceita notas de rodapé com ele
 * ("sistema numérico, com notas explicativas: não pode", a ABNT pela NBR
 * 10520:2023): o texto com notas ganha um aviso, sem impedir o PDF
 * (citacoes/todas.ts). Num estilo importado, o numérico é o do estilo (14a-2).
 */
export function numericoSemNotas(perfil: PerfilResolvido, csl?: string): boolean {
  return saiNumerico(perfil, csl) && new LeitorDeCitacoes(perfil).e("sistema numérico, com notas explicativas", "não pode");
}
