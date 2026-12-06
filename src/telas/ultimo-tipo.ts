// O último tipo de fonte que a pessoa cadastrou (5f-4a): fica lembrado neste computador, como a ordem da gaveta,
// para entrar nos botões do alto do formulário. Não vai para o .apud.

import { TIPOS_DE_REFERENCIA, type TipoDeReferencia } from "../documento/modelo";

export const CHAVE_DO_ULTIMO_TIPO = "apud:ultimo-tipo-de-fonte";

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

/** O último tipo guardado; sem nada guardado (ou com um valor que não conhece), nenhum. */
export function lerUltimoTipo(armazem: Armazem | null = armazemPadrao()): TipoDeReferencia | null {
  try {
    const v = armazem?.getItem(CHAVE_DO_ULTIMO_TIPO) ?? "";
    return (TIPOS_DE_REFERENCIA as readonly string[]).includes(v) ? (v as TipoDeReferencia) : null;
  } catch {
    return null;
  }
}

export function gravarUltimoTipo(tipo: TipoDeReferencia, armazem: Armazem | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DO_ULTIMO_TIPO, tipo);
  } catch {
    // Sem onde guardar (a prévia num navegador que não deixa): vale só até fechar.
  }
}
