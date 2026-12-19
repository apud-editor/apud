// O trecho em outro idioma: a marca no editor (3n-3b), com a forma à vista da 3n-4d: um traço fino por cima das
// letras (src/estilo/marcas-no-texto.css), com o nome do idioma ao passar o mouse. O traço fica em cima para não se confundir com o
// sublinhado pontilhado do termo do índice, quando os dois estão no mesmo trecho. O atalho e a janelinha estão em
// idioma-na-tela.ts e JanelinhaDoIdioma.tsx.
// O span leva o `lang` do trecho, para a revisão ortográfica do programa seguir
// o idioma dele, como o do editor segue o do trabalho (idioma-do-texto.ts).

import { Mark } from "@tiptap/core";
import { MARCA_DO_IDIOMA } from "../documento/tiptap";
import { IDIOMAS_DO_APUD } from "../modelos/palavras-dos-idiomas";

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
    // Só os idiomas do Apud: o arquivo recusa outro código (R0c-1, A-D1). Outro código cola como texto comum.
    return [{ tag: "span[data-idioma]", getAttrs: (el) => (IDIOMAS_DO_APUD.some((i) => i.codigo === el.getAttribute("data-idioma")) ? null : false) }];
  },
  renderHTML({ mark, HTMLAttributes }) {
    const nome = IDIOMAS_DO_APUD.find((i) => i.codigo === mark.attrs.idioma)?.nome;
    return ["span", { ...HTMLAttributes, class: "trecho-em-outro-idioma", ...(nome ? { "data-dica": `Idioma do trecho: ${nome}` } : {}) }, 0];
  },
});
