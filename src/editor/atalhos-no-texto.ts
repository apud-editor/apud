// Os atalhos da pessoa (R27e-1) no texto: cada fórmula leva no nó o que os atalhos dela valem hoje (`vale`), e quem desenha, exporta
// ou diz a fórmula em texto lê de lá. Aqui fica quem mantém isso certo: a cada mudança do texto, e quando a lista de atalhos muda.
//
// A lista é do trabalho, e quem a guarda é a tela dele. Só um trabalho fica aberto por vez.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { mapearFormulas } from "../documento/atalhos";
import { ehFormula, type NotaDeRodape, type TrechoDoResumo } from "../documento/modelo";
import { NO_DA_EQUACAO, NO_DA_FORMULA, NO_DA_NOTA } from "../documento/tiptap";
import { comVale, valeDe, type Atalho } from "../equacoes/atalhos";
import type { MudancaDosAtalhos, Reescrita } from "../equacoes/lista-de-atalhos";
import { ATALHO_SEM_FIM, type FormulaEscrita } from "../equacoes/ler";

const NENHUM: readonly Atalho[] = [];
let doTrabalho: (() => readonly Atalho[]) | null = null;
let mudarDoTrabalho: ((m: MudancaDosAtalhos) => void) | null = null;
/** Quem sabe os atalhos do trabalho aberto, e quem os muda (a tela dele). Devolve como deixar de saber. */
export function ligarOsAtalhosDoTrabalho(ler: () => readonly Atalho[], mudar: ((m: MudancaDosAtalhos) => void) | null = null): () => void {
  doTrabalho = ler;
  mudarDoTrabalho = mudar;
  return () => {
    if (doTrabalho === ler) doTrabalho = mudarDoTrabalho = null;
  };
}
/** Muda a lista de atalhos do trabalho aberto. Sem trabalho (o Editor de modelo), não há o que mudar. */
export const mudarOsAtalhosDaqui = (m: MudancaDosAtalhos): boolean => (mudarDoTrabalho?.(m), !!mudarDoTrabalho);
export const daParaMudarOsAtalhos = (): boolean => !!mudarDoTrabalho;
/** Os atalhos do trabalho aberto. */
export const atalhosDaqui = (): readonly Atalho[] => doTrabalho?.() ?? NENHUM;
/** A fórmula com o que ela vale neste trabalho. */
export const comValeDaqui = <T extends FormulaEscrita>(f: T): T & FormulaEscrita => comVale(f, atalhosDaqui());

/**
 * A fórmula que se cola: o atalho dela continua atalho só se aqui ele quer dizer a mesma coisa. Noutro trabalho, sem ele ou com outro
 * de mesmo nome, ela entra por extenso.
 */
export function formulaColada({ formula, vale }: FormulaEscrita): FormulaEscrita {
  if (vale === undefined || vale.startsWith(ATALHO_SEM_FIM) || valeDe(formula, atalhosDaqui()) === vale) return comValeDaqui({ formula });
  return { formula: vale };
}

/** A nota que se cola, em JSON, com as fórmulas dela conferidas do mesmo jeito. O que não se lê fica como veio: quem confere a nota a recusa. */
export function notaComAsFormulasDaqui(json: string | null): string | null {
  if (!json?.includes('"vale"')) return json;
  try {
    return JSON.stringify(mapearFormulas(JSON.parse(json), formulaColada));
  } catch {
    return json;
  }
}

/** A mudança do texto veio da lista de atalhos, e não de quem escreve: quem guarda o texto do campo já o tem assim. */
export const PELOS_ATALHOS = "apud-pelos-atalhos";

const quemOuve = new Set<(reescrever: Reescrita | null) => void>();
/** Chama `f` quando a lista de atalhos muda, com o que muda no código das fórmulas (o nome novo de um atalho, o que saiu). */
export function ouvirOsAtalhos(f: (reescrever: Reescrita | null) => void): () => void {
  quemOuve.add(f);
  return () => void quemOuve.delete(f);
}
/** A lista já mudou (`atalhosDaqui` diz a nova): cada texto aberto confere as fórmulas dele. */
export function avisarOsAtalhos(reescrever: Reescrita | null = null) {
  for (const f of [...quemOuve]) f(reescrever);
}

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

/** O título curto que se cola (R27o-3), com as fórmulas dele conferidas do mesmo jeito. */
export const tituloCurtoDaqui = (trechos: TrechoDoResumo[] | undefined): TrechoDoResumo[] | undefined => trechos && mapearFormulas(trechos, formulaColada);

/** Muda as fórmulas do título curto de uma ilustração (R27o-3), que fica num atributo dela. Devolve se mudou alguma. */
function mudarOTituloCurto(tr: Transaction, no: NoPM, pos: number, fazer: (f: FormulaEscrita) => FormulaEscrita): boolean {
  const curto = no.attrs.tituloCurto as TrechoDoResumo[] | null | undefined;
  if (!curto) return false;
  const novo = mapearFormulas(curto, fazer);
  if (novo === curto) return false;
  tr.setNodeAttribute(pos, "tituloCurto", novo);
  return true;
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
    if (mudarOTituloCurto(tr, no, pos, (f) => comVale(f, atalhos))) mudou = true;
    return true;
  };
  if (ate > de) tr.doc.nodesBetween(de, ate, ver);
  return mudou;
}

/** Muda o código de cada fórmula do texto, também nas notas. O que elas valem se acerta sozinho, logo depois. */
export function reescreverNoTexto(tr: Transaction, reescrever: Reescrita) {
  const comOutroCodigo = (f: FormulaEscrita): FormulaEscrita => {
    const formula = reescrever(f.formula);
    return formula === f.formula ? f : { ...f, formula };
  };
  tr.doc.descendants((no, pos) => {
    const { name } = no.type;
    if (name === NO_DA_FORMULA || name === NO_DA_EQUACAO) {
      const codigo = typeof no.attrs.formula === "string" ? no.attrs.formula : "";
      const novo = reescrever(codigo);
      if (novo !== codigo) tr.setNodeAttribute(pos, "formula", novo);
      return false;
    }
    if (name !== NO_DA_NOTA) {
      mudarOTituloCurto(tr, no, pos, comOutroCodigo);
      return true;
    }
    const nota = no.attrs.dados as NotaDeRodape | null;
    if (!nota?.trechos) return false;
    const nova = mapearFormulas(nota, comOutroCodigo);
    if (nova !== nota) tr.setNodeAttribute(pos, "dados", nova);
    return false;
  });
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
export const AtalhosNoTexto = Extension.create<{ comHistoricoProprio: boolean }>({
  name: "apudAtalhosNoTexto",
  addOptions() {
    // Num campo da Abertura ou numa nota: a mudança dos atalhos não entra no histórico dele, e o campo se acerta sozinho.
    return { comHistoricoProprio: false };
  },
  addProseMirrorPlugins() {
    const { comHistoricoProprio } = this.options;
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
        view: (view) => {
          const parar = ouvirOsAtalhos((reescrever) => {
            if (view.isDestroyed) return;
            if (comHistoricoProprio && reescrever) {
              const { tr } = view.state;
              reescreverNoTexto(tr, reescrever);
              if (tr.docChanged) view.dispatch(tr.setMeta("addToHistory", false).setMeta(PELOS_ATALHOS, true));
            }
            conferirOsAtalhos(view);
          });
          return { destroy: parar };
        },
      }),
    ];
  },
});

/** A lista de atalhos mudou: o texto inteiro se confere. Não é uma mudança da pessoa, e o desfazer não a vê. */
export function conferirOsAtalhos(view: EditorView) {
  if (view.isDestroyed) return;
  const { tr } = view.state;
  if (carimbar(tr, 0, tr.doc.content.size, atalhosDaqui())) view.dispatch(tr.setMeta("addToHistory", false).setMeta(PELOS_ATALHOS, true));
}
