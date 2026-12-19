import { useEffect, useState, type RefObject } from "react";

/**
 * A área rola (passa da altura ou da largura que tem)? Quem rola precisa do foco do teclado para as setas a moverem
 * (R8a, linha 15; WCAG 2.1.1): só enquanto rola, para a área que cabe inteira não ganhar uma parada a mais no Tab.
 * Acompanha o tamanho da área, o do que há dentro dela e as mudanças de conteúdo.
 */
export function useRola(ref: RefObject<HTMLElement | null>, existe = true): boolean {
  const [rola, setRola] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !existe) return;
    let quadro = 0;
    const medir = () => {
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(() => setRola(el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1));
    };
    medir();
    const tamanho = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(medir);
    tamanho?.observe(el);
    const observarFilhos = () => Array.from(el.children).forEach((f) => tamanho?.observe(f));
    observarFilhos();
    const mudou = new MutationObserver(() => {
      observarFilhos();
      medir();
    });
    mudou.observe(el, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", medir);
    return () => {
      cancelAnimationFrame(quadro);
      tamanho?.disconnect();
      mudou.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [ref, existe]);
  return rola;
}
