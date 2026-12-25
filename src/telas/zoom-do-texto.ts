// O zoom do texto (R20b): o tamanho do texto na tela, como no Word e no Google Docs. Aqui, só a conta e o que fica
// guardado, sem tela.
//
// - É da pessoa, e não do trabalho: mora neste computador, como o tema, e vale para todos os trabalhos. Não entra no .apud,
//   não marca o trabalho como mudado e não entra no Ctrl+Z. O PDF, o Word e a Prévia não o conhecem.
// - Os botões, o menu e o teclado andam pelos degraus; a pinça e o Ctrl com a roda vão a qualquer porcentagem inteira, de 80
//   a 150, e param em 100 quando chegam perto.
// - Há dois números: o que o texto tem (`atual`, o que se mede e se guarda) e o que se mostra no meio de uma pinça
//   (`mostrado`), que o texto só alcança quando os dedos param (moldura/pinca-do-texto.ts).

import { useSyncExternalStore } from "react";

export const DEGRAUS_DO_ZOOM: readonly number[] = [80, 90, 100, 110, 125, 150];
export const ZOOM_NORMAL = 100;
export const MENOR_ZOOM = DEGRAUS_DO_ZOOM[0];
export const MAIOR_ZOOM = DEGRAUS_DO_ZOOM[DEGRAUS_DO_ZOOM.length - 1];
/** A pinça a esta distância de 100% (em pontos) para em 100%. */
export const PERTO_DO_NORMAL = 3;

export const CHAVE_DO_ZOOM = "apud:zoom-do-texto";

interface Armazem {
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

/** Uma porcentagem inteira, dentro dos limites. */
export const dentroDosLimites = (zoom: number): number => Math.max(MENOR_ZOOM, Math.min(MAIOR_ZOOM, Math.round(zoom)));

/** O degrau vizinho na direção pedida, também a partir de um valor do meio (113 vai a 125 ou a 110); no limite, fica nele. */
export const proximoDegrau = (zoom: number, passo: 1 | -1): number =>
  passo === 1 ? (DEGRAUS_DO_ZOOM.find((d) => d > zoom) ?? MAIOR_ZOOM) : ([...DEGRAUS_DO_ZOOM].reverse().find((d) => d < zoom) ?? MENOR_ZOOM);

/** O tamanho em que a pinça para: inteiro, dentro dos limites, e 100 quando está perto dele. */
export function tamanhoDaPinca(zoom: number): number {
  const inteiro = dentroDosLimites(zoom);
  return Math.abs(inteiro - ZOOM_NORMAL) <= PERTO_DO_NORMAL ? ZOOM_NORMAL : inteiro;
}

export function lerZoomGuardado(armazem: Armazem | null = armazemPadrao()): number {
  try {
    const guardado = Number(armazem?.getItem(CHAVE_DO_ZOOM) ?? NaN);
    return Number.isFinite(guardado) && guardado > 0 ? dentroDosLimites(guardado) : ZOOM_NORMAL;
  } catch {
    return ZOOM_NORMAL;
  }
}

export function gravarZoom(zoom: number, armazem: Armazem | null = armazemPadrao()): void {
  try {
    armazem?.setItem(CHAVE_DO_ZOOM, String(zoom));
  } catch {
    // O computador recusou: o tamanho vale até fechar o programa.
  }
}

let atual: number | null = null;
let mostrado: number | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

/** O tamanho que o texto tem, em porcentagem. */
export const lerZoom = (): number => (atual ??= lerZoomGuardado());

/** O número do rodapé: o do texto ou, no meio de uma pinça, o dela. */
export const lerZoomMostrado = (): number => mostrado ?? lerZoom();

/** Muda o tamanho do texto, guarda e avisa a tela. */
export function definirZoom(zoom: number): void {
  const novo = dentroDosLimites(zoom);
  if (novo === lerZoom() && mostrado === null) return;
  const mudou = novo !== atual;
  atual = novo;
  mostrado = null;
  if (mudou) gravarZoom(novo);
  avisar();
}

/** No meio de uma pinça: o rodapé acompanha, e o texto espera. `null` desiste. */
export function mostrarZoom(zoom: number | null): void {
  const novo = zoom === null ? null : dentroDosLimites(zoom);
  if (novo === mostrado) return;
  mostrado = novo;
  avisar();
}

/** O rodapé mostra o tamanho de uma pinça em curso, e não o do texto. */
export const mostrandoAPinca = (): boolean => mostrado !== null;

export const aumentarOTexto = () => definirZoom(proximoDegrau(lerZoomMostrado(), 1));
export const diminuirOTexto = () => definirZoom(proximoDegrau(lerZoomMostrado(), -1));
export const tamanhoNormalDoTexto = () => definirZoom(ZOOM_NORMAL);

export const ouvirZoom = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};

export const useZoomMostrado = (): number => useSyncExternalStore(ouvirZoom, lerZoomMostrado, lerZoomMostrado);

const limiteDoZoom = () => (lerZoom() <= MENOR_ZOOM ? -1 : lerZoom() >= MAIOR_ZOOM ? 1 : 0);
/** O tamanho está no limite de baixo (-1), no de cima (1) ou entre eles (0): o que o menu Exibir precisa saber, sem se refazer a cada
 *  mudança. */
export const useLimiteDoZoom = (): -1 | 0 | 1 => useSyncExternalStore(ouvirZoom, limiteDoZoom, limiteDoZoom);

/** Só para os testes: volta ao zero, relendo o que está guardado. */
export function zerarZoom(): void {
  atual = null;
  mostrado = null;
  avisar();
}
