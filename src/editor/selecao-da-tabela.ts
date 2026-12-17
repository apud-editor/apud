// O que está selecionado numa tabela, para a janelinha "Propriedades da tabela" mostrar só o que vale para isso (revisão
// das fotos da R6c: o Francisco quer a janelinha "dinâmica com base no que está selecionado", e que fique claro o que muda a
// tabela toda e o que muda cada coluna):
//   - o cursor numa célula: a coluna e a linha do cursor;
//   - uma ou mais colunas inteiras selecionadas (arrastando de cima a baixo, com ou sem o cabeçalho): essas colunas;
//   - uma ou mais linhas inteiras: essas linhas;
//   - algumas células: essas células;
//   - a tabela inteira selecionada: só a tabela.
// E as contas que valem para cada parte: as células que ela cobre (para alinhar e para o contorno na tabela), o alinhamento
// delas e a borda inferior das linhas.

import type { Node as NoPM } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { CellSelection, TableMap, cellAround } from "@tiptap/pm/tables";
import { ALINHAMENTOS_DA_CELULA, type AlinhamentoDaCelula } from "../documento/modelo";
import { linhasDeCabecalho } from "./tabela";

export type TipoDaSelecao = "cursor" | "colunas" | "linhas" | "celulas" | "tabela";

export interface SelecaoNaTabela {
  tipo: TipoDaSelecao;
  /** Onde a grade (o nó "table") começa. */
  posDaGrade: number;
  /** As colunas e as linhas que a seleção cobre (contadas do 0). Com o cursor: as da célula dele (a linha é a de baixo,
   * numa célula juntada para baixo, como a borda inferior). */
  colunas: number[];
  linhas: number[];
  /** O nome da coluna (o texto do cabeçalho em cima dela) e o da linha (o texto da primeira célula), quando é uma só. */
  nomeDaColuna: string | null;
  nomeDaLinha: string | null;
}

/** O tamanho de um nome na janelinha: o resto vira reticências. */
const NOME_CURTO = 22;
const curto = (t: string) => (t.length > NOME_CURTO ? `${t.slice(0, NOME_CURTO - 1).trimEnd()}…` : t);
const faixa = (de: number, ate: number) => Array.from({ length: Math.max(0, ate - de) }, (_, k) => de + k);

/** O texto da célula que ocupa (linha, coluna) na grade. */
function textoEm(grade: NoPM, mapa: TableMap, linha: number, coluna: number): string {
  return grade.nodeAt(mapa.map[linha * mapa.width + coluna])?.textContent.trim() ?? "";
}

/** O nome de uma coluna: o texto do cabeçalho logo acima dela; sem cabeçalho (ou vazio), null. */
export function nomeDaColuna(grade: NoPM, coluna: number): string | null {
  const mapa = TableMap.get(grade);
  const cab = linhasDeCabecalho(grade);
  if (!cab || coluna < 0 || coluna >= mapa.width) return null;
  const t = textoEm(grade, mapa, cab - 1, coluna);
  return t ? curto(t) : null;
}

/** O nome de uma linha: o texto da primeira célula dela; vazia, null. */
export function nomeDaLinha(grade: NoPM, linha: number): string | null {
  const mapa = TableMap.get(grade);
  if (linha < 0 || linha >= mapa.height) return null;
  const t = textoEm(grade, mapa, linha, 0);
  return t ? curto(t) : null;
}

/** A grade onde a seleção (ou o cursor) está, e onde ela começa. */
function gradeDaSelecao(state: EditorState): { no: NoPM; pos: number } | null {
  const $celula = cellAround(state.selection.$head);
  if (!$celula) return null;
  const pos = $celula.start(-1) - 1;
  const no = state.doc.nodeAt(pos);
  return no && no.type.name === "table" ? { no, pos } : null;
}

/** O que está selecionado na tabela do cursor; fora de uma tabela, null. */
export function selecaoNaTabela(state: EditorState): SelecaoNaTabela | null {
  const grade = gradeDaSelecao(state);
  if (!grade) return null;
  const mapa = TableMap.get(grade.no);
  const inicio = grade.pos + 1;
  const sel = state.selection;
  let tipo: TipoDaSelecao;
  let colunas: number[];
  let linhas: number[];
  if (sel instanceof CellSelection) {
    const r = mapa.rectBetween(sel.$anchorCell.pos - inicio, sel.$headCell.pos - inicio);
    colunas = faixa(r.left, r.right);
    linhas = faixa(r.top, r.bottom);
    // A coluna inteira vale também sem o cabeçalho: quem arrasta de cima a baixo pelos números de uma coluna quer a coluna.
    // A tabela toda, não: todas as linhas do corpo, de ponta a ponta, são as linhas selecionadas (a pessoa pode querer a
    // borda inferior nelas).
    const todasAsColunas = r.left === 0 && r.right === mapa.width;
    const colunaInteira = r.top <= linhasDeCabecalho(grade.no) && r.bottom === mapa.height;
    const tabelaToda = todasAsColunas && r.top === 0 && r.bottom === mapa.height;
    tipo = tabelaToda ? "tabela" : todasAsColunas ? "linhas" : colunaInteira ? "colunas" : "celulas";
  } else {
    const $celula = cellAround(sel.$head)!;
    const r = mapa.findCell($celula.pos - inicio);
    tipo = "cursor";
    colunas = faixa(r.left, r.right);
    linhas = [r.bottom - 1];
  }
  return {
    tipo,
    posDaGrade: grade.pos,
    colunas,
    linhas,
    nomeDaColuna: colunas.length === 1 ? nomeDaColuna(grade.no, colunas[0]) : null,
    nomeDaLinha: linhas.length === 1 ? nomeDaLinha(grade.no, linhas[0]) : null,
  };
}

/** Uma parte da tabela: as colunas e as linhas que ela cobre (null é "todas"). */
export interface ParteDaTabela {
  colunas: readonly number[] | null;
  linhas: readonly number[] | null;
}

/** Onde começa cada célula da parte (no documento), sem repetir as juntadas. */
export function celulasDaParte(state: EditorState, posDaGrade: number, parte: ParteDaTabela): number[] {
  const grade = state.doc.nodeAt(posDaGrade);
  if (!grade || grade.type.name !== "table") return [];
  const mapa = TableMap.get(grade);
  const linhas = parte.linhas ?? faixa(0, mapa.height);
  const colunas = parte.colunas ?? faixa(0, mapa.width);
  const vistas = new Set<number>();
  for (const l of linhas) for (const c of colunas) if (l < mapa.height && c < mapa.width) vistas.add(posDaGrade + 1 + mapa.map[l * mapa.width + c]);
  return [...vistas].sort((a, b) => a - b);
}

/** O alinhamento das células: o valor, se é o mesmo em todas (null = o do modelo), ou "misto". */
export function alinhamentoDasCelulas(state: EditorState, celulas: readonly number[]): AlinhamentoDaCelula | null | "misto" {
  const valores = new Set(celulas.map((p) => ((state.doc.nodeAt(p)?.attrs.alinhamento as string | null) || null) as AlinhamentoDaCelula | null));
  if (!valores.size) return null;
  return valores.size === 1 ? [...valores][0] : "misto";
}

/** Alinha as células (null volta ao modelo), numa transação só: um Ctrl+Z desfaz. */
export function alinharAsCelulas(state: EditorState, celulas: readonly number[], alinhamento: AlinhamentoDaCelula | null): Transaction | null {
  if (alinhamento !== null && !(ALINHAMENTOS_DA_CELULA as readonly string[]).includes(alinhamento)) return null;
  if (!celulas.length) return null;
  const tr = state.tr;
  for (const p of celulas) {
    const no = state.doc.nodeAt(p);
    if (no) tr.setNodeMarkup(p, undefined, { ...no.attrs, alinhamento });
  }
  return tr;
}

/** Se todas as linhas têm a borda inferior (o "fio embaixo" da etapa 3f). */
export function bordaInferiorDasLinhas(state: EditorState, posDaGrade: number, linhas: readonly number[]): boolean {
  const grade = state.doc.nodeAt(posDaGrade);
  return !!grade && linhas.length > 0 && linhas.every((l) => l < grade.childCount && !!grade.child(l).attrs.fio);
}

/** Liga ou desliga a borda inferior das linhas. */
export function porBordaInferior(state: EditorState, posDaGrade: number, linhas: readonly number[], ligar: boolean): Transaction | null {
  const grade = state.doc.nodeAt(posDaGrade);
  if (!grade || grade.type.name !== "table" || !linhas.length) return null;
  const tr = state.tr;
  let pos = posDaGrade + 1;
  grade.forEach((linha, _, i) => {
    if (linhas.includes(i)) tr.setNodeMarkup(pos, undefined, { ...linha.attrs, fio: ligar });
    pos += linha.nodeSize;
  });
  return tr;
}
