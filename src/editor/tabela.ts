// Os botões da barra da tabela (etapa 3f-2): juntar e separar células, alinhar,
// fio embaixo, "+ Linha" e a largura das colunas (3l-2). Funções puras sobre o estado do editor (ProseMirror),
// para poderem ser testadas sem navegador. Quem desenha os botões (Editor.tsx)
// só pergunta "pode?" e despacha a transação que estas funções devolvem.
//
// Todas as mudanças são uma transação só: um Ctrl+Z desfaz tudo de uma vez.

import { Fragment, type Node as NoPM } from "@tiptap/pm/model";
import { type EditorState, type Transaction } from "@tiptap/pm/state";
import { CellSelection, TableMap, addRow, cellAround, selectedRect, splitCell } from "@tiptap/pm/tables";
import { ALINHAMENTOS_DA_CELULA, type AlinhamentoDaCelula } from "../documento/modelo";
import { LARGURA_MINIMA_DA_COLUNA, conferirLarguras, larguraDaTabela } from "../documento/tabela";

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

/** O máximo de linhas de cabeçalho que a janelinha oferece (R27o-3); uma tabela que veio de fora pode ter mais. */
export const MAXIMO_DE_LINHAS_DO_CABECALHO = 3;
export const MOTIVO_CABECALHO_CORTA_A_CELULA = "Uma célula juntada passaria do cabeçalho para o corpo. Separe a célula antes.";
export const MOTIVO_SEM_TANTAS_LINHAS = "A tabela não tem tantas linhas.";

/** Se o cabeçalho pode ter estas linhas: elas existem, e nenhuma célula juntada atravessa a divisa com o corpo. */
export function podeTerCabecalhoDe(grade: NoPM, linhas: number): Possibilidade {
  const mapa = TableMap.get(grade);
  if (linhas > mapa.height) return nao(MOTIVO_SEM_TANTAS_LINHAS);
  for (let c = 0; linhas > 0 && linhas < mapa.height && c < mapa.width; c++)
    if (mapa.map[(linhas - 1) * mapa.width + c] === mapa.map[linhas * mapa.width + c]) return nao(MOTIVO_CABECALHO_CORTA_A_CELULA);
  return sim;
}

/** As primeiras `linhas` da tabela viram o cabeçalho, e as outras, o corpo (R27o-3). Null: não há o que mudar, ou não pode. */
export function porLinhasDeCabecalho(state: EditorState, posDoBloco: number, linhas: number): Transaction | null {
  const grade = gradeDoBloco(state, posDoBloco);
  if (!grade || !podeTerCabecalhoDe(grade.no, linhas).pode) return null;
  const { tableHeader, tableCell } = state.schema.nodes;
  const tr = state.tr;
  grade.no.forEach((linha, daLinha, l) =>
    linha.forEach((celula, daCelula) => {
      const tipo = l < linhas ? tableHeader : tableCell;
      // +1 entra na grade, e +1, na linha.
      if (celula.type !== tipo) tr.setNodeMarkup(grade.pos + 1 + daLinha + 1 + daCelula, tipo, celula.attrs);
    }),
  );
  return tr.docChanged ? tr : null;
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

/** Se a célula é do cabeçalho: das primeiras linhas, as que só têm células de cabeçalho. */
function noCabecalho(state: EditorState, pos: number): boolean {
  const $pos = state.doc.resolve(pos);
  return $pos.depth > 0 && $pos.node(-1).type.name === "table" && $pos.index(-1) < linhasDeCabecalho($pos.node(-1));
}

/**
 * As células em que "Pela vírgula" vale, das que estão escolhidas (R27e-2): as do corpo. O cabeçalho continua como estava, também
 * quando a pessoa seleciona a coluna inteira e ele é um número ("2024").
 */
export const celulasDaVirgula = (state: EditorState, celulas: readonly number[]): number[] => celulas.filter((p) => !noCabecalho(state, p));

/**
 * O alinhamento destas células (onde cada uma começa): o valor, se é o mesmo em todas (null = nenhum escolhido: vale o do modelo),
 * ou "misto" se diferem. Com o corpo todo "Pela vírgula", o cabeçalho, que não o leva, não conta.
 */
export function alinhamentoDasCelulas(state: EditorState, celulas: readonly number[]): AlinhamentoDaCelula | null | "misto" {
  const valoresDe = (quais: readonly number[]) => new Set(quais.map((p) => ((state.doc.nodeAt(p)?.attrs.alinhamento as string | null) || null) as AlinhamentoDaCelula | null));
  const valores = valoresDe(celulas);
  if (valores.size > 1 && valores.has("pela vírgula")) {
    const doCorpo = valoresDe(celulasDaVirgula(state, celulas));
    if (doCorpo.size === 1 && doCorpo.has("pela vírgula")) return "pela vírgula";
  }
  return valores.size === 0 ? null : valores.size === 1 ? [...valores][0] : "misto";
}

/** Escreve o alinhamento nestas células; null tira (volta ao do modelo). Sem o que mudar, null. */
export function alinharAsCelulas(state: EditorState, celulas: readonly number[], alinhamento: AlinhamentoDaCelula | null): Transaction | null {
  if (alinhamento !== null && !(ALINHAMENTOS_DA_CELULA as readonly string[]).includes(alinhamento)) return null;
  const quais = alinhamento === "pela vírgula" ? celulasDaVirgula(state, celulas) : celulas;
  if (!quais.length) return null;
  const tr = state.tr;
  for (const p of quais) {
    const no = state.doc.nodeAt(p);
    if (no) tr.setNodeMarkup(p, undefined, { ...no.attrs, alinhamento });
  }
  return tr;
}

/** O alinhamento das células da seleção (ou da do cursor). */
export const alinhamentoDaSelecao = (state: EditorState): AlinhamentoDaCelula | null | "misto" => alinhamentoDasCelulas(state, celulasDaSelecao(state).map((c) => c.pos));

/** Escreve o alinhamento em todas as células da seleção (ou na do cursor); null tira (volta ao do modelo). */
export const alinharCelulas = (state: EditorState, alinhamento: AlinhamentoDaCelula | null): Transaction | null => alinharAsCelulas(state, celulasDaSelecao(state).map((c) => c.pos), alinhamento);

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

// ---------------------------------------------------------------------------
// A largura das colunas pela tela (etapa 3l-2)
//
// O arquivo guarda a largura de cada coluna em porcentagem da largura do texto
// (3l-1). A tela muda essa lista de quatro jeitos: o campo "Esta coluna", o campo
// "A tabela", "Distribuir as colunas" e o arrasto da divisa. Todos dão listas que
// passam em conferirLarguras (cada uma de 1 a 100; a soma até 100), com uma casa.

/** A menor largura que o arrasto deixa uma coluna (a do arquivo é 1%): abaixo disto a coluna some da mão. */
export const LARGURA_MINIMA_NO_ARRASTO = 5;

const casa = (x: number) => Math.round(x * 10) / 10;
const entre = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

/** "30", "33,3": a porcentagem como a tela escreve (vírgula, uma casa no máximo). */
export const porcentagemEscrita = (x: number): string => String(casa(x)).replace(".", ",");

/** O que a pessoa escreveu no campo ("30", "30,5", "30 %", "30.5"): o número, ou null se não é um número. */
export function lerPorcentagem(texto: string): number | null {
  const limpo = texto.trim().replace(/\s*%$/, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(limpo)) return null;
  const n = Number(limpo);
  return Number.isFinite(n) ? n : null;
}

/**
 * Reparte "total" entre as colunas na proporção dos "pesos": nenhuma abaixo da
 * mínima do arquivo, uma casa em cada, e a soma exata (a sobra do arredondamento
 * fica na coluna mais larga).
 */
export function repartir(pesos: readonly number[], total: number): number[] {
  const n = pesos.length;
  if (!n) return [];
  const presas = new Set<number>();
  let saida: number[] = [];
  for (let mudou = true; mudou; ) {
    mudou = false;
    const livres = pesos.map((_, k) => k).filter((k) => !presas.has(k));
    const resto = total - presas.size * LARGURA_MINIMA_DA_COLUNA;
    const somaLivre = livres.reduce((a, k) => a + Math.max(0, pesos[k]), 0);
    saida = pesos.map((p, k) => (presas.has(k) ? LARGURA_MINIMA_DA_COLUNA : somaLivre > 0 ? (Math.max(0, p) * resto) / somaLivre : resto / livres.length));
    for (const k of livres)
      if (saida[k] < LARGURA_MINIMA_DA_COLUNA && livres.length > 1) {
        presas.add(k);
        mudou = true;
      }
  }
  saida = saida.map((l) => Math.max(LARGURA_MINIMA_DA_COLUNA, casa(l)));
  const sobra = casa(saida.reduce((a, b) => a + b, 0) - casa(total));
  if (sobra !== 0) {
    const k = saida.indexOf(Math.max(...saida));
    saida[k] = casa(saida[k] - sobra);
  }
  return saida;
}

/**
 * "Esta coluna: 30%": a coluna fica com o valor, e as outras dividem o resto
 * na proporção que tinham, para a tabela continuar da mesma largura. Se não
 * cabe, a tabela cresce (até a largura do texto).
 */
export function mudarUmaColuna(larguras: readonly number[], coluna: number, valor: number): number[] {
  const n = larguras.length;
  if (coluna < 0 || coluna >= n) return [...larguras];
  if (n === 1) return [casa(entre(valor, LARGURA_MINIMA_DA_COLUNA, 100))];
  const v = casa(entre(valor, LARGURA_MINIMA_DA_COLUNA, 100 - (n - 1) * LARGURA_MINIMA_DA_COLUNA));
  const total = Math.min(100, Math.max(larguraDaTabela(larguras), v + (n - 1) * LARGURA_MINIMA_DA_COLUNA));
  const outras = larguras.filter((_, k) => k !== coluna);
  const repartidas = repartir(outras, casa(total - v));
  const saida = [...repartidas];
  saida.splice(coluna, 0, v);
  return saida;
}

/**
 * As colunas selecionadas (revisão das fotos da R6c): cada uma fica com o valor, e as outras dividem o resto na proporção que
 * tinham, como em mudarUmaColuna. Com todas as colunas, cada uma fica com o valor (até caberem nos 100%).
 */
export function mudarColunas(larguras: readonly number[], colunas: readonly number[], valor: number): number[] {
  const n = larguras.length;
  const escolhidas = new Set(colunas.filter((c) => c >= 0 && c < n));
  const k = escolhidas.size;
  if (!k) return [...larguras];
  if (k === 1) return mudarUmaColuna(larguras, [...escolhidas][0], valor);
  if (k === n) return larguras.map(() => casa(entre(valor, LARGURA_MINIMA_DA_COLUNA, Math.floor((100 / n) * 10) / 10)));
  const v = casa(entre(valor, LARGURA_MINIMA_DA_COLUNA, Math.floor(((100 - (n - k) * LARGURA_MINIMA_DA_COLUNA) / k) * 10) / 10));
  const total = Math.min(100, Math.max(larguraDaTabela(larguras), k * v + (n - k) * LARGURA_MINIMA_DA_COLUNA));
  const repartidas = repartir(
    larguras.filter((_, i) => !escolhidas.has(i)),
    casa(total - k * v),
  );
  let j = 0;
  return larguras.map((_, i) => (escolhidas.has(i) ? v : repartidas[j++]));
}

/** "A tabela: 85%": todas as colunas crescem ou encolhem na mesma proporção. */
export function mudarATabela(larguras: readonly number[], total: number): number[] {
  const n = larguras.length;
  if (!n) return [];
  return repartir(larguras, casa(entre(total, n * LARGURA_MINIMA_DA_COLUNA, 100)));
}

/** "Distribuir as colunas": todas iguais, e a tabela fica da mesma largura (como no Word). */
export function distribuirColunas(larguras: readonly number[]): number[] {
  return repartir(larguras.map(() => 1), larguraDaTabela(larguras));
}

/**
 * O arrasto da divisa (borda 1 a n, da esquerda para a direita; a borda n é a da
 * direita da tabela), "delta" em porcentagem da largura do texto:
 *  - uma divisa do meio troca espaço entre as duas colunas vizinhas, e a tabela fica igual;
 *  - a borda da direita muda a última coluna, e com ela a tabela (até 100%).
 * A divisa cai sempre num número inteiro (30%, e não 30,47%), e nenhuma coluna fica
 * abaixo de LARGURA_MINIMA_NO_ARRASTO (a que já era mais estreita não encolhe mais).
 */
export function arrastarDivisa(larguras: readonly number[], borda: number, delta: number): number[] {
  const n = larguras.length;
  if (borda < 1 || borda > n) return [...larguras];
  const saida = [...larguras];
  const antes = larguras.slice(0, borda).reduce((a, b) => a + b, 0);
  if (borda < n) {
    const a = larguras[borda - 1];
    const c = larguras[borda];
    const inicio = antes - a;
    const fim = antes + c;
    const pos = entre(Math.round(antes + delta), inicio + Math.min(LARGURA_MINIMA_NO_ARRASTO, a), fim - Math.min(LARGURA_MINIMA_NO_ARRASTO, c));
    saida[borda - 1] = casa(pos - inicio);
    saida[borda] = casa(a + c - saida[borda - 1]);
    return saida;
  }
  const ultima = larguras[n - 1];
  const outras = antes - ultima;
  const pos = entre(Math.round(antes + delta), outras + Math.min(LARGURA_MINIMA_NO_ARRASTO, ultima), 100);
  saida[n - 1] = casa(pos - outras);
  return saida;
}

// --- No estado do editor

/** A grade (o nó "table") do bloco Tabela que começa em "posDoBloco", com a posição dela. */
export function gradeDoBloco(state: EditorState, posDoBloco: number): { no: NoPM; pos: number } | null {
  const bloco = state.doc.nodeAt(posDoBloco);
  if (!bloco) return null;
  let saida: { no: NoPM; pos: number } | null = null;
  bloco.forEach((filho, desloc) => {
    if (!saida && filho.type.name === "table") saida = { no: filho, pos: posDoBloco + 1 + desloc };
  });
  return saida;
}

/** A coluna onde o cursor está, se ele está numa célula dessa grade (numa célula juntada, a primeira coluna dela). */
export function colunaDoCursor(state: EditorState, posDaGrade: number): number | null {
  const $celula = cellAround(state.selection.$head);
  if (!$celula) return null;
  const grade = state.doc.nodeAt(posDaGrade);
  if (!grade || $celula.start(-1) !== posDaGrade + 1) return null;
  return TableMap.get(grade).findCell($celula.pos - (posDaGrade + 1)).left;
}

/**
 * Escreve as larguras em todas as células da grade (o "colwidth" de cada uma,
 * com a parte das colunas que ela cobre), numa transação só: um Ctrl+Z desfaz.
 * Null tira as larguras: a tabela volta a ser automática.
 */
export function porLarguras(state: EditorState, posDaGrade: number, larguras: readonly number[] | null): Transaction | null {
  const grade = state.doc.nodeAt(posDaGrade);
  if (!grade || grade.type.name !== "table") return null;
  const mapa = TableMap.get(grade);
  if (larguras && conferirLarguras(larguras, mapa.width) !== null) return null;
  const tr = state.tr;
  const vistas = new Set<number>();
  for (const celula of mapa.map) {
    if (vistas.has(celula)) continue;
    vistas.add(celula);
    const no = grade.nodeAt(celula)!;
    const c = mapa.colCount(celula);
    const colwidth = larguras ? larguras.slice(c, c + (Number(no.attrs.colspan) || 1)) : null;
    tr.setNodeMarkup(posDaGrade + 1 + celula, undefined, { ...no.attrs, colwidth });
  }
  return tr;
}
