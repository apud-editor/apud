// O idioma dos campos de texto (3n-3a): o atributo `lang` do editor, da nota
// e dos campos da Abertura segue o idioma do trabalho, para a revisão
// ortográfica do programa acompanhar. A tela não muda.
//
// Um trabalho aberto por vez: a tela do trabalho diz o idioma
// (`mudarIdiomaDoTexto`), e os campos o leem ao nascer (`idiomaDoTexto`) e,
// os que ficam abertos, o seguem (`seguirIdiomaDoTexto`).

import { idiomaDoApud } from "../modelos/idiomas";

let atual = "pt-BR";
const ouvintes = new Set<(lang: string) => void>();

/** O código do idioma do trabalho, para o atributo lang ("pt-BR", "en"...). */
export const idiomaDoTexto = (): string => atual;

export function mudarIdiomaDoTexto(codigo: string | undefined): void {
  const lang = idiomaDoApud(codigo).codigo;
  if (lang === atual) return;
  atual = lang;
  for (const f of ouvintes) f(lang);
}

/** Chama `f` quando o idioma do trabalho muda; devolve o que desfaz. */
export function aoMudarOIdiomaDoTexto(f: () => void): () => void {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

/** O elemento passa a seguir o idioma do trabalho; devolve o que desfaz. */
export function seguirIdiomaDoTexto(el: HTMLElement): () => void {
  const mudar = (lang: string) => el.setAttribute("lang", lang);
  mudar(atual);
  ouvintes.add(mudar);
  return () => ouvintes.delete(mudar);
}
