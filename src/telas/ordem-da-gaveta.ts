// A ordem da gaveta (5e-4): a última escolhida fica lembrada neste computador,
// para todos os trabalhos, como o tema e o corretor. Não vai para o .apud: é
// um jeito de olhar a lista, e não muda nada no trabalho.

import { ORDENS_DA_GAVETA, type OrdemDaGaveta } from "../referencias/lista";

export const CHAVE_DA_ORDEM_DA_GAVETA = "apud:ordem-da-gaveta";

interface Armazem {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazemPadrao(): Armazem | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** A ordem guardada; sem nada guardado (ou com um valor que não conhece), pelo autor. */
export function lerOrdemDaGaveta(armazem: Armazem | null = armazemPadrao()): OrdemDaGaveta {
  try {
    const v = armazem?.getItem(CHAVE_DA_ORDEM_DA_GAVETA);
    return (ORDENS_DA_GAVETA as readonly string[]).includes(v ?? "") ? (v as OrdemDaGaveta) : "autor";
  } catch {
    return "autor";
  }
}

export function gravarOrdemDaGaveta(ordem: OrdemDaGaveta, armazem: Armazem | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DA_ORDEM_DA_GAVETA, ordem);
  } catch {
    // Sem onde guardar (a prévia num navegador que não deixa): a ordem vale só até fechar.
  }
}
