import type { KeyboardEvent } from "react";

/** O teclado de um grupo de círculos ou botões de escolha (role="radiogroup"): as setas andam e escolhem, e voltam ao
 * começo no fim; Home e End vão às pontas. Só o escolhido entra no Tab (o resto fica com tabIndex -1). */
export function aoTeclarNoGrupo<V extends string>(e: KeyboardEvent<HTMLElement>, valores: V[], atual: V | undefined, escolher: (valor: V) => void, desabilitados: V[] = []) {
  const ir = (i: number, passo: 1 | -1) => {
    // Pula as opções sem poder mexer.
    for (let n = 0; n < valores.length; n++) {
      const j = (((i + passo * n) % valores.length) + valores.length) % valores.length;
      if (!desabilitados.includes(valores[j])) return j;
    }
    return -1;
  };
  const i = atual === undefined ? -1 : valores.indexOf(atual);
  let alvo = -1;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") alvo = ir(i + 1, 1);
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp") alvo = ir(i < 0 ? valores.length - 1 : i - 1, -1);
  else if (e.key === "Home") alvo = ir(0, 1);
  else if (e.key === "End") alvo = ir(valores.length - 1, -1);
  if (alvo < 0) return;
  e.preventDefault();
  escolher(valores[alvo]);
  const itens = e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
  itens[alvo]?.focus();
}

/** Quem tem o tabIndex 0: o escolhido; sem escolhido, o primeiro que pode ser tocado. */
export function entraNoTab<V extends string>(valor: V, valores: V[], atual: V | undefined, desabilitados: V[] = []): boolean {
  if (atual !== undefined && valores.includes(atual)) return valor === atual;
  return valor === valores.find((v) => !desabilitados.includes(v));
}
