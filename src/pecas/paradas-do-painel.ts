// As paradas do Tab no painel de um campo da barra (R6k-4): o Menu e o campo com lista usam a mesma lista.

/**
 * As paradas do Tab no painel (R6k-4), na ordem: o alcance (o escolhido), os valores (o marcado, ou o campo do "Outro"),
 * a lista (a linha marcada), o interruptor e a ação. O campo com lista usa isto para entrar no painel com o Tab.
 */
export function paradasDoPainel(raiz: HTMLElement): HTMLElement[] {
  const seletores = [
    '[data-alcance] [role="radio"][tabindex="0"]',
    '[data-fileira] [tabindex="0"]',
    '.ap-menu__lista [data-linha][tabindex="0"]',
    "[data-pe] input",
    "[data-pe] [data-acao]",
  ];
  return seletores.flatMap((q) => Array.from(raiz.querySelectorAll<HTMLElement>(q)));
}

