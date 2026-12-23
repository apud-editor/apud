// Os atalhos dos painéis da direita e o foco (R2d-1, M-39).
//
// Alt+R e Alt+A (as gavetas), Alt+O (o painel "Opções do bloco") e Alt+P (a Prévia) abrem e fecham o painel. Decisão do Francisco
// (13/12/2026): a gaveta e o painel recebem o foco, para quem usa o teclado chegar a eles sem o mouse; o Esc, dentro da
// peça, a fecha e devolve o cursor ao mesmo ponto do texto. A Prévia não tem nada para mexer: o cursor fica no texto.

import { useEffect, useRef } from "react";
import { fecharAsJanelinhas } from "../editor/uma-janelinha-por-vez";
import { painelDoAtalho, type Painel } from "./atalhos";
import { focarNaPeca } from "./foco-na-peca";

/** Onde mora cada painel que recebe o foco. */
const RAIZ_DO_PAINEL: Partial<Record<Painel, string>> = { referencias: ".gaveta", anotacoes: ".an-coluna", ajustes: ".pc" };

/** A peça põe esta marca na raiz quando o Esc, dentro dela, a fecha (a gaveta só a leva enquanto mostra a lista, e não um formulário). */
export const MARCA_DO_ESC = "data-fecha-com-esc";

/** O pedido de foco vale por meio segundo: um atalho que não mudou nada não deixa o pedido esperando. */
const VALIDADE_DO_PEDIDO = 500;
/** O painel pode aparecer um quadro depois (espera o editor e o modelo): tenta mais algumas vezes. */
const TENTATIVAS = 12;

interface Opcoes {
  /** O painel aberto agora. */
  painel: Painel | null;
  /** Abre o painel, ou fecha se já é ele (o mesmo que o clique na coluna de ícones). */
  alternar: (qual: Painel) => void;
  /** Fecha o painel aberto. */
  fechar: () => void;
  /** Devolve o cursor ao texto, onde estava. */
  devolverOCursor: () => void;
}

export function useAtalhosDosPaineis({ painel, alternar, fechar, devolverOCursor }: Opcoes): void {
  const ultimas = useRef({ alternar, fechar, devolverOCursor });
  ultimas.current = { alternar, fechar, devolverOCursor };
  const pedido = useRef<{ em: number } | null>(null);

  // Alt+R, Alt+A, Alt+P, Alt+O. Com uma janela aberta na frente (como a do "@"), os atalhos esperam.
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      const qual = painelDoAtalho(ev);
      if (!qual || document.querySelector('[aria-modal="true"]')) return;
      ev.preventDefault();
      pedido.current = { em: Date.now() };
      ultimas.current.alternar(qual);
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, []);

  // Depois que o painel mudou pelo atalho: a gaveta e o painel recebem o foco; a Prévia, ou nenhum painel, deixa o cursor no texto.
  useEffect(() => {
    const p = pedido.current;
    pedido.current = null;
    if (!p || Date.now() - p.em > VALIDADE_DO_PEDIDO) return;
    const raiz = painel ? RAIZ_DO_PAINEL[painel] : undefined;
    if (!raiz) {
      ultimas.current.devolverOCursor();
      return;
    }
    // Uma peça por vez: o painel ou a gaveta que abre fecha a janelinha que estava aberta (o ⚙, a citação).
    fecharAsJanelinhas();
    let tentativa = 0;
    let quadro = 0;
    const tentar = () => {
      if (focarNaPeca(document.querySelector(raiz)) || ++tentativa >= TENTATIVAS) return;
      quadro = requestAnimationFrame(tentar);
    };
    tentar();
    return () => cancelAnimationFrame(quadro);
  }, [painel]);

  // O Esc dentro da peça a fecha e devolve o cursor. Quem já tratou o Esc (um menu, um campo, uma janela) o marca como tratado.
  useEffect(() => {
    if (!painel) return;
    const aoApertar = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || ev.defaultPrevented) return;
      if (!(ev.target as Element | null)?.closest?.(`[${MARCA_DO_ESC}]`)) return;
      ev.preventDefault();
      ultimas.current.fechar();
      ultimas.current.devolverOCursor();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [painel]);
}
