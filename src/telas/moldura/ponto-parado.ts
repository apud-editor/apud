// O ponto do texto que fica parado na tela quando o texto muda de tamanho (R20b): o que está debaixo dos dedos ou do mouse e,
// pelos botões e pelo teclado, a linha do cursor (ou, com ela fora da vista, o meio da tela).
//
// O ponto se guarda pelo que há nele (a letra, ou o bloco), e não pela altura: quando a coluna não cabe, as linhas quebram em
// outro lugar, e a conta de proporção não acharia mais a palavra.

import type { Editor as EditorTipTap } from "@tiptap/react";

export interface PontoParado {
  /** A altura dele na tela agora, em px. Nula se ele saiu da página. */
  altura(): number | null;
}

type Faixa = { top: number; bottom: number };

/** Um ponto a tantos por um da altura de uma faixa (pode ficar fora dela: o vão cresce junto com o texto). */
function naFaixa(medir: () => Faixa | null, y: number): PontoParado | null {
  const r = medir();
  if (!r || !(r.bottom > r.top)) return null;
  const parte = (y - r.top) / (r.bottom - r.top);
  return {
    altura() {
      const a = medir();
      return a && a.bottom > a.top ? a.top + parte * (a.bottom - a.top) : null;
    },
  };
}

function letraNoPonto(x: number, y: number): { no: Text; de: number } | null {
  const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
  const c = doc.caretPositionFromPoint?.(x, y);
  if (!c || !(c.offsetNode instanceof Text) || !c.offsetNode.length) return null;
  return { no: c.offsetNode, de: Math.min(c.offset, c.offsetNode.length - 1) };
}

/** Os blocos do texto e os da Abertura, na ordem da página. */
const blocosDa = (folha: HTMLElement): Element[] => [...Array.from(folha.querySelectorAll(":scope .ab > *")), ...Array.from(folha.querySelectorAll(":scope .texto > *"))];

/** O ponto da tela (x, y) preso à letra que está nele; longe das letras (a margem, uma figura, um vão), ao bloco mais perto. */
export function pontoNaTela(folha: HTMLElement, x: number, y: number): PontoParado | null {
  const letra = letraNoPonto(x, y);
  if (letra && folha.contains(letra.no)) {
    const trecho = document.createRange();
    trecho.setStart(letra.no, letra.de);
    trecho.setEnd(letra.no, letra.de + 1);
    const medir = () => (letra.no.isConnected ? (trecho.getClientRects()[0] ?? null) : null);
    const r = medir();
    // O navegador acha a letra mais perto, mesmo longe: só vale a da linha apontada.
    if (r && y >= r.top - r.height && y <= r.bottom + r.height) return naFaixa(medir, y);
  }
  let perto: Element | null = null;
  let distancia = Infinity;
  for (const bloco of blocosDa(folha)) {
    const r = bloco.getBoundingClientRect();
    if (!r.height) continue;
    const d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    if (d < distancia) [perto, distancia] = [bloco, d];
    if (d === 0) break;
  }
  const bloco = perto;
  return bloco ? naFaixa(() => (bloco.isConnected ? bloco.getBoundingClientRect() : null), y) : null;
}

/** A linha do cursor, se está inteira à vista na folha: a do campo da Abertura em que se escreve, ou a do texto. */
function linhaDoCursor(folha: HTMLElement, editor: EditorTipTap | null): PontoParado | null {
  const foco = document.activeElement;
  const naAbertura = foco && foco !== folha && folha.contains(foco) && !foco.closest(".texto") ? foco : null;
  const medir = (): Faixa | null => {
    if (naAbertura) return naAbertura.isConnected ? naAbertura.getBoundingClientRect() : null;
    if (!editor || editor.isDestroyed) return null;
    try {
      return editor.view.coordsAtPos(editor.state.selection.head);
    } catch {
      return null;
    }
  };
  const r = medir();
  const area = folha.getBoundingClientRect();
  return r && r.top >= area.top && r.bottom <= area.bottom ? naFaixa(medir, (r.top + r.bottom) / 2) : null;
}

/** O que fica parado quando o tamanho muda pelos botões, pelo menu ou pelo teclado. */
export function pontoDoTeclado(folha: HTMLElement, editor: EditorTipTap | null): PontoParado | null {
  const doCursor = linhaDoCursor(folha, editor);
  if (doCursor) return doCursor;
  const area = folha.getBoundingClientRect();
  const texto = folha.querySelector(".texto")?.getBoundingClientRect() ?? area;
  return pontoNaTela(folha, (texto.left + texto.right) / 2, (area.top + area.bottom) / 2);
}
