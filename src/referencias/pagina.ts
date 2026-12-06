// Ler os dados que uma página da internet declara sobre si mesma (5f-5b, cadastrar pelo endereço).
//
// O Apud faz o que o "tradutor" genérico do Zotero faz: lê as marcas que a própria página traz, e não usa os
// tradutores de sites do Zotero (que são AGPL). Isso funciona bem em revistas e jornais, e pouco em sites sem
// essas marcas. A ordem de preferência, campo a campo:
//   1. as marcas `citation_*` (as das revistas: SciELO, OJS e a maioria das revistas acadêmicas);
//   2. o Dublin Core (`DC.*`, `dcterms.*`);
//   3. o JSON-LD do schema.org (ScholarlyArticle, NewsArticle, Article, WebPage…);
//   4. o Open Graph (`og:*`, `article:*`) e a marca `author`;
//   5. o `<title>`.
//
// Sem navegador por perto (a leitura roda também nos testes): o HTML é lido por expressões regulares, só nas
// marcas que interessam (meta, title, html lang e os scripts ld+json). Nada aqui toca a rede nem a tela.

import type { Data } from "../documento/modelo";
import { limparTextoDoCrossref } from "./crossref";
import { normalizarDoi } from "./doi";
import { normalizarIsbn } from "./isbn";

export type TipoDito = "artigo" | "noticia" | "tese" | "relatorio" | "evento" | "pre-impressao" | "livro";

export interface AutorDaPagina {
  nome: string;
  /** A página diz que é uma organização (JSON-LD `Organization`). */
  organizacao?: boolean;
}

/** O que a página diz sobre a obra. Só os campos que ela traz. */
export interface DadosDaPagina {
  /** As fontes que deram algum dado, na ordem em que valem ("citation", "dublin-core", "json-ld", "open-graph", "titulo"). */
  fontes: string[];
  titulo?: string;
  autores: AutorDaPagina[];
  data?: Data;
  /** O nome da revista (de um artigo). */
  revista?: string;
  volume?: string;
  numero?: string;
  primeiraPagina?: string;
  ultimaPagina?: string;
  doi?: string;
  isbn?: string;
  issn?: string;
  /** Quem publica: a editora, a universidade, o repositório. */
  editora?: string;
  /** O nome do site ou do jornal. */
  site?: string;
  idioma?: string;
  resumo?: string;
  /** A universidade (de uma tese) ou a instituição (de um relatório). */
  instituicao?: string;
  numeroDoRelatorio?: string;
  evento?: string;
  /** "Tese" ou "Dissertação", quando a página diz. */
  tipoDoTrabalho?: string;
  /** O tipo que a própria página diz ser (a decisão final é de quem converte). */
  tipoDito?: TipoDito;
}

// ---------------------------------------------------------------------------------------------------------------
// O endereço

/** Os pedaços de rastreamento que vão junto do endereço e não fazem parte dele. */
const RASTREAMENTO = /^(utm_.*|fbclid|gclid|dclid|gbraid|wbraid|msclkid|yclid|twclid|igshid|mc_cid|mc_eid|mkt_tok|_ga|_gl|_hsenc|_hsmi|hsctatracking|vero_id|oly_enc_id|oly_anon_id|s_cid|spm|ref_src|ref_url)$/i;

/**
 * O texto é um endereço de página (http ou https, ou começando por "www.")? Devolve o endereço limpo (sem o
 * rastreamento nem o "#" do fim), ou null. Um texto com espaços não é endereço.
 */
export function normalizarEndereco(texto: string | undefined | null): string | null {
  if (!texto) return null;
  let t = texto.trim();
  if (!t || /\s/.test(t)) return null;
  // A pontuação que vem da frase onde o endereço estava.
  t = t.replace(/[.,;:!?)\]}'"]+$/, "");
  if (/^www\./i.test(t)) t = `https://${t}`;
  if (!/^https?:\/\//i.test(t)) return null;
  let url: URL;
  try {
    url = new URL(t);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  // Um nome com ponto (ou o endereço de um IP): "https://abc" não é uma página da internet.
  if (!url.hostname.includes(".") && !url.hostname.includes(":")) return null;
  url.hash = "";
  for (const chave of [...url.searchParams.keys()]) if (RASTREAMENTO.test(chave)) url.searchParams.delete(chave);
  let saida = url.toString();
  if (saida.endsWith("?")) saida = saida.slice(0, -1);
  return saida;
}

/** O endereço sem as diferenças que não mudam a página (http ou https, "www.", a barra do fim), para comparar. */
export function chaveDoEndereco(endereco: string | undefined | null): string | null {
  const limpo = normalizarEndereco(endereco);
  if (!limpo) return null;
  const url = new URL(limpo);
  const parametros = [...url.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("&");
  return `${url.hostname.replace(/^www\./i, "").toLowerCase()}${url.port ? `:${url.port}` : ""}${url.pathname.replace(/\/+$/, "")}${parametros ? `?${parametros}` : ""}`;
}

/** Duas formas do mesmo endereço? */
export const mesmoEndereco = (a: string | undefined | null, b: string | undefined | null): boolean => {
  const x = chaveDoEndereco(a);
  return x !== null && x === chaveDoEndereco(b);
};

// ---------------------------------------------------------------------------------------------------------------
// O HTML

const ATRIBUTO = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

function atributos(marca: string): Record<string, string> {
  const saida: Record<string, string> = {};
  const dentro = marca.replace(/^<\s*[a-z0-9]+/i, "").replace(/\/?>$/, "");
  for (const m of dentro.matchAll(ATRIBUTO)) saida[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  return saida;
}

const limpo = (t: string | undefined): string | undefined => {
  const v = t === undefined ? "" : limparTextoDoCrossref(t);
  return v || undefined;
};

interface Pagina {
  /** As marcas <meta>, pelo nome (minúsculo), com todos os valores na ordem em que aparecem. */
  metas: Map<string, string[]>;
  titulo?: string;
  lang?: string;
  /** Os JSON-LD (já lidos; os que não são JSON válido ficam de fora). */
  jsonld: unknown[];
}

function lerHtml(html: string): Pagina {
  const jsonld: unknown[] = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (!/application\/ld\+json/i.test(m[1])) continue;
    const bruto = m[2].replace(/^\s*<!--/, "").replace(/-->\s*$/, "").replace(/^\s*\/\/<!\[CDATA\[|\/\/\]\]>\s*$/g, "").trim();
    try {
      jsonld.push(JSON.parse(bruto));
    } catch {
      // Um JSON-LD estragado (acontece muito) não derruba a leitura: as outras marcas continuam valendo.
    }
  }
  const semScripts = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|noscript)\b[\s\S]*?<\/\1\s*>/gi, "");
  const metas = new Map<string, string[]>();
  for (const m of semScripts.matchAll(/<meta\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)) {
    const a = atributos(m[0]);
    const nome = (a.name ?? a.property ?? a["http-equiv"] ?? "").trim().toLowerCase();
    const conteudo = limpo(a.content);
    if (!nome || conteudo === undefined) continue;
    metas.set(nome, [...(metas.get(nome) ?? []), conteudo]);
  }
  const titulo = limpo(semScripts.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]);
  const lang = semScripts.match(/<html\b[^>]*\blang\s*=\s*["']?([A-Za-z]{2,3}(?:[-_][A-Za-z0-9]+)*)/i)?.[1];
  return { metas, titulo, lang, jsonld };
}

const primeiro = (p: Pagina, ...nomes: string[]): string | undefined => {
  for (const n of nomes) {
    const v = p.metas.get(n)?.find((x) => x.trim());
    if (v) return v.trim();
  }
  return undefined;
};
const todos = (p: Pagina, ...nomes: string[]): string[] => nomes.flatMap((n) => p.metas.get(n) ?? []).filter((x) => x.trim());

// ---------------------------------------------------------------------------------------------------------------
// Datas, nomes e idioma

const MESES: Record<string, number> = {
  jan: 1, janeiro: 1, january: 1, fev: 2, feb: 2, fevereiro: 2, february: 2, mar: 3, marco: 3, março: 3, march: 3, abr: 4, apr: 4, abril: 4, april: 4,
  mai: 5, may: 5, maio: 5, jun: 6, junho: 6, june: 6, jul: 7, julho: 7, july: 7, ago: 8, aug: 8, agosto: 8, august: 8, set: 9, sep: 9, sept: 9, setembro: 9, september: 9,
  out: 10, oct: 10, outubro: 10, october: 10, nov: 11, novembro: 11, november: 11, dez: 12, dec: 12, dezembro: 12, december: 12,
};

const dataValida = (ano: number, mes?: number, dia?: number): Data | undefined => {
  if (!Number.isInteger(ano) || ano < 1000 || ano > 2999) return undefined;
  if (mes !== undefined && (mes < 1 || mes > 12)) return { ano };
  if (mes !== undefined && dia !== undefined && dia >= 1 && dia <= 31) return { ano, mes, dia };
  return mes !== undefined ? { ano, mes } : { ano };
};

/** "2020/05/12", "2020-05-12T10:00:00-03:00", "12/05/2020" (dia primeiro, como no Brasil), "12 de maio de 2020", "May 12, 2020", "2020". */
export function lerDataDaPagina(texto: string | undefined): Data | undefined {
  const t = (texto ?? "").trim();
  if (!t) return undefined;
  let m = t.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?!\d)/);
  if (m) return dataValida(+m[1], +m[2], m[3] ? +m[3] : undefined);
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?!\d)/);
  if (m) return dataValida(+m[3], +m[2], +m[1]);
  m = t.match(/^(\d{1,2})(?:º|o)?\s+(?:de\s+)?([a-zç]+)\.?,?\s+(?:de\s+)?(\d{4})/i);
  if (m && MESES[m[2].toLowerCase()]) return dataValida(+m[3], MESES[m[2].toLowerCase()], +m[1]);
  m = t.match(/^([a-zç]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i);
  if (m && MESES[m[1].toLowerCase()]) return dataValida(+m[3], MESES[m[1].toLowerCase()], +m[2]);
  m = t.match(/^([a-zç]+)\.?\s+(?:de\s+)?(\d{4})/i);
  if (m && MESES[m[1].toLowerCase()]) return dataValida(+m[2], MESES[m[1].toLowerCase()]);
  m = t.match(/^(\d{4})(?!\d)/);
  return m ? dataValida(+m[1]) : undefined;
}

const IDIOMAS_DE_3_LETRAS: Record<string, string> = { por: "pt", eng: "en", spa: "es", fra: "fr", fre: "fr", deu: "de", ger: "de", ita: "it" };

/** "pt_BR", "pt-br", "por", "PT" → "pt-BR" ou "pt"; o que não parece um idioma vira undefined. */
export function idiomaDaPagina(texto: string | undefined): string | undefined {
  const t = (texto ?? "").trim().replace(/_/g, "-");
  const m = t.match(/^([A-Za-z]{2,3})(?:-([A-Za-z]{2}))?(?![A-Za-z])/);
  if (!m) return undefined;
  const base = m[1].toLowerCase();
  const lingua = base.length === 3 ? IDIOMAS_DE_3_LETRAS[base] : base;
  if (!lingua) return undefined;
  return m[2] ? `${lingua}-${m[2].toUpperCase()}` : lingua;
}

/** Os nomes de uma marca que junta vários ("A; B"): `citation_authors`, `dc.creator` com ponto e vírgula. */
const separarNomes = (valores: string[]): string[] => valores.flatMap((v) => v.split(/\s*;\s*/)).map((v) => v.trim()).filter(Boolean);

/** O nome é só uma sigla de endereço ou um perfil ("https://…", "@fulano")? Não vale como autor. */
const nomeInutil = (n: string) => /^(https?:\/\/|www\.|@)/i.test(n) || n.length > 120;

// ---------------------------------------------------------------------------------------------------------------
// As marcas citation_*

type Parcial = Partial<Omit<DadosDaPagina, "fontes" | "autores">> & { autores?: AutorDaPagina[] };

function marcasCitation(p: Pagina): Parcial {
  const eventoOuTese = {
    tese: primeiro(p, "citation_dissertation_name"),
    instituicaoDaTese: primeiro(p, "citation_dissertation_institution"),
    instituicaoDoRelatorio: primeiro(p, "citation_technical_report_institution"),
    evento: primeiro(p, "citation_conference_title", "citation_conference"),
    servidor: primeiro(p, "citation_preprint_server"),
  };
  const revista = primeiro(p, "citation_journal_title");
  const autores = separarNomes([...todos(p, "citation_author"), ...todos(p, "citation_authors")]).filter((n) => !nomeInutil(n)).map((nome) => ({ nome }));
  const doi = normalizarDoi(primeiro(p, "citation_doi"));
  const isbn = normalizarIsbn(primeiro(p, "citation_isbn"));
  let tipoDito: TipoDito | undefined;
  if (eventoOuTese.tese || eventoOuTese.instituicaoDaTese) tipoDito = "tese";
  else if (eventoOuTese.instituicaoDoRelatorio) tipoDito = "relatorio";
  else if (eventoOuTese.evento) tipoDito = "evento";
  else if (eventoOuTese.servidor) tipoDito = "pre-impressao";
  else if (revista) tipoDito = "artigo";
  return {
    titulo: eventoOuTese.tese ?? primeiro(p, "citation_title"),
    autores,
    data: lerDataDaPagina(primeiro(p, "citation_publication_date")) ?? lerDataDaPagina(primeiro(p, "citation_date")) ?? lerDataDaPagina(primeiro(p, "citation_online_date")),
    revista,
    volume: primeiro(p, "citation_volume"),
    numero: primeiro(p, "citation_issue"),
    primeiraPagina: primeiro(p, "citation_firstpage"),
    ultimaPagina: primeiro(p, "citation_lastpage"),
    doi: doi ?? undefined,
    isbn: isbn ?? undefined,
    issn: primeiro(p, "citation_issn"),
    editora: eventoOuTese.servidor ?? primeiro(p, "citation_publisher"),
    idioma: idiomaDaPagina(primeiro(p, "citation_language")),
    resumo: primeiro(p, "citation_abstract"),
    instituicao: eventoOuTese.instituicaoDaTese ?? eventoOuTese.instituicaoDoRelatorio,
    numeroDoRelatorio: primeiro(p, "citation_technical_report_number"),
    evento: eventoOuTese.evento,
    tipoDito,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// O Dublin Core

/** Os identificadores do Dublin Core (`DC.Identifier`, vários): o DOI e o ISBN costumam estar entre eles. */
function marcasDublinCore(p: Pagina): Parcial {
  const identificadores = todos(p, "dc.identifier", "dcterms.identifier", "dc.identifier.doi", "dc.identifier.isbn");
  let doi: string | undefined;
  let isbn: string | undefined;
  for (const i of identificadores) {
    doi ??= normalizarDoi(i) ?? undefined;
    isbn ??= normalizarIsbn(i.replace(/^isbn[:\s]*/i, "")) ?? undefined;
  }
  const tipoDc = todos(p, "dc.type", "dcterms.type", "dc.type.genre", "dc.type.articletype").join(" | ");
  let tipoDito: TipoDito | undefined;
  if (/pr[eé]-?print|preprint|working paper/i.test(tipoDc)) tipoDito = "pre-impressao";
  else if (/\b(tese|thesis|disserta[cç][aã]o|dissertation|doctoral|masterthesis)\b/i.test(tipoDc)) tipoDito = "tese";
  else if (/\b(relat[oó]rio|report)\b/i.test(tipoDc)) tipoDito = "relatorio";
  else if (/\b(artigos?|articles?|journalarticle)\b/i.test(tipoDc)) tipoDito = "artigo";
  // O `DC.Source` do OJS é o nome da revista (com ISSN, volume e número ao lado); em outras páginas, pode ser qualquer coisa.
  const comoRevista = primeiro(p, "dc.source.issn", "dc.source.volume", "dc.source.issue") !== undefined || tipoDito === "artigo";
  const revista = comoRevista ? primeiro(p, "dc.source") : undefined;
  if (revista && !tipoDito) tipoDito = "artigo";
  const tipoDoTrabalho = /disserta[cç][aã]o|dissertation|master/i.test(tipoDc) ? "Dissertação" : /\b(tese|thesis|doctoral)\b/i.test(tipoDc) ? "Tese" : undefined;
  return {
    tipoDoTrabalho,
    titulo: primeiro(p, "dc.title", "dcterms.title"),
    autores: separarNomes([...todos(p, "dc.creator", "dcterms.creator", "dc.creator.personalname")]).filter((n) => !nomeInutil(n)).map((nome) => ({ nome })),
    data: ["dc.date.issued", "dcterms.issued", "dc.date", "dcterms.date", "dc.date.created", "dcterms.created"].map((n) => lerDataDaPagina(primeiro(p, n))).find(Boolean),
    revista,
    volume: primeiro(p, "dc.source.volume"),
    numero: primeiro(p, "dc.source.issue"),
    doi,
    isbn,
    issn: primeiro(p, "dc.source.issn"),
    editora: primeiro(p, "dc.publisher", "dcterms.publisher"),
    idioma: idiomaDaPagina(primeiro(p, "dc.language", "dcterms.language")),
    resumo: tipoDito === "artigo" || tipoDito === "tese" ? primeiro(p, "dc.description", "dcterms.abstract", "dc.description.abstract") : undefined,
    tipoDito,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// O JSON-LD (schema.org)

type Json = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const lista = (v: unknown): unknown[] => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);
const textoDe = (v: unknown): string | undefined => {
  if (typeof v === "string") return limpo(v);
  if (typeof v === "number") return String(v);
  if (ehObjeto(v)) return textoDe(v.name ?? v["@value"] ?? v.headline);
  if (Array.isArray(v)) return v.map(textoDe).find(Boolean);
  return undefined;
};
const tiposDe = (n: Json): string[] => lista(n["@type"]).filter((t): t is string => typeof t === "string").map((t) => t.replace(/^.*[/#]/, ""));

/** Todos os nós de um JSON-LD (a lista da raiz e o `@graph`), um nível de cada vez. */
function nosDoJsonLd(raiz: unknown, saida: Json[] = []): Json[] {
  for (const item of lista(raiz)) {
    if (!ehObjeto(item)) continue;
    saida.push(item);
    if (item["@graph"]) nosDoJsonLd(item["@graph"], saida);
  }
  return saida;
}

const DE_NOTICIA = new Set(["NewsArticle", "ReportageNewsArticle", "AnalysisNewsArticle", "OpinionNewsArticle", "BackgroundNewsArticle", "ReviewNewsArticle", "LiveBlogPosting", "SatiricalArticle"]);
const DE_OBRA = new Set([...DE_NOTICIA, "ScholarlyArticle", "Article", "TechArticle", "BlogPosting", "SocialMediaPosting", "Report", "Thesis", "Book", "WebPage", "ItemPage", "CollectionPage", "MedicalScholarlyArticle", "APIReference"]);

const PRIORIDADE_DO_TIPO = (n: Json): number => {
  const t = tiposDe(n);
  if (t.some((x) => DE_NOTICIA.has(x))) return 0;
  if (t.some((x) => ["ScholarlyArticle", "MedicalScholarlyArticle", "Thesis", "Report", "Book"].includes(x))) return 1;
  if (t.some((x) => ["Article", "TechArticle", "BlogPosting", "SocialMediaPosting"].includes(x))) return 2;
  return 3;
};

function autoresDoJsonLd(v: unknown): AutorDaPagina[] {
  const saida: AutorDaPagina[] = [];
  for (const a of lista(v)) {
    if (typeof a === "string") {
      const nome = limpo(a);
      if (nome && !nomeInutil(nome)) saida.push({ nome });
    } else if (ehObjeto(a)) {
      const organizacao = tiposDe(a).some((t) => t === "Organization" || t === "NewsMediaOrganization" || t === "Corporation" || t === "GovernmentOrganization" || t === "EducationalOrganization");
      const nome = textoDe(a.name) ?? limpo([textoDe(a.givenName), textoDe(a.familyName)].filter(Boolean).join(" "));
      if (nome && !nomeInutil(nome)) saida.push(organizacao ? { nome, organizacao } : { nome });
    }
  }
  return saida;
}

function marcasJsonLd(p: Pagina): Parcial & { noticia?: boolean; outroTipo?: TipoDito } {
  const nos = p.jsonld.flatMap((j) => nosDoJsonLd(j));
  const obra = nos
    .filter((n) => tiposDe(n).some((t) => DE_OBRA.has(t)))
    .sort((a, b) => PRIORIDADE_DO_TIPO(a) - PRIORIDADE_DO_TIPO(b))[0];
  if (!obra) return {};
  const tipos = tiposDe(obra);
  const parte = (alvo: Json | undefined, ...tiposAceitos: string[]): Json | undefined => {
    for (let n: unknown = alvo?.isPartOf, i = 0; n && i < 4; i++) {
      for (const candidato of lista(n)) if (ehObjeto(candidato) && tiposDe(candidato).some((t) => tiposAceitos.includes(t))) return candidato;
      n = ehObjeto(lista(n)[0]) ? (lista(n)[0] as Json).isPartOf : undefined;
    }
    return undefined;
  };
  const periodico = parte(obra, "Periodical", "PublicationVolume", "PublicationIssue");
  const periodicoPuro = parte(obra, "Periodical");
  const volume = parte(obra, "PublicationVolume");
  const numero = parte(obra, "PublicationIssue");
  let doi: string | undefined;
  let isbn: string | undefined = normalizarIsbn(textoDe(obra.isbn)) ?? undefined;
  for (const i of [...lista(obra.identifier), ...lista(obra.sameAs), obra["@id"]]) {
    const valor = ehObjeto(i) ? textoDe(i.value ?? i["@id"]) : textoDe(i);
    if (!valor) continue;
    doi ??= normalizarDoi(valor) ?? undefined;
    if (ehObjeto(i) && /isbn/i.test(String(i.propertyID ?? ""))) isbn ??= normalizarIsbn(valor) ?? undefined;
  }
  const revista = textoDe(periodicoPuro?.name) ?? (periodico && !volume && !numero ? textoDe(periodico.name) : undefined);
  let tipoDito: TipoDito | undefined;
  if (tipos.some((t) => DE_NOTICIA.has(t))) tipoDito = "noticia";
  else if (tipos.includes("Thesis")) tipoDito = "tese";
  else if (tipos.includes("Report")) tipoDito = "relatorio";
  else if (tipos.includes("Book")) tipoDito = "livro";
  else if (revista) tipoDito = "artigo";
  const publicador = obra.publisher ?? obra.sourceOrganization ?? obra.provider;
  return {
    titulo: textoDe(obra.headline) ?? textoDe(obra.name),
    autores: autoresDoJsonLd(obra.author ?? obra.creator),
    data: lerDataDaPagina(textoDe(obra.datePublished)) ?? lerDataDaPagina(textoDe(obra.dateCreated)),
    revista,
    volume: textoDe(volume?.volumeNumber) ?? textoDe(obra.volumeNumber),
    numero: textoDe(numero?.issueNumber) ?? textoDe(obra.issueNumber),
    primeiraPagina: textoDe(obra.pageStart),
    ultimaPagina: textoDe(obra.pageEnd),
    doi,
    isbn,
    editora: textoDe(publicador),
    idioma: idiomaDaPagina(textoDe(obra.inLanguage)),
    resumo: tipos.some((t) => ["ScholarlyArticle", "MedicalScholarlyArticle", "Thesis"].includes(t)) ? textoDe(obra.abstract) ?? textoDe(obra.description) : undefined,
    tipoDito,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// O Open Graph

function marcasOpenGraph(p: Pagina): Parcial {
  const autores = separarNomes(todos(p, "article:author", "og:article:author", "author", "twitter:creator")).filter((n) => !nomeInutil(n)).map((nome) => ({ nome }));
  return {
    titulo: primeiro(p, "og:title", "twitter:title"),
    autores,
    data: lerDataDaPagina(primeiro(p, "article:published_time", "og:article:published_time", "og:published_time", "datepublished", "date", "pubdate", "publishdate", "dcterms.created")),
    site: primeiro(p, "og:site_name", "application-name", "apple-mobile-web-app-title"),
    idioma: idiomaDaPagina(primeiro(p, "og:locale")),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Juntar tudo

const CAMPOS: Array<Exclude<keyof Parcial, "autores">> = [
  "titulo", "data", "revista", "volume", "numero", "primeiraPagina", "ultimaPagina", "doi", "isbn", "issn", "editora", "site", "idioma", "resumo", "instituicao", "numeroDoRelatorio", "evento", "tipoDoTrabalho", "tipoDito",
];

/** O título sem o nome do site no fim ("Título | Folha" → "Título"), quando o nome do site é conhecido. */
export function tituloSemOSite(titulo: string, site: string | undefined): string {
  if (!site) return titulo;
  const nome = site.trim().toLowerCase();
  const m = titulo.match(/^(.*\S)\s+[|–—:·»-]\s+(.+)$/);
  if (m && m[2].trim().toLowerCase() === nome) return m[1].trim();
  const n = titulo.match(/^(.+?)(?:\s+[|–—·«-]\s+|:\s+)(\S.*)$/);
  if (n && n[1].trim().toLowerCase() === nome) return n[2].trim();
  return titulo;
}

/** Lê o HTML e junta o que a página declara, campo a campo, pela ordem de preferência. */
export function lerDadosDaPagina(html: string): DadosDaPagina {
  const p = lerHtml(html);
  const fontes: Array<[string, Parcial]> = [
    ["citation", marcasCitation(p)],
    ["dublin-core", marcasDublinCore(p)],
    ["json-ld", marcasJsonLd(p)],
    ["open-graph", marcasOpenGraph(p)],
    ["titulo", { titulo: p.titulo, idioma: idiomaDaPagina(p.lang) }],
  ];
  const dados: DadosDaPagina = { fontes: [], autores: [] };
  const usadas = new Set<string>();
  const alvo = dados as unknown as Record<string, unknown>;
  for (const [nome, parcial] of fontes) {
    for (const campo of CAMPOS) {
      const v = parcial[campo];
      if (v !== undefined && alvo[campo] === undefined) {
        alvo[campo] = v;
        usadas.add(nome);
      }
    }
    if (dados.autores.length === 0 && parcial.autores?.length) {
      dados.autores = parcial.autores;
      usadas.add(nome);
    }
  }
  dados.fontes = fontes.map(([n]) => n).filter((n) => usadas.has(n));
  if (dados.titulo) dados.titulo = tituloSemOSite(dados.titulo, dados.site ?? dados.editora);
  // O nome do site vale como autor ("Redação") só se a página disser que é uma organização e não for o próprio site.
  const publicador = (dados.site ?? dados.editora ?? "").toLowerCase();
  dados.autores = dados.autores.filter((a) => !(a.organizacao && publicador && a.nome.toLowerCase() === publicador));
  return dados;
}

/** A página não deu nada que sirva de obra (nem um título)? */
export const paginaSemDados = (d: DadosDaPagina): boolean => !d.titulo && d.autores.length === 0 && !d.doi && !d.isbn;
