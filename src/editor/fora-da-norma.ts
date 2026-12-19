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

/**
 * A segunda linha da etiqueta do "Ver elementos" (R6b): o que está diferente do modelo neste bloco, curta, no jeito "na
 * APA: 2". Sai da conta de modelos/fora-da-norma.ts. O que é "só este" mas cabe na norma diz só "só este" e o nome da
 * propriedade. Mais de uma coisa: a primeira e "+N". Sem nada diferente, vazio.
 */
export function oQueMudouNoBloco(titulos: Pick<TitulosDoTrabalho, "base" | "modelo">, tipoDoNo: string, nivel: unknown, excecoes: Excecoes | null | undefined): string {
  if (!excecoes) return "";
  const chaves = Object.keys(excecoes);
  if (!chaves.length) return "";
  const elemento = elementoDoNo(tipoDoNo, nivel);
  const fora = elemento && titulos.base && titulos.modelo ? foraDaNormaNoBloco(titulos.base, titulos.modelo, elemento, excecoes) : [];
  const resto = (n: number) => (n > 1 ? ` (+${n - 1})` : "");
  if (fora.length) {
    const p = fora[0]!;
    return `na ${p.norma}: ${p.pedido}${resto(fora.length)}`;
  }
  return `só este: ${chaves[0]}${resto(chaves.length)}`;
}

function desenhar(estado: EditorState, titulos: TitulosDoTrabalho): DecorationSet {
  const marcas: Decoration[] = [];
  estado.doc.forEach((no, inicio) => {
    if (!no.attrs.excecoes) return;
    const nivel = no.type.name === NO_DA_PARTE ? no.attrs.tipo : no.attrs.level;
    const avisos = avisosDoBloco(titulos, no.type.name, nivel, no.attrs.excecoes as Excecoes);
    const mudou = oQueMudouNoBloco(titulos, no.type.name, nivel, no.attrs.excecoes as Excecoes);
    const atributos: Record<string, string> = {};
    if (avisos.length) Object.assign(atributos, { "data-fora-da-norma": "", "data-dica": avisos.join("\n") });
    if (mudou) atributos["data-diferente"] = mudou;
    if (mudou && !atributos["data-dica"]) atributos["data-dica"] = mudou;
    if (Object.keys(atributos).length) marcas.push(Decoration.node(inicio, inicio + no.nodeSize, atributos));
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
