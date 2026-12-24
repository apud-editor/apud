// O que abre, entra; o que fecha, sai (R18b). Quem fecha some da página na hora, como sempre: o clique, o foco e o teclado
// não esperam por nada. No lugar fica uma CÓPIA parada, que some sozinha e sai da página.
//
// A cópia é só desenho: não recebe o mouse nem o teclado (`inert`), não é lida pelo leitor de tela (`aria-hidden`) e não
// leva nenhum `id` nem `role`, para ninguém a confundir com a peça de verdade. Ela leva `data-saindo`: quem procura uma
// peça aberta pela classe põe `FORA_DA_COPIA` no fim do seletor.
//
// Com "Reduzir o movimento", no meio de uma troca de tela (que já tem o movimento dela, transicao.ts) e onde o navegador
// não anima (os testes), nada disto acontece: a tela só troca.

import { semMovimento } from "./movimento";

/** Igual ao --curva do tema (um teste confere). */
export const CURVA = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** Para o fim de um seletor: só as peças de verdade, e não as cópias que estão sumindo. */
export const FORA_DA_COPIA = ":not([data-saindo], [data-saindo] *)";

/** Dá para animar agora? */
export function podeAnimar(): boolean {
  return typeof Element.prototype.animate === "function" && !semMovimento() && !document.documentElement.hasAttribute("data-transicao");
}

/** De cada propriedade, onde ela começa e onde acaba. */
export type Quadros = Record<string, (string | number)[]>;

/** Um movimento da peça de verdade. O estilo dela não muda: acabou (ou foi interrompido), ela está onde o CSS a põe. */
export function animar(el: Element | null | undefined, quadros: Quadros, ms: number, curva: string = CURVA, mais: KeyframeAnimationOptions = {}): Animation | null {
  return el && podeAnimar() ? el.animate(quadros as PropertyIndexedKeyframes, { duration: ms, easing: curva, ...mais }) : null;
}

/** A cópia de um elemento, com o que o `cloneNode` não leva: o que está escrito nos campos e o que está desenhado. */
export function copiar(el: HTMLElement): HTMLElement {
  const copia = el.cloneNode(true) as HTMLElement;
  const deLa = [el, ...el.querySelectorAll<HTMLElement>("*")];
  const daqui = [copia, ...copia.querySelectorAll<HTMLElement>("*")];
  deLa.forEach((de, i) => {
    const para = daqui[i];
    for (const nome of ["id", "role", "name", "aria-modal", "data-area", "autofocus"]) para.removeAttribute(nome);
    if (de instanceof HTMLInputElement) {
      (para as HTMLInputElement).value = de.type === "file" ? "" : de.value;
      (para as HTMLInputElement).checked = de.checked;
    } else if (de instanceof HTMLTextAreaElement || de instanceof HTMLSelectElement) (para as HTMLTextAreaElement).value = de.value;
    else if (de instanceof HTMLCanvasElement && de.width && de.height) (para as HTMLCanvasElement).getContext("2d")?.drawImage(de, 0, 0);
  });
  copia.setAttribute("data-saindo", "");
  copia.setAttribute("aria-hidden", "true");
  copia.inert = true;
  return copia;
}

/** Onde cada parte estava rolada (a cópia nasce no começo). Ler antes de a cópia entrar na página; pôr depois. */
function rolagens(el: HTMLElement): (copia: HTMLElement) => void {
  const roladas: [number, number, number][] = [];
  [el, ...el.querySelectorAll<HTMLElement>("*")].forEach((e, i) => {
    if (e.scrollTop || e.scrollLeft) roladas.push([i, e.scrollTop, e.scrollLeft]);
  });
  return (copia) => {
    if (!roladas.length) return;
    const partes = [copia, ...copia.querySelectorAll<HTMLElement>("*")];
    for (const [i, alto, lado] of roladas) partes[i].scrollTo({ top: alto, left: lado, behavior: "instant" });
  };
}

/**
 * Deixa no lugar de `el`, que está para sair da página, uma cópia que some em `ms`. Chame com ele ainda na página.
 * `em`: onde a cópia entra (sem isto, no fim do corpo da página). `animarACopia` diz como ela some.
 */
export function deixarSair(el: HTMLElement, ms: number, animarACopia: (copia: HTMLElement) => void, em: Element = document.body): HTMLElement | null {
  if (!podeAnimar() || !el.isConnected) return null;
  const copia = copiar(el);
  const rolar = rolagens(el);
  em.appendChild(copia);
  rolar(copia);
  animarACopia(copia);
  // Um relógio, e não o fim da animação: a cópia sai da página mesmo que a janela esteja escondida e nada se anime.
  window.setTimeout(() => copia.remove(), ms);
  return copia;
}
