// Os alvos da referência cruzada no editor (R23): as figuras, as tabelas, as equações, os títulos, os apêndices e os anexos, com o
// que a referência escreve. A conta é a do PDF (modelos/alvos.ts); aqui, o documento do editor vira a lista de blocos que
// ela lê.
//
// O texto das referências se refaz a cada letra escrita. Num trabalho grande, os blocos que contam são poucos, e escrever
// num parágrafo não mexe em nenhum deles: enquanto eles são os mesmos, a conta de antes serve.

import type { Node as NoPM } from "@tiptap/pm/model";
import { blocoTemAlgo, todosOsItens } from "../documento/enunciados";
import { ARRUMACAO_DE_PARTIDA, especieDaFigura, type Bloco, type ReferenciaCruzada, type Trecho } from "../documento/modelo";
import {
  blocosDoNo,
  equacaoDosAtributos,
  NO_DA_EQUACAO,
  NO_DA_FIGURA,
  NO_DA_LISTA_DE_REFERENCIAS,
  NO_DA_PARTE,
  NO_DA_TABELA,
  NO_DO_ALGORITMO,
  NO_DO_CODIGO,
  NO_DO_ENUNCIADO,
  NO_DO_GLOSSARIO,
  NO_DO_INDICE,
  NO_DO_TITULO_DA_ILUSTRACAO,
  trechosDoNo,
  NO_DA_NOTA,
} from "../documento/tiptap";
import { alvosDasReferencias, alvosPeloId, comecaAFrase, type Alvo } from "../modelos/alvos";
import { partesDaFigura } from "./partes-da-figura";
import type { TitulosDoTrabalho } from "./titulos";

const QUALQUER: Bloco = { tipo: "quebra" };
// R27c: o bloco de um enunciado conta pela marca e por ter ou não algo escrito (o enunciado vazio não tem número).
const QUALQUER_DELE: Bloco = { tipo: "quebra", noEnunciado: true };
const ESCRITO_DELE: Bloco = { tipo: "paragrafo", noEnunciado: true, trechos: [{ texto: "x" }] };
const VAZIO_DELE: Bloco = { tipo: "paragrafo", noEnunciado: true, trechos: [] };
const ESCRITO: Bloco = { tipo: "paragrafo", trechos: [{ texto: "x" }] };
const VAZIO: Bloco = { tipo: "paragrafo", trechos: [] };

const guardados = new WeakMap<NoPM, Bloco>();

const temItemApontado = (no: NoPM): boolean => {
  let algum = false;
  no.descendants((f) => {
    if (f.type.name === "listItem" && f.attrs.id) algum = true;
    return !algum && !f.isTextblock;
  });
  return algum;
};

function comoBloco(no: NoPM): Bloco {
  if (no.type.name === "bulletList" || no.type.name === "orderedList") return no.attrs.noEnunciado || temItemApontado(no) ? blocosDoNo(no.toJSON())[0] : QUALQUER;
  const b = semAMarca(no);
  if (!no.attrs.noEnunciado) return b;
  if (b !== QUALQUER) return b === ESCRITO ? ESCRITO_DELE : b === VAZIO ? VAZIO_DELE : { ...b, noEnunciado: true };
  const inteiro = blocosDoNo(no.toJSON())[0];
  return !inteiro || !blocoTemAlgo(inteiro) ? QUALQUER_DELE : ESCRITO_DELE;
}

function semAMarca(no: NoPM): Bloco {
  const id = no.attrs.id ? { id: String(no.attrs.id) } : {};
  let titulo: Trecho[] = [];
  switch (no.type.name) {
    case "heading":
    case NO_DO_ENUNCIADO:
    case NO_DO_CODIGO:
    case NO_DO_ALGORITMO:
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

const inteiros = new WeakMap<NoPM, Bloco>();

/** O mesmo, com o texto dos blocos de um enunciado: a lista do "#" mostra o começo dele. */
function comOTexto(no: NoPM): Bloco {
  if (!no.attrs.noEnunciado || !no.isTextblock) return blocoParaAConta(no);
  let b = inteiros.get(no);
  if (!b) inteiros.set(no, (b = blocosDoNo(no.toJSON())[0]));
  return b;
}

/** Um alvo com o lugar dele no editor (o da parte de uma figura e o do item de uma lista são os deles, lá dentro). */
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
    blocos.push(comOTexto(no));
  });
  return alvosDasReferencias(blocos, titulos.modelo, titulos).map((a) => {
    const bloco = { pos: lugares[a.indice], no: doc.child(a.indice) };
    if (a.item && a.bloco.tipo === "lista") {
      // Os itens na ordem em que se leem, os das sub-listas também: a mesma dos nós.
      let falta = todosOsItens(a.bloco.itens).indexOf(a.item);
      let achado = bloco;
      bloco.no.descendants((no, desloc) => {
        if (no.type.name === "listItem" && falta-- === 0) achado = { pos: bloco.pos + 1 + desloc, no };
        return falta >= 0 && !no.isTextblock;
      });
      return { ...a, ...achado };
    }
    const { pos, no } = a.parte ? partesDaFigura(bloco.no, bloco.pos)[a.parte.posicao] : bloco;
    return { ...a, pos, no };
  });
}

/** O que a referência mostra de um alvo; `semNumero`: a equação (R27a-1), o enunciado ou o item (R27c) que ela aponta ficou sem número. */
export type TextoDoAlvo = Pick<Alvo, "texto" | "numero" | "noComeco"> & { semNumero?: true };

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
    const alguem = contam.some((b) => ("id" in b && b.id) || (b.tipo === "figura" && b.partes?.some((p) => p.id)) || (b.tipo === "equacao" && b.linhas?.some((l) => l.id)) || (b.tipo === "lista" && todosOsItens(b.itens).some((i) => i.id)) || (b.tipo === "codigo" && !!b.linhasCitadas) || (b.tipo === "algoritmo" && b.linhas.some((l) => l.id)));
    this.textos = alguem && modelo ? new Map([...alvosPeloId(alvosDasReferencias(blocos, modelo, titulos))].map(([id, a]) => [id, { texto: a.texto, ...(a.noComeco ? { noComeco: a.noComeco } : {}), ...(a.numero ? { numero: a.numero } : {}), ...(a.equacao?.semNumero || a.enunciado?.semNumero || (a.item && !a.numero) ? { semNumero: true as const } : {}) }])) : new Map();
    return this.textos;
  }
}

/** A referência cruzada de um nó do editor. */
export const referenciaDoNo = (no: { attrs: Record<string, unknown> }): ReferenciaCruzada => ({ alvo: String(no.attrs.alvo ?? ""), ...(no.attrs.soNumero ? { soNumero: true as const } : {}) });

/** O texto de um parágrafo em volta de uma peça: a nota não conta, e o resto conta como uma letra (o mesmo de modelos/alvos.ts). */
const pecaComoLetra = (no: NoPM) => (no.type.name === NO_DA_NOTA ? "" : no.type.name === "hardBreak" ? " " : "\uFFFC");

/** Se a referência que está em `pos` começa uma frase do parágrafo dela (R27o-3). */
export function comecaAFraseNoTexto(doc: NoPM, pos: number): boolean {
  const lugar = doc.resolve(pos);
  const { parent, parentOffset } = lugar;
  const fim = parent.content.size;
  return comecaAFrase(parent.textBetween(0, parentOffset, undefined, pecaComoLetra), parent.textBetween(Math.min(parentOffset + 1, fim), fim, undefined, pecaComoLetra));
}
