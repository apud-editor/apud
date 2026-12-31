// A página do teste do código no texto (codigo-no-texto.test.ts): o editor de texto do programa, com o estilo dele inteiro.
import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { carregarOsDestaques } from "../../src/codigo/destaque";
import type { Bloco } from "../../src/documento/modelo";
import { blocosDoEditor, editorDosBlocos } from "../../src/documento/tiptap";
import { codigoDoCursor, inicioDoPrograma } from "../../src/editor/codigo-no-texto";
import { ControleDaBarra, extensoesDoApud } from "../../src/editor/extensoes";
import { ligarOFoco } from "../../src/editor/modo-foco";
import "../../src/tema/tema.css";
import "../../src/estilo/indice.css";

const w = window as unknown as Record<string, unknown>;
let editor: Editor | undefined;

w.por = async (blocos: Bloco[]) => {
  await carregarOsDestaques();
  editor?.destroy();
  const lugar = document.getElementById("a") as HTMLElement;
  lugar.innerHTML = "";
  editor = new Editor({ element: lugar, extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos), editorProps: { attributes: { class: "texto" } } });
};
w.blocos = () => blocosDoEditor(editor!.getJSON() as never);
/** Põe o cursor dentro do primeiro programa, a tantas letras do começo dele. */
w.cursor = (onde: number) => {
  const { view } = editor!;
  view.focus();
  const { state } = view;
  let inicio = 0;
  state.doc.forEach((no, pos) => void (no.type.name === "blocoDeCodigo" && !inicio && (inicio = inicioDoPrograma(no, pos))));
  view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, inicio + onde)));
};
w.ondeEsta = () => codigoDoCursor(editor!.state)?.de ?? null;
w.foco = (ligado: boolean) => ligarOFoco(editor!.view, ligado);
/** A cor de cada pedaço do programa que tem este texto. */
w.cores = (texto: string) =>
  [...document.querySelectorAll(".codigo-texto span")].filter((e) => e.textContent === texto && !e.querySelector("span")).map((e) => getComputedStyle(e).color);
/** O alto de cada número de linha e o de cada linha do programa (a primeira letra dela). */
w.alturas = () => {
  const alto = (el: Element) => Math.round(el.getBoundingClientRect().top);
  const pre = document.querySelector(".codigo-texto") as HTMLElement;
  const numeros = [...pre.querySelectorAll(".codigo-numero")].map(alto);
  const linhas: number[] = [];
  const letras = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
  let comeco = true;
  while (letras.nextNode()) {
    const no = letras.currentNode as Text;
    for (let i = 0; i < no.length; i++) {
      if (comeco && no.data[i] !== "\n") {
        const r = document.createRange();
        r.setStart(no, i);
        r.setEnd(no, i + 1);
        linhas.push(Math.round(r.getBoundingClientRect().top));
      }
      comeco = no.data[i] === "\n";
    }
  }
  return { numeros, linhas };
};
w.selecionado = () => {
  document.execCommand("selectAll");
  return getSelection()?.toString();
};
w.pronto = true;
