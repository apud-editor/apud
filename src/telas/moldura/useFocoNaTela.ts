// O mouse e o teclado no modo foco (R6d): "nada na tela ao digitar; ao mexer o mouse, 'Sair do foco', as palavras e o 'Salvo'
// aparecem". A tela leva o atributo `data-foco-mouse` ("1": o mouse mexeu; "0": a pessoa está digitando), e o CSS
// (modo-foco.css) faz o resto. Um atributo, e não um estado do React: o mouse mexe a toda hora e a tela não se refaz.

import { useEffect, type RefObject } from "react";

/** As teclas que sozinhas não são "digitar": só preparam outra (Shift, Ctrl, Alt…). */
const TECLAS_QUIETAS = new Set(["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "NumLock", "ScrollLock", "OS"]);

/** Quanto o mouse precisa andar (em px) para contar como "mexeu": o navegador também avisa "mexeu" quando o texto rola por baixo dele. */
export const PASSO_DO_MOUSE = 3;

/** O mouse andou de `antes` até `agora` o bastante para contar? */
export function mouseMexeu(antes: { x: number; y: number }, agora: { x: number; y: number }): boolean {
  return Math.hypot(agora.x - antes.x, agora.y - antes.y) >= PASSO_DO_MOUSE;
}

/** Liga o atributo `data-foco-mouse` na tela enquanto `ativo`. Começa em "1": quem entrou pelo mouse vê onde sair. */
export function useFocoNaTela(ativo: boolean, tela: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = tela.current;
    if (!ativo || !el) return;
    el.dataset.focoMouse = "1";
    // O primeiro aviso do navegador só marca onde o mouse está (ele também chega quando o texto rola por baixo do mouse parado).
    let ultimo: { x: number; y: number } | null = null;
    const aoMexer = (ev: MouseEvent) => {
      const agora = { x: ev.clientX, y: ev.clientY };
      if (ultimo && !mouseMexeu(ultimo, agora)) return;
      const primeiro = ultimo === null;
      ultimo = agora;
      if (!primeiro) el.dataset.focoMouse = "1";
    };
    const aoTeclar = (ev: KeyboardEvent) => {
      if (TECLAS_QUIETAS.has(ev.key)) return;
      el.dataset.focoMouse = "0";
    };
    document.addEventListener("mousemove", aoMexer);
    document.addEventListener("keydown", aoTeclar, true);
    return () => {
      document.removeEventListener("mousemove", aoMexer);
      document.removeEventListener("keydown", aoTeclar, true);
      delete el.dataset.focoMouse;
    };
  }, [ativo, tela]);
}
