// O último formato escolhido na janela Exportar (6e). Fica nas preferências do
// programa, só neste computador (como o tema e o corretor), e não no .apud:
// assim o formato do arquivo não muda.

import { FORMATO_PADRAO, FORMATOS_DE_EXPORTACAO, type FormatoDeExportacao } from "./formatos";

export const CHAVE_DO_FORMATO = "apud:exportar-formato";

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

/** O último formato; se nunca escolheu, ou se o guardado não existe mais, o PDF. */
export function lerFormatoDeExportacao(armazem: Armazem | null = armazemPadrao()): FormatoDeExportacao {
  try {
    const guardado = armazem?.getItem(CHAVE_DO_FORMATO);
    return FORMATOS_DE_EXPORTACAO.find((f) => f.id === guardado)?.id ?? FORMATO_PADRAO;
  } catch {
    return FORMATO_PADRAO;
  }
}

export function gravarFormatoDeExportacao(formato: FormatoDeExportacao, armazem: Armazem | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DO_FORMATO, formato);
  } catch {
    // O computador recusou: a escolha vale até fechar o programa.
  }
}
