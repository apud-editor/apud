// O foco dentro de uma peça aberta pelo teclado (R2d-1, M-39).
//
// Decisão do Francisco (13/12/2026): o Alt+F (o ⚙), o Alt+O (o painel "Opções do bloco") e o Alt+R (a gaveta) levam o
// foco para dentro da peça que abrem, e o Esc a fecha e devolve o cursor ao mesmo ponto do texto. Aqui ficam as duas
// contas comuns: qual é o primeiro controle de uma peça, e como pedir o foco nela.

/** O botão que só fecha a peça tem esta marca: o foco não começa nele (o Esc já fecha), e sim no que a peça oferece. */
export const MARCA_DO_FECHAR = "data-fechar-da-peca";

/** O controle que a peça marca como o lugar do foco ao abrir (a busca da gaveta, que vem depois do cadeado). Vale mais que a ordem da tela. */
export const MARCA_DO_FOCO_DA_PECA = "data-foco-da-peca";

const CONTROLES = "button, input, select, textarea, a[href], [tabindex]";

/** O primeiro controle da peça que o Tab alcança, sem contar o botão de fechar. Nulo se a peça não tem nenhum. */
export function primeiroControleDaPeca(raiz: ParentNode): HTMLElement | null {
  const marcado = raiz.querySelector<HTMLElement>(`[${MARCA_DO_FOCO_DA_PECA}]:not([disabled])`);
  if (marcado) return marcado;
  for (const el of Array.from(raiz.querySelectorAll<HTMLElement>(CONTROLES))) {
    if (el.hasAttribute(MARCA_DO_FECHAR) || el.tabIndex < 0 || (el as HTMLButtonElement).disabled) continue;
    if (el instanceof HTMLInputElement && el.type === "hidden") continue;
    return el;
  }
  return null;
}

/** Leva o foco ao primeiro controle da peça. Devolve se achou um. */
export function focarNaPeca(raiz: ParentNode | null): boolean {
  const controle = raiz && primeiroControleDaPeca(raiz);
  if (!controle) return false;
  controle.focus();
  return true;
}
