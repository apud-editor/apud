// Citar pelo nome (5g-3): a lei (com a Constituição e os decretos), a
// jurisprudência e a norma técnica podem entrar na frase pelo nome, seguido da
// chamada que a norma do modelo pede (escolhas do Francisco, 06/12/2026):
//
//   ABNT: Lei nº 13.840, de 5 de junho de 2019 (Brasil, 2019)
//   APA:  Lei nº 13.840, de 5 de junho de 2019 (2019)   (a APA já cita a lei pelo nome)
//
// Três nomes, cada um uma forma da citação narrativa (`FormaDoAutorNoTexto`):
//   - "nome da obra", o completo: o título como cadastrado, sem o
//     "[Constituição (1988)]." do começo; na norma técnica, o número ("ABNT NBR 6023");
//   - "nome curto da obra": sem a data no nome ("Lei nº 13.840"), como a APA
//     já faz na chamada; na norma técnica, sem o ano depois dos dois-pontos;
//   - "nome popular da obra": o nome pelo qual a obra é conhecida
//     (`Referencia.nomeConhecido`): "Lei Maria da Penha".
//
// E o que foi escrito (no "@" ou no texto) é reconhecido pelo número
// (escolha 3): o tipo (por extenso ou abreviado) e o número, com ou sem ponto,
// com ou sem "nº", com ou sem "/2019". O tipo e o número têm de bater: a Lei
// 8.080 não é o Decreto 8.080.
//
// Funções puras, sem tela. Usadas pelo motor (citacoes/motor.ts), pelo estilo
// importado (citacoes/do-estilo.ts), pela linha das formas (citacoes/leve.ts),
// pelo "@" (editor/arroba.ts) e pelo reconhecimento (citacoes/rapida.ts).

import type { FormaDoAutorNoTexto, Referencia } from "../documento/modelo";
import { comparavel } from "./nome-completo";

/** As três formas pelo nome da obra. */
export type FormaPeloNome = Extract<FormaDoAutorNoTexto, "nome da obra" | "nome curto da obra" | "nome popular da obra">;

/** As formas pelo nome, na ordem da linha "Como entra no texto". */
export const FORMAS_PELO_NOME: readonly FormaPeloNome[] = ["nome da obra", "nome curto da obra", "nome popular da obra"];

export const ehPeloNome = (forma: string | undefined): forma is FormaPeloNome => (FORMAS_PELO_NOME as readonly (string | undefined)[]).includes(forma);

/** Os tipos de obra que se citam pelo nome: a lei (com a Constituição e os decretos), a jurisprudência e a norma técnica. */
const TIPOS_PELO_NOME = new Set(["lei", "jurisprudencia", "norma-tecnica"]);

export const citaPeloNome = (ref: Pick<Referencia, "tipo"> | undefined): boolean => !!ref && TIPOS_PELO_NOME.has(ref.tipo);

/** "Lei nº 10.216, de 6 de abril de 2001" vira "Lei nº 10.216": na chamada, o ano já vem depois. */
export function semDataNoNome(titulo: string): string {
  return titulo.replace(/,\s*de\s+\d{1,2}º?\s+de\s+\p{L}+\s+de\s+\d{4}\.?\s*$/u, "").trim() || titulo;
}

/** O título como nome: sem o "[Constituição (1988)]." do começo (a forma da ABNT) e sem o ponto do fim. */
const comoNome = (titulo: string) =>
  titulo
    .trim()
    .replace(/^\[[^\]]*\]\.?\s+(?=\S)/u, "")
    .replace(/\.$/u, "")
    .trim();

export interface NomesDaObra {
  /** O completo: "Lei nº 13.840, de 5 de junho de 2019", "ABNT NBR 6023". */
  completo: string;
  /** Sem a data: "Lei nº 13.840". Igual ao completo quando o nome não tem data. */
  curto: string;
  /** O nome pelo qual a obra é conhecida, quando cadastrado: "Lei Maria da Penha". */
  popular?: string;
}

/** Os nomes de uma obra que se cita pelo nome (null nas outras, ou sem título nem número). */
export function nomesDaObra(ref: Referencia | undefined): NomesDaObra | null {
  if (!ref || !citaPeloNome(ref)) return null;
  const numero = ref.tipo === "norma-tecnica" ? ref.numero?.trim() : undefined;
  const completo = comoNome(numero || ref.titulo);
  if (!completo) return null;
  const curto = numero ? completo.replace(/\s*:\s*\d{4}$/u, "") || completo : semDataNoNome(completo);
  const popular = ref.nomeConhecido?.trim();
  return { completo, curto, ...(popular ? { popular } : {}) };
}

/** O curto dá outro texto que o completo (senão, a linha das formas não tem o botão dele). */
export const temNomeCurto = (n: NomesDaObra) => comparavel(n.curto) !== comparavel(n.completo);

/** O nome na forma pedida. Sem o nome popular (apagado do cadastro), o completo. */
export function nomeNaForma(ref: Referencia | undefined, forma: FormaPeloNome): string | null {
  const n = nomesDaObra(ref);
  if (!n) return null;
  if (forma === "nome curto da obra") return n.curto;
  if (forma === "nome popular da obra") return n.popular ?? n.completo;
  return n.completo;
}

// ---------------------------------------------------------------------------
// O tipo e o número: "Lei nº 13.840", "Lei 13840/2019", "NBR 6023", "Súmula 333"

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

const TIPO = TIPOS.map(([chave, jeitos]) => `(?<${chave.replace(/-/g, "_")}>${jeitos})`).join("|");
/** "nº", "n°", "no", "n.", "número" entre o tipo e o número. */
const NUMERO_DE = String.raw`(?:n\s*[o°º.]|numero|n)\.?`;
/** O número: "13.840", "13840", "6023", "313060". */
const NUMERO = String.raw`\d{1,3}(?:\.\d{3})+|\d+`;
/** O que vem colado ao número: "/2019", "/90", "/SP", ":2018". */
const DEPOIS_DO_NUMERO = String.raw`(?:\s*/\s*(?:\d{2,4}|[a-z]{2})\b|:\s*\d{4})*`;
/** A data por extenso do nome completo: ", de 5 de junho de 2019". */
const DATA = String.raw`\s*,?\s*de\s+\d{1,2}\s*[o°º]?\s+de\s+[a-z]+\s+de\s+\d{4}`;
const DESIGNACAO = String.raw`(?:${TIPO})\s*(?:${NUMERO_DE}\s*)?(?<numero>${NUMERO})${DEPOIS_DO_NUMERO}(?<data>${DATA})?`;

/** Sem acentos, com o mesmo número de caracteres: as posições do que se acha valem no texto de verdade. */
const semAcentosNoLugar = (s: string) => s.replace(/[^\u0000-\u007f]/gu, (ch) => (ch.length === 1 ? ch.normalize("NFD").replace(/[̀-ͯ]/g, "").slice(0, 1) || ch : ch));

export interface Designacao {
  /** O tipo e o número, sem pontos: "lei|13840". */
  chave: string;
  /** Foi escrita com a data por extenso (o nome completo da lei). */
  comData: boolean;
}

const daCasada = (m: RegExpExecArray): Designacao => {
  const g = m.groups ?? {};
  const tipo = TIPOS.find(([chave]) => g[chave.replace(/-/g, "_")] !== undefined)?.[0] ?? "";
  return { chave: `${tipo}|${(g.numero ?? "").replace(/\./g, "")}`, comData: g.data !== undefined };
};

const INTEIRA = new RegExp(String.raw`^\s*${DESIGNACAO}\s*\.?\s*$`, "iu");
const NO_COMECO = new RegExp(String.raw`^\s*${DESIGNACAO}(?![\p{L}\p{N}])`, "iu");
const NO_FIM = new RegExp(String.raw`(?:^|[^\p{L}\p{N}])(?<inteira>${DESIGNACAO})\s*$`, "iu");

/** O texto inteiro é um tipo e um número: "Lei 13840", "Lei nº 13.840, de 5 de junho de 2019". */
export function designacao(texto: string): Designacao | null {
  const m = INTEIRA.exec(semAcentosNoLugar(texto));
  return m ? daCasada(m) : null;
}

/** O tipo e o número da obra cadastrada, pelo título (a lei, a decisão) ou pelo número (a norma técnica). */
export function chaveDaObra(ref: Referencia | undefined): string | null {
  const n = nomesDaObra(ref);
  if (!n) return null;
  const m = NO_COMECO.exec(semAcentosNoLugar(n.completo));
  return m ? daCasada(m).chave : null;
}

/**
 * O tipo e o número escritos logo antes do fim do texto ("… como diz a Lei nº
 * 13.840"), e onde começam: o reconhecimento olha o que vem antes da chamada.
 */
export function designacaoNoFim(texto: string): (Designacao & { de: number }) | null {
  const m = NO_FIM.exec(semAcentosNoLugar(texto));
  if (!m?.groups?.inteira) return null;
  return { ...daCasada(m), de: m.index + m[0].length - m[0].replace(/^[^\p{L}\p{N}]/u, "").length };
}

// ---------------------------------------------------------------------------
// O que foi escrito: qual forma

/**
 * A forma pelo nome que o que foi escrito pede, numa obra que se cita pelo
 * nome (null nas outras, ou quando não é um nome dela):
 *   - igual ao nome popular → "nome popular da obra";
 *   - igual ao completo, ou o tipo e o número com a data → "nome da obra";
 *   - igual ao curto, ou o tipo e o número sem a data → "nome curto da obra"
 *     (no nome sem data, que não tem o curto, "nome da obra").
 * "Igual" não liga para maiúsculas, acentos e espaços a mais.
 */
export function formaDoNomeEscrito(ref: Referencia | undefined, escrito: string): FormaPeloNome | null {
  const n = nomesDaObra(ref);
  if (!n) return null;
  const c = comparavel(escrito);
  if (!c) return null;
  if (n.popular && c === comparavel(n.popular)) return "nome popular da obra";
  if (c === comparavel(n.completo)) return "nome da obra";
  if (c === comparavel(n.curto)) return "nome curto da obra";
  const d = designacao(escrito);
  // Sem o curto (o nome não tem data), um só: o completo, como o botão aceso.
  if (d && d.chave === chaveDaObra(ref)) return d.comData || !temNomeCurto(n) ? "nome da obra" : "nome curto da obra";
  return null;
}

/**
 * No "@" (escolha 5), a busca também pode ser só um pedaço do nome popular
 * ("@maria da penha" na Lei Maria da Penha): cada palavra digitada é o começo
 * de uma palavra dele, e alguma não está no nome completo.
 */
export function formaDoNomeDigitado(ref: Referencia | undefined, busca: string): FormaPeloNome | null {
  const exata = formaDoNomeEscrito(ref, busca);
  if (exata) return exata;
  const n = nomesDaObra(ref);
  if (!n?.popular) return null;
  const palavras = (s: string) => comparavel(s).split(" ").filter(Boolean);
  const digitadas = palavras(busca);
  const doPopular = palavras(n.popular);
  const doCompleto = palavras(n.completo);
  if (!digitadas.length || !digitadas.every((p) => doPopular.some((q) => q.startsWith(p)))) return null;
  return digitadas.some((p) => !doCompleto.some((q) => q.startsWith(p))) ? "nome popular da obra" : null;
}
