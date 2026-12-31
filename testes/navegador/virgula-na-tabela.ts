// A página do teste da coluna "Pela vírgula" no texto (virgula-na-tabela.test.ts): o editor do programa, com o estilo dele inteiro.
import { Editor } from "@tiptap/core";
import type { Bloco } from "../../src/documento/modelo";
import { editorDosBlocos } from "../../src/documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "../../src/editor/extensoes";
import { mudarIdiomaDoTexto } from "../../src/editor/idioma-do-texto";
import "../../src/tema/tema.css";
import "../../src/estilo/indice.css";

const w = window as unknown as Record<string, unknown>;
let editor: Editor | undefined;
let vezes = 0;

w.por = (blocos: Bloco[], largura: number, zoom: number) => {
  editor?.destroy();
  const lugar = document.getElementById("a") as HTMLElement;
  lugar.innerHTML = "";
  // A largura e o zoom, como a tela do trabalho os dá ao texto (moldura.css).
  lugar.style.setProperty("--md-coluna", `${largura}px`);
  lugar.style.setProperty("--md-zoom", String(zoom));
  editor = new Editor({ element: lugar, extensions: extensoesDoApud(new ControleDaBarra()), content: editorDosBlocos(blocos), editorProps: { attributes: { class: "texto" } } });
  editor.on("transaction", () => vezes++);
};
/** Quantas mudanças o editor já fez: a medida não pode chamar a si mesma. */
w.quantas = () => vezes;
w.idioma = (qual: string) => mudarIdiomaDoTexto(qual);
/** Põe o cursor no fim da célula. */
w.irPara = (linha: number, coluna: number) => {
  const celula = document.querySelectorAll(".tabela tr")[linha].children[coluna];
  editor?.commands.focus(editor.view.posAtDOM(celula.querySelector("p") as Element, 0) + (celula.textContent ?? "").length);
};
/** Onde está o sinal decimal de cada célula do corpo de uma coluna, e se a célula tem o recuo. */
w.virgulas = (coluna: number, sinal: string) =>
  [...document.querySelectorAll(".tabela tr")].slice(1).map((tr) => {
    const celula = tr.children[coluna] as HTMLElement;
    const letras = document.createTreeWalker(celula, NodeFilter.SHOW_TEXT);
    let x: number | null = null;
    while (letras.nextNode()) {
      const onde = (letras.currentNode.textContent ?? "").indexOf(sinal);
      if (onde < 0) continue;
      const alcance = document.createRange();
      alcance.setStart(letras.currentNode, onde);
      alcance.setEnd(letras.currentNode, onde + 1);
      const r = alcance.getBoundingClientRect();
      // A letra da fórmula pode ter o sinal com largura zero, dentro do que só o leitor de tela lê.
      if (r.width) x = r.left;
    }
    const p = celula.querySelector("p") as HTMLElement;
    const dentro = document.createRange();
    dentro.selectNodeContents(p);
    const t = dentro.getBoundingClientRect();
    const c = celula.getBoundingClientRect();
    return { x, recuo: celula.classList.contains("na-virgula"), meio: Math.abs((t.left + t.right) / 2 - (c.left + c.right) / 2) < 1.5, sai: t.right > c.right + 1 || t.left < c.left - 1 };
  });
w.pronto = true;
