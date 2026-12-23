// O que a tela Trabalhos lembra neste computador (R3e; pendência 10 do grupo "Etapa 6"): a escolha entre prévias e
// lista, a ordem, e quando cada trabalho foi aberto pela última vez. São dados do programa, como o tema: ficam no
// armazenamento do navegador do programa, e não dentro do .apud (abrir um trabalho sem mexer nele não muda o arquivo).

import { partesDaCopia } from "./nome-da-copia";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { lembrancaDeExportarMovida } from "../../exportar/lembrancas";

export const CHAVE_DA_VISTA = "apud:trabalhos-vista";
export const CHAVE_DA_ORDEM = "apud:trabalhos-ordem";
export const CHAVE_DOS_ABERTOS = "apud:trabalhos-abertos";

export type Vista = "previas" | "lista";
/** Última edição (o padrão), aberto por último e nome (A a Z). */
export type Ordem = "edicao" | "aberto" | "nome";

export const ORDENS: { valor: Ordem; rotulo: string }[] = [
  { valor: "edicao", rotulo: "Última edição" },
  { valor: "aberto", rotulo: "Aberto por último" },
  { valor: "nome", rotulo: "Nome (A a Z)" },
];

/** Onde as lembranças ficam (o armazenamento do navegador; os testes trocam). */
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

function ler(chave: string, armazem: Armazem | null): string | null {
  try {
    return armazem?.getItem(chave) ?? null;
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: string, armazem: Armazem | null) {
  try {
    armazem?.setItem(chave, valor);
  } catch {
    // o computador recusou: a escolha vale até fechar o programa
  }
}

export function lerVista(armazem = armazemPadrao()): Vista {
  return ler(CHAVE_DA_VISTA, armazem) === "lista" ? "lista" : "previas";
}
export function gravarVista(v: Vista, armazem = armazemPadrao()) {
  gravar(CHAVE_DA_VISTA, v, armazem);
}

export function lerOrdem(armazem = armazemPadrao()): Ordem {
  const o = ler(CHAVE_DA_ORDEM, armazem);
  return o === "aberto" || o === "nome" ? o : "edicao";
}
export function gravarOrdem(o: Ordem, armazem = armazemPadrao()) {
  gravar(CHAVE_DA_ORDEM, o, armazem);
}

/** Quando cada trabalho foi aberto pela última vez (em ms), pelo nome do arquivo. */
export function lerAbertos(armazem = armazemPadrao()): Record<string, number> {
  try {
    const o = JSON.parse(ler(CHAVE_DOS_ABERTOS, armazem) ?? "{}");
    if (!o || typeof o !== "object") return {};
    return Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "number" && Number.isFinite(v))) as Record<string, number>;
  } catch {
    return {};
  }
}

function gravarAbertos(abertos: Record<string, number>, armazem: Armazem | null) {
  gravar(CHAVE_DOS_ABERTOS, JSON.stringify(abertos), armazem);
}

/** O trabalho foi aberto agora. */
export function lembrarAberto(arquivo: string, quando = Date.now(), armazem = armazemPadrao()) {
  gravarAbertos({ ...lerAbertos(armazem), [arquivo]: quando }, armazem);
}

/** O trabalho mudou de nome ou de pasta no Apud: a lembrança vai junto. */
export function lembrancaMovida(de: string, para: string, armazem = armazemPadrao()) {
  // O que o Exportar lembra do trabalho (a pasta e o último arquivo de cada formato; R6g) vai junto.
  lembrancaDeExportarMovida(de, para, armazem);
  const abertos = lerAbertos(armazem);
  if (de === para || (abertos[de] === undefined && abertos[para] === undefined)) return;
  // O que se lembrava do nome novo era de um trabalho que não está mais lá (R14d): não passa para este.
  const { [de]: quando, [para]: _deOutro, ...resto } = abertos;
  gravarAbertos(quando === undefined ? resto : { ...resto, [para]: quando }, armazem);
}

/** A data da última edição: a de dentro do trabalho (abrir sem mexer não a muda), ou a do arquivo. */
export function ultimaEdicao(l: LinhaDoPainel): number {
  const dentro = l.trabalho?.modificadoEm ? Date.parse(l.trabalho.modificadoEm) : NaN;
  return Number.isNaN(dentro) ? l.modificado : dentro;
}

/** O nome que a lista mostra: o do trabalho, ou o do arquivo quando ele não abre. */
export function nomeDaLinha(l: LinhaDoPainel): string {
  return l.trabalho?.nome ?? (l.arquivo.split("/").pop() ?? l.arquivo).replace(/\.apud$/, "");
}

/**
 * O nome que o leitor de tela diz do cartão ou da linha de um trabalho (R8a, linhas 20 e 21): começa pelo que está escrito, na ordem da
 * tela (na lista: nome, tipo, modelo e data; no cartão: o nome), e depois diz o que só se vê por sinais ("obras travadas" pelo
 * cadeado, "o modelo mudou", "não abre") e onde ele está.
 */
export function nomeLidoDoTrabalho(c: { nome: string; naLista: boolean; tipo?: string; modelo?: string; data?: string; aberto?: boolean; pasta?: string | null; obrasTravadas?: boolean; modeloMudou?: boolean; naoAbre?: boolean }): string {
  const escrito = c.naLista ? [c.nome, c.tipo, c.modelo, c.data] : [c.nome];
  const depois = [!c.naLista && c.data ? `${c.aberto ? "aberto" : "editado"} ${c.data}` : "", c.pasta ? `pasta ${c.pasta}` : "", c.obrasTravadas ? "obras travadas" : "", c.modeloMudou ? "o modelo mudou" : "", c.naoAbre ? "não abre" : ""];
  return [...escrito, ...depois].filter(Boolean).join(", ");
}

const comparadorDeNome = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

/** Na ordem por nome, o "(cópia)" do começo não conta: a cópia fica logo depois do original (R14c). */
function porNome<T extends LinhaDoPainel>(a: T, b: T): number {
  const [x, y] = [partesDaCopia(nomeDaLinha(a)), partesDaCopia(nomeDaLinha(b))];
  return comparadorDeNome.compare(x.base, y.base) || x.numero - y.numero;
}

/** Os trabalhos na ordem escolhida. "Aberto por último": os nunca abertos vão para o fim, pela última edição. */
export function ordenar<T extends LinhaDoPainel>(linhas: T[], ordem: Ordem, abertos: Record<string, number> = {}): T[] {
  const porEdicao = (a: T, b: T) => ultimaEdicao(b) - ultimaEdicao(a) || comparadorDeNome.compare(nomeDaLinha(a), nomeDaLinha(b));
  const lista = [...linhas];
  if (ordem === "nome") return lista.sort((a, b) => porNome(a, b) || porEdicao(a, b));
  if (ordem === "aberto") return lista.sort((a, b) => (abertos[b.arquivo] ?? -1) - (abertos[a.arquivo] ?? -1) || porEdicao(a, b));
  return lista.sort(porEdicao);
}

/** A data que acompanha a ordem: a da última abertura em "Aberto por último" (vazia num trabalho nunca aberto), senão a da última edição. */
export function dataDaOrdem(l: LinhaDoPainel, ordem: Ordem, abertos: Record<string, number> = {}): number | undefined {
  return ordem === "aberto" ? abertos[l.arquivo] : ultimaEdicao(l);
}

/** "hoje, 14:05", "ontem, 09:30" ou "12/11/2026". */
export function quando(ms: number | undefined, agora = new Date()): string {
  if (ms === undefined) return "";
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === agora.toDateString()) return `hoje, ${hora}`;
  const ontem = new Date(agora);
  ontem.setDate(agora.getDate() - 1);
  if (d.toDateString() === ontem.toDateString()) return `ontem, ${hora}`;
  return d.toLocaleDateString("pt-BR");
}
