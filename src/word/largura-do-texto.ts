// A largura estimada de um texto numa linha (6b-2a), para o que o Word mede e
// o Apud precisa saber antes: a coluna do rótulo nas listas de ilustrações e
// de tabelas ("Figura 10 – ") e a largura de partida das colunas da tabela "na
// largura do conteúdo" (o Word refaz a conta com o AutoAjuste; a estimativa só
// deixa o arquivo perto do que o Word vai mostrar, e o LibreOffice, que não
// refaz, também).
//
// As medidas são as larguras das letras da Times New Roman e da Arial (as do
// PostScript, em milésimos da letra; as fontes do Apud em `public/fontes` têm
// as mesmas); as outras fontes medem como a Times New Roman, e as sem serifa
// que o Apud conhece, como a Arial. A letra com acento mede como a sem acento.
// A Latin Modern (R22) é mais larga que a Times New Roman e tem as medidas dela,
// lidas dos arquivos de `public/fontes` (um teste confere): o normal e o negrito,
// que nela é 15% mais largo. A Latin Modern Sans (R27o-3), igual.

import { LATIN_MODERN, LATIN_MODERN_SANS, letraDoApud } from "../forma/letras";

/** As larguras de a-z, A-Z e de alguns sinais, em milésimos da letra. */
const SERIFADA: Record<string, number> = {
  ...letras("abcdefghijklmnopqrstuvwxyz", [444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500, 500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444]),
  ...letras("ABCDEFGHIJKLMNOPQRSTUVWXYZ", [722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722, 556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611]),
  ...letras("0123456789", Array(10).fill(500)),
  " ": 250,
  ".": 250,
  ",": 250,
  ":": 278,
  ";": 278,
  "-": 333,
  "–": 500,
  "—": 1000,
  "(": 333,
  ")": 333,
  "%": 833,
  "/": 278,
};

const SEM_SERIFA_: Record<string, number> = {
  ...letras("abcdefghijklmnopqrstuvwxyz", [556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500]),
  ...letras("ABCDEFGHIJKLMNOPQRSTUVWXYZ", [667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611]),
  ...letras("0123456789", Array(10).fill(556)),
  " ": 278,
  ".": 278,
  ",": 278,
  ":": 278,
  ";": 278,
  "-": 333,
  "–": 556,
  "—": 1000,
  "(": 333,
  ")": 333,
  "%": 889,
  "/": 278,
};

const LATIN_MODERN_: Record<string, number> = {
  ...letras("abcdefghijklmnopqrstuvwxyz", [500, 556, 444, 556, 444, 306, 500, 556, 278, 306, 528, 278, 833, 556, 500, 556, 528, 392, 394, 389, 556, 528, 722, 528, 528, 444]),
  ...letras("ABCDEFGHIJKLMNOPQRSTUVWXYZ", [750, 708, 722, 764, 681, 653, 785, 750, 361, 514, 778, 625, 917, 750, 778, 681, 778, 736, 556, 722, 750, 750, 1028, 750, 750, 611]),
  ...letras("0123456789", Array(10).fill(500)),
  " ": 333,
  ".": 278,
  ",": 278,
  ":": 278,
  ";": 278,
  "-": 333,
  "–": 500,
  "—": 1000,
  "(": 389,
  ")": 389,
  "%": 833,
  "/": 500,
};

const LATIN_MODERN_NEGRITO: Record<string, number> = {
  ...letras("abcdefghijklmnopqrstuvwxyz", [559, 639, 511, 639, 527, 351, 575, 639, 319, 351, 607, 319, 958, 639, 575, 639, 607, 474, 454, 447, 639, 607, 831, 607, 607, 511]),
  ...letras("ABCDEFGHIJKLMNOPQRSTUVWXYZ", [869, 818, 831, 882, 756, 724, 904, 900, 436, 594, 901, 692, 1092, 900, 864, 786, 864, 863, 639, 800, 885, 869, 1189, 869, 869, 703]),
  ...letras("0123456789", Array(10).fill(575)),
  " ": 383,
  ".": 319,
  ",": 319,
  ":": 319,
  ";": 319,
  "-": 383,
  "–": 575,
  "—": 1150,
  "(": 447,
  ")": 447,
  "%": 958,
  "/": 575,
};

const LATIN_MODERN_SANS_: Record<string, number> = {
  ...letras("abcdefghijklmnopqrstuvwxyz", [481, 517, 444, 517, 444, 306, 500, 517, 239, 267, 489, 239, 794, 517, 500, 517, 517, 342, 383, 361, 517, 461, 683, 461, 461, 435]),
  ...letras("ABCDEFGHIJKLMNOPQRSTUVWXYZ", [667, 667, 639, 722, 597, 569, 667, 708, 278, 472, 694, 542, 875, 708, 736, 639, 736, 646, 556, 681, 688, 667, 944, 667, 667, 611]),
  ...letras("0123456789", Array(10).fill(500)),
  " ": 333,
  ".": 278,
  ",": 278,
  ":": 278,
  ";": 278,
  "-": 333,
  "–": 500,
  "—": 1000,
  "(": 389,
  ")": 389,
  "%": 833,
  "/": 500,
};

const LATIN_MODERN_SANS_NEGRITO: Record<string, number> = {
  ...letras("abcdefghijklmnopqrstuvwxyz", [525, 561, 489, 561, 511, 336, 550, 561, 256, 286, 531, 256, 867, 561, 550, 561, 561, 372, 422, 404, 561, 500, 744, 500, 500, 476]),
  ...letras("ABCDEFGHIJKLMNOPQRSTUVWXYZ", [733, 733, 703, 794, 642, 611, 733, 794, 331, 519, 764, 581, 978, 794, 794, 703, 794, 703, 611, 733, 764, 733, 1039, 733, 733, 672]),
  ...letras("0123456789", Array(10).fill(550)),
  " ": 367,
  ".": 306,
  ",": 306,
  ":": 306,
  ";": 306,
  "-": 367,
  "–": 550,
  "—": 1100,
  "(": 428,
  ")": 428,
  "%": 1029,
  "/": 550,
};

function letras(quais: string, larguras: number[]): Record<string, number> {
  return Object.fromEntries([...quais].map((l, k) => [l, larguras[k]]));
}

/** As fontes sem serifa que o Apud conhece; as outras medem como a Times New Roman. */
const SEM_SERIFA = /arial|helvetica|liberation sans|calibri|carlito|verdana|tahoma|segoe|open sans|sans/i;

/** As medidas da letra e quanto o negrito a alarga (na Latin Modern, o negrito tem as medidas dele). */
function medidasDe(fonte: string, negrito: boolean): { t: Record<string, number>; vezes: number } {
  const doApud = letraDoApud(fonte);
  if (doApud === LATIN_MODERN) return { t: negrito ? LATIN_MODERN_NEGRITO : LATIN_MODERN_, vezes: 1 };
  if (doApud === LATIN_MODERN_SANS) return { t: negrito ? LATIN_MODERN_SANS_NEGRITO : LATIN_MODERN_SANS_, vezes: 1 };
  return { t: SEM_SERIFA.test(fonte) ? SEM_SERIFA_ : SERIFADA, vezes: negrito ? 1.05 : 1 };
}

/** A largura estimada de um texto numa linha só, em pontos (`negrito`: um pouco mais larga, como a Times em negrito). */
export function larguraDoTexto(texto: string, fonte: string, tamanho: number, negrito = false): number {
  const { t, vezes } = medidasDe(fonte, negrito);
  let milesimos = 0;
  for (const c of texto.normalize("NFD").replace(/[̀-ͯ]/g, "")) milesimos += t[c] ?? (/\p{Lu}/u.test(c) ? 722 : 500);
  return (milesimos / 1000) * tamanho * vezes;
}
