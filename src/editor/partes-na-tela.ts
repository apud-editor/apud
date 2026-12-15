// A tela das partes do trabalho (etapa 3g-2): o "APÊNDICE A –" em cinza antes do
// título, a linha "Página nova" acima das Referências, do glossário e de cada
// apêndice e anexo, e o glossário (acrescentar e apagar termos).
//
// São contas puras sobre o documento do editor (ProseMirror), testadas sem
// navegador. O desenho (decorações) está em titulos.ts, junto com o número dos
// títulos e a linha "Página nova" deles, que usam o mesmo jeito.
//
// O editor não imita o PDF (decisão 12): mostra a estrutura (a letra, a página
// nova), não a formatação. As contas daqui seguem as do PDF (conversor/typst.ts,
// "comecaEmPaginaNovaDepoisDoTexto" e "parteParaTypst").

import type { Node as NoPM } from "@tiptap/pm/model";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { Bloco, TipoDeTrabalho } from "../documento/modelo";
import { comoArtigo } from "../documento/tipos-de-trabalho";
import { letrasDasPartes } from "../documento/partes";
import {
  NO_DA_DEFINICAO,
  NO_DA_LISTA_DE_REFERENCIAS,
  NO_DA_PALAVRA_DO_TERMO,
  NO_DA_PARTE,
  NO_DO_GLOSSARIO,
  NO_DO_INDICE,
  NO_DO_TERMO,
} from "../documento/tiptap";
import { mudarSoEste, valorNoBloco } from "../modelos/excecoes";
import { SINAIS_DOS_SEPARADORES } from "../modelos/elementos";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";

// ---------------------------------------------------------------------------
// A página nova das Referências, do glossário e das partes

/** O elemento do modelo de cada bloco que pode começar numa página nova (sem os títulos, que têm a conta deles). */
export function elementoDaPaginaNova(no: NoPM): string | null {
  switch (no.type.name) {
    case NO_DA_LISTA_DE_REFERENCIAS:
      return "referencias";
    case NO_DO_GLOSSARIO:
      return "depois.glossario";
    case NO_DO_INDICE:
      return "depois.indice";
    case NO_DA_PARTE:
      return no.attrs.tipo === "anexo" ? "depois.anexo" : "depois.apendice";
    default:
      return null;
  }
}

/**
 * Se o bloco começa numa página nova no PDF: o modelo diz "sim", "não" ou
 * "menos em artigo" (a ABNT: o artigo e os tipos que se comportam como ele ficam sem), e o bloco pode ter um "só este".
 */
export function comecaEmPaginaNova(modelo: ModeloResolvido, tipoDoTrabalho: TipoDeTrabalho, no: NoPM): boolean {
  const el = elementoDaPaginaNova(no);
  if (!el) return false;
  const v = valorNoBloco(modelo, el, "página nova", (no.attrs.excecoes as never) ?? undefined)?.texto;
  return v === "sim" || (v === "menos em artigo" && !comoArtigo(tipoDoTrabalho));
}

export interface PaginaNovaDaParte {
  /** A posição do bloco no documento (a linha vai logo antes dele). */
  pos: number;
  /** O bloco de cima já é uma quebra de página posta pela pessoa: a linha não se repete. */
  depoisDeQuebra: boolean;
}

/** Os blocos de depois do texto (Referências, glossário, apêndice, anexo) que começam numa página nova. O primeiro bloco do texto não tem linha. */
export function paginasNovasDasPartes(doc: NoPM, modelo: ModeloResolvido, tipoDoTrabalho: TipoDeTrabalho): PaginaNovaDaParte[] {
  const achadas: PaginaNovaDaParte[] = [];
  let anterior: NoPM | null = null;
  doc.forEach((no, pos) => {
    if (anterior && comecaEmPaginaNova(modelo, tipoDoTrabalho, no)) achadas.push({ pos, depoisDeQuebra: anterior.type.name === "quebraDePagina" });
    anterior = no;
  });
  return achadas;
}

/** O elemento do "só este: sem página nova" de um bloco: os títulos, as Referências, o glossário e as partes. */
export function elementoDoSoEste(no: NoPM): string | null {
  if (no.type.name === "heading") return `titulos.nivel${no.attrs.level}`;
  return elementoDaPaginaNova(no);
}

/** "Só este: sem página nova" no bloco em `pos` (título, Referências, glossário, apêndice ou anexo). */
export function tirarPaginaNova(estado: EditorState, pos: number, modelo: ModeloResolvido): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  const el = no && elementoDoSoEste(no);
  if (!no || !el) return null;
  const r = mudarSoEste(modelo, el, (no.attrs.excecoes as never) ?? undefined, "página nova", "não");
  if (!r.ok) return null;
  return estado.tr.setNodeMarkup(pos, undefined, { ...no.attrs, excecoes: r.resultado ?? null });
}

// ---------------------------------------------------------------------------
// O divisor do apêndice e do anexo: "APÊNDICE A –" antes do título


const simNao = (modelo: ModeloResolvido, el: string, prop: string) => {
  const v = valorEfetivo(modelo, el, prop)?.valor;
  return v?.tipo === "simnao" ? v.valor : false;
};

export interface RotuloDaParte {
  /** O que vai em cinza antes do título: "APÊNDICE A –" (sem o separador quando o título está vazio ou vai na linha de baixo). */
  texto: string;
  /** O título vai na linha de baixo ("Apêndice A" e, embaixo, o título): a APA. */
  linhaDeBaixo: boolean;
}

/** O rótulo do apêndice ou anexo, como o PDF escreve: o rótulo do modelo, a letra (se há mais de um, ou se o modelo quer) e o separador. */
export function rotuloDaParte(modelo: ModeloResolvido, tipo: "apendice" | "anexo", letra: string, quantas: number, temTitulo: boolean): RotuloDaParte {
  const el = tipo === "apendice" ? "depois.apendice" : "depois.anexo";
  const rotulo = valorEfetivo(modelo, el, "rótulo")?.texto ?? (tipo === "apendice" ? "Apêndice" : "Anexo");
  const comLetra = quantas > 1 || simNao(modelo, el, "letra quando há um só");
  const linhaDeBaixo = simNao(modelo, el, "título na linha de baixo");
  const separador = temTitulo && !linhaDeBaixo ? (SINAIS_DOS_SEPARADORES[valorEfetivo(modelo, el, "separador")?.texto ?? ""] ?? " – ").trimEnd() : "";
  return { texto: `${rotulo}${comLetra ? ` ${letra}` : ""}${separador}`, linhaDeBaixo };
}

export interface ParteNoEditor {
  pos: number;
  fim: number;
  tipo: "apendice" | "anexo";
  letra: string;
  quantas: number;
  /** Para a margem: "Apêndice A", "Anexo B". */
  etiqueta: string;
  /** O divisor tem título escrito. */
  temTitulo: boolean;
}

/** Os apêndices e anexos do editor, com a letra de cada um (a mesma conta do PDF: letrasDasPartes). */
export function partesDoEditor(doc: NoPM): ParteNoEditor[] {
  const achadas: Array<{ no: NoPM; pos: number }> = [];
  doc.forEach((no, pos) => {
    if (no.type.name === NO_DA_PARTE) achadas.push({ no, pos });
  });
  if (!achadas.length) return [];
  const blocos = achadas.map(({ no }) => ({ tipo: no.attrs.tipo === "anexo" ? "anexo" : "apendice", trechos: [] }) as unknown as Bloco);
  const letras = letrasDasPartes(blocos);
  return achadas.map(({ no, pos }, i) => {
    const { letra, quantas } = letras.get(blocos[i])!;
    const tipo = no.attrs.tipo === "anexo" ? "anexo" : "apendice";
    return {
      pos,
      fim: pos + no.nodeSize,
      tipo,
      letra,
      quantas,
      etiqueta: `${tipo === "anexo" ? "Anexo" : "Apêndice"} ${letra}`,
      temTitulo: no.textContent.trim().length > 0 || no.content.content.some((f) => !f.isText),
    };
  });
}

// ---------------------------------------------------------------------------
// O glossário: acrescentar e apagar termos

/** Um termo novo (palavra e definição vazias) no fim do glossário que começa em `posDoGlossario`, com o cursor na palavra. */
export function acrescentarTermo(estado: EditorState, posDoGlossario: number): Transaction | null {
  const glossario = estado.doc.nodeAt(posDoGlossario);
  if (glossario?.type.name !== NO_DO_GLOSSARIO) return null;
  const s = estado.schema;
  const novo = s.nodes[NO_DO_TERMO].create(null, [s.nodes[NO_DA_PALAVRA_DO_TERMO].create(), s.nodes[NO_DA_DEFINICAO].create()]);
  const fim = posDoGlossario + glossario.nodeSize - 1;
  const tr = estado.tr.insert(fim, novo);
  // Dentro do termo (+1), dentro da palavra (+1).
  return tr.setSelection(TextSelection.create(tr.doc, fim + 2)).scrollIntoView();
}

/**
 * O Backspace no glossário:
 *  - no começo da palavra de um termo todo vazio, apaga o termo e leva o cursor
 *    para o fim do termo de cima ("junta com o de cima"); se é o único termo,
 *    não faz nada (o glossário precisa de pelo menos um);
 *  - no começo da definição, o cursor volta para o fim da palavra (nada se apaga).
 * Null quando não é o caso: o Backspace segue como sempre.
 */
export function backspaceNoGlossario(estado: EditorState): Transaction | null {
  const { $from, empty } = estado.selection;
  if (!empty || $from.depth < 3 || $from.parentOffset !== 0) return null;
  const parte = $from.node($from.depth);
  const termo = $from.node($from.depth - 1);
  if (termo.type.name !== NO_DO_TERMO) return null;
  const inicioDoTermo = $from.before($from.depth - 1);
  if (parte.type.name === NO_DA_DEFINICAO) {
    // O fim da palavra: dentro do termo (+1), a palavra inteira (-1 para dentro dela).
    const fimDaPalavra = inicioDoTermo + 1 + termo.child(0).nodeSize - 1;
    return estado.tr.setSelection(TextSelection.create(estado.doc, fimDaPalavra)).scrollIntoView();
  }
  if (parte.type.name !== NO_DA_PALAVRA_DO_TERMO) return null;
  const vazio = termo.child(0).content.size === 0 && termo.child(1).content.size === 0;
  if (!vazio) return null;
  const glossario = $from.node($from.depth - 2);
  if (glossario.type.name !== NO_DO_GLOSSARIO) return null;
  const indice = $from.index($from.depth - 2);
  // O único termo: nada a fazer (o Backspace não apaga o glossário por engano).
  if (glossario.childCount < 2 || indice === 0) return estado.tr;
  const tr = estado.tr.delete(inicioDoTermo, inicioDoTermo + termo.nodeSize);
  // O fim da definição do termo de cima: logo antes de onde o termo apagado estava (-1 fecha o termo, -1 fecha a definição).
  return tr.setSelection(TextSelection.create(tr.doc, inicioDoTermo - 2)).scrollIntoView();
}

// ---------------------------------------------------------------------------
// Inserir um apêndice, um anexo ou um glossário (menu Inserir)

/**
 * Põe o divisor de um apêndice ou anexo, ou o glossário, onde está o cursor: no
 * lugar do parágrafo vazio em que ele está, ou logo depois do bloco do cursor.
 * O cursor vai para o título (apêndice e anexo) ou para o primeiro termo.
 */
export function inserirParteDoTrabalho(estado: EditorState, qual: "apendice" | "anexo" | "glossario"): Transaction | null {
  const s = estado.schema;
  const { $from } = estado.selection;
  if ($from.depth < 1) return null;
  const antes = $from.before(1);
  const bloco = $from.node(1);
  const novo =
    qual === "glossario"
      ? s.nodes[NO_DO_GLOSSARIO].create(null, [s.nodes[NO_DO_TERMO].create(null, [s.nodes[NO_DA_PALAVRA_DO_TERMO].create(), s.nodes[NO_DA_DEFINICAO].create()])])
      : s.nodes[NO_DA_PARTE].create({ tipo: qual });
  const vazio = bloco.type.name === "paragraph" && bloco.content.size === 0;
  const onde = vazio ? antes : antes + bloco.nodeSize;
  const tr = vazio ? estado.tr.replaceWith(antes, antes + bloco.nodeSize, novo) : estado.tr.insert(onde, novo);
  // Dentro do apêndice (+1) ou, no glossário, dentro do termo (+1) e da palavra (+1).
  return tr.setSelection(TextSelection.create(tr.doc, onde + (qual === "glossario" ? 3 : 1))).scrollIntoView();
}
