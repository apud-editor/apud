// Os alvos da referência cruzada no editor (R23): as figuras, as tabelas, as equações, os títulos, os apêndices e os anexos, com o
// que a referência escreve. A conta é a do PDF (modelos/alvos.ts); aqui, o documento do editor vira a lista de blocos que
// ela lê.
//
// O texto das referências se refaz a cada letra escrita. Num trabalho grande, os blocos que contam são poucos, e escrever
// num parágrafo não mexe em nenhum deles: enquanto eles são os mesmos, a conta de antes serve.

import type { Node as NoPM } from "@tiptap/pm/model";
import { ARRUMACAO_DE_PARTIDA, especieDaFigura, type Bloco, type ReferenciaCruzada, type Trecho } from "../documento/modelo";
import {
  blocosDoNo,
  equacaoDosAtributos,
  NO_DA_EQUACAO,
  NO_DA_FIGURA,
  NO_DA_LISTA_DE_REFERENCIAS,
  NO_DA_PARTE,
  NO_DA_TABELA,
  NO_DO_GLOSSARIO,
  NO_DO_INDICE,
  NO_DO_TITULO_DA_ILUSTRACAO,
  trechosDoNo,
} from "../documento/tiptap";
import { alvosDasReferencias, alvosPeloId, type Alvo } from "../modelos/alvos";
import { partesDaFigura } from "./partes-da-figura";
import type { TitulosDoTrabalho } from "./titulos";

const QUALQUER: Bloco = { tipo: "quebra" };
const ESCRITO: Bloco = { tipo: "paragrafo", trechos: [{ texto: "x" }] };
const VAZIO: Bloco = { tipo: "paragrafo", trechos: [] };

const guardados = new WeakMap<NoPM, Bloco>();

function comoBloco(no: NoPM): Bloco {
  const id = no.attrs.id ? { id: String(no.attrs.id) } : {};
  let titulo: Trecho[] = [];
  switch (no.type.name) {
    case "heading":
    case NO_DA_PARTE:
      return blocosDoNo(no.toJSON())[0];
    case NO_DA_FIGURA:
    case NO_DA_TABELA:
      no.forEach((filho) => {
        if (filho.type.name === NO_DO_TITULO_DA_ILUSTRACAO) titulo = trechosDoNo(filho);
      });
      if (no.type.name === NO_DA_TABELA) return { tipo: "tabela", ...id, linhas: [], cabecalho: 0, titulo, fonte: [], ...(no.attrs.especie === "quadro" ? { especie: "quadro" as const } : {}) };
      // Das partes (R26b), a conta lê o código e a legenda.
      const partes = partesDaFigura(no, 0).map((p) => ({ ...(p.no.attrs.id ? { id: String(p.no.attrs.id) } : {}), imagem: "", legenda: trechosDoNo(p.no) }));
      return { tipo: "figura", ...id, ...(partes.length ? { partes, porLinha: ARRUMACAO_DE_PARTIDA } : { imagem: "" }), titulo, fonte: [], ...(especieDaFigura(no.attrs.especie) ? { especie: especieDaFigura(no.attrs.especie) } : {}) };
    case NO_DA_EQUACAO:
      return equacaoDosAtributos(no.attrs);
    case NO_DO_GLOSSARIO:
      return { tipo: "glossario", termos: [] };
    case NO_DO_INDICE:
      return { tipo: "indice", lista: "todos" };
    case NO_DA_LISTA_DE_REFERENCIAS:
      return { tipo: "referencias" };
    // O parágrafo só conta para achar o título do trabalho no começo do texto: os vazios de antes dele não valem.
    case "paragraph":
      return no.content.content.some((f) => !f.isText || f.text!.trim()) ? ESCRITO : VAZIO;
    default:
      return QUALQUER;
  }
}

/** O bloco de um nó do texto com o que a numeração lê dele (o que não conta vira um bloco qualquer). */
export function blocoParaAConta(no: NoPM): Bloco {
  let b = guardados.get(no);
  if (!b) guardados.set(no, (b = comoBloco(no)));
  return b;
}

/** Um alvo com o lugar dele no editor (o da parte de uma figura é o dela, dentro da figura). */
export interface AlvoNoEditor extends Alvo {
  pos: number;
  no: NoPM;
}

/** Cada bloco do texto que uma referência pode apontar, na ordem. */
export function alvosDoEditor(doc: NoPM, titulos: TitulosDoTrabalho): AlvoNoEditor[] {
  if (!titulos.modelo) return [];
  const lugares: number[] = [];
  const blocos: Bloco[] = [];
  doc.forEach((no, pos) => {
    lugares.push(pos);
    blocos.push(blocoParaAConta(no));
  });
  return alvosDasReferencias(blocos, titulos.modelo, titulos).map((a) => {
    const bloco = { pos: lugares[a.indice], no: doc.child(a.indice) };
    const { pos, no } = a.parte ? partesDaFigura(bloco.no, bloco.pos)[a.parte.posicao] : bloco;
    return { ...a, pos, no };
  });
}

/** O que a referência mostra de um alvo; `semNumero`: a equação que ela aponta ficou sem número (R27a-1). */
export type TextoDoAlvo = Pick<Alvo, "texto" | "numero"> & { semNumero?: true };

/** O texto e o número de cada alvo que tem código, para as referências do texto. */
export class TextosDosAlvos {
  private contados: Bloco[] = [];
  private com = { modelo: null as TitulosDoTrabalho["modelo"], tipo: "", titulo: "" };
  private textos = new Map<string, TextoDoAlvo>();

  /** Os textos de agora: o mesmo mapa de antes, enquanto nada que conta mudou. */
  ler(doc: NoPM, titulos: TitulosDoTrabalho): Map<string, TextoDoAlvo> {
    const { modelo, tipo, titulo } = titulos;
    const blocos: Bloco[] = [];
    // Os blocos que não contam vão pelo mesmo objeto: só o que muda a conta faz a comparação falhar.
    doc.forEach((no) => void blocos.push(blocoParaAConta(no)));
    const contam = blocos.filter((b, i) => b !== QUALQUER && b !== ESCRITO && (b !== VAZIO || i === 0));
    const oComeco = blocos.find((b) => b !== VAZIO) ?? VAZIO;
    contam.push(oComeco);
    const { com } = this;
    if (com.modelo === modelo && com.tipo === tipo && com.titulo === titulo && contam.length === this.contados.length && contam.every((b, i) => b === this.contados[i])) return this.textos;
    this.contados = contam;
    this.com = { modelo, tipo, titulo };
    // Sem ninguém para apontar, não há conta a fazer.
    const alguem = contam.some((b) => ("id" in b && b.id) || (b.tipo === "figura" && b.partes?.some((p) => p.id)) || (b.tipo === "equacao" && b.linhas?.some((l) => l.id)));
    this.textos = alguem && modelo ? new Map([...alvosPeloId(alvosDasReferencias(blocos, modelo, titulos))].map(([id, a]) => [id, { texto: a.texto, ...(a.numero ? { numero: a.numero } : {}), ...(a.equacao?.semNumero ? { semNumero: true as const } : {}) }])) : new Map();
    return this.textos;
  }
}

/** A referência cruzada de um nó do editor. */
export const referenciaDoNo = (no: { attrs: Record<string, unknown> }): ReferenciaCruzada => ({ alvo: String(no.attrs.alvo ?? ""), ...(no.attrs.soNumero ? { soNumero: true as const } : {}) });
