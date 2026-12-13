// Uma janelinha por vez (R0d-4, item 26 do roteiro): ao abrir, cada janelinha avisa as outras, e as que estavam abertas
// se fecham como se a pessoa tivesse clicado fora delas (a da citação, por exemplo, grava o que já estava certo).
// Serve também às que abrem pelo teclado (o Alt+F), que não passam por um clique fora.

import { useEffect, useId, useRef } from "react";

const EVENTO = "apud:janelinha-aberta";

/**
 * Chame ao montar uma janelinha: as outras, abertas, recebem o aviso e se fecham. `aoFechar` fecha esta quando outra abrir.
 * Uma peça que fica sempre montada (a dos ajustes do bloco) passa `aberta`: só vale enquanto a janelinha está aberta.
 */
export function useUmaJanelinhaPorVez(aoFechar: () => void, aberta = true): void {
  const meu = useId();
  const ultimo = useRef(aoFechar);
  ultimo.current = aoFechar;
  useEffect(() => {
    if (!aberta) return;
    const ouvir = (ev: Event) => {
      if ((ev as CustomEvent<string>).detail !== meu) ultimo.current();
    };
    window.addEventListener(EVENTO, ouvir);
    window.dispatchEvent(new CustomEvent(EVENTO, { detail: meu }));
    return () => window.removeEventListener(EVENTO, ouvir);
  }, [meu, aberta]);
}

/**
 * Uma peça que não é janelinha (o painel das opções e a gaveta, abertos pelo teclado: R2d-1, M-39) abre: as janelinhas
 * abertas se fecham, como no clique fora. Assim o Esc, que agora fecha o painel por dentro, não fecha duas peças de uma vez.
 */
export function fecharAsJanelinhas(): void {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: "peca-de-fora" }));
}
