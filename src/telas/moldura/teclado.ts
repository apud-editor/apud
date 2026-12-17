// O teclado da moldura (R6a; reforma-decisoes-ux.md, seção 3.1, "O teclado"; M-39 e M-70):
// - F6 pula de área em área (Shift+F6 volta): o cabeçalho, a barra, a Estrutura, o texto, a coluna da direita, a tira de
//   ícones e o aviso, na ordem da tela, só as que estão à mostra.
// - Esc, em qualquer lugar da moldura (o cabeçalho, a barra, a Estrutura, a tira, a barra de estado), volta ao texto. O
//   que está aberto na frente (um menu, uma lista, uma janela) fica com o Esc dele.

import { haAlgoAbertoNaFrente } from "../exibicao";

/** As áreas, na ordem da tela. Cada uma é achada pelo seletor; a primeira que existir e estiver à mostra vale. */
export const AREAS = [
  { nome: "cabeçalho", seletor: ".md-cabecalho" },
  { nome: "barra", seletor: ".md-barra" },
  { nome: "Estrutura", seletor: '.md-gaveta[data-lado="esquerda"][data-aberta]' },
  { nome: "texto", seletor: ".folha" },
  { nome: "coluna", seletor: '.md-gaveta[data-lado="direita"][data-aberta]' },
  { nome: "tira", seletor: ".md-tira" },
  { nome: "aviso", seletor: ".ap-aviso" },
] as const;

/** Onde a moldura começa: o Esc ali volta ao texto. A coluna da direita e o texto não entram (têm o Esc deles). */
export const MOLDURA = '.md-cabecalho, .md-barra, .md-gaveta[data-lado="esquerda"], .md-tira, .md-estado';

/** A próxima área (ou a anterior), dando a volta, a partir da área de agora (-1: nenhuma). */
export function proximaArea(existentes: readonly boolean[], atual: number, passo: 1 | -1): number {
  const n = existentes.length;
  for (let k = 1; k <= n; k++) {
    const i = (((atual < 0 ? (passo === 1 ? -1 : 0) : atual) + passo * k) % n + n) % n;
    if (existentes[i]) return i;
  }
  return -1;
}

/** Está desenhada na tela (o jsdom, sem `checkVisibility`, conta tudo como à mostra). */
const aMostra = (el: HTMLElement): boolean => (typeof el.checkVisibility === "function" ? el.checkVisibility() : true);

const focavel = "[tabindex='0'], button:not([disabled]):not([tabindex='-1']), input:not([disabled]):not([tabindex='-1']), [contenteditable='true'], a[href]";

/** Põe o foco na área: no controle dela que está no Tab (o último usado) ou, no texto, no editor. */
function focarNaArea(el: HTMLElement, focarOTexto: () => void, ehTexto: boolean) {
  if (ehTexto) return focarOTexto();
  // Numa área de uma parada só (a barra, a Estrutura, a tira), o controle que está no Tab; senão, o primeiro.
  const alvo = el.querySelector<HTMLElement>("[data-parada][tabindex='0']") ?? (el.matches(focavel) ? el : el.querySelector<HTMLElement>(focavel));
  alvo?.focus();
}

/** Liga o F6 e o Esc da moldura. Devolve a função que desliga. */
export function ligarOTecladoDaMoldura(focarOTexto: () => void, doc: Document = document): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if (ev.key === "F6" && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      if (doc.querySelector('[aria-modal="true"]')) return;
      const els = AREAS.map((a) => doc.querySelector<HTMLElement>(a.seletor));
      // Só as que estão à mostra: no modo foco, a coluna e a tira continuam na página, escondidas.
      const existentes = els.map((el) => !!el && aMostra(el));
      const ativo = doc.activeElement;
      const atual = els.findIndex((el) => !!el && !!ativo && el.contains(ativo));
      const ir = proximaArea(existentes, atual, ev.shiftKey ? -1 : 1);
      if (ir < 0) return;
      ev.preventDefault();
      focarNaArea(els[ir]!, focarOTexto, AREAS[ir].nome === "texto");
      return;
    }
    if (ev.key === "Escape" && !ev.defaultPrevented) {
      const ativo = doc.activeElement;
      if (!(ativo instanceof HTMLElement) || !ativo.closest(MOLDURA) || haAlgoAbertoNaFrente(doc)) return;
      ev.preventDefault();
      focarOTexto();
    }
  };
  doc.addEventListener("keydown", aoApertar);
  return () => doc.removeEventListener("keydown", aoApertar);
}
