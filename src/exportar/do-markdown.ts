// O que o Markdown (6d) pede da janela Exportar: se o trabalho tem citações
// (então a escolha do jeito de citar faz sentido) e quais arquivos vão junto
// do .md (então a escolha entre o .zip e a pasta faz sentido). Sem
// citações, a primeira escolha não aparece; sem imagem e sem obras para o
// .bib, a segunda também não: o trabalho sai num .md só.

import { ehCitacao, trechosNaOrdemDeLeitura, textosDosBlocos, type Documento } from "../documento/modelo";
import type { CitacoesNoMarkdown } from "../markdown/markdown";

/** Se o texto do trabalho cita alguma obra (a citação sem referência, de paciente ou comunicação pessoal, não conta). */
export function markdownTemCitacoes(doc: Documento): boolean {
  if (!doc.referencias.length) return false;
  return textosDosBlocos(doc.blocos).some((trechos) => trechosNaOrdemDeLeitura(trechos).some(({ trecho }) => ehCitacao(trecho) && trecho.citacao.tipo !== "sem-referencia"));
}

/** Se alguma figura do trabalho tem a imagem. */
export function markdownTemImagens(doc: Documento): boolean {
  const imagens = new Set(doc.imagens.map((i) => i.id));
  return doc.blocos.some((b) => b.tipo === "figura" && imagens.has(b.imagem));
}

/**
 * O que vai junto do .md, em palavras ("as imagens", "o .bib", "as imagens e
 * o .bib"), ou null quando não vai nada e o trabalho sai num .md só. O .bib
 * só vai no jeito do Pandoc.
 */
export function arquivosDoMarkdown(doc: Documento, citacoes: CitacoesNoMarkdown): string | null {
  const imagens = markdownTemImagens(doc);
  const bib = citacoes === "pandoc" && markdownTemCitacoes(doc);
  if (imagens && bib) return "as imagens e o .bib";
  if (imagens) return "as imagens";
  if (bib) return "o .bib";
  return null;
}
