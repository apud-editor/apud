// Fechar uma janela ou uma janelinha nunca mexe na rolagem (R18a): o teclado volta para o texto, com o cursor onde estava,
// e a folha fica parada, com o cursor à vista ou não. Quem quer ir a outro lugar ("Ir ao bloco", inserir uma tabela) rola
// por conta própria, na mudança que faz.

import type { Editor } from "@tiptap/core";
import { ilustracaoDoCursor } from "./ilustracoes";

/** Leva o cursor para a vista, se ele não está: antes de abrir uma janelinha ou uma lista presa a ele. À vista, nada rola. */
export function porOCursorAVista(editor: Editor): void {
  const folha = editor.view.dom.closest("main.folha");
  if (!folha) return;
  try {
    const cursor = editor.view.coordsAtPos(editor.state.selection.head);
    const caixa = folha.getBoundingClientRect();
    if (cursor.top >= caixa.top && cursor.bottom <= caixa.bottom) return;
  } catch {
    return; // sem medidas (nos testes), não há o que rolar
  }
  editor.commands.scrollIntoView();
}

/**
 * O cursor acabou de ir para o título de uma figura nova, e a imagem, que fica em cima dele, ainda vai crescer: quando ela tem o
 * tamanho dela, o título volta à vista (R27o-1, item 6). Se a pessoa já foi para outro lugar, nada se mexe.
 */
export async function manterOTituloAVista(editor: Editor): Promise<void> {
  const figura = ilustracaoDoCursor(editor.state);
  const dom = figura && editor.view.nodeDOM(figura.pos);
  if (!figura || !(dom instanceof HTMLElement)) return;
  await Promise.all(Array.from(dom.querySelectorAll("img"), (img) => img.decode?.().catch(() => undefined)));
  if (editor.isDestroyed || ilustracaoDoCursor(editor.state)?.no.attrs.id !== figura.no.attrs.id) return;
  porOCursorAVista(editor);
}

/** Devolve o teclado ao texto depois de fechar uma janela, sem rolar a folha. */
export function voltarAoTexto(editor: Editor | null | undefined): void {
  if (!editor || editor.isDestroyed) return;
  editor.commands.focus(null, { scrollIntoView: false });
}
