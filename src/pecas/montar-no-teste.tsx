// Ajuda dos testes das peças: monta uma peça num jsdom, com o mesmo jeito dos outros testes do projeto.

import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export type Montagem = {
  div: HTMLDivElement;
  desenhar: (peca: ReactNode) => Promise<void>;
  /** Uma tecla apertada em cima de um elemento (com o foco nele, como o teclado de verdade). */
  tecla: (alvo: Element, key: string) => Promise<void>;
  clicar: (alvo: Element) => Promise<void>;
  /** Tira a peça e deixa a raiz pronta para outra (duas peças do zero no mesmo teste). */
  desmontar: () => void;
};

/** Chame uma vez no alto do describe: cria e desmonta a raiz a cada teste. */
export function montagem(): Montagem {
  const m = {} as Montagem;
  let raiz: Root;
  beforeEach(() => {
    m.div = document.createElement("div");
    document.body.appendChild(m.div);
    raiz = createRoot(m.div);
  });
  afterEach(() => {
    act(() => raiz.unmount());
    m.div.remove();
  });
  m.desenhar = (peca) => act(async () => raiz.render(peca));
  m.desmontar = () => {
    act(() => raiz.unmount());
    raiz = createRoot(m.div);
  };
  m.tecla = (alvo, key) =>
    act(async () => {
      (alvo as HTMLElement).focus();
      alvo.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
  m.clicar = (alvo) =>
    act(async () => {
      (alvo as HTMLElement).click();
    });
  return m;
}
