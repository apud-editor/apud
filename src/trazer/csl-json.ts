// Trazer e levar referências no CSL-JSON, o formato do Zotero e do citeproc-js (parte 5f-2a).
//
// Levar: cada obra vai pelo `paraCslJson` (citacoes/csl-json.ts), como o Zotero a exportaria, com
// a chave legível como código ("id") e, num campo extra ("apud"), a obra inteira como o Apud a
// guarda (escolha do Francisco, 05/12/2026). O Zotero ignora o campo; outro Apud traz a obra de
// volta sem perder o que só o Apud guarda: o nome pelo qual o autor é conhecido, as partes da
// instituição, o relator, os papéis da patente, o canal do vídeo, o texto da referência genérica.
//
// Trazer: cada item vira uma Referencia do Apud. Quando o item traz a cópia do Apud e não mudou
// fora dele (o item é o que a cópia levaria), vale a cópia. Quando mudou (a pessoa o editou no
// Zotero), vale o que veio de fora, e da cópia só voltam os dados que o CSL-JSON não tem. O que
// o Apud não sabe pôr num campo vai para `semForma`, pelo nome do campo no CSL-JSON, e volta
// igual quando a obra for levada de novo; a tela diz o que ficou de fora (`perdas`).
//
// O nome pelo qual a lei, a jurisprudência ou a norma técnica é conhecida (5g-3) vai como o título
// curto ("title-short", o "Título curto" do Zotero; o citation-js o leva como `shorttitle` no BibTeX e
// `ST` no RIS) e volta dele, nesses três tipos. Só na saída: o `paraCslJson` também alimenta o
// processador dos estilos importados, e o título curto mudaria a citação sem ninguém escolher.
//
// Nada aqui toca na rede, na tela ou no disco: o texto entra, as obras saem. O resultado passa
// pela conferência do arquivo (conferirReferencia), e a tela o mostra para conferir antes de salvar.

import { conferirReferencia } from "../arquivos/formato";
import { novoIdDeReferencia, type Autor, type Data, type PapelNaObra, type Publicacao, type Referencia, type TipoDeReferencia } from "../documento/modelo";
import { PAPEL_NO_CSL, paraCslJson, type ItemCsl } from "../citacoes/csl-json";
import { citaPeloNome } from "../citacoes/pelo-nome";
import { normalizarDoi } from "../referencias/doi";
import { chavesLegiveis } from "../referencias/chave";

/** O campo extra do CSL-JSON com a obra inteira, como o Apud a guarda (sem o código e sem a ligação com a biblioteca). */
export const CAMPO_DO_APUD = "apud";

// ---------------------------------------------------------------------------
// Levar

/** A obra como vai para fora: a do `paraCslJson` e, na lei, na jurisprudência e na norma técnica, o nome pelo qual é conhecida como título curto (5g-3). */
function paraLevar(r: Referencia): ItemCsl {
  const item = paraCslJson(r);
  const conhecido = r.nomeConhecido?.trim();
  if (conhecido && citaPeloNome(r)) item["title-short"] = conhecido;
  return item;
}

/** As obras no CSL-JSON, com a chave legível como código e a cópia do Apud no campo extra. */
export function levarEmCslJson(obras: readonly Referencia[]): ItemCsl[] {
  const chaves = chavesLegiveis(obras);
  return obras.map((r) => {
    const comAChave: Referencia = { ...r, chave: chaves[r.id] };
    const { id: _id, biblioteca: _ligacao, ...copia } = comAChave;
    return { ...paraLevar(comAChave), id: chaves[r.id], [CAMPO_DO_APUD]: copia };
  });
}

/** O texto do arquivo .json para levar as obras (o que o Zotero importa). */
export const textoEmCslJson = (obras: readonly Referencia[]): string => JSON.stringify(levarEmCslJson(obras), null, 2) + "\n";

// ---------------------------------------------------------------------------
// Trazer: os tipos

/**
 * O tipo do Apud de cada tipo do CSL. Os 26 tipos do Apud têm par; os outros tipos do CSL vão para
 * o mais parecido, e a tela diz que o tipo mudou (`aproximado`).
 */
const TIPO_DO_CSL: Record<string, { tipo: TipoDeReferencia; subtipo?: string; aproximado?: true }> = {
  book: { tipo: "livro" },
  chapter: { tipo: "capitulo" },
  "article-journal": { tipo: "artigo" },
  "article-magazine": { tipo: "artigo" },
  webpage: { tipo: "site" },
  "post-weblog": { tipo: "site" },
  legislation: { tipo: "lei" },
  bill: { tipo: "lei" },
  regulation: { tipo: "lei" },
  thesis: { tipo: "tese" },
  report: { tipo: "relatorio" },
  "paper-conference": { tipo: "evento" },
  "article-newspaper": { tipo: "noticia" },
  post: { tipo: "rede-social" },
  legal_case: { tipo: "jurisprudencia" },
  standard: { tipo: "norma-tecnica" },
  patent: { tipo: "patente" },
  "entry-dictionary": { tipo: "verbete", subtipo: "dicionário" },
  "entry-encyclopedia": { tipo: "verbete", subtipo: "enciclopédia" },
  entry: { tipo: "verbete", subtipo: "dicionário" },
  manuscript: { tipo: "documento-de-arquivo" },
  motion_picture: { tipo: "filme-e-video", subtipo: "filme" },
  broadcast: { tipo: "filme-e-video", subtipo: "vídeo" },
  song: { tipo: "documento-sonoro", subtipo: "música" },
  interview: { tipo: "entrevista-e-correspondencia", subtipo: "entrevista" },
  personal_communication: { tipo: "entrevista-e-correspondencia", subtipo: "carta" },
  software: { tipo: "software-e-dados", subtipo: "programa" },
  dataset: { tipo: "software-e-dados", subtipo: "conjunto de dados" },
  // O Zotero leva a pré-impressão como "article" (o artigo sem revista).
  article: { tipo: "pre-impressao" },
  graphic: { tipo: "imagem" },
  figure: { tipo: "imagem" },
  map: { tipo: "mapa" },
  speech: { tipo: "apresentacao" },
  document: { tipo: "generica" },
  // Os do grupo B (depois da V2): o mais parecido.
  review: { tipo: "artigo", aproximado: true },
  "review-book": { tipo: "artigo", aproximado: true },
  pamphlet: { tipo: "livro", aproximado: true },
  classic: { tipo: "livro", aproximado: true },
  collection: { tipo: "livro", aproximado: true },
  musical_score: { tipo: "livro", aproximado: true },
  periodical: { tipo: "generica", aproximado: true },
  hearing: { tipo: "lei", aproximado: true },
  performance: { tipo: "apresentacao", aproximado: true },
  event: { tipo: "generica", aproximado: true },
};

/** Os tipos cuja obra maior (a revista, o jornal, o Diário) traz a cidade, o volume e o número. */
const COM_A_REVISTA = new Set<TipoDeReferencia>(["artigo", "noticia", "lei", "jurisprudencia", "entrevista-e-correspondencia"]);
/** Os tipos cujo título tem o subtítulo à parte no Apud (o paraCslJson o leva depois de ": "). */
const COM_SUBTITULO = new Set<TipoDeReferencia>(["livro", "artigo", "tese", "norma-tecnica", "documento-de-arquivo", "software-e-dados", "pre-impressao", "mapa", "apresentacao"]);
/** Os tipos com a descrição física (medium) ou a descrição do que o documento é (genre). */
const DESCRICAO_EM_MEDIUM = new Set<TipoDeReferencia>(["filme-e-video", "documento-sonoro", "imagem", "software-e-dados"]);
const DESCRICAO_EM_GENRE = new Set<TipoDeReferencia>(["documento-de-arquivo", "entrevista-e-correspondencia", "mapa", "apresentacao"]);
/** Os tipos com o arquivo (o acervo) e o lugar nele. */
const COM_ARQUIVO = new Set<TipoDeReferencia>(["documento-de-arquivo", "imagem", "entrevista-e-correspondencia"]);

/** O nome de cada campo do CSL-JSON que pode ficar de fora, como a tela o diz. */
const NOME_DO_CAMPO: Record<string, string> = {
  note: "o campo Extra (note)",
  keyword: "as palavras-chave",
  PMID: "o PMID",
  PMCID: "o PMCID",
  "title-short": "o título curto",
  "collection-editor": "quem organizou a coleção",
  "reviewed-author": "o autor da obra resenhada",
  "reviewed-title": "o título da obra resenhada",
  "event-date": "a data do evento",
  "available-date": "a data em que ficou disponível",
  dimensions: "as dimensões",
  section: "a seção",
  status: "a situação (no prelo…)",
  source: "a fonte (o catálogo de onde veio)",
  references: "as referências",
  "archive-place": "a cidade do arquivo",
  jurisdiction: "a jurisdição",
  chapter: "o número do capítulo",
  editor: "os organizadores",
  number: "o número",
  issue: "o número do fascículo",
  medium: "o suporte",
  genre: "o gênero",
  archive: "o arquivo",
  archive_location: "o lugar no arquivo",
  authority: "a autoridade",
};

// ---------------------------------------------------------------------------
// Trazer: os pedaços

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const textoDe = (v: unknown): string | undefined => {
  const t = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : typeof v === "number" ? String(v) : "";
  return t || undefined;
};

/** Um nome do CSL no Apud. A partícula ("de", "da") fica no fim dos prenomes, como o Apud a guarda. */
function autorDoCsl(n: unknown): Autor | undefined {
  if (!objeto(n)) return undefined;
  const literal = textoDe(n.literal);
  if (literal) return { instituicao: literal };
  const familia = textoDe(n.family);
  const prenomes = [textoDe(n.given), textoDe(n["dropping-particle"]), textoDe(n["non-dropping-particle"])].filter(Boolean).join(" ");
  if (!familia) return prenomes ? { sobrenome: prenomes } : undefined;
  // Sem prenome e com espaço, é uma instituição (o BibTeX a escreve entre chaves: {{Instituto …}}).
  if (!prenomes && /\s/.test(familia)) return { instituicao: familia };
  const sufixo = textoDe(n.suffix);
  const sobrenome = sufixo ? `${familia} ${sufixo}` : familia;
  return prenomes ? { sobrenome, prenomes } : { sobrenome };
}

const autoresDoCsl = (v: unknown): Autor[] => (Array.isArray(v) ? v.map(autorDoCsl).filter((a): a is Autor => a !== undefined) : []);

/** Uma data do CSL no Apud: as partes ("date-parts"), ou o texto ("literal", "raw") com o ano; entre colchetes, é a data incerta. */
function dataDoCsl(v: unknown): { data?: Data; incerta?: string } {
  if (!objeto(v)) return {};
  const partes = Array.isArray(v["date-parts"]) && Array.isArray(v["date-parts"][0]) ? (v["date-parts"][0] as unknown[]).map(Number) : [];
  if (partes.length && Number.isInteger(partes[0]) && partes[0] > 0) {
    const [ano, mes, dia] = partes;
    const data: Data = { ano };
    if (Number.isInteger(mes) && mes >= 1 && mes <= 12) {
      data.mes = mes;
      if (Number.isInteger(dia) && dia >= 1 && dia <= 31) data.dia = dia;
    }
    return { data };
  }
  const texto = textoDe(v.literal) ?? textoDe(v.raw);
  if (!texto) return {};
  if (/^\[.*\]$/.test(texto)) return { incerta: texto };
  const ano = texto.match(/\b(\d{4})\b/)?.[1];
  return ano ? { data: { ano: Number(ano) } } : {};
}

/** O título e o subtítulo, separados no primeiro ": " (como o paraCslJson os junta). */
function separarSubtitulo(titulo: string): { titulo: string; subtitulo?: string } {
  const i = titulo.indexOf(": ");
  if (i <= 0 || i + 2 >= titulo.length) return { titulo };
  return { titulo: titulo.slice(0, i), subtitulo: titulo.slice(i + 2) };
}

/** "Tese (Doutorado em Psicologia)" vira o tipo do trabalho e o grau; o resto fica como veio. */
function tipoEGrau(genre: string): { tipoDoTrabalho: string; grau?: string } {
  const m = /^(.+?)\s*\((.+)\)$/.exec(genre);
  return m ? { tipoDoTrabalho: m[1], grau: m[2] } : { tipoDoTrabalho: genre };
}

/** Os papéis do CSL no Apud (o tradutor, a direção, o destinatário…), pelo nome da variável. */
const PAPEL_DA_VARIAVEL = new Map(Object.entries(PAPEL_NO_CSL).map(([papel, variavel]) => [variavel, papel as PapelNaObra]));

/** O que nunca vai para `semForma`: o código, o tipo, a cópia do Apud e o que a citation-js acrescenta. */
const NUNCA_SEM_FORMA = new Set(["id", "type", CAMPO_DO_APUD, "_graph", "custom"]);

/** Os dados que só o Apud guarda: voltam da cópia mesmo quando o item mudou fora do Apud. */
function soDoApud(copia: Referencia): Partial<Referencia> {
  const saida: Partial<Referencia> = {};
  for (const campo of ["relator", "canal", "textoPronto", "perfil", "dataDoJulgamento"] as const) {
    if (copia[campo] !== undefined) (saida as Record<string, unknown>)[campo] = copia[campo];
  }
  const papeis = Object.fromEntries((["depositante", "titular", "procurador"] as const).filter((p) => copia.papeis?.[p]?.length).map((p) => [p, copia.papeis![p]]));
  if (Object.keys(papeis).length) saida.papeis = papeis;
  if (copia.evento?.numero) saida.evento = { nome: copia.evento.nome, numero: copia.evento.numero };
  return saida;
}

/** O item sem o código e sem a cópia, com as chaves em ordem: para saber se ele mudou fora do Apud. */
function comoComparar(item: Record<string, unknown>): string {
  const ordenado = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(ordenado);
    if (!objeto(v)) return v;
    return Object.fromEntries(
      Object.keys(v)
        .filter((k) => !NUNCA_SEM_FORMA.has(k) && v[k] !== undefined)
        .sort()
        .map((k) => [k, ordenado(v[k])]),
    );
  };
  return JSON.stringify(ordenado(item));
}

// ---------------------------------------------------------------------------
// Trazer: uma obra

/** Uma obra trazida de fora: a referência, pronta para conferir, e o que ficou de fora dela. */
export interface ObraTrazida {
  referencia: Referencia;
  /** O que não coube num campo do Apud (ficou guardado, sem forma) ou mudou ao trazer, como a tela o diz. */
  perdas: string[];
}

export interface OpcoesDeTrazer {
  /** Os códigos que já existem (no trabalho ou na biblioteca), para o código novo não repetir. */
  existentes: Iterable<string>;
  sorteio?: () => number;
}

/** Um item do CSL-JSON no Apud, ou o motivo de não dar. */
export function deCslJson(item: unknown, opcoes: OpcoesDeTrazer): ObraTrazida | { erro: string } {
  if (!objeto(item)) return { erro: "não é uma obra do CSL-JSON" };
  const usados = new Set(opcoes.existentes);
  const id = novoIdDeReferencia(usados, opcoes.sorteio);

  // A cópia do Apud: vale inteira quando o item é o que ela levaria; senão, só o que o CSL-JSON não tem.
  const bruta = item[CAMPO_DO_APUD];
  const copia = objeto(bruta) ? conferirReferencia({ ...bruta, id }) : null;
  if (copia && comoComparar(paraLevar(copia)) === comoComparar(item)) return { referencia: copia, perdas: [] };

  const convertida = converter(item, id);
  if ("erro" in convertida) return convertida;
  const { referencia, perdas } = convertida;
  const final = copia ? { ...referencia, ...soDoApud(copia), papeis: { ...referencia.papeis, ...soDoApud(copia).papeis } } : referencia;
  if (final.papeis && !Object.keys(final.papeis).length) delete final.papeis;
  const conferida = conferirReferencia(final);
  if (!conferida) return { erro: "a obra não passou na conferência do Apud" };
  return { referencia: conferida, perdas };
}

function converter(item: Record<string, unknown>, id: string): { referencia: Referencia; perdas: string[] } | { erro: string } {
  const perdas: string[] = [];
  const usados = new Set<string>(NUNCA_SEM_FORMA);
  const pegar = (campo: string): unknown => {
    usados.add(campo);
    return item[campo];
  };
  const texto = (campo: string) => textoDe(pegar(campo));

  const tipoDoCsl = textoDe(item.type) ?? "";
  const par = TIPO_DO_CSL[tipoDoCsl] ?? { tipo: "generica" as const, aproximado: true as const };
  // O artigo sem revista é a pré-impressão; com a revista, é o artigo (um estilo antigo o levava assim).
  const tipo: TipoDeReferencia = tipoDoCsl === "article" && textoDe(item["container-title"]) ? "artigo" : par.tipo;
  if (par.aproximado) perdas.push(`o tipo “${tipoDoCsl || "sem tipo"}” não existe no Apud e virou o mais parecido`);
  const r: Record<string, unknown> = { id, tipo };
  if (par.subtipo && tipo === par.tipo) r.subtipo = par.subtipo;

  // O título.
  const tituloInteiro = texto("title") ?? "";
  if (!tituloInteiro) perdas.push("a obra veio sem título");
  Object.assign(r, COM_SUBTITULO.has(tipo) ? separarSubtitulo(tituloInteiro) : { titulo: tituloInteiro });
  // O título curto da lei, da jurisprudência e da norma técnica é o nome pelo qual ela é conhecida (5g-3).
  if (citaPeloNome({ tipo })) {
    const conhecido = texto("title-short");
    if (conhecido) r.nomeConhecido = conhecido;
  }

  // As pessoas.
  const autores = autoresDoCsl(pegar("author"));
  const organizadores = autoresDoCsl(pegar("editor"));
  r.autores = autores;
  const papeis: Partial<Record<PapelNaObra, Autor[]>> = {};
  for (const [variavel, papel] of PAPEL_DA_VARIAVEL) {
    const nomes = autoresDoCsl(pegar(variavel));
    if (nomes.length) papeis[papel] = nomes;
  }
  if (Object.keys(papeis).length) r.papeis = papeis;

  // A obra maior: o livro, a revista, os anais, o dicionário, o disco.
  const doTodo = texto("container-title");
  const publicacao: Partial<Publicacao> = {};
  if (doTodo) Object.assign(publicacao, separarSubtitulo(doTodo));
  const abreviado = texto("container-title-short");
  const autoresDoTodo = autoresDoCsl(pegar("container-author"));
  if (doTodo) {
    if (abreviado) publicacao.tituloAbreviado = abreviado;
    if (autoresDoTodo.length) publicacao.autores = autoresDoTodo;
  } else if (abreviado || autoresDoTodo.length) {
    usados.delete("container-title-short");
    usados.delete("container-author");
  }
  // Os organizadores: do livro inteiro (os nomes são os autores, com "org."), ou do livro de um capítulo.
  if (organizadores.length) {
    if (tipo === "livro" && !autores.length) {
      r.autores = organizadores;
      r.autoresOrganizadores = true;
    } else if (doTodo) publicacao.organizadores = organizadores;
    else usados.delete("editor");
  }

  // As datas.
  const { data, incerta } = dataDoCsl(pegar("issued"));
  if (data) r.data = data;
  if (incerta) r.dataIncerta = incerta;
  const acesso = dataDoCsl(pegar("accessed")).data;
  if (acesso) r.acesso = acesso;
  if (tipo === "patente") {
    const deposito = dataDoCsl(pegar("submitted")).data;
    if (deposito) r.dataDoDeposito = deposito;
  }
  const original = {
    titulo: texto("original-title"),
    data: dataDoCsl(pegar("original-date")).data,
    editora: texto("original-publisher"),
    cidade: texto("original-publisher-place"),
  };
  if (Object.values(original).some((v) => v !== undefined)) r.original = Object.fromEntries(Object.entries(original).filter(([, v]) => v !== undefined));

  // Os campos de texto que têm o mesmo lugar em qualquer tipo.
  const simples: Array<[string, string]> = [
    ["URL", "url"],
    ["edition", "edicao"],
    ["publisher", "editora"],
    ["page", "paginas"],
    ["collection-title", "serie"],
    ["number-of-volumes", "numeroDeVolumes"],
    ["ISBN", "isbn"],
    ["ISSN", "issn"],
    ["language", "idioma"],
    ["citation-key", "chave"],
    ["version", "versao"],
    ["scale", "escala"],
  ];
  for (const [campo, nome] of simples) {
    const v = texto(campo);
    if (v) r[nome] = v;
  }
  const doi = normalizarDoi(texto("DOI"));
  if (doi) r.doi = doi;
  else if (item.DOI !== undefined) usados.delete("DOI");

  // A cidade: a da revista ou do jornal, ou a da editora.
  const cidade = texto("publisher-place");
  if (cidade) {
    if (COM_A_REVISTA.has(tipo) && doTodo && tipo !== "lei" && tipo !== "jurisprudencia") publicacao.cidade = cidade;
    else r.cidade = cidade;
  }
  // O volume e o número: da revista, ou do livro.
  const volume = texto("volume");
  if (volume) {
    if (COM_A_REVISTA.has(tipo) && doTodo) publicacao.volume = volume;
    else r.volume = volume;
  }
  const fasciculo = texto("issue");
  if (fasciculo && doTodo) publicacao.numero = fasciculo;
  else if (fasciculo) usados.delete("issue");

  // O número: o eletrônico do artigo, o do relatório, o da norma e o da patente.
  const numero = texto("number");
  if (numero) {
    if (tipo === "artigo") r.numeroEletronico = numero;
    else if (tipo === "relatorio") r.numeroNaSerie = numero;
    else if (tipo === "patente" || tipo === "norma-tecnica") r.numero = numero;
    else usados.delete("number");
  }
  const naColecao = texto("collection-number");
  if (naColecao && r.numeroNaSerie === undefined) r.numeroNaSerie = naColecao;

  // O gênero e o suporte.
  const genre = texto("genre");
  if (genre) {
    if (tipo === "tese") Object.assign(r, tipoEGrau(genre));
    else if (tipo === "rede-social") r.tipoDaPostagem = genre;
    else if (DESCRICAO_EM_GENRE.has(tipo)) r.descricao = genre;
    else if (!(tipo === "pre-impressao" && /preprint|pré-?impress/i.test(genre))) usados.delete("genre");
  }
  const suporte = texto("medium");
  if (suporte) {
    if (DESCRICAO_EM_MEDIUM.has(tipo)) r.descricao = suporte;
    else usados.delete("medium");
  }

  // O arquivo e o lugar nele; o repositório da tese.
  const arquivo = texto("archive");
  if (arquivo) {
    if (tipo === "tese") r.repositorio = arquivo;
    else if (COM_ARQUIVO.has(tipo)) r.arquivo = arquivo;
    else usados.delete("archive");
  }
  const lugar = texto("archive_location");
  if (lugar) {
    if (COM_ARQUIVO.has(tipo)) r.localNoArquivo = lugar;
    else usados.delete("archive_location");
  }

  // As páginas do livro e as folhas da tese.
  const paginasDoLivro = texto("number-of-pages");
  if (paginasDoLivro) r[tipo === "tese" ? "folhas" : "numeroDePaginas"] = paginasDoLivro;

  // O resumo (na lei e na jurisprudência, a ementa).
  const resumo = texto("abstract");
  if (resumo) r[tipo === "lei" || tipo === "jurisprudencia" ? "ementa" : "resumo"] = resumo;

  // O evento do trabalho em anais.
  const evento = texto("event-title") ?? texto("event");
  if (evento && tipo === "evento") {
    const lugarDoEvento = texto("event-place");
    r.evento = lugarDoEvento ? { nome: evento, cidade: lugarDoEvento } : { nome: evento };
  } else {
    usados.delete("event-title");
    usados.delete("event");
  }

  // O tribunal da jurisprudência: sem autor, ele é o autor; com o autor "Brasil. Supremo Tribunal Federal" e o
  // tribunal à parte, voltam a jurisdição e o órgão (as partes da instituição, que o CSL-JSON não tem).
  const autoridade = texto("authority");
  if (autoridade && tipo === "jurisprudencia" && !autores.length) r.autores = [{ instituicao: autoridade }];
  else if (autoridade && tipo === "jurisprudencia") {
    r.autores = autores.map((a) => {
      if (!("instituicao" in a) || a.jurisdicao || !a.instituicao.endsWith(`. ${autoridade}`)) return a;
      return { instituicao: autoridade, jurisdicao: a.instituicao.slice(0, -autoridade.length - 2) };
    });
  }
  else if (autoridade && tipo !== "jurisprudencia") usados.delete("authority");

  if (Object.keys(publicacao).length) {
    if (publicacao.titulo) r.publicacao = publicacao;
    else perdas.push("a obra maior veio sem título");
  }

  // O que não coube fica guardado, sem forma, e volta igual quando a obra for levada.
  const semForma: Record<string, unknown> = {};
  for (const [campo, valor] of Object.entries(item)) {
    if (usados.has(campo) || valor === undefined || valor === null || valor === "") continue;
    semForma[campo] = valor;
  }
  if (Object.keys(semForma).length) {
    r.semForma = semForma;
    perdas.push(`ficou guardado sem lugar no Apud: ${Object.keys(semForma).map((c) => NOME_DO_CAMPO[c] ?? `o campo “${c}”`).join(", ")}`);
  }
  return { referencia: r as unknown as Referencia, perdas };
}

// ---------------------------------------------------------------------------
// Trazer: um arquivo

export interface ArquivoTrazido {
  obras: ObraTrazida[];
  /** Os itens que não deram, com o número de cada um (o primeiro é 1) e o motivo. */
  erros: string[];
}

/** O texto de um arquivo CSL-JSON (uma lista de obras, uma obra só, ou o { "items": [...] } de alguns programas). */
export function lerCslJson(texto: string, opcoes: OpcoesDeTrazer): ArquivoTrazido | { erro: string } {
  let dados: unknown;
  try {
    dados = JSON.parse(texto.replace(/^﻿/, ""));
  } catch {
    return { erro: "o arquivo não é um CSL-JSON (o texto não é JSON)" };
  }
  const itens = Array.isArray(dados) ? dados : objeto(dados) && Array.isArray(dados.items) ? dados.items : objeto(dados) ? [dados] : null;
  if (!itens) return { erro: "o arquivo não é um CSL-JSON (não tem uma lista de obras)" };
  const existentes = new Set(opcoes.existentes);
  const saida: ArquivoTrazido = { obras: [], erros: [] };
  itens.forEach((item, i) => {
    const trazida = deCslJson(item, { ...opcoes, existentes });
    if ("erro" in trazida) saida.erros.push(`a obra ${i + 1}: ${trazida.erro}`);
    else {
      existentes.add(trazida.referencia.id);
      saida.obras.push(trazida);
    }
  });
  return saida;
}
