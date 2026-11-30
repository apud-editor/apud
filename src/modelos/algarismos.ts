// Algarismos romanos e letras, para o número dos títulos (etapa 3k-1a). Só as
// formas que o Word também tem: decimal (1), romano (I) e letra (A).

import type { FORMAS_DO_NUMERO_DO_TITULO } from "./elementos";

export type FormaDoNumeroDoTitulo = (typeof FORMAS_DO_NUMERO_DO_TITULO)[number];

const ROMANOS: Array<[number, string]> = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** O número em algarismos romanos maiúsculos ("IV"). Fora de 1 a 3999 ou zero, o número comum. */
export function numeroRomano(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return String(n);
  let resto = n;
  let saida = "";
  for (const [valor, letra] of ROMANOS) {
    while (resto >= valor) {
      saida += letra;
      resto -= valor;
    }
  }
  return saida;
}

/**
 * O número como letra maiúscula, como o Word: A a Z, depois AA, BB, CC...
 * (e não AA, AB). Zero e negativos ficam como número.
 */
export function numeroEmLetra(n: number): string {
  if (!Number.isInteger(n) || n < 1) return String(n);
  const letra = String.fromCharCode(65 + ((n - 1) % 26));
  return letra.repeat(Math.floor((n - 1) / 26) + 1);
}

/** O número de um título na forma pedida: "arábicos" (3), "romanos" (III) ou "letras" (C). */
export function numeroNaForma(n: number, forma: FormaDoNumeroDoTitulo): string {
  if (forma === "romanos") return numeroRomano(n);
  if (forma === "letras") return numeroEmLetra(n);
  return String(n);
}
