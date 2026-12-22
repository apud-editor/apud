// R14b: o segundo clique de um clique duplo não atravessa a janela. Quem aperta duas vezes em "Salvar…" fecha a janela no
// primeiro clique, e o segundo cairia no que está atrás (no texto, mudando o cursor de lugar).

/** Quanto tempo depois de a janela fechar o segundo clique ainda é dela. */
export const PRAZO_DO_CLIQUE_DUPLO = 1000;

/**
 * Engole o resto do clique duplo (ou triplo): só o que o navegador conta como repetição (`detail` de 2 em diante). Um
 * clique de verdade, em outro lugar ou mais tarde, conta 1: passa, e a vigia acaba.
 */
export function engolirCliqueDuplo(): () => void {
  const eventos = ["mousedown", "mouseup", "click", "dblclick"] as const;
  const vigiar = (ev: MouseEvent) => {
    if (ev.detail >= 2) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
    } else if (ev.type === "mousedown") parar();
  };
  const parar = () => {
    window.clearTimeout(prazo);
    for (const e of eventos) window.removeEventListener(e, vigiar, true);
  };
  const prazo = window.setTimeout(parar, PRAZO_DO_CLIQUE_DUPLO);
  for (const e of eventos) window.addEventListener(e, vigiar, true);
  return parar;
}
