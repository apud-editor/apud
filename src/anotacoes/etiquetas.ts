// As etiquetas das obras (R15b): contas puras. "Método" e "método" são a mesma etiqueta.

import { mesmoNome, nomeArrumado } from "../telas/trabalhos/nomes-dos-trabalhos";
import { novoCodigo, type Etiqueta, type Etiquetas } from "./modelo";

/** A etiqueta é um nome curto. */
export const LETRAS_DA_ETIQUETA = 40;

/** O nome como fica guardado, ou nulo se está vazio ou é comprido demais. */
export function nomeDeEtiqueta(nome: string): string | null {
  const limpo = nomeArrumado(nome);
  return limpo && [...limpo].length <= LETRAS_DA_ETIQUETA ? limpo : null;
}

export const etiquetaComONome = (e: Etiquetas, nome: string): Etiqueta | undefined => e.lista.find((x) => mesmoNome(x.nome, nome));

export function etiquetasDaObra(e: Etiquetas, obra: string): Etiqueta[] {
  const dela = new Set(e.obras[obra]);
  return e.lista.filter((x) => dela.has(x.codigo)).sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
}

/** As etiquetas de cada obra, com `f` aplicado às de cada uma; a obra que fica sem nenhuma sai da lista. */
function comObras(e: Etiquetas, obras: Iterable<string>, f: (dela: string[], obra: string) => string[]): Etiquetas {
  const novas = { ...e.obras };
  let mudou = false;
  for (const obra of obras) {
    const antes = novas[obra] ?? [];
    const depois = [...new Set(f(antes, obra))];
    if (depois.length === antes.length && depois.every((c, i) => c === antes[i])) continue;
    mudou = true;
    if (depois.length) novas[obra] = depois;
    else delete novas[obra];
  }
  return mudou ? { ...e, obras: novas } : e;
}

/** Põe a etiqueta nas obras (uma ou cinquenta), criando-a se ela ainda não existe. Um nome que não serve não muda nada. */
export function etiquetar(e: Etiquetas, obras: Iterable<string>, nome: string): Etiquetas {
  const limpo = nomeDeEtiqueta(nome);
  if (!limpo) return e;
  const existente = etiquetaComONome(e, limpo);
  const etiqueta = existente ?? { codigo: novoCodigo("e"), nome: limpo };
  return comObras(existente ? e : { ...e, lista: [...e.lista, etiqueta] }, obras, (dela) => [...dela, etiqueta.codigo]);
}

export const tirarEtiqueta = (e: Etiquetas, obras: Iterable<string>, etiqueta: string): Etiquetas => comObras(e, obras, (dela) => dela.filter((c) => c !== etiqueta));

/** Muda o nome em todas as obras. Com o nome de outra, as duas viram uma. */
export function renomearEtiqueta(e: Etiquetas, etiqueta: string, nome: string): Etiquetas {
  const limpo = nomeDeEtiqueta(nome);
  const atual = e.lista.find((x) => x.codigo === etiqueta);
  if (!limpo || !atual || atual.nome === limpo) return e;
  const outra = e.lista.find((x) => x.codigo !== etiqueta && mesmoNome(x.nome, limpo));
  if (!outra) return { ...e, lista: e.lista.map((x) => (x === atual ? { ...x, nome: limpo } : x)) };
  const juntas = comObras(e, Object.keys(e.obras), (dela) => dela.map((c) => (c === etiqueta ? outra.codigo : c)));
  return { ...juntas, lista: juntas.lista.filter((x) => x !== atual) };
}

/** Apaga a etiqueta e a tira de todas as obras. */
export function apagarEtiqueta(e: Etiquetas, etiqueta: string): Etiquetas {
  if (!e.lista.some((x) => x.codigo === etiqueta)) return e;
  const sem = tirarEtiqueta(e, Object.keys(e.obras), etiqueta);
  return { ...sem, lista: sem.lista.filter((x) => x.codigo !== etiqueta) };
}

/** A obra saiu da Biblioteca: as etiquetas dela saem. `volta` as devolve (as que ainda existem). */
export function semAObra(e: Etiquetas, obra: string): { etiquetas: Etiquetas; volta: (e: Etiquetas) => Etiquetas } {
  const dela = e.obras[obra] ?? [];
  return { etiquetas: comObras(e, [obra], () => []), volta: (x) => comObras(x, [obra], (agora) => [...agora, ...existentes(x, dela)]) };
}

/** Duas obras viraram uma: as etiquetas se somam na que ficou. */
export function comAsObrasJuntadas(e: Etiquetas, sai: string, fica: string): { etiquetas: Etiquetas; volta: (e: Etiquetas) => Etiquetas } {
  const daQueSai = e.obras[sai] ?? [];
  const daQueFica = new Set(e.obras[fica]);
  const vieram = new Set(daQueSai.filter((c) => !daQueFica.has(c)));
  return {
    etiquetas: comObras(e, [fica, sai], (dela, obra) => (obra === sai ? [] : [...dela, ...daQueSai])),
    volta: (x) => comObras(x, [fica, sai], (dela, obra) => (obra === sai ? [...dela, ...existentes(x, daQueSai)] : dela.filter((c) => !vieram.has(c)))),
  };
}

const existentes = (e: Etiquetas, codigos: readonly string[]) => codigos.filter((c) => e.lista.some((x) => x.codigo === c));

// ---- o "Desfazer" (R15g): volta só o que aquela ação mudou, e não o arquivo como estava ------------------------------

/** Põe de volta a etiqueta (com o mesmo código, ou na de mesmo nome que nasceu depois) nas obras que a tinham. */
export function restaurarEtiqueta(e: Etiquetas, etiqueta: Etiqueta, obras: readonly string[]): Etiquetas {
  const atual = e.lista.find((x) => x.codigo === etiqueta.codigo) ?? etiquetaComONome(e, etiqueta.nome);
  const base = atual ? e : { ...e, lista: [...e.lista, etiqueta] };
  return comObras(base, obras, (dela) => [...dela, (atual ?? etiqueta).codigo]);
}

/** Desfaz um "pôr": sai das obras que não a tinham; a que nasceu nessa ação e ficou sem obra some. */
export function desfazerEtiquetar(e: Etiquetas, etiqueta: string, obras: readonly string[], nasceu: boolean): Etiquetas {
  const sem = tirarEtiqueta(e, obras, etiqueta);
  if (!nasceu || Object.values(sem.obras).some((dela) => dela.includes(etiqueta))) return sem;
  return apagarEtiqueta(sem, etiqueta);
}

/** As obras que têm a etiqueta. */
export const obrasComEtiqueta = (e: Etiquetas, etiqueta: string): string[] => Object.keys(e.obras).filter((obra) => e.obras[obra].includes(etiqueta));
