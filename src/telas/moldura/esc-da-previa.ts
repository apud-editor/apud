// O Esc da Prévia (R6e; reforma-decisoes-ux.md, seção 3.1: "Coluna: abrir leva o foco para ela; a Prévia é a exceção, porque
// é só para olhar").
//
// Abrir a Prévia não leva o foco para ela: o cursor continua no texto. Quando a Prévia está por cima do texto (abaixo de
// 1360 px, ou ampliada), o Esc é dela, onde estiver o foco (no texto, na própria Prévia ou em lugar nenhum):
//   ampliada → "Reduzir" (volta ao que estava); só por cima do texto (abaixo de 1360 px) → fecha; o foco volta ao texto.
// Ao lado do texto (1360 px ou mais, sem ampliar), o Esc de dentro da Prévia só devolve o foco ao texto.
// O Esc que é de outra peça (um menu, uma janela, a barrinha do Localizar, o modo foco) fica com ela.
//
// O ouvinte fica na fase de captura, antes do editor (que trata todo Esc), como o do modo foco.

import { haAlgoAbertoNaFrente, lerExibicao } from "../exibicao";

export interface DaPrevia {
  /** A Prévia está ampliada. */
  ampliada: () => boolean;
  /** A Prévia está por cima do texto sem estar ampliada (abaixo de 1360 px). */
  porCima: () => boolean;
  reduzir: () => void;
  fechar: () => void;
  /** Põe o cursor de volta no texto, onde estava. */
  devolverOCursor: () => void;
}

/** Onde o foco pode estar para o Esc ser da Prévia: no texto, na própria Prévia ou em lugar nenhum. */
function focoNoTextoOuNaPrevia(doc: Document): { dentro: boolean; vale: boolean } {
  const ativo = doc.activeElement;
  if (!ativo || ativo === doc.body) return { dentro: false, vale: true };
  // Um controle aceso (o "?" com o cartão aberto) fecha o que abriu com o Esc dele.
  if (ativo.getAttribute("aria-expanded") === "true") return { dentro: false, vale: false };
  const naPrevia = !!ativo.closest(".previa");
  return { dentro: naPrevia, vale: naPrevia || !!ativo.closest(".folha") };
}

/** Liga o Esc da Prévia. Devolve a função que desliga. */
export function ligarOEscDaPrevia(da: DaPrevia, doc: Document = document): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape" || ev.defaultPrevented || lerExibicao().modoFoco || haAlgoAbertoNaFrente(doc)) return;
    const { dentro, vale } = focoNoTextoOuNaPrevia(doc);
    if (!vale) return;
    if (da.ampliada()) {
      ev.preventDefault();
      ev.stopPropagation();
      da.reduzir();
    } else if (da.porCima()) {
      ev.preventDefault();
      ev.stopPropagation();
      da.fechar();
    } else if (!dentro) {
      return;
    } else {
      ev.preventDefault();
      ev.stopPropagation();
    }
    da.devolverOCursor();
  };
  doc.addEventListener("keydown", aoApertar, true);
  return () => doc.removeEventListener("keydown", aoApertar, true);
}
