// Põe o texto no lugar (R6a): a coluna do texto e as margens vêm da conta (lugar-do-texto.ts) e o deslocamento é medido
// na tela, para o texto ficar no centro da janela quando nada está aberto à direita e ir para a esquerda quando uma coluna
// abre (a "opção C"). Aqui o texto vai de uma vez para o lugar final, e ele é medido uma vez só por mudança; quem o faz
// deslizar junto com as gavetas, sem refazer a página a cada quadro, é o useColunasQueAndam.ts (R18b).
//
// A linha do cursor fica na mesma altura da tela quando o texto muda de largura (pendência 7; M-16 e M-42).

import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { rolagemParaManterOCursor, type Lugar } from "./lugar-do-texto";
import type { ColunasQueAndam } from "./useColunasQueAndam";

/** O espaço que a etiqueta do tipo do bloco pede à esquerda do texto (texto-do-editor.css: 62 px da caixa do bloco mais 80 px de largura). */
const ESPACO_DA_ETIQUETA = 142;

/** Quanto a área do texto anda para a direita, dentro da folha: o bastante para o centro dela cair no centro da janela,
 *  sem passar da borda direita da folha nem da esquerda. Com a Prévia ao lado (R18c), o centro é o do espaço entre a
 *  Estrutura (ou a borda) e a Prévia: a folha inteira, com a barra de rolagem (`folhaInteira`). */
export function deslocamentoDoTexto(janela: number, esquerdaDaFolha: number, larguraDaFolha: number, area: number, folhaInteira?: number): number {
  const centro = folhaInteira !== undefined ? Math.round((folhaInteira - area) / 2) : (janela - area) / 2 - esquerdaDaFolha;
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

/** Só escreve o que mudou: cada uma destas medidas, escrita de novo, faz o navegador rever o estilo do trabalho inteiro. */
function escrever(el: HTMLElement, nome: string, valor: string) {
  if (el.style.getPropertyValue(nome) !== valor) el.style.setProperty(nome, valor);
}

export function useTextoNoLugar(folha: RefObject<HTMLElement | null>, lugar: Lugar, editor: EditorTipTap | null, colunas?: ColunasQueAndam) {
  const atual = useRef(lugar);
  atual.current = lugar;
  const editorAtual = useRef(editor);
  editorAtual.current = editor;

  /** Escreve as medidas na folha e devolve a rolagem para a linha do cursor não sair do lugar. */
  const arrumar = () => {
    const el = folha.current;
    if (!el) return;
    const { coluna, margem, previa } = atual.current;
    const area = coluna + 2 * margem;
    const antes = topoDoCursor(editorAtual.current, el);
    escrever(el, "--md-coluna", `${coluna}px`);
    escrever(el, "--md-margem", `${margem}px`);
    const caixa = el.getBoundingClientRect();
    const deslocar = Math.round(deslocamentoDoTexto(window.innerWidth, caixa.left, el.clientWidth, area, previa && !previa.noLugar ? el.offsetWidth : undefined));
    escrever(el, "--md-deslocar", `${deslocar}px`);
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
    // No meio do movimento, a folha está com uma largura emprestada; quando ele acaba, ela volta, e o texto se confere.
    const fazer = () => {
      if (!colunas?.emMovimento) arrumarRef.current();
    };
    const aoMudarAJanela = () => {
      colunas?.parar();
      arrumarRef.current();
    };
    const observador = typeof ResizeObserver === "function" ? new ResizeObserver(fazer) : null;
    observador?.observe(el);
    window.addEventListener("resize", aoMudarAJanela);
    return () => {
      observador?.disconnect();
      window.removeEventListener("resize", aoMudarAJanela);
    };
  }, [folha, colunas]);
}
