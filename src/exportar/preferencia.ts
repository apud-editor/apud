// O último formato escolhido na janela Exportar (6e). Fica nas preferências do
// programa, só neste computador (como o tema e o corretor), e não no .apud:
// assim o formato do arquivo não muda.

import type { CitacoesNoMarkdown } from "../markdown/markdown";
import type { ArquivosDoMarkdown } from "../markdown/pacote";
import { FORMATO_PADRAO, FORMATOS_DE_EXPORTACAO, type FormatoDeExportacao } from "./formatos";

export const CHAVE_DO_FORMATO = "apud:exportar-formato";
export const CHAVE_DAS_CITACOES_DO_MARKDOWN = "apud:exportar-markdown-citacoes";
export const CHAVE_DOS_ARQUIVOS_DO_MARKDOWN = "apud:exportar-markdown-arquivos";

/** As escolhas do Markdown na janela Exportar (6d). */
export interface OpcoesDoMarkdownNaJanela {
  citacoes: CitacoesNoMarkdown;
  arquivos: ArquivosDoMarkdown;
}

export const OPCOES_PADRAO_DO_MARKDOWN: OpcoesDoMarkdownNaJanela = { citacoes: "pronto", arquivos: "zip" };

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

/** As escolhas do Markdown da última vez; o que não existe mais (ou nunca foi escolhido) volta ao padrão: o texto pronto e o .zip. */
export function lerOpcoesDoMarkdown(armazem: Armazem | null = armazemPadrao()): OpcoesDoMarkdownNaJanela {
  try {
    const citacoes = armazem?.getItem(CHAVE_DAS_CITACOES_DO_MARKDOWN);
    const arquivos = armazem?.getItem(CHAVE_DOS_ARQUIVOS_DO_MARKDOWN);
    return {
      citacoes: citacoes === "pandoc" || citacoes === "pronto" ? citacoes : OPCOES_PADRAO_DO_MARKDOWN.citacoes,
      arquivos: arquivos === "pasta" || arquivos === "zip" ? arquivos : OPCOES_PADRAO_DO_MARKDOWN.arquivos,
    };
  } catch {
    return OPCOES_PADRAO_DO_MARKDOWN;
  }
}

export function gravarOpcoesDoMarkdown(opcoes: OpcoesDoMarkdownNaJanela, armazem: Armazem | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DAS_CITACOES_DO_MARKDOWN, opcoes.citacoes);
    armazem?.setItem(CHAVE_DOS_ARQUIVOS_DO_MARKDOWN, opcoes.arquivos);
  } catch {
    // O computador recusou: a escolha vale até fechar o programa.
  }
}
