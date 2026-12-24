// O que a janela "Novo trabalho" lembra neste computador (R3e; R6g): o último tipo usado, o modelo e o idioma do último
// trabalho, e os nomes de autor já usados, para sugerir (R18a; antes, o campo já vinha com os autores do último). São dados
// do programa, como o tema: ficam no armazenamento do navegador do programa, e não dentro do .apud (um autor é de quem usa
// este computador; o formato dos trabalhos não muda).

import type { TipoDeTrabalho } from "../../documento/modelo";
import { TIPOS_DE_TRABALHO_DESCRITOS } from "../../documento/tipos-de-trabalho";

export const CHAVE_DO_NOVO_TRABALHO = "apud:novo-trabalho";

/** O que o último trabalho criado deixou. Tudo é opcional: a primeira vez, nada foi lembrado. */
export interface LembrancaDoNovoTrabalho {
  tipo?: TipoDeTrabalho;
  /** O código do modelo (a identificação dele), e não o nome: o nome pode mudar. */
  modelo?: string;
  idioma?: string;
}

export interface Armazem {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
}

function armazemPadrao(): Armazem | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function lerTudo(armazem: Armazem | null): Record<string, unknown> {
  try {
    const o: unknown = JSON.parse(armazem?.getItem(CHAVE_DO_NOVO_TRABALHO) ?? "{}");
    return o && typeof o === "object" ? (o as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function gravarTudo(l: LembrancaDoNovoTrabalho & { nomes: string[] }, armazem: Armazem | null): void {
  try {
    armazem?.setItem(CHAVE_DO_NOVO_TRABALHO, JSON.stringify(l));
  } catch {
    // o computador recusou: a escolha vale até fechar o programa
  }
}

/** O que foi lembrado; o que não existe mais (um tipo que saiu da lista) ou está torto é ignorado. */
export function lerLembrancaDoNovoTrabalho(armazem: Armazem | null = armazemPadrao()): LembrancaDoNovoTrabalho {
  const o = lerTudo(armazem);
  const saida: LembrancaDoNovoTrabalho = {};
  const tipo = TIPOS_DE_TRABALHO_DESCRITOS.find((t) => t.tipo === o.tipo)?.tipo;
  if (tipo) saida.tipo = tipo;
  if (typeof o.modelo === "string" && o.modelo) saida.modelo = o.modelo;
  if (typeof o.idioma === "string" && o.idioma) saida.idioma = o.idioma;
  return saida;
}

/** Grava o tipo, o modelo e o idioma; os nomes conhecidos ficam como estão. */
export function gravarLembrancaDoNovoTrabalho(l: LembrancaDoNovoTrabalho, armazem: Armazem | null = armazemPadrao()): void {
  gravarTudo({ ...l, nomes: lerNomesDeAutor(armazem) }, armazem);
}

// ---------------------------------------------------------------------------
// Os nomes de autor (R18a)

/** Quantos nomes ficam guardados: os usados há mais tempo saem. */
const NOMES_GUARDADOS = 200;

const semSobras = (nome: string) => nome.trim().replace(/\s+/g, " ");
/** O nome sem acentos nem maiúsculas: "José" e "jose" são o mesmo. */
const chaveDoNome = (nome: string) => semSobras(nome).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export const mesmoNome = (a: string, b: string) => chaveDoNome(a) === chaveDoNome(b);

/** Os nomes já usados neste computador, os usados por último primeiro. Antes da R18a, os autores do último trabalho. */
export function lerNomesDeAutor(armazem: Armazem | null = armazemPadrao()): string[] {
  const o = lerTudo(armazem);
  const guardados = Array.isArray(o.nomes) ? o.nomes : Array.isArray(o.autores) ? o.autores : [];
  return guardados.filter((n): n is string => typeof n === "string" && n.trim() !== "");
}

/** Os nomes que acabaram de ser usados vão para o começo, na ordem deles; o vazio não conta, e o repetido fica como foi escrito por último. */
export function aprenderNomesDeAutor(nomes: readonly string[], armazem: Armazem | null = armazemPadrao()): void {
  const novos = nomes.map(semSobras).filter((n, i, todos) => n && todos.findIndex((x) => mesmoNome(x, n)) === i);
  if (!novos.length) return;
  const outros = lerNomesDeAutor(armazem).filter((n) => !novos.some((x) => mesmoNome(x, n)));
  gravarTudo({ ...lerLembrancaDoNovoTrabalho(armazem), nomes: [...novos, ...outros].slice(0, NOMES_GUARDADOS) }, armazem);
}

/** O × da sugestão: o nome não é mais sugerido (até ser usado de novo). */
export function esquecerNomeDeAutor(nome: string, armazem: Armazem | null = armazemPadrao()): void {
  gravarTudo({ ...lerLembrancaDoNovoTrabalho(armazem), nomes: lerNomesDeAutor(armazem).filter((n) => !mesmoNome(n, nome)) }, armazem);
}

/**
 * Os nomes que combinam com o que se escreveu: cada palavra escrita começa uma palavra do nome ("sil" acha "Maria Silva"),
 * sem contar acentos nem maiúsculas. Com o campo vazio, todos. O que já está no campo e os de `outros` (os outros campos de
 * autor da janela) não aparecem.
 */
export function nomesQueCombinam(nomes: readonly string[], escrito: string, outros: readonly string[] = []): string[] {
  const palavras = (t: string) => chaveDoNome(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const pedidas = palavras(escrito);
  return nomes.filter((n) => {
    if (mesmoNome(n, escrito) || outros.some((o) => mesmoNome(o, n))) return false;
    const doNome = palavras(n);
    return pedidas.every((p) => doNome.some((d) => d.startsWith(p)));
  });
}
