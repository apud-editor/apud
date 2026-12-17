// O que a janela "Novo trabalho" lembra neste computador (R3e; R6g): o último tipo usado, os autores, o modelo e o idioma do
// último trabalho. São dados do programa, como o tema: ficam no armazenamento do navegador do programa, e não dentro do
// .apud (um autor é de quem usa este computador; o formato dos trabalhos não muda).

import type { TipoDeTrabalho } from "../../documento/modelo";
import { TIPOS_DE_TRABALHO_DESCRITOS } from "../../documento/tipos-de-trabalho";

export const CHAVE_DO_NOVO_TRABALHO = "apud:novo-trabalho";

/** O que o último trabalho criado deixou. Tudo é opcional: a primeira vez, nada foi lembrado. */
export interface LembrancaDoNovoTrabalho {
  tipo?: TipoDeTrabalho;
  autores?: string[];
  /** O código do modelo (a identificação dele), e não o nome: o nome pode mudar. */
  modelo?: string;
  idioma?: string;
}

export interface Armazem {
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

/** O que foi lembrado; o que não existe mais (um tipo que saiu da lista) ou está torto é ignorado. */
export function lerLembrancaDoNovoTrabalho(armazem: Armazem | null = armazemPadrao()): LembrancaDoNovoTrabalho {
  try {
    const bruto = armazem?.getItem(CHAVE_DO_NOVO_TRABALHO);
    if (!bruto) return {};
    const o = JSON.parse(bruto) as Record<string, unknown>;
    if (!o || typeof o !== "object") return {};
    const saida: LembrancaDoNovoTrabalho = {};
    const tipo = TIPOS_DE_TRABALHO_DESCRITOS.find((t) => t.tipo === o.tipo)?.tipo;
    if (tipo) saida.tipo = tipo;
    if (Array.isArray(o.autores)) {
      const autores = o.autores.filter((a): a is string => typeof a === "string" && a.trim() !== "");
      if (autores.length) saida.autores = autores;
    }
    if (typeof o.modelo === "string" && o.modelo) saida.modelo = o.modelo;
    if (typeof o.idioma === "string" && o.idioma) saida.idioma = o.idioma;
    return saida;
  } catch {
    return {};
  }
}

export function gravarLembrancaDoNovoTrabalho(l: LembrancaDoNovoTrabalho, armazem: Armazem | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DO_NOVO_TRABALHO, JSON.stringify(l));
  } catch {
    // o computador recusou: a escolha vale até fechar o programa
  }
}
