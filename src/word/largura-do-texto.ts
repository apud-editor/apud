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

function letras(quais: string, larguras: number[]): Record<string, number> {
  return Object.fromEntries([...quais].map((l, k) => [l, larguras[k]]));
}

/** As fontes sem serifa que o Apud conhece; as outras medem como a Times New Roman. */
const SEM_SERIFA = /arial|helvetica|liberation sans|calibri|carlito|verdana|tahoma|segoe|open sans|sans/i;

/** A largura estimada de um texto numa linha só, em pontos (`negrito`: um pouco mais larga, como a Times em negrito). */
export function larguraDoTexto(texto: string, fonte: string, tamanho: number, negrito = false): number {
  const t = SEM_SERIFA.test(fonte) ? SEM_SERIFA_ : SERIFADA;
  let milesimos = 0;
  for (const c of texto.normalize("NFD").replace(/[̀-ͯ]/g, "")) milesimos += t[c] ?? (/\p{Lu}/u.test(c) ? 722 : 500);
  return (milesimos / 1000) * tamanho * (negrito ? 1.05 : 1);
}
