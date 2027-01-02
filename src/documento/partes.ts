// As partes depois do texto (etapa 3g): apêndices e anexos. Cada um começa num
// divisor (bloco "apendice" ou "anexo") e vai até o próximo divisor, o
// glossário ou a lista de referências. A letra (A, B, C...) é do Apud, na
// ordem do texto, contada separada para apêndices e anexos.
//
// Funções puras: servem ao PDF, ao editor e à Estrutura, que nunca discordam.

import { ehParteDepoisDoTexto, type Bloco, type ParteDepoisDoTexto } from "./modelo";

/** A letra da posição i (0 = A ... 25 = Z, 26 = AA, 27 = AB...), como no Word. */
export function letraDaParte(i: number): string {
  let n = i;
  let s = "";
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

export interface LetraDaParte {
  /** A letra na ordem do texto ("A", "B"...). */
  letra: string;
  /** Quantas partes do mesmo tipo o trabalho tem (com uma só, a APA não põe letra). */
  quantas: number;
}

/** A letra de cada apêndice e de cada anexo, na ordem do texto. */
export function letrasDasPartes(blocos: Bloco[]): Map<Bloco, LetraDaParte> {
  const partes = blocos.filter(ehParteDepoisDoTexto);
  const contagem = { apendice: 0, anexo: 0 };
  const total = { apendice: partes.filter((p) => p.tipo === "apendice").length, anexo: partes.filter((p) => p.tipo === "anexo").length };
  const saida = new Map<Bloco, LetraDaParte>();
  for (const p of partes) saida.set(p, { letra: letraDaParte(contagem[p.tipo]++), quantas: total[p.tipo] });
  return saida;
}

/** Os blocos que encerram uma parte: o glossário, o índice e a lista de referências não são de nenhum apêndice. */
const fechaAParte = (b: Bloco) => b.tipo === "glossario" || b.tipo === "indice" || b.tipo === "referencias";

/**
 * A parte (apêndice ou anexo) a que cada bloco pertence, na ordem dos blocos:
 * o divisor pertence a si mesmo; undefined para o texto principal, o
 * glossário e a lista de referências.
 */
export function parteDeCadaBloco(blocos: Bloco[]): (ParteDepoisDoTexto | undefined)[] {
  let atual: ParteDepoisDoTexto | undefined;
  return blocos.map((b) => {
    if (ehParteDepoisDoTexto(b)) atual = b;
    else if (fechaAParte(b)) atual = undefined;
    return atual;
  });
}

/** O apêndice ou anexo de um bloco: de qual é, e a letra dele. */
export interface ParteDoBloco {
  tipo: ParteDepoisDoTexto["tipo"];
  letra: string;
}

/** O apêndice ou anexo em que cada bloco está, com a letra, na ordem dos blocos; o próprio divisor não está em nenhum. */
export function partesComLetra(blocos: Bloco[]): (ParteDoBloco | undefined)[] {
  const letras = letrasDasPartes(blocos);
  return parteDeCadaBloco(blocos).map((p, i) => (p && p !== blocos[i] ? { tipo: p.tipo, letra: letras.get(p)!.letra } : undefined));
}
