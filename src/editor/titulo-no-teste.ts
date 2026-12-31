// Ajuda dos testes: escrever num campo, seja ele um campo comum ou o de um título, que é um editorzinho (R27e-3).

import type { Editor } from "@tiptap/core";

/** O que está escrito no campo. */
export const escritoNo = (campo: HTMLElement): string => ("value" in campo ? String(campo.value) : (campo.textContent ?? ""));

/** Põe `valor` no lugar do que está escrito. É para usar dentro de um `act`. */
export function escreverNo(campo: HTMLElement, valor: string): void {
  const editor = (campo as { editor?: Editor }).editor;
  if (editor) {
    editor.commands.setContent({ type: "doc", content: [{ type: "paragraph", content: valor ? [{ type: "text", text: valor }] : [] }] }, { emitUpdate: true });
    return;
  }
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo) as object, "value")!.set!.call(campo, valor);
  campo.dispatchEvent(new Event("input", { bubbles: true }));
}
