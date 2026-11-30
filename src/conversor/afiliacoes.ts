// As afiliações dos autores (etapa 3k-1b): que número (APA) ou asterisco
// (ABNT, NBR 6022) cada afiliação recebe e que marcas cada autor leva. Funções
// puras, usadas pelo PDF (typst.ts, pelas peças de pecas.ts), pela tela
// (3k-2) e, na etapa 6, pelo Word, para os três mostrarem o mesmo.
//
// As regras (escolhas do Francisco, 30/11/2026):
//   - os números seguem a ordem dos autores: o 1 é a primeira afiliação do
//     primeiro autor, e assim por diante; nunca sai um 2 antes de um 1. As
//     afiliações de ninguém vêm depois, na ordem em que a pessoa escreveu;
//   - na lista (APA 7, 2.6), os números só aparecem quando os autores têm
//     afiliações diferentes: se todos têm as mesmas (ou se é um autor só, com
//     duas), cada afiliação sai na sua linha, sem número. A revista que pede
//     os números sempre muda "números" no modelo;
//   - na nota de rodapé (NBR 6022:2018: os dados de vínculo em nota, com uma
//     chamada própria, diferente da das notas do texto), as marcas são *, †,
//     ‡ e § (depois **, ††...), a sequência que o Word também tem pronta
//     (formato "chicago" das notas), e aparecem sempre.
//   - sem a lista de afiliações nos dados, a afiliação é "Curso, Instituição",
//     de todos os autores (o caso simples, como até a versão 15).

import type { DadosDoTrabalho } from "../documento/modelo";
import { FORMAS_DAS_AFILIACOES, QUANDO_NUMERAR_AS_AFILIACOES } from "../modelos/elementos";
import { afiliacaoDoTrabalho } from "./abertura";

export { FORMAS_DAS_AFILIACOES, QUANDO_NUMERAR_AS_AFILIACOES };
export type FormaDasAfiliacoes = (typeof FORMAS_DAS_AFILIACOES)[number];
export type QuandoNumerarAsAfiliacoes = (typeof QUANDO_NUMERAR_AS_AFILIACOES)[number];

/** As marcas da nota de rodapé, como no Word ("chicago"): *, †, ‡, §, e depois dobradas. */
const SIMBOLOS = ["*", "†", "‡", "§"];

/** A marca da afiliação de posição `n` (0 é a primeira): "1", "2"... ou "*", "†"... */
export function marcaDaAfiliacao(n: number, forma: FormaDasAfiliacoes): string {
  if (forma === "lista com números") return String(n + 1);
  return SIMBOLOS[n % SIMBOLOS.length].repeat(Math.floor(n / SIMBOLOS.length) + 1);
}

/** Uma afiliação como sai: a marca (vazia quando não há marcas), o texto e de quem ela é. */
export interface AfiliacaoComMarca {
  marca: string;
  texto: string;
  /** Os autores dela, pela posição em DadosDoTrabalho.autores. */
  autores: number[];
}

export interface AfiliacoesDoTrabalho {
  forma: FormaDasAfiliacoes;
  /** Se os autores levam as marcas (e as afiliações, a marca na frente). */
  comMarcas: boolean;
  /** As afiliações na ordem das marcas (a dos autores). Vazia: o trabalho não tem afiliação. */
  afiliacoes: AfiliacaoComMarca[];
  /** As afiliações de cada autor (pela posição em DadosDoTrabalho.autores), como posições em `afiliacoes`, em ordem. */
  dosAutores: number[][];
}

/**
 * As afiliações do trabalho com as marcas, pela ordem dos autores. Os autores
 * sem nome não contam (não saem na folha). Na nota de rodapé, uma afiliação de
 * ninguém não sai (a nota não teria chamada).
 */
export function afiliacoesDoTrabalho(d: DadosDoTrabalho, forma: FormaDasAfiliacoes, numeros: QuandoNumerarAsAfiliacoes = "quando as afiliações dos autores são diferentes"): AfiliacoesDoTrabalho {
  const comNome = d.autores.flatMap((a, i) => (a.trim() ? [i] : []));
  const escritas = (d.afiliacoes ?? []).map((a) => ({ texto: a.texto.trim().replace(/\s+/g, " "), autores: a.autores })).filter((a) => a.texto);
  const simples = afiliacaoDoTrabalho(d);
  const base = d.afiliacoes?.length ? escritas : simples ? [{ texto: simples, autores: [] as number[] }] : [];
  // Ninguém ligado a nenhuma afiliação: todas são de todos (o caso simples, ou um autor com duas).
  const semLigacao = base.every((a) => !a.autores.some((i) => comNome.includes(i)));
  const de = base.map((a) => (semLigacao ? comNome : a.autores.filter((i) => comNome.includes(i))));

  // A ordem: a primeira vez que cada afiliação aparece, autor por autor; depois as de ninguém.
  const ordem: number[] = [];
  for (const autor of comNome) base.forEach((_, k) => de[k].includes(autor) && !ordem.includes(k) && ordem.push(k));
  if (forma === "lista com números") base.forEach((_, k) => !ordem.includes(k) && ordem.push(k));

  const todasDeTodos = ordem.every((k) => comNome.every((autor) => de[k].includes(autor)));
  const comMarcas = ordem.length > 0 && (forma === "nota de rodapé" || numeros === "sempre" || !todasDeTodos);
  const afiliacoes = ordem.map((k, n) => ({ marca: comMarcas ? marcaDaAfiliacao(n, forma) : "", texto: base[k].texto, autores: de[k] }));
  const dosAutores = d.autores.map((_, autor) => ordem.flatMap((k, n) => (de[k].includes(autor) ? [n] : [])));
  return { forma, comMarcas, afiliacoes, dosAutores };
}

/** O separador entre as marcas de um autor: vírgula entre números ("1,2"), nada entre símbolos ("*†"). */
export const separadorDasMarcas = (forma: FormaDasAfiliacoes) => (forma === "lista com números" ? "," : "");

const SOBRESCRITOS: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", ",": "˒" };

/** As marcas como letras sobrescritas, para a tela ("¹˒²"): os símbolos ficam como estão. */
export function marcasEmSobrescrito(marcas: string[], forma: FormaDasAfiliacoes): string {
  return [...marcas.join(separadorDasMarcas(forma))].map((c) => SOBRESCRITOS[c] ?? c).join("");
}
