// O interruptor "Receber versões de teste" (R12c), em Preferências › Atualizações. A escolha fica só neste computador,
// como a do corretor (src/tema/corretor.ts). Desligado, a pessoa recebe só as versões que o Francisco liberou.

import { useSyncExternalStore } from "react";

export const CHAVE_DAS_VERSOES_DE_TESTE = "apud:versoes-de-teste";

/** O nome do canal, como o programa o conhece: o endereço de cada um mora no Rust (src-tauri/atualizacao). */
export type Canal = "normal" | "teste";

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

/** Desligado, a não ser que a pessoa o tenha ligado. */
export function lerVersoesDeTeste(armazem: Armazem | null = armazemPadrao()): boolean {
  try {
    return armazem?.getItem(CHAVE_DAS_VERSOES_DE_TESTE) === "ligado";
  } catch {
    return false;
  }
}

export function gravarVersoesDeTeste(ligado: boolean, armazem: Armazem | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DAS_VERSOES_DE_TESTE, ligado ? "ligado" : "desligado");
  } catch {
    // O computador recusou: a escolha vale até fechar o programa.
  }
}

export const canalDe = (versoesDeTeste: boolean): Canal => (versoesDeTeste ? "teste" : "normal");

let ligadoAgora = lerVersoesDeTeste();
const ouvintes = new Set<() => void>();

export const versoesDeTeste = (): boolean => ligadoAgora;

/** Liga ou desliga, guarda e avisa as telas e o atualizador. */
export function escolherVersoesDeTeste(ligado: boolean): void {
  ligadoAgora = ligado;
  gravarVersoesDeTeste(ligado);
  ouvintes.forEach((f) => f());
}

export function ouvirVersoesDeTeste(f: () => void): () => void {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

export const useVersoesDeTeste = (): boolean => useSyncExternalStore(ouvirVersoesDeTeste, versoesDeTeste, () => false);
