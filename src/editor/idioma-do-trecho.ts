// O trecho em outro idioma (3n-3b): a marca no editor. Ela só vai e volta pelo
// arquivo, sem forma na tela; o botão, o atalho e a forma à vista são da 3n-4d.
// O span leva o `lang` do trecho, para a revisão ortográfica do programa seguir
// o idioma dele, como o do editor segue o do trabalho (idioma-do-texto.ts).

import { Mark } from "@tiptap/core";
import { MARCA_DO_IDIOMA } from "../documento/tiptap";

/**
 * A marca vale no editor do texto, no da nota e nos textos da Abertura. Ela
 * não se estende ao que se digita logo depois. Só um span com `data-idioma` a
 * cria: um texto colado de uma página com `lang` não ganha a marca sozinho.
 */
export const IdiomaDoTrechoNoEditor = Mark.create({
  name: MARCA_DO_IDIOMA,
  inclusive: false,
  addAttributes() {
    return {
      idioma: {
        default: null,
        parseHTML: (el: HTMLElement) => el.getAttribute("data-idioma"),
        renderHTML: (a: Record<string, unknown>) => (typeof a.idioma === "string" && a.idioma ? { "data-idioma": a.idioma, lang: a.idioma } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-idioma]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", HTMLAttributes, 0];
  },
});
