// As janelinhas presas a um pedaço do texto (a da citação e a da referência da
// lista) acompanham esse pedaço quando a tela rola, e fecham quando ele sai da
// vista, como os comentários do Google Docs e os menus do Notion (escolha do
// Francisco, 02/12/2026: "a janelinha deve ser vinculada à citação").
//
// Também diz onde começa a parte livre da tela (logo abaixo do cabeçalho, da
// barra e das faixas de aviso), para nenhuma janelinha ficar embaixo deles.

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Posicao } from "./posicao";

/** O respiro entre a janelinha e as bordas da parte livre da tela. */
export const MARGEM_DA_TELA = 8;

/** Embaixo e em cima de um retângulo da tela (a citação, a referência). */
export const posicaoDoRetangulo = (r: { left: number; top: number; bottom: number }): Posicao => ({ x: r.left, y: r.bottom + 6, acima: r.top - 6 });

/** Um retângulo ainda aparece entre `topo` e `fundo` (nem que seja um pedaço). */
export const aVista = (r: { top: number; bottom: number }, topo: number, fundo: number) => r.bottom > topo && r.top < fundo;

/**
 * Onde começa a parte livre da tela: o alto da folha que rola (o cabeçalho, a
 * barra de ferramentas e as faixas ficam acima dela), mais o respiro.
 */
export function topoLivre(): number {
  const folha = typeof document === "undefined" ? null : document.querySelector("main.folha");
  return (folha?.getBoundingClientRect().top ?? 0) + MARGEM_DA_TELA;
}

/**
 * A posição de uma janelinha presa a `ancora`: começa em `inicial` e anda com a
 * âncora quando qualquer coisa rola (ou a janela muda de tamanho). Quando a
 * âncora sai da vista (ou some do texto), chama `aoSair`. Rolar dentro da
 * própria janelinha (`caixa`) não conta.
 */
export function useSeguirAAncora(inicial: Posicao | null, ancora: (() => Element | null) | undefined, caixa: RefObject<HTMLElement | null>, aoSair: () => void): Posicao | null {
  const [posicao, setPosicao] = useState(inicial);
  const sair = useRef(aoSair);
  sair.current = aoSair;
  const pegar = useRef(ancora);
  pegar.current = ancora;
  const temAncora = !!ancora;

  useEffect(() => {
    if (!temAncora) return;
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const el = pegar.current?.();
      if (!el || !el.isConnected) return sair.current();
      const r = el.getBoundingClientRect();
      if (!aVista(r, topoLivre(), window.innerHeight)) return sair.current();
      setPosicao(posicaoDoRetangulo(r));
    };
    const aoRolar = (ev: Event) => {
      if (caixa.current && ev.target instanceof Node && caixa.current.contains(ev.target)) return;
      if (!quadro) quadro = requestAnimationFrame(medir);
    };
    document.addEventListener("scroll", aoRolar, true);
    window.addEventListener("resize", aoRolar);
    return () => {
      document.removeEventListener("scroll", aoRolar, true);
      window.removeEventListener("resize", aoRolar);
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, [temAncora, caixa]);

  return posicao;
}
