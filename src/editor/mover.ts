// Mudar um bloco de lugar (etapa 2d da v2): arrastar pela alça ⋮⋮ ou "Mover para cima / para baixo".
//
// Aqui fica só a conta, sem tela, para ser testada:
//  - de todas as lacunas entre os blocos (0 = antes do primeiro, n = depois do último), qual
//    fica mais perto do mouse (`lacunaDaSoltura`);
//  - onde desenhar a linha de mel (`alturaDaLinha`);
//  - o que mover (`podeMover`), para onde (`lacunaAoMover`) e a mudança no texto (`moverBloco`).
//
// Cada bloco anda sozinho, inclusive os títulos: arrastar um Título 1 não leva o texto de baixo.
// Ficam onde estão, por serem montados pelo Apud, a lista de Referências (que não tem alça) e as
// linhas de "Página nova" do modelo (que são só um desenho e acompanham o título sozinhas).
// Tudo o que depende da ordem (numeração dos títulos, citações numéricas, Estrutura, Prévia)
// se refaz sozinho, porque mover é uma mudança comum no texto.

import { Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { Node as NoPM } from "@tiptap/pm/model";
import { NO_DA_LISTA_DE_REFERENCIAS } from "../documento/tiptap";
import { acertarNoEnunciado, comOEnunciado, ehRotulo, enunciadoDoBloco, lacunaDoGrupo, temEnunciado } from "./enunciado";
import { acertarNoLugar, folhasInteiras } from "./pagina-deitada";

/** O espaço que um bloco ocupa na tela, de cima (topo) até embaixo (base), na mesma medida do mouse. */
export interface Faixa {
  topo: number;
  base: number;
}

/** Metade do espaço entre dois blocos (18 px), onde a linha de mel é desenhada. */
export const MEIA_MARGEM = 9;

/**
 * A lacuna de soltura para o mouse na altura `y`. A lacuna `k` fica antes do bloco `k`: com o mouse
 * na metade de cima de um bloco o bloco cai antes dele, na de baixo cai depois.
 */
export function lacunaDaSoltura(faixas: Faixa[], y: number): number {
  for (let k = 0; k < faixas.length; k++) {
    if (y < (faixas[k].topo + faixas[k].base) / 2) return k;
  }
  return faixas.length;
}

/** Soltar o bloco `de` na lacuna `lacuna` não muda nada (a lacuna é a de cima ou a de baixo dele). */
export const ficaNoMesmoLugar = (de: number, lacuna: number) => lacuna === de || lacuna === de + 1;

/** A altura da linha de mel: logo abaixo do bloco de cima (ou logo acima do primeiro). */
export function alturaDaLinha(faixas: Faixa[], lacuna: number, meiaMargem = MEIA_MARGEM): number | null {
  if (faixas.length === 0) return null;
  if (lacuna <= 0) return faixas[0].topo - meiaMargem;
  return faixas[Math.min(lacuna, faixas.length) - 1].base + meiaMargem;
}

/** O bloco pode ser movido? Só a lista de Referências, montada pelo Apud, fica no lugar. */
export const podeMover = (no: NoPM | null | undefined): boolean => !!no && no.type.name !== NO_DA_LISTA_DE_REFERENCIAS;

/**
 * A lacuna para onde o bloco `de` vai ao "subir" ou "descer" um lugar. Nulo no primeiro bloco
 * (não sobe) e no último (não desce).
 */
export function lacunaAoMover(de: number, quantos: number, sentido: "cima" | "baixo"): number | null {
  if (sentido === "cima") return de > 0 ? de - 1 : null;
  return de < quantos - 1 ? de + 2 : null;
}

/** Onde o bloco fica, na ordem dos blocos, depois de ser solto na lacuna. */
export const indiceDepoisDeMover = (de: number, lacuna: number) => (lacuna > de ? lacuna - 1 : lacuna);

/** A mudança no texto que leva o bloco `de` para a lacuna `lacuna`. Nula se nada muda ou se o bloco não pode ser movido. */
export function moverBloco(estado: EditorState, de: number, lacuna: number): Transaction | null {
  const { doc } = estado;
  if (temEnunciado(doc) && de >= 0 && de < doc.childCount) {
    // R27c: o primeiro bloco de um enunciado leva o rótulo e o resto; os outros andam sozinhos, e nada para entre o rótulo e o texto.
    const g = comOEnunciado(doc, de, de);
    if (g.primeiro !== g.ultimo) return moverGrupo(estado, g.primeiro, g.ultimo, lacuna);
    const dono = donoDe(doc, de);
    lacuna = lacunaDoGrupo(doc, de, de, lacuna);
    const tr = levarBloco(estado, de, lacuna);
    const onde = indiceDepoisDeMover(de, lacuna);
    return tr && acertarNoEnunciado(acertarNoLugar(tr, onde, onde), onde, onde, dono);
  }
  const tr = levarBloco(estado, de, lacuna);
  const onde = indiceDepoisDeMover(de, lacuna);
  // R26a: deitado entre dois deitados, em pé entre dois em pé.
  return tr && acertarNoLugar(tr, onde, onde);
}

/** O rótulo do enunciado em que o bloco está. */
const donoDe = (doc: NoPM, indice: number): NoPM | null => {
  const e = enunciadoDoBloco(doc, indice);
  return e && doc.child(e.rotulo);
};

function levarBloco(estado: EditorState, de: number, lacuna: number): Transaction | null {
  const doc = estado.doc;
  if (de < 0 || de >= doc.childCount || lacuna < 0 || lacuna > doc.childCount) return null;
  if (ficaNoMesmoLugar(de, lacuna)) return null;
  const no = doc.child(de);
  if (!podeMover(no)) return null;

  const inicio = (indice: number) => {
    let pos = 0;
    for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
    return pos;
  };
  const posDe = inicio(de);
  const posLacuna = inicio(lacuna);
  const tr = estado.tr;
  // Põe a cópia no destino e depois apaga o original. Uma só mudança: o Ctrl+Z desfaz tudo.
  tr.insert(posLacuna, no);
  const novaPos = lacuna > de ? posLacuna - no.nodeSize : posLacuna;
  if (lacuna > de) tr.delete(posDe, posDe + no.nodeSize);
  else tr.delete(posDe + no.nodeSize, posDe + 2 * no.nodeSize);
  // O cursor vai para dentro do bloco movido, que continua sendo o bloco ativo.
  tr.setSelection(Selection.near(tr.doc.resolve(Math.min(novaPos + 1, tr.doc.content.size)), 1));
  return tr.scrollIntoView();
}

/** Os blocos de cima que a seleção toca (do primeiro ao último), na ordem do texto. */
export function indicesDosBlocosDaSelecao(estado: EditorState): { primeiro: number; ultimo: number } {
  const { from, to } = estado.selection;
  const doc = estado.doc;
  return { primeiro: doc.resolve(from).index(0), ultimo: doc.resolve(Math.max(from, to)).index(0) };
}

/**
 * Sobe ou desce de um lugar o bloco do cursor ou todos os blocos selecionados juntos (M-11): quem está do lado de
 * fora passa para o outro lado do grupo. Uma só mudança no texto (o Ctrl+Z desfaz tudo); a seleção continua nos
 * mesmos blocos. Nulo se o grupo já está na ponta ou se algum bloco não pode ser movido.
 */
export function moverSelecao(estado: EditorState, sentido: "cima" | "baixo"): Transaction | null {
  const { primeiro, ultimo } = indicesDosBlocosDaSelecao(estado);
  return moverUmLugar(estado, primeiro, ultimo, sentido);
}

/** A lacuna para onde o grupo vai ao subir ou descer um lugar, num trabalho com enunciados (R27c): ele passa por um enunciado inteiro de uma vez. */
function lacunaAoLado(doc: NoPM, primeiro: number, ultimo: number, sentido: "cima" | "baixo"): number {
  const levaRotulo = ehRotulo(doc.child(primeiro));
  if (sentido === "cima") {
    const acima = levaRotulo ? enunciadoDoBloco(doc, primeiro - 1) : null;
    // O bloco comum que sobe até o primeiro bloco de um enunciado passa para cima do rótulo: no lugar do primeiro, ele levaria o enunciado
    // todo na vez seguinte, e não sairia mais.
    return acima ? acima.rotulo : ehRotulo(doc.maybeChild(primeiro - 2)) ? primeiro - 2 : primeiro - 1;
  }
  if (!ehRotulo(doc.child(ultimo + 1))) return ultimo + 2;
  // Embaixo começa um enunciado: outro enunciado passa por ele todo; um bloco comum entra depois do primeiro bloco dele.
  return levaRotulo ? enunciadoDoBloco(doc, ultimo + 1)!.ultimo + 1 : ultimo + 3;
}

/** O mesmo que `moverSelecao`, para os blocos `primeiro` a `ultimo`. */
export function moverUmLugar(estado: EditorState, primeiro: number, ultimo: number, sentido: "cima" | "baixo"): Transaction | null {
  const doc = estado.doc;
  const comEnunciado = temEnunciado(doc);
  if (comEnunciado) ({ primeiro, ultimo } = comOEnunciado(doc, primeiro, ultimo));
  for (let i = primeiro; i <= ultimo; i++) if (!podeMover(doc.child(i))) return null;
  const vizinho = sentido === "cima" ? primeiro - 1 : ultimo + 1;
  if (vizinho < 0 || vizinho >= doc.childCount || !podeMover(doc.child(vizinho))) return null;
  if (comEnunciado) {
    const tr = moverGrupo(estado, primeiro, ultimo, lacunaAoLado(doc, primeiro, ultimo, sentido));
    if (!tr || primeiro !== ultimo) return tr;
    const no = tr.selection.$from.index(0);
    return cobrir(tr, no, no);
  }
  // Quem se mexe no texto é o vizinho, mas quem muda de lugar é a seleção: a folha deitada (R26a) se acerta por ela.
  const tr = levarBloco(estado, vizinho, sentido === "cima" ? ultimo + 1 : primeiro);
  if (!tr) return null;
  // O grupo andou um lugar: a seleção cobre os mesmos blocos, agora um índice para o lado.
  const passo = sentido === "cima" ? -1 : 1;
  acertarNoLugar(tr, primeiro + passo, ultimo + passo, folhasInteiras(doc, primeiro, ultimo));
  return cobrir(tr, primeiro + passo, ultimo + passo);
}

/** Põe a seleção em cima dos blocos `primeiro` a `ultimo`. */
function cobrir(tr: Transaction, primeiro: number, ultimo: number): Transaction {
  const novo = tr.doc;
  const inicio = (indice: number) => {
    let pos = 0;
    for (let i = 0; i < indice; i++) pos += novo.child(i).nodeSize;
    return pos;
  };
  const de = Math.min(inicio(primeiro) + 1, novo.content.size);
  const ate = Math.min(inicio(ultimo + 1) - 1, novo.content.size);
  return tr.setSelection(TextSelection.between(novo.resolve(de), novo.resolve(Math.max(de, ate))));
}

/**
 * Os blocos que a alça do bloco `de` leva ao arrastar (R9a, W5): todos os da seleção, se ela cobre mais de um bloco e a
 * alça é de um deles; senão, só o da alça. O primeiro bloco de um enunciado leva o enunciado todo (R27c).
 */
export function blocosDoArrasto(estado: EditorState, de: number): { primeiro: number; ultimo: number } {
  const { primeiro, ultimo } = daAlca(estado, de);
  return comOEnunciado(estado.doc, primeiro, ultimo);
}

function daAlca(estado: EditorState, de: number): { primeiro: number; ultimo: number } {
  if (estado.selection.empty) return { primeiro: de, ultimo: de };
  const { primeiro, ultimo } = indicesDosBlocosDaSelecao(estado);
  return primeiro < ultimo && de >= primeiro && de <= ultimo ? { primeiro, ultimo } : { primeiro: de, ultimo: de };
}

/** Soltar o grupo `primeiro`…`ultimo` na lacuna não muda nada (a lacuna é a de cima, a de baixo ou uma de dentro dele). */
export const grupoFicaNoLugar = (primeiro: number, ultimo: number, lacuna: number) => lacuna >= primeiro && lacuna <= ultimo + 1;

/**
 * Leva os blocos `primeiro`…`ultimo` juntos, na ordem, para a lacuna (W5): uma só mudança no texto (o Ctrl+Z desfaz
 * tudo), e a seleção continua cobrindo os mesmos blocos. Um bloco só é o mesmo que `moverBloco`. Nulo se nada muda ou
 * se algum bloco do grupo não pode ser movido.
 */
export function moverGrupo(estado: EditorState, primeiro: number, ultimo: number, lacuna: number): Transaction | null {
  if (primeiro === ultimo) return moverBloco(estado, primeiro, lacuna);
  const doc = estado.doc;
  const comEnunciado = temEnunciado(doc) && primeiro >= 0 && ultimo < doc.childCount;
  if (comEnunciado) {
    ({ primeiro, ultimo } = comOEnunciado(doc, primeiro, ultimo));
    lacuna = lacunaDoGrupo(doc, primeiro, ultimo, lacuna);
  }
  const dono = comEnunciado ? donoDe(doc, primeiro) : null;
  if (primeiro < 0 || ultimo >= doc.childCount || primeiro > ultimo || lacuna < 0 || lacuna > doc.childCount) return null;
  if (grupoFicaNoLugar(primeiro, ultimo, lacuna)) return null;
  const nos: NoPM[] = [];
  for (let i = primeiro; i <= ultimo; i++) {
    if (!podeMover(doc.child(i))) return null;
    nos.push(doc.child(i));
  }
  const inicio = (indice: number) => {
    let pos = 0;
    for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
    return pos;
  };
  const de = inicio(primeiro);
  const ate = inicio(ultimo + 1);
  const tr = estado.tr.delete(de, ate);
  const destino = tr.mapping.map(inicio(lacuna));
  tr.insert(destino, nos);
  const novo = lacuna > ultimo ? lacuna - nos.length : lacuna;
  acertarNoLugar(tr, novo, novo + nos.length - 1, folhasInteiras(doc, primeiro, ultimo));
  if (comEnunciado) acertarNoEnunciado(tr, novo, novo + nos.length - 1, dono);
  const fim = destino + (ate - de);
  return tr.setSelection(TextSelection.between(tr.doc.resolve(destino + 1), tr.doc.resolve(fim - 1))).scrollIntoView();
}
