// Leva as referências preparadas de hoje (preparar.ts, no formato do hayagriva,
// que era o que o Typst lia) para o CSL-JSON, o formato do Zotero, que o
// citeproc-js lê.
//
// Parte 5a-1: é a ponte do primeiro passo, que troca o motor sem mexer nos
// dados. Ela entrega ao estilo CSL exatamente as variáveis que o Typst
// entregava: cada campo vai para o lugar em que o hayagriva 0.9.1 o punha
// (hayagriva/src/csl/taxonomy.rs). Por exemplo:
//   - a editora e a cidade, a edição, o tipo do trabalho e o número da revista
//     vêm da obra e, se ela não tiver, da obra maior (o livro do capítulo);
//   - a lei sem editora é "bill" (projeto de lei) no CSL, e com editora é "legislation";
//   - a partícula ("de", "da") vai no campo próprio (dropping-particle).
// A parte 5a-2 troca esta ponte por um conversor direto do formato do Apud.

import type { Referencia as ReferenciaPreparada } from "./preparar";

/** Uma obra no formato CSL-JSON (https://citeproc-js.readthedocs.io/en/latest/csl-json/markup.html). */
export type ItemCsl = { id: string; type: string } & Record<string, unknown>;

type Objeto = Record<string, unknown>;

/** De que obra maior cada tipo tira o título da revista, do livro ou dos anais (container-title). */
const OBRAS_MAIORES: Record<string, string[]> = {
  article: ["book", "proceedings", "conference", "periodical", "newspaper", "blog", "reference", "web"],
  chapter: ["book", "anthology", "reference", "report"],
  report: ["book", "anthology"],
  web: ["web"],
  post: ["thread", "blog", "web"],
};

/** "Sobrenome, Prenomes", { name } (instituição) ou o nome já separado, com a partícula. */
function nome(n: unknown): Objeto {
  if (typeof n === "string") {
    const virgula = n.indexOf(",");
    return virgula < 0 ? { family: n } : { family: n.slice(0, virgula).trim(), given: n.slice(virgula + 1).trim() };
  }
  const separado = n as { name: string; "given-name"?: string; prefix?: string };
  if (separado["given-name"] === undefined) return { literal: separado.name };
  return { family: separado.name, given: separado["given-name"], ...(separado.prefix ? { "dropping-particle": separado.prefix } : {}) };
}

const nomes = (v: unknown): Objeto[] => ([] as unknown[]).concat(v).map(nome);

/** 2019, "2025-03" ou "2024-05-02" viram as partes da data do CSL. */
function data(d: unknown): Objeto {
  return { "date-parts": [String(d).split("-").map(Number)] };
}

function tipoNoCsl(ref: ReferenciaPreparada, pai: Objeto | undefined): string {
  switch (ref.type) {
    case "article":
      if (pai?.type === "periodical") return "article-journal";
      if (pai?.type === "newspaper") return "article-newspaper";
      if (pai?.type === "proceedings") return "paper-conference";
      return "article";
    case "web":
      return "webpage";
    case "legislation":
      return ref.publisher ? "legislation" : "bill";
    case "book":
    case "chapter":
    case "post":
    case "thesis":
    case "report":
      return ref.type;
    default:
      throw new Error(`o tipo de referência ${String(ref.type)} não tem tipo no CSL`);
  }
}

const tituloComoTexto = (t: unknown): string => (typeof t === "string" ? t : String((t as { value: string }).value));

/** Uma referência preparada, no CSL-JSON. */
export function paraCslJson(id: string, ref: ReferenciaPreparada): ItemCsl {
  const pai = ref.parent as Objeto | undefined;
  const obraMaior = pai && (OBRAS_MAIORES[String(ref.type)] ?? []).includes(String(pai.type)) ? pai : undefined;
  const item: ItemCsl = { id, type: tipoNoCsl(ref, pai) };
  const pos = (campo: string, valor: unknown) => {
    if (valor !== undefined) item[campo] = valor;
  };

  if (ref.title !== undefined) {
    item.title = tituloComoTexto(ref.title);
    pos("title-short", typeof ref.title === "string" ? undefined : (ref.title as { short?: string }).short);
  }
  if (ref.author !== undefined) item.author = nomes(ref.author);
  const editor = ref.editor ?? obraMaior?.editor;
  if (editor !== undefined) item.editor = nomes(editor);
  if (obraMaior?.title !== undefined) item["container-title"] = tituloComoTexto(obraMaior.title);
  const quando = ref.date ?? pai?.date;
  if (quando !== undefined) item.issued = data(quando);
  const url = ref.url as { value: string; date?: unknown } | undefined;
  if (url) {
    item.URL = url.value;
    if (url.date !== undefined) item.accessed = data(url.date);
  }
  const serie = ref["serial-number"];
  if (serie !== undefined) {
    if (typeof serie === "object" && serie !== null) {
      pos("DOI", (serie as { doi?: string }).doi);
      pos("number", (serie as { serial?: unknown }).serial);
    } else item.number = serie;
  }
  // As notas (elementos complementares) iam no campo runtime do hayagriva, que o Typst passava ao CSL como "dimensions".
  pos("dimensions", ref.runtime);
  pos("call-number", ref["call-number"]);
  pos("archive", ref.archive);
  pos("archive_location", ref["archive-location"]);
  pos("abstract", ref.abstract);
  pos("genre", ref.genre ?? pai?.genre);
  const editora = (ref.publisher ?? pai?.publisher) as { name?: string; location?: string } | undefined;
  pos("publisher", editora?.name);
  pos("publisher-place", editora?.location);
  pos("page", ref["page-range"]);
  pos("number-of-pages", ref["page-total"]);
  pos("edition", ref.edition ?? pai?.edition);
  pos("volume", obraMaior?.volume ?? ref.volume);
  pos("issue", ref.issue ?? pai?.issue);

  // O CSL-JSON guarda os números como texto ("2", "e2024017"); o citeproc-js não ordena número puro.
  for (const campo of ["edition", "volume", "issue", "number", "number-of-pages", "dimensions", "call-number", "archive", "archive_location", "genre", "page"]) {
    if (item[campo] !== undefined) item[campo] = String(item[campo]);
  }
  return item;
}

/** As referências citadas, na ordem em que chegaram, no CSL-JSON. */
export function itensDaLista(referencias: Record<string, ReferenciaPreparada>): ItemCsl[] {
  return Object.entries(referencias).map(([id, ref]) => paraCslJson(id, ref));
}
