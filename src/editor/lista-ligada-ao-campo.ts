// As listas do "@" e da "/" para o leitor de tela (R2d-1, M-69).
//
// O texto continua com o foco enquanto as setas mudam a linha marcada. Para o leitor de tela anunciar a obra ou o bloco
// marcado, o campo que tem o foco aponta para a lista (aria-controls) e para a linha marcada (aria-activedescendant),
// o jeito padrão de um campo com uma lista de opções. O campo é o que tem o foco quando a lista abre: o texto do
// trabalho ou o campo de uma nota.

import { useEffect, useId, useRef } from "react";

/** A marcação que a lista põe no campo enquanto está aberta (e tira ao fechar). */
// (Sem aria-expanded: o campo é um "textbox", e o axe-core não o admite nesse papel.)
const ATRIBUTOS = ["aria-controls", "aria-haspopup", "aria-activedescendant"] as const;

/**
 * Liga o campo que tem o foco à lista aberta. `idDaLinha(i)` é o id que a linha i da lista usa; `marcada` é a linha
 * marcada (ou -1). Devolve o id da lista e a conta dos ids, para quem desenha pôr nos elementos. Uma lista que dá o id
 * às linhas por conta própria (a peça `Menu`: `${idDaLista}-${id do item}`) diz como em `idDaLinhaDaLista`.
 */
export function useListaLigadaAoCampo(aberta: boolean, marcada: number, idDaLinhaDaLista?: (idDaLista: string, i: number) => string) {
  const base = useId().replace(/:/g, "");
  const idDaLista = `${base}-lista`;
  const idDaLinha = (i: number) => (idDaLinhaDaLista ? idDaLinhaDaLista(idDaLista, i) : `${base}-linha-${i}`);
  const campo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!aberta) return;
    const el = document.activeElement;
    if (!(el instanceof HTMLElement) || !(el.isContentEditable || el.getAttribute("contenteditable") === "true" || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
    campo.current = el;
    el.setAttribute("aria-controls", idDaLista);
    el.setAttribute("aria-haspopup", "listbox");
    return () => {
      for (const a of ATRIBUTOS) el.removeAttribute(a);
      campo.current = null;
    };
  }, [aberta, idDaLista]);

  useEffect(() => {
    const el = campo.current;
    if (!aberta || !el) return;
    if (marcada >= 0) el.setAttribute("aria-activedescendant", idDaLinha(marcada));
    else el.removeAttribute("aria-activedescendant");
    // idDaLinha só depende de `base`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta, marcada, base, idDaLinhaDaLista]);

  return { idDaLista, idDaLinha };
}
