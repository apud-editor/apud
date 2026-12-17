// Uma parada do Tab por área (R6a; reforma-decisoes-ux.md, seção 3.1, "O teclado"): os menus, a barra de ferramentas, a
// Estrutura e a tira de ícones são uma parada cada, e dentro deles andam as setas. O Tab entra no último controle usado.

import { useLayoutEffect, useRef, type KeyboardEvent, type RefObject } from "react";

const CONTROLES = "button, input, [role='menuitem'], [role='treeitem'], a[href]";
/** Quem fica de fora das setas: o que já estava fora do Tab (a setinha do campo com lista) e o que está desligado. */
const MARCA = "data-parada";

/** Os controles da área, na ordem da tela, que entram nas setas. */
export function controlesDaArea(raiz: HTMLElement): HTMLElement[] {
  return Array.from(raiz.querySelectorAll<HTMLElement>(CONTROLES)).filter((el) => {
    if ((el as HTMLButtonElement).disabled || el.closest("[inert]")) return false;
    // Quem a peça tirou do Tab de propósito (tabindex=-1 escrito por ela, sem a nossa marca) continua fora.
    return el.hasAttribute(MARCA) || el.tabIndex >= 0;
  });
}

/** A seta anda: o próximo (ou o anterior) controle da área, dando a volta. */
export function proximaParada(total: number, atual: number, passo: 1 | -1): number {
  if (total === 0) return -1;
  if (atual < 0) return passo === 1 ? 0 : total - 1;
  return (atual + passo + total) % total;
}

/**
 * Deixa uma parada só do Tab na área: o controle de agora fica com tabindex 0, os outros com -1. Devolve o onKeyDown da
 * área (as setas, Home e End). `vertical` usa ↑ ↓ (a Estrutura, a tira); senão ← →.
 */
export function useParadaUnica(raiz: RefObject<HTMLElement | null>, vertical = false, inicial = 0) {
  /** O controle que está no Tab. `inicial`: o de antes de a pessoa usar a área (na Estrutura, o primeiro título, e não o ✕). */
  const atual = useRef(inicial);

  // A cada desenho (os controles mudam: um botão desliga, a barra encolhe), arruma os tabindex.
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el) return;
    const lista = controlesDaArea(el);
    if (atual.current >= lista.length) atual.current = Math.max(0, Math.min(inicial, lista.length - 1));
    lista.forEach((c, i) => {
      c.setAttribute(MARCA, "");
      c.tabIndex = i === atual.current ? 0 : -1;
    });
  });

  const aoApertar = (ev: KeyboardEvent<HTMLElement>) => {
    const el = raiz.current;
    if (!el) return;
    const frente = vertical ? "ArrowDown" : "ArrowRight";
    const tras = vertical ? "ArrowUp" : "ArrowLeft";
    if (![frente, tras, "Home", "End"].includes(ev.key)) return;
    const lista = controlesDaArea(el);
    const aqui = lista.indexOf(ev.target as HTMLElement);
    // Num campo, as setas para os lados andam no texto dele; só saem dele as de cima e de baixo... que são do campo.
    if (aqui < 0 || (ev.target as HTMLElement).tagName === "INPUT" && !(ev.target as HTMLInputElement).readOnly) return;
    ev.preventDefault();
    const ir = ev.key === "Home" ? 0 : ev.key === "End" ? lista.length - 1 : proximaParada(lista.length, aqui, ev.key === frente ? 1 : -1);
    lista.forEach((c, i) => (c.tabIndex = i === ir ? 0 : -1));
    atual.current = ir;
    lista[ir]?.focus();
  };

  // Lembra o controle que recebeu o foco (pelo mouse também), para o Tab voltar a ele.
  const aoFocar = (ev: { target: EventTarget }) => {
    const el = raiz.current;
    if (!el) return;
    const lista = controlesDaArea(el);
    const i = lista.indexOf(ev.target as HTMLElement);
    if (i < 0) return;
    atual.current = i;
    lista.forEach((c, k) => (c.tabIndex = k === i ? 0 : -1));
  };

  return { onKeyDown: aoApertar, onFocus: aoFocar };
}
