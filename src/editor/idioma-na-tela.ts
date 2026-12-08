// Marcar o idioma de um trecho no texto (3n-4d). A marca (`IdiomaDoTrechoNoEditor`, idioma-do-trecho.ts) já ia e voltava
// pelo arquivo desde a 3n-3b; aqui estão as contas puras de pôr, trocar e tirar, para testar sem navegador. A janelinha
// (JanelinhaDoIdioma.tsx) e o atalho (ehAtalhoDoIdioma, telas/atalhos.ts) só chamam estas funções.
//
// Sem seleção, vale a palavra do cursor, ou o trecho já marcado onde o cursor está. Com seleção, vale o selecionado, sem
// os espaços das pontas; diferente do termo do índice, a seleção pode atravessar parágrafos (uma citação em outro
// idioma costuma ter mais de um).

import { getMarkRange } from "@tiptap/core";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { MARCA_DO_IDIOMA } from "../documento/tiptap";
import { IDIOMAS_DO_APUD } from "../modelos/palavras-dos-idiomas";

export interface TrechoDoIdioma {
  from: number;
  to: number;
  /** O texto marcado, como está no trabalho. */
  texto: string;
  /** O idioma que o trecho já tem (o código, "fr"), ou null quando ainda não está marcado. */
  idioma: string | null;
}

export type ResultadoDoTrechoDoIdioma = { ok: true; trecho: TrechoDoIdioma } | { ok: false; motivo: string };

const MOTIVO_DO_LUGAR = "Aqui o idioma não se marca: escolha um trecho do texto.";
const MOTIVO_SEM_PALAVRA = "Ponha o cursor numa palavra, ou selecione o trecho.";

const ehLetraOuNumero = (c: string) => /[\p{L}\p{N}]/u.test(c);

/** O código do idioma da marca de um pedaço, se for um dos seis do Apud. */
const idiomaDaMarca = (attrs: Record<string, unknown>): string | null => (typeof attrs.idioma === "string" && IDIOMAS_DO_APUD.some((i) => i.codigo === attrs.idioma) ? attrs.idioma : null);

/** O trecho que a marca vai cobrir (ou já cobre) a partir da seleção de agora. */
export function trechoDoIdioma(state: EditorState): ResultadoDoTrechoDoIdioma {
  const tipo = state.schema.marks[MARCA_DO_IDIOMA];
  const sel = state.selection;
  if (!tipo || !(sel instanceof TextSelection)) return { ok: false, motivo: MOTIVO_DO_LUGAR };
  let { from, to } = sel;
  if (!sel.empty) {
    // Espaços nas pontas não fazem parte do trecho.
    const texto = state.doc.textBetween(from, to, " ", "￼");
    from += texto.length - texto.trimStart().length;
    to -= texto.length - texto.trimEnd().length;
  } else {
    // O cursor dentro do trecho já marcado, no fim dele ou no começo dele (um Home na epígrafe, por exemplo).
    const aqui = sel.$from.marks().find((m) => m.type === tipo) ?? sel.$from.nodeBefore?.marks.find((m) => m.type === tipo) ?? sel.$from.nodeAfter?.marks.find((m) => m.type === tipo);
    const noFim = !!sel.$from.nodeBefore?.marks.some((m) => m.type === tipo);
    const marcado = aqui
      ? getMarkRange(sel.$from, tipo, aqui.attrs) ?? (noFim ? getMarkRange(state.doc.resolve(from - 1), tipo, aqui.attrs) : getMarkRange(state.doc.resolve(from + 1), tipo, aqui.attrs))
      : null;
    if (marcado) ({ from, to } = marcado);
    else {
      const pai = sel.$from.parent;
      if (!pai.isTextblock) return { ok: false, motivo: MOTIVO_SEM_PALAVRA };
      const inicio = sel.$from.start();
      const texto = pai.textBetween(0, pai.content.size, undefined, "￼");
      let i = sel.$from.parentOffset;
      let j = i;
      while (i > 0 && ehLetraOuNumero(texto[i - 1])) i--;
      while (j < texto.length && ehLetraOuNumero(texto[j])) j++;
      if (i === j) return { ok: false, motivo: MOTIVO_SEM_PALAVRA };
      from = inicio + i;
      to = inicio + j;
    }
  }
  const texto = state.doc.textBetween(from, to, " ", "￼");
  if (!texto.trim() || from >= to) return { ok: false, motivo: MOTIVO_SEM_PALAVRA };
  // Todo parágrafo tocado precisa aceitar a marca (o termo do glossário, por exemplo, não aceita).
  let aceita = true;
  let atual: string | null = null;
  state.doc.nodesBetween(from, to, (no) => {
    if (no.isTextblock && !no.type.allowsMarkType(tipo)) aceita = false;
    const m = no.marks.find((x) => x.type === tipo);
    if (m && atual === null) atual = idiomaDaMarca(m.attrs);
    return true;
  });
  if (!aceita) return { ok: false, motivo: MOTIVO_DO_LUGAR };
  return { ok: true, trecho: { from, to, texto, idioma: atual } };
}

/** Põe (ou troca) o idioma do trecho. Um código fora dos seis não marca nada. */
export function marcarIdioma(state: EditorState, trecho: Pick<TrechoDoIdioma, "from" | "to">, codigo: string): Transaction | null {
  const tipo = state.schema.marks[MARCA_DO_IDIOMA];
  if (!tipo || !IDIOMAS_DO_APUD.some((i) => i.codigo === codigo)) return null;
  return state.tr.removeMark(trecho.from, trecho.to, tipo).addMark(trecho.from, trecho.to, tipo.create({ idioma: codigo }));
}

/** Tira a marca do trecho. */
export function tirarIdioma(state: EditorState, trecho: Pick<TrechoDoIdioma, "from" | "to">): Transaction | null {
  const tipo = state.schema.marks[MARCA_DO_IDIOMA];
  return tipo ? state.tr.removeMark(trecho.from, trecho.to, tipo) : null;
}
