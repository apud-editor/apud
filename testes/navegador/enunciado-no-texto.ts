// A página do teste do teorema no texto (enunciado-no-texto.test.ts): o editor de texto do programa, com o estilo dele inteiro.
import { Editor } from "@tiptap/core";
import type { Bloco } from "../../src/documento/modelo";
import { editorDosBlocos } from "../../src/documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "../../src/editor/extensoes";
import { TitulosDoTrabalho } from "../../src/editor/titulos";
import type { ModeloResolvido } from "../../src/modelos/tipos";
import "../../src/tema/tema.css";
import "../../src/estilo/indice.css";

const w = window as unknown as Record<string, unknown>;
let editor: Editor | undefined;

/** O modelo chega em JSON, com cada `Map` dele escrito como { mapa: [...] }. */
w.por = (blocos: Bloco[], escrito: string, classes: string, semEtiqueta: boolean) => {
  editor?.destroy();
  const lugar = document.getElementById("a") as HTMLElement;
  lugar.innerHTML = "";
  lugar.toggleAttribute("data-sem-etiqueta", semEtiqueta);
  const titulos = new TitulosDoTrabalho();
  titulos.mudar(JSON.parse(escrito, (_, v) => (v?.mapa ? new Map(v.mapa) : v)) as ModeloResolvido, "disciplina");
  editor = new Editor({
    element: lugar,
    extensions: extensoesDoApud(new ControleDaBarra(), undefined, undefined, undefined, undefined, undefined, undefined, titulos),
    content: editorDosBlocos(blocos),
    editorProps: { attributes: { class: classes } },
  });
};
/** Onde começa a primeira letra de cada elemento (o alto da linha dela). */
w.linha = (seletor: string) => {
  const el = document.querySelector(seletor) as HTMLElement;
  const letras = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (letras.nextNode()) {
    const alcance = document.createRange();
    alcance.selectNodeContents(letras.currentNode);
    const [r] = Array.from(alcance.getClientRects());
    if (r?.width) return { alto: Math.round(r.top), esquerda: Math.round(r.left) };
  }
  return null;
};
w.pronto = true;
