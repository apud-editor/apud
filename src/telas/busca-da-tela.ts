// O Ctrl+F fora do trabalho (R24): o cursor vai para a busca que a tela já tem (os trabalhos, a Biblioteca, os modelos, as anotações).
// Com uma janela aberta na frente, para a busca dela, se houver. No trabalho, o Ctrl+F é do Localizar (editor/Editor.tsx), que o
// atende antes. A busca do navegador embutido nunca abre (janela/teclas-do-navegador.ts).

import { ehAtalhoDaBusca } from "./atalhos";

const naTela = (el: HTMLElement) => !el.closest("[hidden], [inert]") && (el.checkVisibility?.() ?? true);

/** O campo de busca que está à mostra, na janela da frente ou na tela. */
export function campoDeBuscaDaTela(doc: Document = document): HTMLInputElement | null {
  const janelas = doc.querySelectorAll<HTMLElement>('[aria-modal="true"]');
  const onde: ParentNode = janelas[janelas.length - 1] ?? doc;
  return [...onde.querySelectorAll<HTMLInputElement>(".ap-busca input:not(:disabled)")].find(naTela) ?? null;
}

/** Liga, uma vez para o programa todo. Devolve o que desliga. */
export function ligarABuscaDaTela(doc: Document = document): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if (ev.defaultPrevented || !ehAtalhoDaBusca(ev)) return;
    const campo = campoDeBuscaDaTela(doc);
    if (!campo) return;
    ev.preventDefault();
    campo.focus();
    campo.select();
  };
  doc.addEventListener("keydown", aoApertar);
  return () => doc.removeEventListener("keydown", aoApertar);
}
