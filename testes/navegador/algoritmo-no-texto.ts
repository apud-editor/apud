// A página do teste do algoritmo no texto (algoritmo-no-texto.test.ts): o editor de texto do programa, com o estilo dele inteiro.
import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import type { Bloco } from "../../src/documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../../src/documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "../../src/editor/extensoes";
import { ligarOFoco } from "../../src/editor/modo-foco";
import "../../src/tema/tema.css";
import "../../src/estilo/indice.css";

const w = window as unknown as Record<string, unknown>;
let editor: Editor | undefined;
const passos = () => [...document.querySelectorAll<HTMLElement>(".algoritmo-linha")];

w.por = (blocos: Bloco[]) => {
  editor?.destroy();
  const lugar = document.getElementById("a") as HTMLElement;
  lugar.innerHTML = "";
  editor = new Editor({ element: lugar, extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos), editorProps: { attributes: { class: "texto" } } });
};
w.blocos = () => blocosDoEditor(editor!.getJSON() as never);
/** Põe o cursor no fim do passo `n` (a partir de 0). */
w.cursor = (n: number) => {
  const { view } = editor!;
  view.focus();
  let k = 0;
  view.state.doc.descendants((no, pos) => void (no.type.name === "linhaDoAlgoritmo" && k++ === n && view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, pos + 1 + no.content.size)))));
};
w.foco = (ligado: boolean) => ligarOFoco(editor!.view, ligado);
/** De cada passo: o número, onde começa a primeira letra, o alto e o pé dele. */
w.medidas = () =>
  passos().map((l) => {
    const letras = document.createTreeWalker(l, NodeFilter.SHOW_TEXT);
    let esquerda = -1;
    while (esquerda < 0 && letras.nextNode()) {
      if (!letras.currentNode.textContent!.trim()) continue;
      const r = document.createRange();
      r.setStart(letras.currentNode, 0);
      r.setEnd(letras.currentNode, 1);
      esquerda = r.getBoundingClientRect().left;
    }
    const b = l.getBoundingClientRect();
    return { numero: l.dataset.numero ?? null, esquerda, alto: b.top, pe: b.bottom, dentro: b.left };
  });
/** A altura, na página, da base do número e da base do texto de um passo: uma peça vazia no começo dele mede a linha. */
w.bases = (n: number) => {
  const l = passos()[n];
  const base = (pai: Element, antes: Node | null) => {
    const s = document.createElement("span");
    s.style.cssText = "display:inline-block;width:0;height:0";
    pai.insertBefore(s, antes);
    const y = s.getBoundingClientRect().bottom;
    s.remove();
    return y;
  };
  return { numero: base(l, l.firstChild), texto: base(l, null), jeito: getComputedStyle(l, "::before").position };
};
w.cor = (n: number, pseudo?: string) => getComputedStyle(passos()[n], pseudo).color;
w.selecionado = () => {
  document.execCommand("selectAll");
  return getSelection()?.toString();
};
w.pronto = true;
