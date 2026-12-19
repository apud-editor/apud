import { useLayoutEffect, type RefObject } from "react";
import { posicionar, type Retangulo } from "./posicao";

/** O âncora: um elemento (o botão, o campo) ou um ponto (o cursor, num clique com o botão direito). */
export type Ancora = RefObject<Element | null> | Retangulo;

const ehRetangulo = (a: Ancora): a is Retangulo => "left" in a && "bottom" in a;

type Opcoes = {
  aberta: boolean;
  ancora: Ancora;
  caixa: RefObject<HTMLElement | null>;
  /** A folga entre o âncora e a peça: `--esp-4` no menu (4 px), `--esp-8` na janelinha (8 px). */
  folga: number;
  /** A distância mínima da borda da janela. */
  margem?: number;
  /** A largura da peça, em px. Sem isto a peça tem a largura do conteúdo. */
  largura?: number;
  /** A peça tem a largura do âncora (a lista de um campo). */
  igualarAoAncora?: boolean;
  /** Um seletor do que fica na beira de baixo da tela (a barra de estado): a peça não passa dele (R7u-2). */
  acimaDe?: string;
  /** Só para a galeria: a peça fica onde o CSS a põe (dentro do palco), sem calcular a posição. */
  parada?: boolean;
};

/**
 * Põe a peça embaixo do âncora, sem sair da janela (a conta está em posicao.ts), e a recoloca quando a janela muda de
 * tamanho ou algo rola. A peça tem `position: fixed` no CSS; aqui só entram `left`, `top` e `max-height`, que dependem
 * do lugar onde ela abriu e por isso não podem estar no CSS.
 */
export function useFlutuar({ aberta, ancora, caixa, folga, margem = 8, largura, igualarAoAncora, acimaDe, parada }: Opcoes) {
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!aberta || !el || parada) return;
    const colocar = () => {
      const ref = ehRetangulo(ancora) ? ancora : ancora.current?.getBoundingClientRect();
      if (!ref) return;
      el.style.setProperty("max-height", "");
      const larguraPedida = igualarAoAncora ? ref.right - ref.left : largura;
      if (larguraPedida) el.style.setProperty("width", `${Math.min(larguraPedida, window.innerWidth - 2 * margem)}px`);
      const r = el.getBoundingClientRect();
      // A beira de baixo da janela é a de cima da barra de estado, quando há uma (R7u-2).
      const barra = acimaDe ? document.querySelector(acimaDe)?.getBoundingClientRect() : null;
      const fundo = barra && barra.top > window.innerHeight / 2 ? Math.min(window.innerHeight, barra.top) : window.innerHeight;
      const p = posicionar({
        ancora: { left: ref.left, top: ref.top, right: ref.right, bottom: ref.bottom },
        peca: { largura: r.width, altura: r.height },
        janela: { largura: window.innerWidth, altura: fundo },
        folga,
        margem,
      });
      el.style.setProperty("left", `${p.left}px`);
      el.style.setProperty("top", `${p.top}px`);
      el.style.setProperty("max-height", `${p.alturaMaxima}px`);
      el.dataset.lado = p.paraCima ? "cima" : "baixo";
      el.dataset.alinhamento = p.alinhadaADireita ? "direita" : "esquerda";
    };
    colocar();
    window.addEventListener("resize", colocar);
    window.addEventListener("scroll", colocar, true);
    return () => {
      window.removeEventListener("resize", colocar);
      window.removeEventListener("scroll", colocar, true);
    };
  }, [aberta, ancora, caixa, folga, margem, largura, igualarAoAncora, acimaDe, parada]);
}
