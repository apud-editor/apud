// Os tipos de bloco que cada conversor sabe escrever (etapa 6a-1, decisão 33).
//
// O conversor fica aberto a tipos novos de bloco (as equações, depois da V2):
// um bloco que ele não conhece não sai, a exportação continua, e o aviso diz o
// que ficou de fora. O conversor do Typst declara a lista dele aqui; o do Word
// (6a-2) declara a sua e usa a mesma função.

import type { Bloco, Documento } from "../documento/modelo";
import { textoDe } from "../documento/lista";

/** Um aviso do conversor sobre um bloco que não saiu. */
export interface AvisoDoConversor {
  /** A posição do bloco no texto (0 é o primeiro). */
  bloco: number;
  /** O tipo do bloco, como está no arquivo. */
  tipo: string;
  /** O aviso para a pessoa, em linguagem simples. */
  mensagem: string;
}

/** Os blocos que o conversor do Typst (o PDF) sabe escrever: todos os de hoje. */
export const BLOCOS_DO_TYPST: ReadonlySet<string> = new Set<Bloco["tipo"]>([
  "titulo",
  "paragrafo",
  "lista",
  "quebra",
  "paginaEmBranco",
  "espaco",
  "referencias",
  "referenciaDaObra",
  "citacaoLonga",
  "figura",
  "tabela",
  "codigo",
  "algoritmo",
  "equacao",
  "enunciado",
  "apendice",
  "anexo",
  "glossario",
  "indice",
  "epigrafe",
]);

/**
 * Os blocos que o conversor do Word sabe escrever (6a-2: o texto; 6b-1b: a
 * página em branco; 6b-2a: as figuras e as tabelas; 6b-2b: o apêndice, o
 * anexo, o glossário e o índice): todos os de hoje.
 */
export const BLOCOS_DO_WORD: ReadonlySet<string> = new Set<Bloco["tipo"]>([
  "titulo",
  "paragrafo",
  "lista",
  "quebra",
  "espaco",
  "referencias",
  "referenciaDaObra",
  "citacaoLonga",
  "epigrafe",
  "paginaEmBranco",
  "figura",
  "tabela",
  "codigo",
  "algoritmo",
  "equacao",
  "enunciado",
  "apendice",
  "anexo",
  "glossario",
  "indice",
]);

/**
 * Os blocos que o conversor do Markdown sabe escrever (6d): todos os de hoje.
 * A quebra de página, a página em branco, o Espaço e o índice remissivo
 * (que depende das páginas) não deixam nada no .md, e a janela Exportar avisa
 * quando o trabalho os usa; um tipo novo de bloco sai com o aviso dos outros.
 */
export const BLOCOS_DO_MARKDOWN: ReadonlySet<string> = new Set<Bloco["tipo"]>([
  "titulo",
  "paragrafo",
  "lista",
  "quebra",
  "paginaEmBranco",
  "espaco",
  "referencias",
  "referenciaDaObra",
  "citacaoLonga",
  "figura",
  "tabela",
  "codigo",
  "algoritmo",
  "equacao",
  "enunciado",
  "apendice",
  "anexo",
  "glossario",
  "indice",
  "epigrafe",
]);

/** O aviso de um bloco que o conversor não sabe escrever. */
export function avisoDoBlocoQueNaoSai(bloco: number, tipo: string, formato: string): AvisoDoConversor {
  return { bloco, tipo, mensagem: `Um bloco do tipo “${tipo}” (o ${bloco + 1}º do texto) não sai no ${formato}: esta versão do programa ainda não sabe escrevê-lo.` };
}

/** Os blocos do trabalho que um conversor não sabe escrever, cada um com o aviso. Vazio quando todos saem. */
export function blocosQueNaoSaem(doc: Documento, conhecidos: ReadonlySet<string>, formato: string): AvisoDoConversor[] {
  return textoDe(doc).flatMap((b, i) => (conhecidos.has(b.tipo) ? [] : [avisoDoBlocoQueNaoSai(i, b.tipo, formato)]));
}
