// Ajuda dos testes dos movimentos (R18b): o jsdom não anima, e sem isto nenhum movimento acontece. Aqui cada `animate` só se anota.
import { vi } from "vitest";

export interface AnimacaoAnotada {
  el: HTMLElement;
  quadros: Record<string, (string | number)[]>;
  duracao: number;
  parada: boolean;
}

/** Liga o `animate` de mentira. `desligar` devolve o navegador como estava. */
export function animarNoTeste() {
  const animacoes: AnimacaoAnotada[] = [];
  Element.prototype.animate = vi.fn(function (this: HTMLElement, quadros: unknown, opcoes: KeyframeAnimationOptions) {
    const a: AnimacaoAnotada = { el: this, quadros: quadros as AnimacaoAnotada["quadros"], duracao: Number(opcoes.duration), parada: false };
    animacoes.push(a);
    return { cancel: () => (a.parada = true), onfinish: null } as unknown as Animation;
  }) as never;
  return {
    animacoes,
    /** As de um elemento que animam esta propriedade. */
    de: (seletor: string, propriedade: string) => animacoes.filter((a) => a.el.matches(seletor) && propriedade in a.quadros),
    desligar: () => {
      delete (Element.prototype as { animate?: unknown }).animate;
    },
  };
}
