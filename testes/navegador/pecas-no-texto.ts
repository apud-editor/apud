// A página do teste das peças e das legendas (pecas-no-texto.test.ts): o editor de texto do programa, com a lista de referências e a
// referência da obra preenchidas por duas referências de mentira, que se alcançam pelo teclado como as de verdade.
import { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import type { Bloco } from "../../src/documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../../src/documento/tiptap";
import { andarPelasReferencias } from "../../src/editor/entrar-nas-referencias";
import { ControleDaBarra, extensoesDoApud } from "../../src/editor/extensoes";
import { inserirPeca, porPeca } from "../../src/editor/peca-no-texto";
import "../../src/estilo/tabela-e-figura.css";

const w = window as unknown as Record<string, unknown>;
let editor: Editor | undefined;

w.por = (blocos: Bloco[]) => {
  editor?.destroy();
  const lugar = document.getElementById("a") as HTMLElement;
  lugar.className = "texto";
  lugar.innerHTML = "";
  editor = new Editor({ element: lugar, extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos) });
};
w.blocos = () => blocosDoEditor(editor!.getJSON());
const posDe = (tipo: string) => {
  let pos = -1;
  editor!.state.doc.forEach((no, desvio) => {
    if (no.type.name === tipo) pos = desvio;
  });
  return pos;
};
w.selecionar = (tipo: string) => {
  editor!.view.dispatch(editor!.state.tr.setSelection(NodeSelection.create(editor!.state.doc, posDe(tipo))));
  editor!.view.focus();
};
/** Duas referências dentro do bloco, com as teclas que as de verdade têm. */
w.preencher = (tipo: string) => {
  const pos = posDe(tipo);
  const corpo = (editor!.view.nodeDOM(pos) as HTMLElement).querySelector("[data-lista-corpo]") as HTMLElement;
  corpo.innerHTML = ["a", "b"].map((id) => `<div data-referencia="${id}" tabindex="-1">SOBRENOME, Nome. Título ${id}.</div>`).join("");
  for (const el of corpo.querySelectorAll<HTMLElement>("[data-referencia]")) el.addEventListener("keydown", (ev) => void andarPelasReferencias(ev as never, editor!.view, pos));
};
/** O cursor no fim do primeiro texto que tem `trecho` (ou do primeiro nó deste tipo). */
w.cursorEm = (qual: string) => {
  let pos = -1;
  editor!.state.doc.descendants((no, p) => {
    if (pos < 0 && no.isTextblock && (no.type.name === qual || no.textContent === qual)) pos = p + no.nodeSize - 1;
  });
  editor!.commands.setTextSelection(pos);
  editor!.view.focus();
};
/** O cursor na célula `n` da primeira tabela. */
w.cursorNaCelula = (n: number) => {
  const celulas: number[] = [];
  editor!.state.doc.descendants((no, p) => void (/^table(Cell|Header)$/.test(no.type.name) && celulas.push(p + 2)));
  editor!.commands.setTextSelection(celulas[n]);
  editor!.view.focus();
};
w.inserir = (tipo: string) => {
  editor!.view.dispatch(inserirPeca(editor!.state, editor!.schema.nodes[tipo].create()));
  editor!.view.focus();
};
/** Como a janelinha da obra põe a "Referência da obra": na posição `pos`, sem olhar o cursor. */
w.porNoFim = (tipo: string, attrs: object) => {
  const fim = editor!.state.doc.content.size;
  editor!.view.dispatch(porPeca(editor!.state.tr, fim, fim, editor!.schema.nodes[tipo].create(attrs)));
  editor!.view.focus();
};
w.pronto = true;
