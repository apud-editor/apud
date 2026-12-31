// Da resposta do Crossref para uma Referencia do Apud.
//
// O Crossref é o cadastro público de DOIs. Para cada DOI ele devolve uma ficha
// ("work") em JSON. Este arquivo só converte essa ficha para o modelo do Apud
// (documento/referencias.ts); a rede fica em buscaDoi.ts. Assim, tudo aqui se
// testa com respostas de exemplo, sem internet.
//
// Desde a R0c-8 (A-M4), a ficha vira um item do CSL-JSON (o formato do Zotero, de
// que ela já é quase igual) e passa pelo mesmo caminho das obras trazidas de um
// arquivo (`deCslJson`, trazer/csl-json.ts): um mapa só de "obra de fora → obra do
// Apud". Aqui ficam só o que é do Crossref: a tabela de tipos, os campos que o
// tipo usa, a data de publicação, o evento (o número e o ano, que o CSL-JSON não
// tem) e os avisos para a pessoa conferir.
//
// Princípios:
// - O Apud não inventa nada. O que o Crossref não traz fica em branco, e os
//   avisos de dado faltando continuam sendo os do motor ("monta e avisa").
// - A ordem dos autores é a do Crossref.
// - Nenhuma regra de norma fica aqui: a forma ("SILVA, J." ou "Silva, J.") é do
//   perfil. O que a conversão faz é dizer quais dados a obra tem.
// - O resultado passa por conferirReferencia, a mesma conferência do arquivo
//   .apud, e a tela só o mostra num formulário para a pessoa conferir: nada é
//   salvo sozinho.

import { conferirReferencia } from "../arquivos/formato";
import type { Referencia, TipoDeReferencia } from "../documento/modelo";
import { deCslJson, tipoDoApudNoCsl } from "../trazer/csl-json";
import { comMathmlGuardado, textoDeFora } from "../trazer/titulo-de-fora";
import { normalizarDoi } from "./doi";
import { NOME_DO_TIPO_NA_TELA } from "./formulario";

// ---------------------------------------------------------------------------
// Texto: o Crossref às vezes devolve marcação nos títulos

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/**
 * Tira a marcação de um texto do Crossref. Os títulos chegam com <i>, <sub>,
 * <jats:italic>, "&amp;" e parecidos. O Apud guarda texto simples: o itálico
 * da lista vem da norma, não do título. Símbolos ficam como estão.
 */
export function limparTextoDoCrossref(texto: string): string {
  return texto
    .replace(/<[^>]*>/g, "") // primeiro as marcas; depois as entidades, para "&lt;i&gt;" ficar como texto
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (inteiro, nome: string) => {
      if (nome[0] === "#") {
        const codigo = nome[1].toLowerCase() === "x" ? parseInt(nome.slice(2), 16) : parseInt(nome.slice(1), 10);
        return Number.isInteger(codigo) && codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : inteiro;
      }
      return ENTIDADES[nome.toLowerCase()] ?? inteiro;
    })
    .replace(/\s+/g, " ")
    .trim();
}

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Um título do Crossref (R27e-3) como o CSL-JSON o leva: a fórmula (o MathML) guardada, o sobrescrito e o subscrito com a marca
 * deles, e o resto limpo. Quem o lê é o `deCslJson`.
 */
const tituloDoCrossref = (t: string): string =>
  limparTextoDoCrossref(comMathmlGuardado(t).replace(/<(\/?)(?:jats:)?(su[bp])\b[^>]*>/gi, (_m, fecha: string, marca: string) => (fecha ? "\uE019" : marca.toLowerCase() === "sup" ? "\uE01A" : "\uE01B")))
    .replace(/([\uE01A\uE01B])([^\uE019-\uE01B]*)\uE019/g, (_m, abre: string, dentro: string) => (abre === "\uE01A" ? `<sup>${dentro}</sup>` : `<sub>${dentro}</sub>`))
    .replace(/[\uE019-\uE01B]/g, "");

/** Um texto do Crossref, limpo. Aceita o texto solto ou uma lista (o primeiro não vazio). Vazio vira undefined. */
function texto(v: unknown, limpar = (t: string) => limparTextoDoCrossref(textoDeFora(comMathmlGuardado(t)))): string | undefined {
  const itens = Array.isArray(v) ? v : [v];
  for (const item of itens) {
    const t = typeof item === "string" ? limpar(item) : typeof item === "number" ? String(item) : "";
    if (t) return t;
  }
  return undefined;
}

/** Título todo em maiúsculas: sem nenhuma letra minúscula e com letras suficientes para não ser só uma sigla. */
export function estaTodoEmMaiusculas(t: string): boolean {
  const letras = t.match(/\p{L}/gu) ?? [];
  return letras.length >= 10 && !/\p{Ll}/u.test(t);
}

// ---------------------------------------------------------------------------
// O tipo

interface TipoConvertido {
  tipo: TipoDeReferencia;
  /** O Apud não tem esse tipo: escolheu o mais parecido e vai avisar. */
  aproximado: boolean;
}

/** O tipo do CSL-JSON de cada tipo do Crossref; `aproximado`, quando o Apud não tem o tipo e escolhe o mais parecido. */
const TIPOS_DO_CROSSREF: Record<string, { csl: string; aproximado?: true }> = {
  "journal-article": { csl: "article-journal" },
  book: { csl: "book" },
  monograph: { csl: "book" },
  "edited-book": { csl: "book" },
  "reference-book": { csl: "book" },
  "book-set": { csl: "book", aproximado: true },
  "book-series": { csl: "book", aproximado: true },
  proceedings: { csl: "book", aproximado: true },
  "proceedings-series": { csl: "book", aproximado: true },
  "book-chapter": { csl: "chapter" },
  "book-section": { csl: "chapter" },
  "book-part": { csl: "chapter" },
  "book-track": { csl: "chapter" },
  // O verbete de uma obra de referência (o dicionário ou a enciclopédia; o caso vem do título dela).
  "reference-entry": { csl: "entry-encyclopedia" },
  "proceedings-article": { csl: "paper-conference" },
  dissertation: { csl: "thesis" },
  report: { csl: "report" },
  "report-component": { csl: "report" },
  "report-series": { csl: "report", aproximado: true },
  standard: { csl: "standard" },
  "standard-series": { csl: "standard", aproximado: true },
  // A pré-impressão (SciELO Preprints, arXiv, PsyArXiv): o "article" do CSL sem revista.
  "posted-content": { csl: "article" },
  dataset: { csl: "dataset" },
  database: { csl: "dataset", aproximado: true },
  journal: { csl: "article-journal", aproximado: true },
  "journal-issue": { csl: "article-journal", aproximado: true },
  "journal-volume": { csl: "article-journal", aproximado: true },
  component: { csl: "webpage", aproximado: true },
  grant: { csl: "webpage", aproximado: true },
  "peer-review": { csl: "webpage", aproximado: true },
  other: { csl: "webpage", aproximado: true },
};

/** Um tipo que nem o Crossref conhecia hoje cai no mais genérico, com aviso. */
const TIPO_DESCONHECIDO = { csl: "webpage", aproximado: true as const };

/** Como o aviso chama cada tipo que o Apud não tem. */
const NOME_DO_TIPO_DO_CROSSREF: Record<string, string> = {
  database: "base de dados",
  component: "componente de uma obra",
  grant: "financiamento",
  "peer-review": "parecer de revisão",
  other: "outro tipo",
  journal: "revista inteira",
  "journal-issue": "número de revista",
  "journal-volume": "volume de revista",
  proceedings: "anais inteiros",
  "proceedings-series": "série de anais",
  "book-set": "coleção de livros",
  "book-series": "série de livros",
  "report-series": "série de relatórios",
  "standard-series": "série de normas",
};

const tipoDoCsl = (tipoDoCrossref: string) => TIPOS_DO_CROSSREF[tipoDoCrossref] ?? TIPO_DESCONHECIDO;

export function tipoDoApud(tipoDoCrossref: string): TipoConvertido {
  const { csl, aproximado } = tipoDoCsl(tipoDoCrossref);
  return { tipo: tipoDoApudNoCsl(csl) ?? "site", aproximado: aproximado === true };
}

/** O que cada tipo do CSL leva da ficha, além do título, dos autores, da data, do DOI, do idioma e do resumo (que vão em todos). */
interface CamposDoTipo {
  /** A obra maior (a revista, o livro, os anais, a enciclopédia) e os organizadores dela. */
  doTodo?: true;
  /** O volume, o fascículo, o nome curto e o ISSN da revista. */
  revista?: true;
  /** As páginas. */
  paginas?: true;
  /** A editora e a cidade dela (a instituição, na tese, no relatório e na pré-impressão). */
  editora?: true;
  /** A cidade da editora (a pré-impressão não tem). */
  cidade?: true;
  edicao?: true;
  isbn?: true;
}

const CAMPOS_DO_TIPO: Record<string, CamposDoTipo> = {
  "article-journal": { doTodo: true, revista: true, paginas: true },
  book: { editora: true, cidade: true, edicao: true, isbn: true },
  chapter: { doTodo: true, paginas: true, editora: true, cidade: true, edicao: true, isbn: true },
  "entry-encyclopedia": { doTodo: true, paginas: true, editora: true, cidade: true, edicao: true, isbn: true },
  "entry-dictionary": { doTodo: true, paginas: true, editora: true, cidade: true, edicao: true, isbn: true },
  "paper-conference": { doTodo: true, paginas: true, editora: true, cidade: true, isbn: true },
  thesis: { editora: true, cidade: true },
  report: { editora: true, cidade: true, isbn: true },
  standard: { editora: true, cidade: true },
  article: { editora: true },
  dataset: { editora: true, cidade: true },
  webpage: { editora: true, cidade: true },
};

// ---------------------------------------------------------------------------
// Autores e datas

/** Uma pessoa ou instituição do Crossref como um nome do CSL-JSON; o que não tem nome nenhum fica de fora. */
function nomeDoCsl(a: unknown): Record<string, string> | null {
  if (!objeto(a)) return null;
  const [family, given, name] = [texto(a.family), texto(a.given), texto(a.name)];
  if (family) return given ? { family, given } : { family };
  if (name) return { literal: name };
  if (given) return { given };
  return null;
}

const nomesDoCsl = (lista: unknown): Array<Record<string, string>> => (Array.isArray(lista) ? lista.map(nomeDoCsl).filter((n) => n !== null) : []);

/** A data de publicação: a "issued" do Crossref; se faltar, a impressa, a geral e a eletrônica. Nunca a data em que o registro foi criado. */
const CHAVES_DE_DATA = ["issued", "published-print", "published", "published-online"] as const;

/** A data tem um ano que se lê (o resto, o deCslJson confere). */
function temAno(v: unknown): boolean {
  if (!objeto(v) || !Array.isArray(v["date-parts"]) || !Array.isArray(v["date-parts"][0])) return false;
  const ano = v["date-parts"][0][0];
  const n = typeof ano === "number" ? ano : typeof ano === "string" && /^\d+$/.test(ano.trim()) ? Number(ano) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= 9999;
}

/** A data da obra: a primeira das chaves com ano; sem nenhuma, a "issued" como veio (o deCslJson avisa se ela tiver algo). */
const dataDaObra = (m: Record<string, unknown>): unknown => m[CHAVES_DE_DATA.find((c) => temAno(m[c])) ?? "issued"];

/** "9–30" e "9 - 30" viram "9-30", a forma do Apud. */
const hifenizar = (p: string) => p.replace(/\s*[–—‒-]\s*/g, "-");

/** Intervalo de páginas ("45-60", "S1-S10") ou página só com números; o resto é o número do artigo ("e2024017"). */
const saoPaginas = (p: string) => /^\d+$/.test(p) || /^[A-Za-z]*\d+\s*[–—‒-]\s*[A-Za-z]*\d+$/.test(p);

// ---------------------------------------------------------------------------
// A conversão

export type ResultadoDaConversao =
  | { ok: true; referencia: Referencia; avisos: string[] }
  | { ok: false; motivo: "fora-do-esperado" };

export interface OpcoesDaConversao {
  /** Os códigos que já existem no trabalho, para o código novo não repetir. */
  existentes: Iterable<string>;
  /** O DOI que a pessoa pediu, na forma do Apud: usado se a ficha vier sem DOI. */
  doiPedido?: string;
  sorteio?: () => number;
}

/** A parte "message" da resposta, se a resposta for de uma obra do Crossref. */
function fichaDaObra(resposta: unknown): Record<string, unknown> | null {
  if (!objeto(resposta)) return null;
  if (resposta.status !== undefined && resposta.status !== "ok") return null;
  if (resposta["message-type"] !== undefined && resposta["message-type"] !== "work") return null;
  const m = resposta.message;
  if (!objeto(m) || typeof m.type !== "string") return null;
  return m;
}

/** O que a ficha do Crossref tem e o item do CSL-JSON não tem lugar para levar: o número e o ano do evento. */
interface SoDoCrossref {
  evento?: { numero?: string; ano?: string };
}

/**
 * A ficha do Crossref como um item do CSL-JSON, só com os campos que o tipo usa (o formulário só mostra
 * esses): a cidade e a editora do registro de um artigo, por exemplo, não são da revista.
 */
function itemDaFicha(m: Record<string, unknown>, doiPedido: string | undefined): { item: Record<string, unknown>; extra: SoDoCrossref } {
  const { csl } = tipoDoCsl(m.type as string);
  const campos = CAMPOS_DO_TIPO[csl] ?? {};
  const item: Record<string, unknown> = { type: csl };
  const extra: SoDoCrossref = {};
  const colocar = (campo: string, valor: unknown) => {
    if (valor !== undefined && valor !== "" && !(Array.isArray(valor) && !valor.length)) item[campo] = valor;
  };

  // O título; o subtítulo vai depois de ": ", como o Zotero o traz (alguns registros o repetem dentro do título).
  const titulo = texto(m.title) ?? "";
  const subtitulo = texto(m.subtitle);
  const [comForma, subComForma] = [texto(m.title, tituloDoCrossref) ?? "", texto(m.subtitle, tituloDoCrossref)];
  colocar("title", subtitulo && !titulo.toLowerCase().includes(subtitulo.toLowerCase()) ? `${comForma}: ${subComForma}` : comForma);

  // As pessoas: a ordem é a do Crossref.
  colocar("author", nomesDoCsl(m.author));
  // Os organizadores: do livro de um capítulo ou dos anais; no livro, só quando ele não tem autores (o livro organizado).
  if (campos.doTodo || (csl === "book" && !item.author)) colocar("editor", nomesDoCsl(m.editor));
  // A norma sem autor: quem a publica (o órgão de normas) é o autor.
  const orgao = objeto(m["standards-body"]) ? texto(m["standards-body"].name) : undefined;
  if (csl === "standard" && !item.author && orgao) colocar("author", [{ literal: orgao }]);

  colocar("issued", dataDaObra(m));
  colocar("DOI", normalizarDoi(texto(m.DOI)) ?? doiPedido);
  colocar("language", texto(m.language));
  colocar("abstract", texto(m.abstract));

  const doTodo = texto(m["container-title"]);
  if (campos.doTodo) colocar("container-title", texto(m["container-title"], tituloDoCrossref));
  if (campos.revista && doTodo) {
    // O nome curto da revista ("Psicol. Soc."), que o Crossref manda junto (5e-4): o modelo decide se a lista o usa.
    const curto = texto(m["short-container-title"]);
    if (curto && curto.toLowerCase() !== doTodo.toLowerCase()) colocar("container-title-short", curto);
    colocar("volume", texto(m.volume));
    colocar("issue", texto(m.issue));
  }
  if (campos.revista) colocar("ISSN", texto(m.ISSN));
  if (campos.isbn) colocar("ISBN", texto(m.ISBN));

  const pagina = texto(m.page);
  if (csl === "article-journal") {
    if (pagina && saoPaginas(pagina)) colocar("page", hifenizar(pagina));
    else colocar("number", pagina ?? texto(m["article-number"]));
  } else if (campos.paginas && pagina) colocar("page", hifenizar(pagina));

  // A editora e a cidade: na tese, no relatório e na pré-impressão, a instituição vale mais que a editora do registro.
  const instituicao = Array.isArray(m.institution) && objeto(m.institution[0]) ? m.institution[0] : undefined;
  const daInstituicao = ["thesis", "report", "article"].includes(csl) && instituicao;
  if (campos.editora) colocar("publisher", (daInstituicao ? texto(instituicao.name) : undefined) ?? texto(m.publisher));
  if (campos.cidade) colocar("publisher-place", (daInstituicao ? texto(instituicao.place) : undefined) ?? texto(m["publisher-location"]));
  if (campos.edicao) colocar("edition", texto(m["edition-number"]));

  // O evento dos anais: o nome e a cidade vão no CSL-JSON; o número e o ano, à parte.
  const ev = csl === "paper-conference" && objeto(m.event) ? m.event : undefined;
  const nomeDoEvento = ev ? texto(ev.name) : undefined;
  if (ev && nomeDoEvento) {
    colocar("event-title", nomeDoEvento);
    colocar("event-place", texto(ev.location));
    const comecou = objeto(ev.start) && temAno(ev.start) ? (ev.start["date-parts"] as unknown[][])[0][0] : undefined;
    const evento = { numero: texto(ev.number), ano: comecou === undefined ? undefined : String(comecou).trim() };
    if (evento.numero || evento.ano) extra.evento = Object.fromEntries(Object.entries(evento).filter(([, v]) => v));
  }

  // O verbete: do dicionário, quando o título da obra o diz; senão, da enciclopédia.
  if (csl === "entry-encyclopedia" && doTodo && /dicion|dictionar|gloss|vocabul|léxico|lexicon/i.test(doTodo)) item.type = "entry-dictionary";
  return { item, extra };
}

/** Um aviso do caminho do CSL-JSON ("a data 31/2/2019 não existe…") como frase da tela. */
const comoFrase = (t: string) => `${t.charAt(0).toUpperCase()}${t.slice(1)}.`;

/**
 * Converte a resposta do Crossref (https://api.crossref.org/works/{doi}) numa
 * referência do Apud, com avisos para a pessoa conferir. Nunca lança erro: uma
 * resposta que não é uma ficha de obra devolve { ok: false }.
 */
export function converterCrossref(resposta: unknown, opcoes: OpcoesDaConversao): ResultadoDaConversao {
  const m = fichaDaObra(resposta);
  if (!m) return { ok: false, motivo: "fora-do-esperado" };

  const { item, extra } = itemDaFicha(m, opcoes.doiPedido);
  const trazida = deCslJson(item, { existentes: opcoes.existentes, sorteio: opcoes.sorteio });
  if ("erro" in trazida) return { ok: false, motivo: "fora-do-esperado" };
  const r = trazida.referencia;
  if (extra.evento && r.evento) Object.assign(r.evento, extra.evento);
  // No Crossref, a instituição vem no "name"; o "family" sozinho é uma pessoa, mesmo com espaço ("Silva Neto"),
  // e não a instituição que o CSL-JSON do BibTeX escreve assim.
  const soSobrenome = new Set(nomesDoCsl(r.autoresOrganizadores ? m.editor : m.author).filter((n) => n.family && !n.given).map((n) => n.family));
  r.autores = r.autores.map((a) => ("instituicao" in a && soSobrenome.has(a.instituicao) && !a.jurisdicao ? { sobrenome: a.instituicao } : a));
  const referencia = conferirReferencia(r);
  if (!referencia) return { ok: false, motivo: "fora-do-esperado" };

  const avisos: string[] = [];
  const { tipo, aproximado } = tipoDoApud(m.type as string);
  if (aproximado) {
    const nome = NOME_DO_TIPO_DO_CROSSREF[m.type as string] ?? `“${m.type}”`;
    avisos.push(
      `O Crossref classifica esta obra como ${nome}, um tipo que o programa ainda não tem. Escolhi “${NOME_DO_TIPO_NA_TELA[tipo]}”, o mais parecido. Confira o tipo e os campos.`,
    );
  }
  // Livro organizado: o Crossref só lista organizadores. Eles entram como autores e a caixa
  // "São os organizadores do livro" fica marcada: a norma põe o "(org.)" ou "(Org.)" sozinha.
  if (referencia.autoresOrganizadores) {
    avisos.push("Esta obra tem organizadores, e não autores. Marquei “São os organizadores do livro”: o “(org.)” entra sozinho na norma. Confira os nomes.");
  }
  // Só o nome próprio: o Apud precisa de um sobrenome, então ele vai nesse lugar, com aviso.
  const soNomes = [...nomesDoCsl(m.author), ...nomesDoCsl(m.editor)].filter((n) => !n.family && !n.literal).map((n) => n.given);
  if (soNomes.length > 0) {
    const quem = soNomes.map((n) => `“${n}”`).join(", ");
    avisos.push(
      soNomes.length === 1
        ? `Um autor veio só com um nome (${quem}). Coloquei no lugar do sobrenome: confira.`
        : `Alguns autores vieram só com um nome (${quem}). Coloquei no lugar do sobrenome: confira.`,
    );
  }
  const subtitulo = texto(m.subtitle);
  if (estaTodoEmMaiusculas(texto(m.title) ?? "") || (subtitulo !== undefined && estaTodoEmMaiusculas(subtitulo))) {
    avisos.push("O título veio todo em maiúsculas. “Passar para minúsculas”, embaixo do título, deixa maiúscula só a primeira letra; confira os nomes próprios.");
  }
  // O que mudou no caminho do CSL-JSON (uma data impossível, um campo sem lugar); o título que falta, o formulário cobra.
  for (const perda of trazida.perdas) if (perda !== "a obra veio sem título") avisos.push(comoFrase(perda));
  return { ok: true, referencia, avisos };
}
