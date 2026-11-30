// A nota discreta do Quadro feito como tabela (etapa 3l-2), quando a norma não
// tem quadro (a APA): uma frase pequena e cinza no fim do bloco, como a nota da
// Abertura ("A APA não pede capa: sai no PDF do mesmo jeito"). Paridade entre as
// normas: o quadro funciona em qualquer norma, e a tela diz como ele sai.
//
// Só desenho: a frase vem de modelos/ilustracoes.ts (notaDoQuadro), e o editor
// não a guarda no texto.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { NO_DA_TABELA } from "../documento/tiptap";
import { notaDoQuadro } from "../modelos/ilustracoes";
import type { TitulosDoTrabalho } from "./titulos";

const CHAVE = new PluginKey("notaDoQuadro");

/** A frase de cada quadro do texto (pela posição do bloco), quando a norma não tem quadro. */
export function notasDosQuadros(estado: EditorState, titulos: Pick<TitulosDoTrabalho, "modelo" | "base">): { pos: number; fim: number; nota: string }[] {
  const modelo = titulos.modelo;
  if (!modelo) return [];
  const nome = (titulos.base ?? modelo).identificacao.nome;
  const saida: { pos: number; fim: number; nota: string }[] = [];
  estado.doc.forEach((no, pos) => {
    if (no.type.name !== NO_DA_TABELA || no.attrs.especie !== "quadro") return;
    const nota = notaDoQuadro({ especie: "quadro" }, modelo, nome);
    if (nota) saida.push({ pos, fim: pos + no.nodeSize - 1, nota });
  });
  return saida;
}

function desenhar(estado: EditorState, titulos: TitulosDoTrabalho): DecorationSet {
  const marcas = notasDosQuadros(estado, titulos).map(({ fim, nota }) =>
    Decoration.widget(
      fim,
      () => {
        const p = document.createElement("p");
        p.className = "nota-do-quadro";
        p.contentEditable = "false";
        p.textContent = nota;
        return p;
      },
      { side: 1, key: `nota-do-quadro:${nota}`, ignoreSelection: true },
    ),
  );
  return DecorationSet.create(estado.doc, marcas);
}

export const notaDoQuadroNoTexto = (titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "notaDoQuadroNoTexto",
    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: CHAVE,
          props: { decorations: (estado) => desenhar(estado, titulos) },
          // Trocar a norma (ABNT ↔ APA) muda a frase sem mudar o texto: redesenha.
          view: (v) => {
            const parar = titulos.ouvir(() => {
              if (!v.isDestroyed) v.dispatch(v.state.tr.setMeta(CHAVE, true).setMeta("addToHistory", false));
            });
            return { destroy: parar };
          },
        }),
      ];
    },
  });
