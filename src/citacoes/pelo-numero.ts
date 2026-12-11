// Achar a lei pelo número (5g-3): a lei (com os decretos e a Constituição),
// a jurisprudência e a norma técnica se acham pelo tipo e o número, escritos
// de vários jeitos: "Lei nº 13.840", "Lei 13840/2019", "NBR 6023", "Súmula
// 333", "RE 313060/SP". O tipo (por extenso ou abreviado) e o número têm de
// bater: a Lei 8.080 não é o Decreto 8.080. A Constituição, que não tem
// número, se acha pela palavra "Constituição".
//
// O nome continua texto da pessoa (decisão do Francisco, 06/12/2026): o número
// só serve para achar a obra no "@" (editor/arroba.ts, pela busca de
// rapida.ts) e no reconhecimento da citação escrita à mão (rapida.ts), quando
// a chamada sozinha ("Brasil, 2019") serve a mais de uma obra.
//
// Funções puras, sem tela.

import type { Referencia, TipoDeReferencia } from "../documento/modelo";

/**
 * Os tipos e os jeitos de escrevê-los (sem acentos; a busca não liga para
 * maiúsculas). A ordem importa: os mais longos antes ("Decreto-Lei" antes de
 * "Decreto"; "Lei Complementar" antes de "Lei").
 */
const TIPOS: ReadonlyArray<readonly [string, string]> = [
  ["lc", String.raw`lei\s+complementar|lc`],
  ["dl", String.raw`decreto[\s-]+lei|dl`],
  ["decreto", "decreto"],
  ["mp", String.raw`medida\s+provisoria|mp`],
  ["ec", String.raw`emenda\s+constitucional|ec`],
  ["lei", "lei"],
  ["sv", String.raw`sumula\s+vinculante|sv`],
  ["sumula", "sumula"],
  ["re", String.raw`recurso\s+extraordinario|re`],
  ["resp", String.raw`recurso\s+especial|resp`],
  ["hc", String.raw`habeas\s+corpus|hc`],
  ["ms", String.raw`mandado\s+de\s+seguranca|ms`],
  ["adi", String.raw`acao\s+direta\s+de\s+inconstitucionalidade|adin|adi`],
  ["adpf", String.raw`arguicao\s+de\s+descumprimento\s+de\s+preceito\s+fundamental|adpf`],
  ["nbr", String.raw`(?:abnt\s+)?nbr(?:\s+iso)?`],
];

const TIPO = TIPOS.map(([chave, jeitos]) => `(?<${chave}>${jeitos})`).join("|");
/** "nº", "n°", "no", "n.", "número" entre o tipo e o número. */
const NUMERO_DE = String.raw`(?:n\s*[o°º.]|numero|n)\.?`;
/** O número: "13.840", "13840", "6023", "313060". */
const NUMERO = String.raw`\d{1,3}(?:\.\d{3})+|\d+`;
/** O que vem colado ao número: "/2019", "/90", "/SP", ":2018". */
const DEPOIS_DO_NUMERO = String.raw`(?:\s*/\s*(?:\d{2,4}|[a-z]{2})\b|:\s*\d{4})*`;
/** A data por extenso do nome: ", de 5 de junho de 2019". */
const DATA = String.raw`\s*,?\s*de\s+\d{1,2}\s*[o°º]?\s+de\s+[a-z]+\s+de\s+\d{4}`;
const DESIGNACAO = String.raw`(?:${TIPO})\s*(?:${NUMERO_DE}\s*)?(?<numero>${NUMERO})${DEPOIS_DO_NUMERO}(?:${DATA})?`;

/** Sem acentos, com o mesmo número de caracteres: as posições do que se acha valem no texto de verdade. */
const semAcentosNoLugar = (s: string) => s.replace(/[^\u0000-\u007f]/gu, (ch) => (ch.length === 1 ? ch.normalize("NFD").replace(/[̀-ͯ]/g, "").slice(0, 1) || ch : ch));

/** O tipo e o número de um achado, sem pontos: "lei|13840". */
const chaveDoAchado = (m: RegExpExecArray): string => {
  const g = m.groups ?? {};
  if (g.constituicao !== undefined) return CONSTITUICAO;
  const tipo = TIPOS.find(([chave]) => g[chave] !== undefined)?.[0] ?? "";
  return `${tipo}|${(g.numero ?? "").replace(/\./g, "")}`;
};

/** A chave da Constituição, que se acha pela palavra, não pelo número. */
const CONSTITUICAO = "constituicao";

const NO_COMECO = new RegExp(String.raw`^\s*${DESIGNACAO}(?![\p{L}\p{N}])`, "iu");
const NO_FIM = new RegExp(String.raw`(?:^|[^\p{L}\p{N}])${DESIGNACAO}\s*$`, "iu");
const EM_QUALQUER_LUGAR = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${DESIGNACAO}|(?<constituicao>constituicao))(?![\p{L}\p{N}])`, "giu");

/** O texto acaba num tipo e um número ("… como diz a Lei nº 13.840"): no "@", o número não é a página. */
export function designacaoNoFim(texto: string): boolean {
  return NO_FIM.test(semAcentosNoLugar(texto));
}

/** Os tipos que se reconhecem pelo tipo e pelo número. */
const PELO_NUMERO: ReadonlySet<TipoDeReferencia> = new Set<TipoDeReferencia>(["lei", "jurisprudencia", "norma-tecnica"]);

/**
 * O tipo e o número da obra cadastrada (null se não tiver): pelo título na lei
 * e na decisão, pelo número na norma técnica. A lei que não começa por um tipo
 * e um número e tem "Constituição" no título é a Constituição.
 */
export function chaveDaObra(ref: Referencia | undefined): string | null {
  if (!ref || !PELO_NUMERO.has(ref.tipo)) return null;
  const numero = ref.tipo === "norma-tecnica" ? ref.numero?.trim() : undefined;
  // Sem o "[Constituição (1988)]." do começo (a forma da ABNT).
  const nome = semAcentosNoLugar((numero || ref.titulo).trim().replace(/^\[[^\]]*\]\.?\s+(?=\S)/u, ""));
  const m = NO_COMECO.exec(nome);
  if (m) return chaveDoAchado(m);
  return ref.tipo === "lei" && /(?<![\p{L}\p{N}])constituicao(?![\p{L}\p{N}])/iu.test(nome) ? CONSTITUICAO : null;
}

/** Os tipos e números escritos num texto, na ordem, e onde cada um começa. */
export function designacoesNoTexto(texto: string): { chave: string; de: number }[] {
  return [...semAcentosNoLugar(texto).matchAll(EM_QUALQUER_LUGAR)].map((m) => ({ chave: chaveDoAchado(m), de: m.index! }));
}
