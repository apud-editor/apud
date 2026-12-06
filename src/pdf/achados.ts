// O que se acha no texto de um PDF (parte 5f-5a): o DOI, o ISBN e o título. Funções puras, sem
// pdf.js e sem rede: o leitor (leitor.ts) entrega o texto, e aqui se decide o que serve.
//
// O que vale como DOI e como ISBN é o que o resto do Apud já reconhece (`normalizarDoi` e
// `normalizarIsbn`, que conferem a forma e o dígito): um número qualquer ao lado da palavra "ISBN"
// não vale.

import type { Referencia } from "../documento/modelo";
import { normalizarDoi } from "../referencias/doi";
import { normalizarIsbn } from "../referencias/isbn";

/** O código de um DOI no meio de um texto: "10.", o registrante e a barra, até um espaço, aspas ou "<". */
const CODIGO_DE_DOI = /(?<![\d.])10\.\d{4,9}(?:\.\d+)*\/[^\s"'<>]+/g;

/** O que antes do código mostra que é o DOI da própria obra: "DOI:", "doi.org/", "https://doi.org/". */
const ROTULO_DO_DOI = /(?:doi(?:\.org)?\s*[:/.]?\s*|doi\s+)$/i;

/** Tira do fim do código a pontuação da frase onde ele estava; um ")" só sai se não fechar um "(" do próprio DOI. */
function semAPontuacaoDoFim(codigo: string): string {
  let c = codigo;
  for (;;) {
    const ultimo = c[c.length - 1];
    if (ultimo && ".,;:”’]}".includes(ultimo)) c = c.slice(0, -1);
    else if (ultimo === ")" && (c.match(/\)/g) ?? []).length > (c.match(/\(/g) ?? []).length) c = c.slice(0, -1);
    else return c;
  }
}

/**
 * Os DOIs de um texto, na ordem em que aparecem, sem repetir. Os que vêm marcados ("DOI: …" ou o
 * endereço doi.org) vêm antes dos soltos: num cabeçalho de revista, o marcado é o do próprio artigo.
 */
export function doisNoTexto(texto: string): string[] {
  const marcados: string[] = [];
  const soltos: string[] = [];
  for (const m of texto.matchAll(CODIGO_DE_DOI)) {
    const doi = normalizarDoi(semAPontuacaoDoFim(m[0]));
    if (!doi) continue;
    const antes = texto.slice(Math.max(0, (m.index ?? 0) - 16), m.index ?? 0);
    const lista = ROTULO_DO_DOI.test(antes) ? marcados : soltos;
    if (!marcados.includes(doi) && !soltos.includes(doi)) lista.push(doi);
  }
  return [...marcados, ...soltos];
}

/**
 * Os ISBNs que passam na conferência do dígito, escritos depois da palavra "ISBN" (o ISBN-10 vira
 * ISBN-13). "ISBN 978-85-359-1484-9 (impresso)" e "ISBN: 85-359-1484-6" valem; um número solto, não.
 */
export function isbnsNoTexto(texto: string): string[] {
  const saida: string[] = [];
  for (const m of texto.matchAll(/ISBN(?:-1[03])?/gi)) {
    const depois = texto.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 32);
    // Os números e hífens logo depois da palavra, até o que não é parte de um ISBN.
    const trecho = /^[\s:.–—-]*([\dXx][\dXx\s-]*)/.exec(depois)?.[1] ?? "";
    const digitos = trecho.replace(/[^\dXx]/g, "");
    const isbn = normalizarIsbn(trecho) ?? normalizarIsbn(digitos.slice(0, 13)) ?? normalizarIsbn(digitos.slice(0, 10));
    if (isbn && !saida.includes(isbn)) saida.push(isbn);
  }
  return saida;
}

// ---------------------------------------------------------------------------
// O título

const paraComparar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Os títulos que programas de texto gravam sozinhos nos dados do PDF e não dizem nada. */
const TITULO_DE_PROGRAMA = /^(?:microsoft\s+(?:word|powerpoint|excel)\b|untitled|sem\s+t[ií]tulo|documento\d*$|document\d*$|novo\s+documento|slide\s*1$|pdf$|title$|t[ií]tulo$)/i;
const COMO_NOME_DE_ARQUIVO = /\.(?:docx?|odt|rtf|tex|indd|pdf|pmd|qxd|ps|dvi|txt|html?)$/i;

/**
 * O título que está nos dados do PDF, se for um título de verdade; nada quando está vazio, é o nome do
 * arquivo, o "Microsoft Word - artigo.docx" que o programa grava sozinho, um endereço ou um número.
 */
export function tituloDosDados(titulo: string | undefined, nomeDoArquivo: string): string | undefined {
  const t = (titulo ?? "").replace(/\s+/g, " ").trim();
  if (!t) return undefined;
  if (TITULO_DE_PROGRAMA.test(t) || COMO_NOME_DE_ARQUIVO.test(t) || /^https?:\/\//i.test(t) || normalizarDoi(t)) return undefined;
  const semExtensao = nomeDoArquivo.replace(/\.[^./\\]+$/, "");
  if (paraComparar(t) === paraComparar(semExtensao) || paraComparar(t) === paraComparar(nomeDoArquivo)) return undefined;
  // Uma palavra só ("Hamlet", "Relatório") pode ser título, mas é palpite fraco; sem letras, não é.
  if (!/\p{L}{3,}/u.test(t) || t.split(/\s+/).length < 2) return undefined;
  return t;
}

/** As palavras do texto que servem para comparar (com três letras ou mais, sem acento). */
const palavras = (t: string) => paraComparar(t).split(" ").filter((p) => p.length >= 3);

/**
 * O título da obra aparece na primeira página? A conferência da obra que o Crossref devolve pelo DOI achado:
 * vale quando ao menos 60% das palavras do título (com três letras ou mais) estão no texto. Sem texto na página
 * (PDF só de imagem) ou sem palavras no título, não dá para julgar, e vale.
 */
export function tituloBateComAPagina(titulo: string, textoDaPagina: string): boolean {
  const doTitulo = palavras(titulo);
  const daPagina = new Set(palavras(textoDaPagina));
  if (doTitulo.length === 0 || daPagina.size === 0) return true;
  const presentes = doTitulo.filter((p) => daPagina.has(p)).length;
  return presentes / doTitulo.length >= 0.6;
}

export const AVISO_DO_DOI_DE_OUTRA_OBRA = "O título desta obra não aparece na primeira página do PDF: o DOI achado nele pode ser de outra obra. Confira antes de salvar.";

/** O aviso da conferência: nada quando o título bate (ou não dá para julgar). */
export function avisoDaConferenciaDoDoi(referencia: Pick<Referencia, "titulo" | "subtitulo">, textoDaPrimeiraPagina: string): string | null {
  // Só o título conta: o Crossref põe o subtítulo à parte, e a página pode não repeti-lo.
  const titulo = referencia.titulo || referencia.subtitulo || "";
  return tituloBateComAPagina(titulo, textoDaPrimeiraPagina) ? null : AVISO_DO_DOI_DE_OUTRA_OBRA;
}
