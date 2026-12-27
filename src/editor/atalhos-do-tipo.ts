// Etapa 3m-2: mudar o tipo do bloco no jeito do Notion (decisão 25).
//
// Aqui fica só a conta, sem tela e sem o editor (testada à parte):
//   - Ctrl+Shift+número: 1 a 5 Títulos, 6 Citação longa, 7 Lista, 8 Lista em sequência; o Parágrafo é
//     Ctrl+Shift+P ou, como o "Normal" do Word, Ctrl+Shift+N (o Ctrl+Shift+0 também vale, mas no Windows o sistema pode engolir essa combinação);
//   - a digitação no começo da linha: "# " a "##### ", "- ", "1. " e aspas com espaço.
// A extensão que liga isso ao editor está em tipo-do-bloco.ts.

import type { TipoDoTransformar } from "./transformar";

/** Os tipos na ordem do número do atalho: Ctrl+Shift+0 é o primeiro, Ctrl+Shift+8 o último. */
export const TIPOS_POR_NUMERO: readonly TipoDoTransformar[] = ["texto", "titulo1", "titulo2", "titulo3", "titulo4", "titulo5", "citacao", "lista", "listaNumerada"];

/** O atalho escrito de cada tipo ("Ctrl+Shift+3"), para o menu de estilo, o "Transformar em…" e a barra "/". */
export const ATALHO_DO_TIPO: Record<TipoDoTransformar, string> = {
  ...(Object.fromEntries(TIPOS_POR_NUMERO.map((t, n) => [t, `Ctrl+Shift+${n}`])) as Record<TipoDoTransformar, string>),
  // O 0 continua valendo, mas o Windows pode reservá-lo para trocar o idioma do teclado: a letra é a que aparece.
  texto: "Ctrl+Shift+P",
};

/** A outra tecla do Parágrafo: a do estilo "Normal" no Word (R24). */
export const ATALHO_DO_PARAGRAFO_NO_WORD = { codigo: "KeyN", texto: "Ctrl+Shift+N" };

/** O que importa da tecla apertada (o mesmo molde de atalhos.ts). */
export interface TeclaDoTipo {
  code: string;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
  repeat?: boolean;
}

/**
 * O tipo que Ctrl+Shift+número pede, ou null se a tecla não for um desses atalhos.
 *
 * Usa o código da tecla (Digit6), e não a letra: em teclados como o brasileiro,
 * Shift+6 é uma tecla morta (¨) e Shift+7 é "&", e o código vale em qualquer
 * teclado. Com Alt junto não vale: no teclado brasileiro, Ctrl+Alt é o AltGr, e
 * AltGr+1, 2 e 3 escrevem ¹ ² ³ (por isso o Ctrl+Alt+número de fábrica foi desligado).
 */
export function tipoDoAtalho(t: TeclaDoTipo): TipoDoTransformar | null {
  if (!t.ctrlKey || !t.shiftKey || t.altKey || t.metaKey || t.repeat) return null;
  if (t.code === "KeyP" || t.code === ATALHO_DO_PARAGRAFO_NO_WORD.codigo) return "texto";
  const m = /^Digit([0-8])$/.exec(t.code);
  return m ? TIPOS_POR_NUMERO[Number(m[1])] : null;
}

/**
 * O tipo que o começo da linha pede: o texto da linha até o cursor, já com o
 * espaço que acabou de ser digitado. "# " a "##### " são os títulos, "- "
 * a lista, "1. " a lista em sequência e aspas com espaço, a
 * citação longa (sem aspas: a norma põe o recuo). null se não for nenhum.
 */
export function tipoDaDigitacao(textoAteOCursor: string): TipoDoTransformar | null {
  const titulo = /^(#{1,5})\s$/.exec(textoAteOCursor);
  if (titulo) return `titulo${titulo[1].length}` as TipoDoTransformar;
  if (/^-\s$/.test(textoAteOCursor)) return "lista";
  if (/^1\.\s$/.test(textoAteOCursor)) return "listaNumerada";
  if (/^["“”«]\s$/.test(textoAteOCursor)) return "citacao";
  return null;
}

/** O molde das regras de digitação (uma só, e a conta de qual tipo é fica em `tipoDaDigitacao`). */
export const COMECO_DA_LINHA = /^(#{1,5}|-|1\.|["“”«])\s$/;

// ---------------------------------------------------------------------------
// O aviso das exceções "só este" que saem ao mudar o tipo

/** Como cada tipo se diz depois de "não vale", com o artigo: "no Parágrafo", "na Citação longa". */
export const NOME_COM_ARTIGO: Record<TipoDoTransformar, string> = {
  texto: "no Parágrafo",
  titulo1: "no Título 1",
  titulo2: "no Título 2",
  titulo3: "no Título 3",
  titulo4: "no Título 4",
  titulo5: "no Título 5",
  citacao: "na Citação longa",
  lista: "na Lista",
  listaNumerada: "na Lista em sequência",
};

/** "a", "a e b", "a, b e c". */
function juntar(nomes: string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? "";
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

/**
 * A frase curta do aviso: o que saiu e por quê. O "Desfazer (Ctrl+Z)" é o botão ao lado dela (17e-B).
 * "Saiu o “só este” de numerar, que não vale no Parágrafo."
 * Vazia quando nada saiu.
 */
export function fraseDoQueSaiu(saiu: ReadonlyArray<{ propriedades: string[] }>, para: TipoDoTransformar): string {
  const nomes = [...new Set(saiu.flatMap((s) => s.propriedades))];
  if (nomes.length === 0) return "";
  if (nomes.length === 1) return `Saiu o “só este” de ${nomes[0]}, que não vale ${NOME_COM_ARTIGO[para]}.`;
  return `Saíram os “só este” de ${juntar(nomes)}, que não valem ${NOME_COM_ARTIGO[para]}.`;
}
