// Ajuda dos testes (jsdom): escolher um valor num campo com lista (a peça `CampoComLista`) como a pessoa faz, e ler a lista.

import { act } from "react";

const LINHAS = '[role="option"], [role="menuitemradio"], [role="menuitem"]';

/** O que cada linha da lista aberta diz (o nome e, quando tem, a palavra ao lado: "1,5ABNT"). */
export const linhasDaLista = (): string[] => Array.from(document.querySelectorAll(LINHAS)).map((l) => l.textContent?.trim() ?? "");

/** Abre a lista do campo pela seta para baixo (o teclado), como na peça. */
export function abrirALista(campo: HTMLInputElement) {
  act(() => {
    campo.focus();
    campo.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
  });
}

/** Abre a lista e clica na linha cujo nome (o texto da linha, sem a palavra ao lado) é este. */
export function escolherNaLista(campo: HTMLInputElement, nome: string) {
  abrirALista(campo);
  const linha = Array.from(document.querySelectorAll<HTMLElement>(LINHAS)).find((l) => l.querySelector(".ap-menu__rotulo")?.textContent?.trim() === nome);
  if (!linha) throw new Error(`a lista não tem “${nome}”; tem: ${linhasDaLista().join(" | ")}`);
  act(() => linha.click());
}
