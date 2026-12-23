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
import { excecoesDaPessoa } from "../documento/titulo-do-comeco";
import { tituloDoComecoNoEditor } from "./titulo-do-comeco";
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
 * APA: 2". Sai da conta de modelos/fora-da-norma.ts. O que é "só este" mas cabe na norma diz só "só este": o detalhe fica
 * na dica (`dicaDoSoEste`; R8g, linha 27: "só este: numerar sozinho (+1)" não cabia na margem). Mais de uma coisa fora da
 * norma: a primeira e "+N". Sem nada diferente, vazio.
 */
export function oQueMudouNoBloco(titulos: Pick<TitulosDoTrabalho, "base" | "modelo">, tipoDoNo: string, nivel: unknown, excecoes: Excecoes | null | undefined): string {
  if (!excecoes) return "";
  const chaves = Object.keys(excecoes);
  if (!chaves.length) return "";
  const elemento = elementoDoNo(tipoDoNo, nivel);
  const fora = elemento && titulos.base && titulos.modelo ? foraDaNormaNoBloco(titulos.base, titulos.modelo, elemento, excecoes) : [];
  if (fora.length) {
    const p = fora[0]!;
    return `na ${p.norma}: ${p.pedido}${fora.length > 1 ? ` (+${fora.length - 1})` : ""}`;
  }
  return "só este";
}

/** O nome de cada exceção em palavras comuns, onde o nome guardado é um termo do modelo. */
const PALAVRAS_COMUNS: Record<string, string> = { "numerar sozinho": "a numeração", "maiúsculas sozinho": "as maiúsculas" };

/** A dica do bloco que muda só ele e cabe na norma: "Só este bloco muda: a numeração e a página nova." */
export function dicaDoSoEste(excecoes: Excecoes): string {
  const nomes = Object.keys(excecoes).map((c) => PALAVRAS_COMUNS[c] ?? c);
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}` : nomes[0]!;
  return `Só este bloco muda: ${lista}.`;
}

function desenhar(estado: EditorState, titulos: TitulosDoTrabalho): DecorationSet {
  const marcas: Decoration[] = [];
  // O "só este" que o programa põe no título do começo (sem número, sem página nova) não é uma diferença da pessoa (R14h).
  const doComeco = tituloDoComecoNoEditor(estado.doc, titulos.titulo)?.no;
  estado.doc.forEach((no, inicio) => {
    const excecoes = no === doComeco ? excecoesDaPessoa(no.attrs.excecoes ?? undefined) : (no.attrs.excecoes as Excecoes | null);
    if (!excecoes) return;
    const nivel = no.type.name === NO_DA_PARTE ? no.attrs.tipo : no.attrs.level;
    const avisos = avisosDoBloco(titulos, no.type.name, nivel, excecoes);
    const mudou = oQueMudouNoBloco(titulos, no.type.name, nivel, excecoes);
    const atributos: Record<string, string> = {};
    if (avisos.length) Object.assign(atributos, { "data-fora-da-norma": "", "data-dica": avisos.join("\n") });
    if (mudou) atributos["data-diferente"] = mudou;
    if (mudou && !atributos["data-dica"]) atributos["data-dica"] = dicaDoSoEste(excecoes);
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
