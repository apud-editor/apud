// O selo "fora da norma" nos blocos do texto (etapa 3e-3): só desenho.
//
// O bloco com "só este" que leva um valor para fora da norma ganha o atributo
// `data-fora-da-norma` (o CSS põe a palavra, discreta, ao lado da bolinha de
// exceção). Só o "só este" conta; o que veio de "Todos os iguais" aparece na
// lista do trabalho e no painel (decisão do Francisco, 29/11/2026). A conta é
// a de modelos/fora-da-norma.ts; aqui só se pergunta bloco por bloco.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { elementoDoNo, NO_DA_PARTE } from "../documento/tiptap";
import type { Excecoes } from "../documento/modelo";
import { foraDaNormaNoBloco } from "../modelos/fora-da-norma";
import type { TitulosDoTrabalho } from "./titulos";

const CHAVE = new PluginKey("foraDaNormaNosBlocos");

/** As frases do que sai da norma num bloco (para a dica do selo), ou nada. */
export function avisosDoBloco(titulos: Pick<TitulosDoTrabalho, "base" | "modelo">, tipoDoNo: string, nivel: unknown, excecoes: Excecoes | null | undefined): string[] {
  if (!excecoes || !titulos.base || !titulos.modelo) return [];
  const elemento = elementoDoNo(tipoDoNo, nivel);
  if (!elemento) return [];
  return foraDaNormaNoBloco(titulos.base, titulos.modelo, elemento, excecoes).map((i) => i.aviso);
}

function desenhar(estado: EditorState, titulos: TitulosDoTrabalho): DecorationSet {
  const marcas: Decoration[] = [];
  estado.doc.forEach((no, inicio) => {
    if (!no.attrs.excecoes) return;
    const avisos = avisosDoBloco(titulos, no.type.name, no.type.name === NO_DA_PARTE ? no.attrs.tipo : no.attrs.level, no.attrs.excecoes as Excecoes);
    if (avisos.length) marcas.push(Decoration.node(inicio, inicio + no.nodeSize, { "data-fora-da-norma": "", title: avisos.join("\n") }));
  });
  return DecorationSet.create(estado.doc, marcas);
}

export const foraDaNormaNosBlocos = (titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "foraDaNormaNosBlocos",
    addProseMirrorPlugins() {
      return [new Plugin({ key: CHAVE, props: { decorations: (estado) => desenhar(estado, titulos) } })];
    },
  });
