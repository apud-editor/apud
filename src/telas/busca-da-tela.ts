// O Ctrl+F fora do trabalho (R24): o cursor vai para a busca que a tela já tem (os trabalhos, a Biblioteca, os modelos, as anotações).
// Com uma janela aberta na frente, para a busca dela, se houver. No trabalho, o Ctrl+F é do Localizar (editor/Editor.tsx), que o
// atende antes: ele ouve o documento, e esta busca, a janela, que recebe a tecla por último. A busca do navegador embutido nunca abre (janela/teclas-do-navegador.ts).

import { ehAtalhoDaBusca } from "./atalhos";

const naTela = (el: HTMLElement) => !el.closest("[hidden], [inert]") && (el.checkVisibility?.() ?? true);

/** O campo de busca que está à mostra, na janela da frente ou na tela. */
export function campoDeBuscaDaTela(doc: Document = document): HTMLInputElement | null {
  const janelas = doc.querySelectorAll<HTMLElement>('[aria-modal="true"]');
  const onde: ParentNode = janelas[janelas.length - 1] ?? doc;
  return Array.from(onde.querySelectorAll<HTMLInputElement>(".ap-busca input:not(:disabled)")).find(naTela) ?? null;
}

/** Liga, uma vez para o programa todo, antes de `segurarAsTeclasDoNavegador` (as duas ouvem a janela). Devolve o que desliga. */
export function ligarABuscaDaTela(janela: Window = window): () => void {
  const aoApertar = (ev: KeyboardEvent) => {
    if (ev.defaultPrevented || !ehAtalhoDaBusca(ev)) return;
    const campo = campoDeBuscaDaTela(janela.document);
    if (!campo) return;
    ev.preventDefault();
    campo.focus();
    campo.select();
  };
  janela.addEventListener("keydown", aoApertar);
  return () => janela.removeEventListener("keydown", aoApertar);
}
