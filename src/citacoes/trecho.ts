// O trecho anotado que entra no trabalho (R15d): como ele se escreve no texto e com que citação. Contas puras, sem editor. Quem o
// põe no lugar é editor/usar-trecho.ts; quem lê a anotação, anotacoes/usar.ts.
//
// Quem decide é o modelo do trabalho: o trecho curto entra na frase, entre aspas; o longo vira uma Citação longa. A conta é a do
// aviso de citação curta que passou do limite (limite.ts), para o programa nunca pôr um trecho curto e avisar em seguida que ele é
// longo.

import type { Citacao, Localizador, TrechoDeTexto } from "../documento/modelo";
import { valorEfetivo } from "../modelos/herdar";
import { perfilDeCitacoes } from "../modelos/ponte";
import type { ModeloResolvido } from "../modelos/tipos";
import { normalizar as simples } from "../perfis/texto";
import { limiteDaCitacaoCurta, quantoPassou } from "./limite";

export interface TrechoNoTexto {
  /** Vira uma Citação longa; senão, entra na frase, num parágrafo só. */
  longo: boolean;
  paragrafos: TrechoDeTexto[][];
}

type Par = readonly [abre: string, fecha: string];
const DUPLAS: Par = ["“", "”"];
const SIMPLES: Par = ["‘", "’"];

/** As aspas de um modelo: em volta do trecho curto, dentro dele, e se a citação longa as leva. */
function aspasDoModelo(modelo: ModeloResolvido): { fora: Par; dentro: Par; noLongo: boolean } {
  const { regras } = perfilDeCitacoes(modelo);
  const diz = (nome: string, valor: string) => simples(regras.get(simples(nome))?.texto ?? "") === valor;
  const naLonga = (nome: string) => simples(valorEfetivo(modelo, "citacaoLonga", nome)?.texto ?? "") === "sim";
  return {
    fora: diz("citação curta, aspas", "simples") ? SIMPLES : DUPLAS,
    dentro: diz("citação curta, aspas internas", "duplas") ? DUPLAS : SIMPLES,
    noLongo: naLonga("citação longa, aspas") || naLonga("citação em bloco, aspas"),
  };
}

// ---- o texto, letra a letra, para as marcas acompanharem -----------------------------------------------------------------

interface Letra {
  c: string;
  marcas: TrechoDeTexto["marcas"];
}
const emLetras = (texto: readonly TrechoDeTexto[]): Letra[] => texto.flatMap((t) => [...t.texto].map((c) => ({ c, marcas: t.marcas })));

function emTrechos(letras: readonly Letra[]): TrechoDeTexto[] {
  const saida: TrechoDeTexto[] = [];
  for (const { c, marcas } of letras) {
    const ultimo = saida.at(-1);
    if (ultimo && (ultimo.marcas ?? []).join() === (marcas ?? []).join()) ultimo.texto += c;
    else saida.push({ texto: c, ...(marcas?.length ? { marcas: [...marcas] } : {}) });
  }
  return saida;
}

/** Sem espaço nas pontas, e com um só entre as palavras. */
function semSobras(letras: readonly Letra[]): Letra[] {
  const saida: Letra[] = [];
  for (const l of letras) {
    if (!/\s/.test(l.c)) saida.push(l);
    else if (saida.length && saida.at(-1)!.c !== " ") saida.push({ ...l, c: " " });
  }
  if (saida.at(-1)?.c === " ") saida.pop();
  return saida;
}

/** As aspas duplas de dentro do trecho viram as de dentro da norma. As retas se abrem no começo de uma palavra. */
const trocarAspas = (letras: readonly Letra[], [abre, fecha]: Par): Letra[] =>
  letras.map((l, i) => {
    if (l.c === "“" || l.c === "«") return { ...l, c: abre };
    if (l.c === "”" || l.c === "»") return { ...l, c: fecha };
    if (l.c !== '"') return l;
    const antes = letras[i - 1]?.c;
    return { ...l, c: antes === undefined || /[\s([{—–/“‘]/.test(antes) ? abre : fecha };
  });

/** Sem o ponto final: o da frase vem depois da citação. As reticências ficam. */
function semOPontoFinal(letras: Letra[]): Letra[] {
  let i = letras.length - 1;
  while (i >= 0 && /["”»’')\]]/.test(letras[i].c)) i--;
  return i > 0 && letras[i].c === "." && letras[i - 1].c !== "." ? letras.filter((_, j) => j !== i) : letras;
}

const entreAspas = (letras: readonly Letra[], [abre, fecha]: Par): Letra[] => [{ c: abre, marcas: undefined }, ...letras, { c: fecha, marcas: undefined }];

/** Como o trecho se escreve neste modelo. Nulo se ele está vazio. `soCurto`: numa nota, numa célula ou numa legenda. */
export function trechoNoTexto(texto: readonly TrechoDeTexto[], modelo: ModeloResolvido, soCurto = false): TrechoNoTexto | null {
  const letras = emLetras(texto);
  const aspas = aspasDoModelo(modelo);
  const curto = semOPontoFinal(trocarAspas(semSobras(letras), aspas.dentro));
  if (!curto.length) return null;
  const limite = limiteDaCitacaoCurta(perfilDeCitacoes(modelo));
  if (soCurto || !limite || quantoPassou(curto.map((l) => l.c).join(""), limite) === null) return { longo: false, paragrafos: [emTrechos(entreAspas(curto, aspas.fora))] };

  const paragrafos: Letra[][] = [[]];
  for (const l of letras) {
    if (l.c === "\n") paragrafos.push([]);
    else paragrafos.at(-1)!.push(l);
  }
  const cheios = paragrafos.map(semSobras).filter((p) => p.length);
  if (aspas.noLongo) {
    cheios.forEach((p, i) => (cheios[i] = trocarAspas(p, aspas.dentro)));
    cheios[0].unshift({ c: aspas.fora[0], marcas: undefined });
    cheios.at(-1)!.push({ c: aspas.fora[1], marcas: undefined });
  }
  return { longo: true, paragrafos: cheios.map(emTrechos) };
}

// ---- a citação ---------------------------------------------------------------------------------------------------------

/** De quem é o trecho, com os códigos do trabalho. */
export interface DeQuemEOTrecho {
  /** A obra que se leu. */
  obra: string;
  localizador?: Localizador;
  /** O trecho é de outra obra, que a lida transcreve: o autor e o ano dela, e a obra do trabalho, se ele a tem. */
  original?: string;
  referenciaOriginal?: string;
}

/** A citação direta do trecho: a comum, entre parênteses, ou a citação de citação. O destaque da pessoa leva a marca do grifo. */
export function citacaoDoTrecho(de: DeQuemEOTrecho, texto: readonly TrechoDeTexto[]): Citacao {
  const obra = { referencia: de.obra, ...(de.localizador ? { localizador: de.localizador } : {}), ...(texto.some((t) => t.marcas?.length && t.texto.trim()) ? { grifo: true as const } : {}) };
  const original = de.original?.trim();
  if (original) return { tipo: "apud", direta: true, original, ...(de.referenciaOriginal ? { referenciaOriginal: de.referenciaOriginal } : {}), obra };
  return { tipo: "parenteses", direta: true, obras: [obra] };
}

// ---- "No texto" ----------------------------------------------------------------------------------------------------------

/** As palavras de um texto, sem as aspas, os espaços e a pontuação, que mudam quando o trecho entra: " a memória é a condição ". */
export function soAsPalavras(texto: string): string {
  return ` ${(texto.toLocaleLowerCase("pt-BR").match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).join(" ")} `;
}

/** O que está entre aspas duplas num parágrafo. */
export const passagensEntreAspas = (texto: string): string[] => [...texto.matchAll(/[“"]([^“”"]+)[”"]/g)].map((m) => m[1]);
