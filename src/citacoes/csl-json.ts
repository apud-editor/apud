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

import { nomeDaInstituicao } from "./instituicao";
import { ehInstituicao, type Autor, type Data, type Referencia, type TipoDeReferencia } from "../documento/modelo";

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
};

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

/** Uma referência do Apud no CSL-JSON, sem regra de norma nenhuma (como o Zotero exportaria). */
export function paraCslJson(ref: Referencia): ItemCsl {
  const p = ref.publicacao;
  const nomes = ref.autores.map(nomeNoCsl);
  const organizados = ref.tipo === "livro" && ref.autoresOrganizadores;
  return sem({
    id: ref.id,
    type: TIPO_NO_CSL[ref.tipo],
    title: comSubtitulo(ref.titulo, ref.subtitulo),
    author: nomes.length && !organizados ? nomes : undefined,
    editor: organizados && nomes.length ? nomes : p?.organizadores?.length ? p.organizadores.map(nomeNoCsl) : undefined,
    "container-title": p ? comSubtitulo(p.titulo, p.subtitulo) : undefined,
    // O nome curto da revista (5c, decisão 30): só aparece quando o estilo o pede.
    "container-title-short": p?.tituloAbreviado?.trim(),
    issued: ref.data ? dataNoCsl(ref.data) : ref.dataIncerta ? { literal: ref.dataIncerta } : undefined,
    URL: ref.url,
    accessed: ref.url && ref.acesso ? dataNoCsl(ref.acesso) : undefined,
    DOI: ref.doi,
    edition: ref.edicao,
    publisher: ref.editora,
    "publisher-place": ref.cidade ?? p?.cidade,
    page: ref.paginas,
    number: ref.numeroEletronico ?? ref.numeroNaSerie,
    volume: p?.volume,
    issue: p?.numero,
    genre: ref.tipo === "tese" && ref.tipoDoTrabalho ? [ref.tipoDoTrabalho, ref.grau && `(${ref.grau})`].filter(Boolean).join(" ") : ref.tipo === "rede-social" ? ref.tipoDaPostagem : undefined,
    "collection-title": ref.serie,
    archive: ref.tipo === "tese" ? ref.repositorio?.trim() : undefined,
    "number-of-pages": ref.folhas,
    abstract: ref.ementa,
    event: ref.evento?.nome,
    "event-place": ref.evento?.cidade,
    note: ref.notas?.trim(),
  });
}
