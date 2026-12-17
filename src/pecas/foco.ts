// O foco do teclado dentro de uma peça (janela e janelinha). Só a parte que olha os elementos da tela.

export const SELETOR_DE_FOCO = 'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/** Os elementos que o Tab pode visitar dentro da peça, na ordem da tela. Num grupo de escolha (rádio) só o que tem
 * tabindex 0 entra: as setas andam dentro do grupo, como as peças de escolha fazem. */
export function paradasDoTab(dentro: HTMLElement): HTMLElement[] {
  return Array.from(dentro.querySelectorAll<HTMLElement>(SELETOR_DE_FOCO)).filter((el) => {
    if (el.getAttribute("role") === "radio" && el.getAttribute("tabindex") === "-1") return false;
    return !el.closest("[hidden], [inert]");
  });
}

/** O Tab (ou o Shift+Tab) numa janela: o foco dá a volta nas pontas e nunca sai dela. Devolve `true` quando tratou a tecla. */
export function prenderTab(dentro: HTMLElement, voltar: boolean): boolean {
  const paradas = paradasDoTab(dentro);
  if (!paradas.length) return false;
  const atual = paradas.indexOf(document.activeElement as HTMLElement);
  const ultima = paradas.length - 1;
  let destino: number | null = null;
  if (atual < 0) destino = voltar ? ultima : 0; // o foco estava fora: volta para dentro
  else if (!voltar && atual === ultima) destino = 0;
  else if (voltar && atual === 0) destino = ultima;
  if (destino === null) return false; // no meio da peça o navegador segue sozinho
  paradas[destino].focus();
  return true;
}
