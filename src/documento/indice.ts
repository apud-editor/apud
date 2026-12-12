// O índice remissivo (3n-2b, NBR 6034:2004): as entradas que o bloco do índice
// monta a partir dos termos marcados no texto. O conversor para o Typst põe uma
// etiqueta em cada ocorrência (`<apud-termo-K>`) e o índice lê as páginas delas.
//
// A ordem é a alfabética da NBR 6033, palavra por palavra: "Monte Alegre" vem
// antes de "Montes", e "Monte, Ana" antes de "Montealto". O `localeCompare` do
// glossário já põe o espaço antes das letras, mas a vírgula do nome invertido
// sairia depois do espaço ("Monte Zebu" antes de "Monte, Ana"). Por isso o
// termo é cortado em palavras e as palavras são comparadas uma a uma.

import { ehCitacao, ehNota, ehReferenciaCruzada, type Bloco, type Indice, type ItemDeLista, type ListaDoIndice, type TermoDoIndice, type Trecho, type TrechoDeTexto } from "./modelo";

/** O termo como ele entra no índice: sem espaços nas pontas e com um espaço só entre as palavras. */
export const limparTermo = (t: string): string => t.replace(/\s+/g, " ").trim();

const palavras = (t: string) => t.split(/[\s\p{P}]+/u).filter(Boolean);
const comparar = (a: string, b: string) => a.localeCompare(b, "pt-BR", { sensitivity: "base", numeric: true });

/** A ordem do índice (NBR 6033, palavra por palavra). O desempate é o texto inteiro. */
export function ordemDoIndice(a: string, b: string): number {
  const pa = palavras(a);
  const pb = palavras(b);
  for (let i = 0; i < Math.min(pa.length, pb.length); i++) {
    const c = comparar(pa[i], pb[i]);
    if (c) return c;
  }
  return pa.length - pb.length || comparar(a, b) || (a < b ? -1 : a > b ? 1 : 0);
}

/** Uma ocorrência de um termo: a forma da entrada, o subcabeçalho e se é um nome. */
export interface Ocorrencia {
  forma: string;
  sub?: string;
  nome: boolean;
}

const mesmaMarca = (a: TermoDoIndice | undefined, b: TermoDoIndice | undefined) =>
  !!a && !!b && (a.forma ?? "") === (b.forma ?? "") && (a.sub ?? "") === (b.sub ?? "") && (a.tipo ?? "") === (b.tipo ?? "");

const ehTexto = (t: Trecho): t is TrechoDeTexto => !ehCitacao(t) && !ehNota(t) && !ehReferenciaCruzada(t);

/**
 * As ocorrências dos termos num texto, pela posição do último pedaço de cada
 * uma: pedaços vizinhos com a mesma marca (um termo com uma parte em negrito,
 * por exemplo) são uma ocorrência só, e o texto deles junto é a forma quando a
 * marca não diz outra. Sem texto, a marca não conta.
 */
export function ocorrenciasNoTexto(trechos: Trecho[]): Map<number, Ocorrencia> {
  const saida = new Map<number, Ocorrencia>();
  let texto = "";
  for (let i = 0; i < trechos.length; i++) {
    const t = trechos[i];
    if (!ehTexto(t) || !t.indice) continue;
    texto += t.texto;
    const seguinte = trechos[i + 1];
    if (seguinte && ehTexto(seguinte) && mesmaMarca(t.indice, seguinte.indice)) continue;
    const forma = limparTermo(t.indice.forma ?? texto);
    const sub = limparTermo(t.indice.sub ?? "");
    texto = "";
    if (!forma) continue;
    saida.set(i, { forma, ...(sub ? { sub } : {}), nome: t.indice.tipo === "nome" });
  }
  return saida;
}

/**
 * Os textos onde um termo do índice conta: os parágrafos, os títulos (também o
 * do apêndice e o do anexo, desde a R0c-11), as listas, a citação longa, as
 * células das tabelas e as definições do glossário (com as notas de rodapé de
 * dentro deles). Nos títulos, a marca fica depois do título, e o sumário não a
 * repete. A identificação das ilustrações e o termo do glossário ficam de fora:
 * eles saem também nas listas, e a página seria a errada. A epígrafe também: ela
 * é só texto, como a da Abertura, e a marca não vale nela. O conversor para o
 * Typst põe a etiqueta nestes mesmos textos.
 */
export function textosDoIndice(blocos: Bloco[]): Trecho[][] {
  const saida: Trecho[][] = [];
  const dosItens = (itens: ItemDeLista[]) =>
    itens.forEach((i) => {
      saida.push(i.trechos, ...(i.maisParagrafos ?? []));
      if (i.subitens) dosItens(i.subitens);
    });
  for (const b of blocos) {
    if (b.tipo === "paragrafo" || b.tipo === "titulo" || b.tipo === "apendice" || b.tipo === "anexo") saida.push(b.trechos);
    else if (b.tipo === "citacaoLonga") saida.push(...b.paragrafos);
    else if (b.tipo === "lista") dosItens(b.itens);
    else if (b.tipo === "tabela") b.linhas.forEach((linha) => saida.push(...linha));
    else if (b.tipo === "glossario") b.termos.forEach((t) => saida.push(t.definicao));
  }
  const comAsNotas: Trecho[][] = [];
  const doTexto = (trechos: Trecho[]) => {
    comAsNotas.push(trechos);
    for (const t of trechos) if (ehNota(t)) doTexto(t.nota.trechos);
  };
  saida.forEach(doTexto);
  return comAsNotas;
}

/** Todas as ocorrências do trabalho, também as das notas de rodapé, na ordem do texto. */
export function ocorrenciasDoTrabalho(blocos: Bloco[]): Ocorrencia[] {
  return textosDoIndice(blocos).flatMap((trechos) => [...ocorrenciasNoTexto(trechos).values()]);
}

/** Um subcabeçalho da entrada, com a etiqueta das ocorrências dele. */
export interface SubDoIndice {
  forma: string;
  etiqueta: string;
}

/** Uma entrada do índice, pronta para sair. */
export interface EntradaDoIndice {
  forma: string;
  nome: boolean;
  /** A etiqueta das ocorrências da própria entrada; ausente quando ela só tem subcabeçalhos ou só o "ver". */
  etiqueta?: string;
  subs: SubDoIndice[];
  /** "ver": os termos que se usam no lugar deste (a entrada não tem páginas). */
  ver: string[];
  /** "ver também": os termos ligados, depois das páginas. */
  verTambem: string[];
}

const chave = (nome: boolean, forma: string) => `${nome ? "n" : "a"}\u0000${forma}`;
const chaveDaOcorrencia = (o: Ocorrencia) => `${chave(o.nome, o.forma)}\u0000${o.sub ?? ""}`;

/**
 * As etiquetas das ocorrências: cada entrada (e cada subcabeçalho) ganha uma,
 * pela ordem do índice. O conversor põe a mesma etiqueta em todas as
 * ocorrências do termo e o índice lê as páginas de todas.
 */
export function etiquetasDoIndice(blocos: Bloco[]): Map<string, string> {
  const porEntrada = new Map<string, { nome: boolean; forma: string; subs: Set<string>; propria: boolean }>();
  for (const o of ocorrenciasDoTrabalho(blocos)) {
    const k = chave(o.nome, o.forma);
    const e = porEntrada.get(k) ?? { nome: o.nome, forma: o.forma, subs: new Set<string>(), propria: false };
    if (o.sub) e.subs.add(o.sub);
    else e.propria = true;
    porEntrada.set(k, e);
  }
  const saida = new Map<string, string>();
  [...porEntrada.values()]
    .sort((a, b) => Number(a.nome) - Number(b.nome) || ordemDoIndice(a.forma, b.forma))
    .forEach((e, k) => {
      if (e.propria) saida.set(`${chave(e.nome, e.forma)}\u0000`, `apud-termo-${k}`);
      [...e.subs].sort(ordemDoIndice).forEach((s, j) => saida.set(`${chave(e.nome, e.forma)}\u0000${s}`, `apud-termo-${k}-${j}`));
    });
  return saida;
}

/** A etiqueta de uma ocorrência (do mapa de etiquetasDoIndice). */
export const etiquetaDaOcorrencia = (etiquetas: Map<string, string>, o: Ocorrencia): string | undefined => etiquetas.get(chaveDaOcorrencia(o));

/**
 * As entradas de um bloco do índice, em ordem: os assuntos e os nomes (os dois
 * no índice geral, assuntos primeiro). A remissiva "ver" cria a entrada do
 * termo que não se usa, na categoria do termo para onde ela leva (assunto,
 * quando ele não está no índice); o "ver também" sai na entrada de `de`.
 */
export function entradasDoIndice(indice: Pick<Indice, "lista" | "remissivas">, etiquetas: Map<string, string>): { assuntos: EntradaDoIndice[]; nomes: EntradaDoIndice[] } {
  const entradas = new Map<string, EntradaDoIndice>();
  const entrada = (nome: boolean, forma: string) => {
    const k = chave(nome, forma);
    let e = entradas.get(k);
    if (!e) entradas.set(k, (e = { forma, nome, subs: [], ver: [], verTambem: [] }));
    return e;
  };
  for (const [k, etiqueta] of etiquetas) {
    const [n, forma, sub] = k.split("\u0000");
    const e = entrada(n === "n", forma);
    if (sub) e.subs.push({ forma: sub, etiqueta });
    else e.etiqueta = etiqueta;
  }
  const ehNome = (forma: string) => !entradas.has(chave(false, forma)) && entradas.has(chave(true, forma));
  for (const r of indice.remissivas ?? []) {
    const de = limparTermo(r.de);
    const para = limparTermo(r.para);
    if (!de || !para || de === para) continue;
    const e = entrada(ehNome(r.tambem ? de : para), de);
    const lista = r.tambem ? e.verTambem : e.ver;
    if (!lista.includes(para)) lista.push(para);
  }
  const ordenadas = (nome: boolean) =>
    [...entradas.values()]
      .filter((e) => e.nome === nome)
      .map((e) => ({ ...e, subs: [...e.subs].sort((a, b) => ordemDoIndice(a.forma, b.forma)), ver: [...e.ver].sort(ordemDoIndice), verTambem: [...e.verTambem].sort(ordemDoIndice) }))
      .sort((a, b) => ordemDoIndice(a.forma, b.forma));
  const quais: Record<ListaDoIndice, [boolean, boolean]> = { todos: [true, true], assuntos: [true, false], nomes: [false, true] };
  const [comAssuntos, comNomes] = quais[indice.lista];
  return { assuntos: comAssuntos ? ordenadas(false) : [], nomes: comNomes ? ordenadas(true) : [] };
}
