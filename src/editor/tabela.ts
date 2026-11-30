// Os botões da barra da tabela (etapa 3f-2): juntar e separar células, alinhar,
// fio embaixo e "+ Linha". Funções puras sobre o estado do editor (ProseMirror),
// para poderem ser testadas sem navegador. Quem desenha os botões (Editor.tsx)
// só pergunta "pode?" e despacha a transação que estas funções devolvem.
//
// Todas as mudanças são uma transação só: um Ctrl+Z desfaz tudo de uma vez.

import { Fragment, type Node as NoPM } from "@tiptap/pm/model";
import { type EditorState, type Transaction } from "@tiptap/pm/state";
import { CellSelection, TableMap, addRow, cellAround, selectedRect, splitCell } from "@tiptap/pm/tables";
import { ALINHAMENTOS_DA_CELULA, type AlinhamentoDaCelula } from "../documento/modelo";

/** Uma resposta de "pode?": sim, ou não e por quê (o motivo aparece ao passar o mouse no botão apagado). */
export type Possibilidade = { pode: true } | { pode: false; motivo: string };

const sim: Possibilidade = { pode: true };
const nao = (motivo: string): Possibilidade => ({ pode: false, motivo });

export const MOTIVO_SEM_SELECAO = "Selecione duas ou mais células: arraste o mouse ou use Shift+clique.";
export const MOTIVO_CABECALHO_E_CORPO = "Junte células do cabeçalho com o cabeçalho e do corpo com o corpo.";
export const MOTIVO_LINHA_INTEIRA = "Essa junção cobriria uma linha inteira da tabela. Deixe pelo menos uma célula solta em cada linha.";
export const MOTIVO_SEM_JUNCAO = "Coloque o cursor numa célula juntada para separá-la.";

// ---------------------------------------------------------------------------
// Onde o cursor ou a seleção está

interface CelulaNoEstado {
  /** Posição da célula no documento (antes dela). */
  pos: number;
  no: NoPM;
}

/** A tabela (a grade) onde o cursor está, com a posição dela e a de onde começam as linhas. */
function gradeDoCursor(state: EditorState): { no: NoPM; pos: number; inicio: number } | null {
  const { $from } = state.selection;
  for (let d = $from.depth; d >= 1; d--) {
    const no = $from.node(d);
    if (no.type.name === "table") return { no, pos: $from.before(d), inicio: $from.start(d) };
  }
  return null;
}

/** As células da seleção: as da seleção de células (arrastar o mouse, Shift+clique) ou a do cursor. */
export function celulasDaSelecao(state: EditorState): CelulaNoEstado[] {
  const sel = state.selection;
  if (sel instanceof CellSelection) {
    const lista: CelulaNoEstado[] = [];
    sel.forEachCell((no, pos) => lista.push({ no, pos }));
    return lista;
  }
  const $celula = cellAround(sel.$from);
  return $celula?.nodeAfter ? [{ no: $celula.nodeAfter, pos: $celula.pos }] : [];
}

/** O cabeçalho: quantas linhas, de cima para baixo, só têm células de cabeçalho (th). */
export function linhasDeCabecalho(grade: NoPM): number {
  let n = 0;
  while (n < grade.childCount) {
    let todas = grade.child(n).childCount > 0;
    grade.child(n).forEach((c) => {
      if (c.type.name !== "tableHeader") todas = false;
    });
    if (!todas) break;
    n++;
  }
  return n;
}

/** Alguma linha da tabela em que todo lugar está coberto por uma célula que começou acima? */
function temLinhaTodaCoberta(grade: NoPM): boolean {
  const mapa = TableMap.get(grade);
  for (let l = 0; l < mapa.height; l++) {
    let todaCoberta = true;
    for (let c = 0; c < mapa.width; c++) {
      const pos = mapa.map[l * mapa.width + c];
      if (l === 0 || mapa.map[(l - 1) * mapa.width + c] !== pos) {
        todaCoberta = false;
        break;
      }
    }
    if (todaCoberta) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Juntar

/**
 * A transação que junta as células selecionadas numa só, ou o motivo de não poder.
 * O texto das células juntadas fica junto, na ordem da leitura, separado por um
 * espaço: a célula do Apud é um parágrafo só (o modelo guarda um texto por célula),
 * então não dá para empilhar parágrafos como no Word.
 */
/** A largura de cada coluna da grade no editor (o "colwidth" das células, etapa 3l-1), ou null onde não há. */
export function largurasDaGrade(grade: NoPM): (number | null)[] {
  const mapa = TableMap.get(grade);
  return Array.from({ length: mapa.width }, (_, c) => {
    for (let l = 0; l < mapa.height; l++) {
      const pos = mapa.map[l * mapa.width + c];
      const w = (grade.nodeAt(pos)?.attrs.colwidth as (number | null)[] | null)?.[c - mapa.colCount(pos)];
      if (typeof w === "number" && w > 0) return w;
    }
    return null;
  });
}

function prepararJuncao(state: EditorState): { tr: Transaction } | { motivo: string } {
  const sel = state.selection;
  if (!(sel instanceof CellSelection) || sel.$anchorCell.pos === sel.$headCell.pos) return { motivo: MOTIVO_SEM_SELECAO };
  const grade = gradeDoCursor(state);
  if (!grade) return { motivo: MOTIVO_SEM_SELECAO };
  const rect = selectedRect(state);
  const { map } = rect;

  // As células de dentro do retângulo, na ordem da leitura.
  const vistas = new Set<number>();
  const celulas: CelulaNoEstado[] = [];
  for (let l = rect.top; l < rect.bottom; l++)
    for (let c = rect.left; c < rect.right; c++) {
      const pos = map.map[l * map.width + c];
      if (vistas.has(pos)) continue;
      vistas.add(pos);
      const no = rect.table.nodeAt(pos);
      if (no) celulas.push({ pos, no });
    }
  if (celulas.length < 2) return { motivo: MOTIVO_SEM_SELECAO };

  // Uma célula que passa para fora do retângulo não dá para juntar (o ProseMirror já alarga a
  // seleção para pegar as juntadas inteiras, então isto quase nunca acontece).
  for (const { pos } of celulas) {
    const r = map.findCell(pos);
    if (r.left < rect.left || r.right > rect.right || r.top < rect.top || r.bottom > rect.bottom) return { motivo: MOTIVO_SEM_SELECAO };
  }

  // Cabeçalho com cabeçalho, corpo com corpo (o cabeçalho se repete sozinho em cada página do PDF).
  const cab = linhasDeCabecalho(rect.table);
  if (rect.top < cab && rect.bottom > cab) return { motivo: MOTIVO_CABECALHO_E_CORPO };

  const tr = state.tr;
  const [primeira, ...outras] = celulas;
  const inicioDasLinhas = rect.tableStart;

  // O texto: o das células que têm algo, com um espaço entre elas.
  const partes = celulas.map((c) => c.no.firstChild?.content ?? Fragment.empty).filter((f) => f.size > 0);
  let texto = Fragment.empty;
  partes.forEach((f, i) => {
    texto = i === 0 ? f : texto.append(Fragment.from(state.schema.text(" "))).append(f);
  });

  // Apaga as outras células (de trás para frente, para as posições de antes não mudarem).
  for (const c of [...outras].reverse()) tr.delete(inicioDasLinhas + c.pos, inicioDasLinhas + c.pos + c.no.nodeSize);

  const posDaJuntada = inicioDasLinhas + primeira.pos;
  const antigo = primeira.no.firstChild;
  if (antigo && texto.size !== antigo.content.size) {
    tr.replaceWith(posDaJuntada + 2, posDaJuntada + 2 + antigo.content.size, texto);
  }
  // A juntada guarda a largura de cada coluna que cobre (3l-1), para nenhuma se perder.
  const larguras = largurasDaGrade(rect.table);
  tr.setNodeMarkup(posDaJuntada, undefined, {
    ...primeira.no.attrs,
    colspan: rect.right - rect.left,
    rowspan: rect.bottom - rect.top,
    ...(larguras.some((l) => l) ? { colwidth: larguras.slice(rect.left, rect.right) } : {}),
  });

  // Uma junção que cobre uma linha inteira deixaria a linha sem célula nenhuma.
  const nova = tr.doc.nodeAt(grade.pos);
  if (nova && temLinhaTodaCoberta(nova)) return { motivo: MOTIVO_LINHA_INTEIRA };

  tr.setSelection(new CellSelection(tr.doc.resolve(posDaJuntada)));
  return { tr };
}

export function podeJuntar(state: EditorState): Possibilidade {
  const r = prepararJuncao(state);
  return "tr" in r ? sim : nao(r.motivo);
}

export function juntarCelulas(state: EditorState): Transaction | null {
  const r = prepararJuncao(state);
  return "tr" in r ? r.tr.scrollIntoView() : null;
}

// ---------------------------------------------------------------------------
// Separar

/** A célula juntada onde o cursor está (ou a única célula selecionada), se estiver. */
function celulaJuntada(state: EditorState): CelulaNoEstado | null {
  const sel = state.selection;
  if (sel instanceof CellSelection && sel.$anchorCell.pos !== sel.$headCell.pos) return null;
  const celulas = celulasDaSelecao(state);
  if (celulas.length !== 1) return null;
  const { colspan, rowspan } = celulas[0].no.attrs;
  return colspan > 1 || rowspan > 1 ? celulas[0] : null;
}

export function podeSeparar(state: EditorState): Possibilidade {
  return celulaJuntada(state) ? sim : nao(MOTIVO_SEM_JUNCAO);
}

/** Separa a célula juntada nas células de antes (cada uma com o alinhamento da juntada; o texto fica na primeira). */
export function separarCelula(state: EditorState): Transaction | null {
  if (!celulaJuntada(state)) return null;
  let tr: Transaction | null = null;
  splitCell(state, (t) => {
    tr = t;
  });
  return tr;
}

// ---------------------------------------------------------------------------
// Alinhar

/**
 * O alinhamento das células da seleção: o valor, se é o mesmo em todas
 * (null = nenhum escolhido: vale o do modelo), ou "misto" se diferem.
 */
export function alinhamentoDaSelecao(state: EditorState): AlinhamentoDaCelula | null | "misto" {
  const celulas = celulasDaSelecao(state);
  if (!celulas.length) return null;
  const valores = new Set(celulas.map((c) => ((c.no.attrs.alinhamento as string | null) || null) as AlinhamentoDaCelula | null));
  return valores.size === 1 ? [...valores][0] : "misto";
}

/** Escreve o alinhamento em todas as células da seleção (ou na do cursor); null tira (volta ao do modelo). */
export function alinharCelulas(state: EditorState, alinhamento: AlinhamentoDaCelula | null): Transaction | null {
  if (alinhamento !== null && !(ALINHAMENTOS_DA_CELULA as readonly string[]).includes(alinhamento)) return null;
  const celulas = celulasDaSelecao(state);
  if (!celulas.length) return null;
  const tr = state.tr;
  for (const { pos, no } of celulas) tr.setNodeMarkup(pos, undefined, { ...no.attrs, alinhamento });
  return tr;
}

// ---------------------------------------------------------------------------
// Fio embaixo

/**
 * As linhas que o botão "Fio embaixo" mexe: as da seleção de células (todas) ou,
 * só com o cursor, a última linha que a célula cobre (o fio vai embaixo dela, também
 * quando ela é uma célula juntada para baixo).
 */
function linhasDoFio(state: EditorState): { grade: { no: NoPM; pos: number; inicio: number }; linhas: number[] } | null {
  const grade = gradeDoCursor(state);
  if (!grade) return null;
  const rect = selectedRect(state);
  const sel = state.selection;
  const varias = sel instanceof CellSelection;
  const linhas: number[] = [];
  for (let l = varias ? rect.top : rect.bottom - 1; l < rect.bottom; l++) linhas.push(l);
  return { grade, linhas };
}

/** Se todas as linhas do botão já têm fio embaixo. */
export function fioDaSelecao(state: EditorState): boolean {
  const alvo = linhasDoFio(state);
  return !!alvo && alvo.linhas.every((l) => !!alvo.grade.no.child(l).attrs.fio);
}

/** Liga o fio embaixo nas linhas da seleção; se todas já têm, desliga. */
export function ligarFio(state: EditorState): Transaction | null {
  const alvo = linhasDoFio(state);
  if (!alvo) return null;
  const ligar = !alvo.linhas.every((l) => !!alvo.grade.no.child(l).attrs.fio);
  const tr = state.tr;
  let pos = alvo.grade.inicio;
  alvo.grade.no.forEach((linha, _, i) => {
    if (alvo.linhas.includes(i)) tr.setNodeMarkup(pos, undefined, { ...linha.attrs, fio: ligar });
    pos += linha.nodeSize;
  });
  return tr;
}

// ---------------------------------------------------------------------------
// + Linha

/**
 * Acrescenta uma linha abaixo da linha do cursor (ou da seleção). Cada célula
 * nova copia o alinhamento da célula que está logo acima dela, como no Word.
 * O fio não vai junto.
 */
export function acrescentarLinhaAbaixo(state: EditorState): Transaction | null {
  const grade = gradeDoCursor(state);
  if (!grade) return null;
  const rect = selectedRect(state);
  const tr = addRow(state.tr, rect, rect.bottom);
  const nova = tr.doc.nodeAt(grade.pos);
  if (!nova) return tr;
  const mapa = TableMap.get(nova);
  const linhaNova = rect.bottom;
  const linhaDeCima = rect.bottom - 1;
  if (linhaNova >= mapa.height || linhaDeCima < 0) return tr;
  const vistas = new Set<number>();
  for (let c = 0; c < mapa.width; c++) {
    const pos = mapa.map[linhaNova * mapa.width + c];
    // Só as células que começam nesta linha (as juntadas de cima que desceram já têm o seu alinhamento).
    if (vistas.has(pos) || mapa.map[(linhaNova - 1) * mapa.width + c] === pos) continue;
    vistas.add(pos);
    const acima = nova.nodeAt(mapa.map[linhaDeCima * mapa.width + c]);
    const alinhamento = acima?.attrs.alinhamento as string | null | undefined;
    const celula = nova.nodeAt(pos);
    if (alinhamento && celula) tr.setNodeMarkup(grade.inicio + pos, undefined, { ...celula.attrs, alinhamento });
  }
  return tr;
}
