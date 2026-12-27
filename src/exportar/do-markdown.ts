// O que o Markdown (6d) pede da janela Exportar: se o trabalho tem citações e quais
// arquivos vão junto do .md (então a escolha entre o .zip e a pasta faz sentido). A
// escolha do jeito de citar ("Texto pronto" × "Para o Pandoc") fica sempre à vista
// (R6g, M-56); sem imagem e sem obras para o .bib, a escolha entre o .zip e a pasta
// não aparece: o trabalho sai num .md só.

import { textoDe } from "../documento/lista";
import { ehCitacao, imagensDaFigura, trechosNaOrdemDeLeitura, textosDosBlocos, type Documento } from "../documento/modelo";
import type { CitacoesNoMarkdown } from "../markdown/markdown";

/** Se o texto do trabalho cita alguma obra (a citação sem referência, de paciente ou comunicação pessoal, não conta). */
export function markdownTemCitacoes(doc: Documento): boolean {
  if (!doc.referencias.length) return false;
  return textosDosBlocos(textoDe(doc)).some((trechos) => trechosNaOrdemDeLeitura(trechos).some(({ trecho }) => ehCitacao(trecho) && trecho.citacao.tipo !== "sem-referencia"));
}

/**
 * Se o trabalho tem obras para o .bib: as que o texto cita ou as que entram na lista de referências sem citação
 * ("nas referências" e "consultada", numa lista do trabalho) ou num bloco “Referência da obra”. É o que decide se o .bib vai
 * junto (e então a escolha entre o .zip e a pasta faz sentido): o texto sem citação, com a lista cheia, também leva o .bib.
 */
export function markdownTemObras(doc: Documento): boolean {
  const doTexto = textoDe(doc);
  if (!doc.referencias.length) return false;
  if (markdownTemCitacoes(doc)) return true;
  const existe = new Set(doc.referencias.map((r) => r.id));
  if (doTexto.some((b) => b.tipo === "referenciaDaObra" && existe.has(b.obra))) return true;
  return doTexto.some((b) => b.tipo === "referencias") && Object.keys(doc.obrasSemCitacao ?? {}).some((id) => existe.has(id));
}

/** Se alguma figura do trabalho tem a imagem. */
export function markdownTemImagens(doc: Documento): boolean {
  const imagens = new Set(doc.imagens.map((i) => i.id));
  return textoDe(doc).some((b) => b.tipo === "figura" && imagensDaFigura(b).some((id) => imagens.has(id)));
}

/**
 * O que vai junto do .md, em palavras ("as imagens", "o .bib", "as imagens e
 * o .bib"), ou null quando não vai nada e o trabalho sai num .md só. O .bib
 * só vai no jeito do Pandoc.
 */
export function arquivosDoMarkdown(doc: Documento, citacoes: CitacoesNoMarkdown): string | null {
  const imagens = markdownTemImagens(doc);
  const bib = citacoes === "pandoc" && markdownTemObras(doc);
  if (imagens && bib) return "as imagens e o .bib";
  if (imagens) return "as imagens";
  if (bib) return "o .bib";
  return null;
}
