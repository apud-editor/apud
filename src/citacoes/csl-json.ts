// O formato CSL-JSON, o do Zotero, que o citeproc-js lê (parte 5a).
//
// Aqui fica a conversão "pura" de uma referência do Apud, sem nenhuma regra de
// norma: cada campo vai para a variável de mesmo sentido no CSL, como o Zotero
// exportaria. É o que vai para um estilo importado de uma revista (4a) e o
// ponto de partida para levar as referências ao Zotero (5f).
//
// Os estilos do Apud (abnt.csl e apa.csl) recebem os dados arrumados pelas
// regras do modelo: isso está em preparar.ts.
//
// O que se perde do Apud para o CSL-JSON (claude/prova-v2-motor-referencias.md):
// o perfil (@) da rede social, a ementa da lei (vai em abstract), o número da
// edição do evento, a cidade da revista (vai em publisher-place), as partes da
// instituição (vai como um nome só).
//
// Desde a 5f-1a, os campos de descrição vão cada um para a variável dele (o
// tradutor em translator, a obra original em original-*, a chave em
// citation-key, o autor do livro em container-author…), e o que veio de fora
// sem lugar (semForma) volta como chegou, sem passar por cima de um campo do Apud.
//
// Desde a 5f-1b, os tipos novos vão para os tipos do Zotero (TIPO_NO_CSL), com
// o número do documento em number, a data do depósito da patente em submitted,
// a data do julgamento em issued (quando a jurisprudência não tem a data da
// publicação), o tribunal em authority e a descrição, o arquivo e o lugar nele
// do documento de arquivo em genre, archive e archive_location. Não têm lugar
// no CSL-JSON (a 5f-2 decide): o relator, o depositante, o titular e o
// procurador, e o texto da referência genérica.

import { nomeDaInstituicao } from "./instituicao";
import { ehInstituicao, type Autor, type Data, type PapelNaObra, type Referencia, type TipoDeReferencia, type TrechoDaReferencia } from "../documento/modelo";

/** Uma obra no formato CSL-JSON (https://citeproc-js.readthedocs.io/en/latest/csl-json/markup.html). */
export type ItemCsl = { id: string; type: string } & Record<string, unknown>;

/** Um nome no CSL-JSON: pessoa (sobrenome, prenomes, partícula) ou instituição (literal). */
export type NomeCsl = { family: string; given?: string; "dropping-particle"?: string } | { literal: string };

/** O tipo do CSL de cada tipo de referência do Apud. */
export const TIPO_NO_CSL: Record<TipoDeReferencia, string> = {
  livro: "book",
  capitulo: "chapter",
  artigo: "article-journal",
  site: "webpage",
  lei: "legislation",
  tese: "thesis",
  relatorio: "report",
  evento: "paper-conference",
  noticia: "article-newspaper",
  "rede-social": "post",
  // Desde a 5f-1b, os tipos do Zotero (Caso, Norma, Patente, Verbete de dicionário, Manuscrito, Documento).
  jurisprudencia: "legal_case",
  "norma-tecnica": "standard",
  patente: "patent",
  verbete: "entry-dictionary",
  "documento-de-arquivo": "manuscript",
  generica: "document",
  // Desde a 5f-1b-2 (o vídeo, o podcast e o e-mail vão como o Zotero os leva: filme, gravação de som, carta).
  "filme-e-video": "motion_picture",
  "documento-sonoro": "song",
  "entrevista-e-correspondencia": "interview",
  "software-e-dados": "software",
  "pre-impressao": "article",
  imagem: "graphic",
  mapa: "map",
  apresentacao: "speech",
};

/**
 * Os papéis das pessoas no CSL (5f-1a e 5f-1b-2): as variáveis de nome que o Zotero usa. Os da patente
 * (depositante, titular, procurador) não têm variável no CSL (a 5f-2 decide).
 */
export const PAPEL_NO_CSL: Partial<Record<PapelNaObra, string>> = {
  tradutor: "translator",
  ilustrador: "illustrator",
  diretor: "director",
  produtor: "producer",
  roteirista: "script-writer",
  interprete: "performer",
  compositor: "composer",
  apresentador: "host",
  entrevistador: "interviewer",
  destinatario: "recipient",
};

/** Os tipos cuja descrição é física (o suporte, a duração) e vai em medium; nos outros, ela diz o que o documento é (genre). */
const DESCRICAO_FISICA = new Set<TipoDeReferencia>(["filme-e-video", "documento-sonoro", "imagem", "software-e-dados"]);

/** O tipo do CSL de uma obra: o do tipo e, quando o caso muda o tipo, o do caso (5f-1b: o verbete de enciclopédia). */
export function tipoNoCsl(ref: Referencia): string {
  if (ref.tipo === "verbete" && ref.subtipo === "enciclopédia") return "entry-encyclopedia";
  if (ref.tipo === "entrevista-e-correspondencia" && (ref.subtipo === "carta" || ref.subtipo === "e-mail")) return "personal_communication";
  if (ref.tipo === "software-e-dados" && ref.subtipo === "conjunto de dados") return "dataset";
  return TIPO_NO_CSL[ref.tipo];
}

/**
 * O campo do item que leva o texto da referência genérica (5f-1b) até a lista: o processador não o
 * lê, e a lista troca o que ele montou por este texto (citacoes/lista.ts), em qualquer estilo.
 * Nunca vai para fora (paraCslJson não o põe; quem o põe é prepararReferencias).
 */
export const TEXTO_PRONTO = "apud-texto-pronto";

/** O texto da referência genérica guardado no item, ou nada. */
export const textoProntoDoItem = (item: ItemCsl | undefined): TrechoDaReferencia[] | undefined => item?.[TEXTO_PRONTO] as TrechoDaReferencia[] | undefined;

/**
 * O campo do item que diz por quem a obra sem autor entra na citação, quando o estilo a põe no lugar
 * do autor por outro nome (5f-1b): o verbete sem autor na APA entra pelo autor do dicionário ou por
 * quem o publica (APA 7, 10.3: "Merriam-Webster. (n.d.). Culture."), e a citação no texto segue
 * (Merriam-Webster, n.d.). Só os estilos do Apud o põem (preparar.ts); o motor o lê (motor.ts).
 */
export const AUTORES_DA_CHAMADA = "apud-autores-da-chamada";

/** Os autores pelos quais a obra entra na citação, quando o estilo os põe (ou nada). */
export const autoresDaChamadaDoItem = (item: ItemCsl | undefined): Autor[] | undefined => item?.[AUTORES_DA_CHAMADA] as Autor[] | undefined;

/** As partes da data do CSL: { "date-parts": [[2024, 5, 2]] }. */
export function dataNoCsl(d: Data): { "date-parts": number[][] } {
  return { "date-parts": [[d.ano, ...(d.mes !== undefined ? [d.mes, ...(d.dia !== undefined ? [d.dia] : [])] : [])]] };
}

/** Partículas que ficam no fim dos prenomes: "Oliveira, Lucas Freitas de". */
export const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e", "d'"]);

/**
 * Uma pessoa ou instituição no CSL-JSON. A partícula escrita no fim dos
 * prenomes ("Lucas Freitas de") vai no campo próprio (dropping-particle): sem
 * isso, a APA abreviaria a partícula como se fosse prenome (L. F. d.).
 */
export function nomeNoCsl(a: Autor): NomeCsl {
  // A instituição em partes (5c): o CSL-JSON não tem campo para elas, e vai o nome inteiro, com a jurisdição antes.
  if (ehInstituicao(a)) return { literal: nomeDaInstituicao(a) };
  const prenomes = a.prenomes?.trim();
  if (!prenomes) return { family: a.sobrenome };
  const palavras = prenomes.split(/\s+/);
  let n = palavras.length;
  while (n > 1 && PARTICULAS.has(palavras[n - 1])) n--;
  if (n === palavras.length) return { family: a.sobrenome, given: prenomes };
  return { family: a.sobrenome, given: palavras.slice(0, n).join(" "), "dropping-particle": palavras.slice(n).join(" ") };
}

const comSubtitulo = (titulo: string, subtitulo?: string) => (subtitulo ? `${titulo}: ${subtitulo}` : titulo);

function sem(o: ItemCsl): ItemCsl {
  for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === "") delete o[k];
  return o;
}

/** Os nomes de um papel no CSL-JSON, ou nada. */
const nomesNoCsl = (autores: readonly Autor[] | undefined): NomeCsl[] | undefined => (autores?.length ? autores.map(nomeNoCsl) : undefined);

/** Uma referência do Apud no CSL-JSON, sem regra de norma nenhuma (como o Zotero exportaria). */
export function paraCslJson(ref: Referencia): ItemCsl {
  const p = ref.publicacao;
  const nomes = ref.autores.map(nomeNoCsl);
  const organizados = ref.tipo === "livro" && ref.autoresOrganizadores;
  const o = ref.original;
  const item = sem({
    id: ref.id,
    type: tipoNoCsl(ref),
    title: comSubtitulo(ref.titulo, ref.subtitulo),
    author: nomes.length && !organizados ? nomes : undefined,
    editor: organizados && nomes.length ? nomes : p?.organizadores?.length ? p.organizadores.map(nomeNoCsl) : undefined,
    "container-title": p ? comSubtitulo(p.titulo, p.subtitulo) : undefined,
    // O nome curto da revista (5c, decisão 30): só aparece quando o estilo o pede.
    "container-title-short": p?.tituloAbreviado?.trim(),
    issued: ref.data ? dataNoCsl(ref.data) : ref.dataIncerta ? { literal: ref.dataIncerta } : ref.dataDoJulgamento ? dataNoCsl(ref.dataDoJulgamento) : undefined,
    // A data do depósito da patente (5f-1b), como o Zotero a leva ("filingDate").
    submitted: ref.dataDoDeposito ? dataNoCsl(ref.dataDoDeposito) : undefined,
    // O tribunal da jurisprudência (5f-1b), como o Zotero o leva ("court"): o nome sem a jurisdição.
    authority: ref.tipo === "jurisprudencia" ? ref.autores.filter(ehInstituicao).map((a) => a.instituicao)[0] : undefined,
    URL: ref.url,
    accessed: ref.url && ref.acesso ? dataNoCsl(ref.acesso) : undefined,
    DOI: ref.doi,
    edition: ref.edicao,
    publisher: ref.editora,
    "publisher-place": ref.cidade ?? p?.cidade,
    page: ref.paginas,
    // O número na série é o número do relatório; nos outros tipos (a coleção do livro, 5f-1a), o da coleção.
    number: ref.numeroEletronico ?? (ref.tipo === "relatorio" ? ref.numeroNaSerie : undefined) ?? ref.numero,
    "collection-number": ref.tipo === "relatorio" ? undefined : ref.numeroNaSerie,
    volume: ref.volume ?? p?.volume,
    issue: p?.numero,
    genre: ref.tipo === "tese" && ref.tipoDoTrabalho ? [ref.tipoDoTrabalho, ref.grau && `(${ref.grau})`].filter(Boolean).join(" ") : ref.tipo === "rede-social" ? ref.tipoDaPostagem : DESCRICAO_FISICA.has(ref.tipo) ? undefined : ref.descricao,
    medium: DESCRICAO_FISICA.has(ref.tipo) ? ref.descricao : undefined,
    version: ref.versao,
    scale: ref.escala,
    "collection-title": ref.serie,
    archive: ref.tipo === "tese" ? ref.repositorio?.trim() : ref.arquivo,
    archive_location: ref.localNoArquivo,
    "number-of-pages": ref.folhas ?? ref.numeroDePaginas,
    "number-of-volumes": ref.numeroDeVolumes,
    abstract: ref.ementa ?? ref.resumo,
    event: ref.evento?.nome,
    "event-place": ref.evento?.cidade,
    note: ref.notas?.trim(),
    // Os campos de descrição (5f-1a).
    "container-author": nomesNoCsl(p?.autores),
    ...Object.fromEntries(Object.entries(PAPEL_NO_CSL).map(([papel, variavel]) => [variavel, nomesNoCsl(ref.papeis?.[papel as PapelNaObra])])),
    "original-title": o?.titulo,
    "original-date": o?.data ? dataNoCsl(o.data) : undefined,
    "original-publisher": o?.editora,
    "original-publisher-place": o?.cidade,
    ISBN: ref.isbn,
    ISSN: ref.issn,
    language: ref.idioma,
    "citation-key": ref.chave,
  });
  // O que veio de fora sem lugar (5f-2) volta como chegou, sem passar por cima de um campo do Apud.
  for (const [campo, valor] of Object.entries(ref.semForma ?? {})) {
    if (!(campo in item) && campo !== "id" && campo !== "type") item[campo] = valor;
  }
  return item;
}
