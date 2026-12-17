// Põe o texto no lugar (R6a): a coluna do texto e as margens vêm da conta (lugar-do-texto.ts) e o deslocamento é medido
// na tela, para o texto ficar no centro da janela quando nada está aberto à direita e deslizar junto com as gavetas
// quando uma abre (a "opção C"). Enquanto a gaveta anda, a folha muda de largura a cada quadro, e o deslocamento a
// acompanha; nada aqui anima sozinho (com "reduzir movimento", as gavetas só trocam, e o texto também).
//
// A linha do cursor fica na mesma altura da tela quando o texto muda de largura (pendência 7; M-16 e M-42).

import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { rolagemParaManterOCursor, type Lugar } from "./lugar-do-texto";

/** O espaço que a etiqueta do tipo do bloco pede à esquerda do texto (texto-do-editor.css: 62 px da caixa do bloco mais 80 px de largura). */
const ESPACO_DA_ETIQUETA = 142;

/** Quanto a área do texto anda para a direita, dentro da folha: o bastante para o centro dela cair no centro da janela,
 *  sem passar da borda direita da folha nem da esquerda. */
export function deslocamentoDoTexto(janela: number, esquerdaDaFolha: number, larguraDaFolha: number, area: number): number {
  const centro = (janela - area) / 2 - esquerdaDaFolha;
  return Math.max(0, Math.min(centro, larguraDaFolha - area));
}

/** O alto da linha do cursor na tela, se ela está à mostra na folha. */
function topoDoCursor(editor: EditorTipTap | null, folha: HTMLElement): number | null {
  if (!editor || editor.isDestroyed) return null;
  try {
    const { top } = editor.view.coordsAtPos(editor.state.selection.head);
    const caixa = folha.getBoundingClientRect();
    return top >= caixa.top && top <= caixa.bottom ? top : null;
  } catch {
    return null;
  }
}

export function useTextoNoLugar(folha: RefObject<HTMLElement | null>, lugar: Lugar, editor: EditorTipTap | null) {
  const atual = useRef(lugar);
  atual.current = lugar;
  const editorAtual = useRef(editor);
  editorAtual.current = editor;

  /** Escreve as medidas na folha e devolve a rolagem para a linha do cursor não sair do lugar. */
  const arrumar = () => {
    const el = folha.current;
    if (!el) return;
    const { coluna, margem } = atual.current;
    const area = coluna + 2 * margem;
    const antes = topoDoCursor(editorAtual.current, el);
    el.style.setProperty("--md-coluna", `${coluna}px`);
    el.style.setProperty("--md-margem", `${margem}px`);
    const caixa = el.getBoundingClientRect();
    const deslocar = Math.round(deslocamentoDoTexto(window.innerWidth, caixa.left, el.clientWidth, area));
    el.style.setProperty("--md-deslocar", `${deslocar}px`);
    // A etiqueta do tipo mora 142 px à esquerda do bloco: sem esse espaço, ela sai (moldura.css).
    el.toggleAttribute("data-sem-etiqueta", deslocar + margem < ESPACO_DA_ETIQUETA);
    if (antes === null) return;
    const depois = topoDoCursor(editorAtual.current, el);
    if (depois !== null) el.scrollTop += rolagemParaManterOCursor(antes, depois);
  };
  const arrumarRef = useRef(arrumar);
  arrumarRef.current = arrumar;

  // A coluna do texto muda uma vez, quando o lugar muda.
  useLayoutEffect(() => arrumarRef.current(), [lugar.coluna, lugar.margem, lugar.estrutura, lugar.direita]);

  // A folha muda de largura (as gavetas andando, a janela mudando): o deslocamento acompanha.
  useLayoutEffect(() => {
    const el = folha.current;
    if (!el) return;
    const fazer = () => arrumarRef.current();
    const observador = typeof ResizeObserver === "function" ? new ResizeObserver(fazer) : null;
    observador?.observe(el);
    window.addEventListener("resize", fazer);
    return () => {
      observador?.disconnect();
      window.removeEventListener("resize", fazer);
    };
  }, [folha]);
}
