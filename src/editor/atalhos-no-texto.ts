// Os atalhos da pessoa (R27e-1) no texto: cada fórmula leva no nó o que os atalhos dela valem hoje (`vale`), e quem desenha, exporta
// ou diz a fórmula em texto lê de lá. Aqui fica quem mantém isso certo: a cada mudança do texto, e quando a lista de atalhos muda.
//
// A lista é do trabalho, e quem a guarda é a tela dele. Só um trabalho fica aberto por vez.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { ehFormula, type NotaDeRodape } from "../documento/modelo";
import { NO_DA_EQUACAO, NO_DA_FORMULA, NO_DA_NOTA } from "../documento/tiptap";
import { comVale, valeDe, type Atalho } from "../equacoes/atalhos";
import type { FormulaEscrita } from "../equacoes/ler";

const NENHUM: readonly Atalho[] = [];
let doTrabalho: (() => readonly Atalho[]) | null = null;
/** Quem sabe os atalhos do trabalho aberto (a tela dele). Devolve como deixar de saber. */
export function ligarOsAtalhosDoTrabalho(ler: () => readonly Atalho[]): () => void {
  doTrabalho = ler;
  return () => {
    if (doTrabalho === ler) doTrabalho = null;
  };
}
/** Os atalhos do trabalho aberto. */
export const atalhosDaqui = (): readonly Atalho[] => doTrabalho?.() ?? NENHUM;
/** A fórmula com o que ela vale neste trabalho. */
export const comValeDaqui = <T extends FormulaEscrita>(f: T): T & FormulaEscrita => comVale(f, atalhosDaqui());

/** A nota com as fórmulas dela carimbadas. Se nada mudou, a mesma. */
export function notaComVale(nota: NotaDeRodape, atalhos: readonly Atalho[]): NotaDeRodape {
  let mudou = false;
  const trechos = nota.trechos.map((t) => {
    if (!ehFormula(t)) return t;
    const novo = comVale(t, atalhos);
    if (novo !== t) mudou = true;
    return novo;
  });
  return mudou ? { ...nota, trechos } : nota;
}

/** Põe na transação o que falta nas fórmulas entre `de` e `ate`. Devolve se mudou alguma. */
function carimbar(tr: Transaction, de: number, ate: number, atalhos: readonly Atalho[]): boolean {
  let mudou = false;
  const ver = (no: NoPM, pos: number) => {
    const { name } = no.type;
    if (name === NO_DA_FORMULA || name === NO_DA_EQUACAO) {
      const vale = valeDe(typeof no.attrs.formula === "string" ? no.attrs.formula : "", atalhos) ?? null;
      if ((no.attrs.vale ?? null) !== vale) (tr.setNodeAttribute(pos, "vale", vale), (mudou = true));
      return false;
    }
    if (name === NO_DA_NOTA) {
      const nota = no.attrs.dados as NotaDeRodape | null;
      if (!nota?.trechos) return false;
      const certa = notaComVale(nota, atalhos);
      if (certa !== nota) (tr.setNodeAttribute(pos, "dados", certa), (mudou = true));
      return false;
    }
    return true;
  };
  if (ate > de) tr.doc.nodesBetween(de, ate, ver);
  return mudou;
}

const chave = new PluginKey("apud-atalhos-no-texto");

/** O pedaço do texto que mudou: do primeiro ao último bloco diferente. */
function oQueMudou(antes: NoPM, agora: NoPM): { de: number; ate: number } | null {
  const de = antes.content.findDiffStart(agora.content);
  if (de === null) return null;
  const fim = antes.content.findDiffEnd(agora.content);
  return { de, ate: Math.min(agora.content.size, Math.max(de + 1, fim?.b ?? agora.content.size)) };
}

/** A cada mudança do texto, a fórmula que chegou (colada, digitada, desfeita) ganha o que os atalhos dela valem aqui. */
export const AtalhosNoTexto = Extension.create({
  name: "apudAtalhosNoTexto",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: chave,
        appendTransaction(trs, antes: EditorState, agora: EditorState) {
          if (!trs.some((tr) => tr.docChanged)) return null;
          const onde = oQueMudou(antes.doc, agora.doc);
          if (!onde) return null;
          const { tr } = agora;
          return carimbar(tr, onde.de, onde.ate, atalhosDaqui()) ? tr.setMeta("addToHistory", false) : null;
        },
      }),
    ];
  },
});

/** A lista de atalhos mudou: o texto inteiro se confere. Não é uma mudança da pessoa, e o desfazer não a vê. */
export function conferirOsAtalhos(view: EditorView) {
  if (view.isDestroyed) return;
  const { tr } = view.state;
  if (carimbar(tr, 0, tr.doc.content.size, atalhosDaqui())) view.dispatch(tr.setMeta("addToHistory", false));
}
