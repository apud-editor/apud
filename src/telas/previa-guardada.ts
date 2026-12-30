// As últimas páginas que a Prévia mostrou (R18c): reaberta, ela as mostra na hora e as refaz por trás. Fica só na memória,
// enquanto o programa está aberto, e de um trabalho só: outro trabalho toma o lugar, e nunca vê as páginas do primeiro.

import type { NumeroDaFolha, PosicaoDoBloco } from "./acompanhar";

export interface PreviaGuardada {
  /** De que trabalho são as páginas. */
  trabalho: string;
  svg: string;
  posicoes: PosicaoDoBloco[];
  numeros: NumeroDaFolha[];
  avisoDaFonte: string | null;
  /** As equações que saíram menores, para caber na linha (R27a-1). */
  avisoDasLargas: string | null;
  /** O ponto das páginas que a pessoa olhava (em pt) e o bloco em que o cursor estava, ao fechar. */
  ponto?: number;
  cursor?: number | null;
}

let guardada: PreviaGuardada | null = null;

export const lerPreviaGuardada = (trabalho: string): PreviaGuardada | null => (guardada?.trabalho === trabalho ? guardada : null);

export function guardarPrevia(previa: PreviaGuardada): void {
  guardada = previa;
}
