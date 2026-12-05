// O ISBN: como a pessoa o cola e como o Apud o confere; e a ficha do livro, da BrasilAPI ou da Open
// Library, convertida para o modelo do Apud (parte 5f-2c; escolha do Francisco, 05/12/2026: a
// BrasilAPI, que junta a Câmara Brasileira do Livro, o Mercado Editorial, a Open Library e o Google
// Books, com a Open Library de reserva).
//
// Como o crossref.ts: só a conversão, sem rede (a rede fica em buscaIsbn.ts), e tudo se testa com
// respostas de exemplo. O Apud não inventa nada: o que o serviço não traz fica em branco. O resultado
// passa pela conferência do arquivo, e a tela o mostra no formulário para a pessoa conferir.

import { conferirReferencia } from "../arquivos/formato";
import { novoIdDeReferencia, type Autor, type Referencia } from "../documento/modelo";
import { estaTodoEmMaiusculas, type OpcoesDaConversao, type ResultadoDaConversao } from "./crossref";

// ---------------------------------------------------------------------------
// O número

/** Os dígitos do ISBN, com o X do fim do ISBN-10, sem "ISBN", espaços e hífens. */
const soOsDigitos = (texto: string) => texto.toUpperCase().replace(/^\s*ISBN(?:-1[03])?:?/, "").replace(/[\s-]/g, "");

/** O ISBN-10 confere: a soma dos dígitos vezes 10, 9, …, 1 (o X vale 10) é múltipla de 11. */
function isbn10Confere(d: string): boolean {
  if (!/^\d{9}[\dX]$/.test(d)) return false;
  const soma = [...d].reduce((s, c, i) => s + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
  return soma % 11 === 0;
}

/** O ISBN-13 confere: os dígitos vezes 1 e 3, alternados, somam um múltiplo de 10; começa por 978 ou 979. */
function isbn13Confere(d: string): boolean {
  if (!/^97[89]\d{10}$/.test(d)) return false;
  const soma = [...d].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0);
  return soma % 10 === 0;
}

/** O ISBN-10 no ISBN-13 (978 na frente, e o último dígito refeito). */
function para13(d10: string): string {
  const base = "978" + d10.slice(0, 9);
  const soma = [...base].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0);
  return base + ((10 - (soma % 10)) % 10);
}

/** O ISBN-13 de um texto colado ("ISBN 85-359-1484-6", "978-85-359-1484-9"), ou null quando não é um ISBN que confere. */
export function normalizarIsbn(texto: string | undefined | null): string | null {
  if (!texto) return null;
  const d = soOsDigitos(texto);
  if (isbn13Confere(d)) return d;
  if (isbn10Confere(d)) return para13(d);
  return null;
}

/** A obra do trabalho com esse ISBN (comparado no ISBN-13), se houver. */
export function acharPorIsbn(referencias: readonly Referencia[], isbn: string): Referencia | undefined {
  const procurado = normalizarIsbn(isbn);
  if (!procurado) return undefined;
  return referencias.find((r) => r.tipo !== "capitulo" && r.tipo !== "verbete" && normalizarIsbn(r.isbn) === procurado);
}

// ---------------------------------------------------------------------------
// Os nomes, que os dois serviços dão como um texto só

const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e", "d'", "del", "van", "von"]);
const SUFIXOS = new Set(["júnior", "junior", "jr.", "jr", "filho", "neto", "sobrinho"]);
const DE_INSTITUICAO = /^(instituto|associação|universidade|ministério|secretaria|fundação|conselho|comissão|sociedade|organização|câmara|centro|grupo|editora)\b/i;

/** "MACHADO DE ASSIS" vira "Machado de Assis": cada palavra com a primeira maiúscula, menos as partículas. */
function semAsMaiusculas(nome: string): string {
  return nome
    .toLocaleLowerCase("pt-BR")
    .split(/\s+/)
    .map((p, i) => (i > 0 && PARTICULAS.has(p) ? p : p.charAt(0).toLocaleUpperCase("pt-BR") + p.slice(1)))
    .join(" ");
}

/**
 * Um nome escrito como texto no autor do Apud: "Sobrenome, Prenomes", ou "Prenomes Sobrenome", com o
 * último nome como sobrenome (e o sufixo junto: "Salles Júnior") e a partícula no fim dos prenomes.
 * A instituição (pelo começo do nome) vai inteira. `maiusculas` diz que o nome veio todo em maiúsculas.
 */
export function autorDoNome(texto: string): { autor: Autor; maiusculas: boolean } | null {
  const bruto = texto.replace(/\s+/g, " ").trim();
  if (!bruto) return null;
  // Em maiúsculas: com mais de uma palavra e nenhuma letra minúscula. Uma palavra só fica como veio (pode ser uma sigla).
  const maiusculas = bruto.includes(" ") && /\p{L}/u.test(bruto) && !/\p{Ll}/u.test(bruto);
  const nome = maiusculas ? semAsMaiusculas(bruto) : bruto;
  if (DE_INSTITUICAO.test(nome)) return { autor: { instituicao: nome }, maiusculas };
  const virgula = nome.indexOf(",");
  if (virgula > 0) {
    const sobrenome = nome.slice(0, virgula).trim();
    const prenomes = nome.slice(virgula + 1).trim();
    return { autor: prenomes ? { sobrenome, prenomes } : { sobrenome }, maiusculas };
  }
  const palavras = nome.split(" ");
  if (palavras.length === 1) return { autor: { sobrenome: nome }, maiusculas };
  let n = palavras.length - 1;
  if (n > 1 && SUFIXOS.has(palavras[n].toLocaleLowerCase("pt-BR"))) n--;
  return { autor: { sobrenome: palavras.slice(n).join(" "), prenomes: palavras.slice(0, n).join(" ") }, maiusculas };
}

// ---------------------------------------------------------------------------
// A ficha do livro

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown): string | undefined => {
  const t = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : typeof v === "number" ? String(v) : "";
  return t || undefined;
};

export const AVISO_DO_TITULO_EM_MAIUSCULAS = "O título veio todo em maiúsculas. “Passar para minúsculas”, embaixo do título, deixa maiúscula só a primeira letra; confira os nomes próprios.";
export const AVISO_DOS_NOMES_EM_MAIUSCULAS = "Os nomes dos autores vieram em maiúsculas: deixei só a primeira letra de cada nome maiúscula. Confira.";
export const AVISO_DA_EDICAO = "O ISBN não diz a edição: escreva-a se não for a primeira.";

/** Os pedaços comuns às duas fontes, já no modelo do Apud. */
interface DadosDoLivro {
  titulo?: string;
  subtitulo?: string;
  autores: string[];
  editora?: string;
  cidade?: string;
  ano?: number;
  paginas?: string;
  resumo?: string;
}

function montarLivro(d: DadosDoLivro, isbn: string, opcoes: OpcoesDaConversao): ResultadoDaConversao {
  if (!d.titulo) return { ok: false, motivo: "fora-do-esperado" };
  const avisos: string[] = [];
  const autores: Autor[] = [];
  let nomesEmMaiusculas = false;
  for (const nome of d.autores) {
    const a = autorDoNome(nome);
    if (!a) continue;
    autores.push(a.autor);
    nomesEmMaiusculas ||= a.maiusculas;
  }
  if (estaTodoEmMaiusculas(d.titulo)) avisos.push(AVISO_DO_TITULO_EM_MAIUSCULAS);
  if (nomesEmMaiusculas) avisos.push(AVISO_DOS_NOMES_EM_MAIUSCULAS);
  avisos.push(AVISO_DA_EDICAO);
  const referencia: Record<string, unknown> = {
    id: novoIdDeReferencia(opcoes.existentes, opcoes.sorteio),
    tipo: "livro",
    autores,
    titulo: d.titulo,
    ...(d.subtitulo ? { subtitulo: d.subtitulo } : {}),
    ...(d.cidade ? { cidade: d.cidade } : {}),
    ...(d.editora ? { editora: d.editora } : {}),
    ...(d.ano ? { data: { ano: d.ano } } : {}),
    ...(d.paginas ? { numeroDePaginas: d.paginas } : {}),
    isbn,
    ...(d.resumo ? { resumo: d.resumo } : {}),
  };
  const conferida = conferirReferencia(referencia);
  return conferida ? { ok: true, referencia: conferida, avisos } : { ok: false, motivo: "fora-do-esperado" };
}

/** O ano de um texto ("2005", "March 2005", "2005-03-01"), ou nada. */
const anoDe = (v: unknown): number | undefined => {
  if (typeof v === "number" && Number.isInteger(v) && v > 0 && v < 10000) return v;
  const ano = typeof v === "string" ? v.match(/\b(\d{4})\b/)?.[1] : undefined;
  return ano ? Number(ano) : undefined;
};

/**
 * A ficha da BrasilAPI (https://brasilapi.com.br/api/isbn/v1/{isbn}): title, subtitle, authors (textos),
 * publisher, location, year, page_count, synopsis, isbn e o provider (cbl, mercado-editorial,
 * open-library, google-books).
 */
export function converterBrasilApi(resposta: unknown, isbn: string, opcoes: OpcoesDaConversao): ResultadoDaConversao {
  if (!objeto(resposta)) return { ok: false, motivo: "fora-do-esperado" };
  const paginas = texto(resposta.page_count);
  return montarLivro(
    {
      titulo: texto(resposta.title),
      subtitulo: texto(resposta.subtitle),
      autores: Array.isArray(resposta.authors) ? resposta.authors.filter((a): a is string => typeof a === "string") : [],
      editora: texto(resposta.publisher),
      cidade: texto(resposta.location),
      ano: anoDe(resposta.year),
      paginas: paginas && paginas !== "0" ? paginas : undefined,
      resumo: texto(resposta.synopsis),
    },
    normalizarIsbn(texto(resposta.isbn)) ?? isbn,
    opcoes,
  );
}

/**
 * A ficha da Open Library (https://openlibrary.org/api/books?bibkeys=ISBN:{isbn}&format=json&jscmd=data):
 * um objeto com a chave "ISBN:{isbn}" e, dentro, title, subtitle, authors ({ name }), publishers ({ name }),
 * publish_places ({ name }), publish_date e number_of_pages. Sem a chave, o livro não está lá.
 */
export function converterOpenLibrary(resposta: unknown, isbn: string, opcoes: OpcoesDaConversao): ResultadoDaConversao | { ok: false; motivo: "nao-existe" } {
  if (!objeto(resposta)) return { ok: false, motivo: "fora-do-esperado" };
  const ficha = resposta[`ISBN:${isbn}`];
  if (ficha === undefined) return { ok: false, motivo: "nao-existe" };
  if (!objeto(ficha)) return { ok: false, motivo: "fora-do-esperado" };
  const nomes = (v: unknown): string[] => (Array.isArray(v) ? v.flatMap((x) => (objeto(x) && typeof x.name === "string" ? [x.name] : [])) : []);
  return montarLivro(
    {
      titulo: texto(ficha.title),
      subtitulo: texto(ficha.subtitle),
      autores: nomes(ficha.authors),
      editora: nomes(ficha.publishers)[0],
      cidade: nomes(ficha.publish_places)[0],
      ano: anoDe(ficha.publish_date),
      paginas: texto(ficha.number_of_pages),
    },
    isbn,
    opcoes,
  );
}
