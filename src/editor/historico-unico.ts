// Um desfazer só (R6k-2): o Ctrl+Z que desfaz a mudança de configuração como desfaz uma letra (`reforma-decisoes-ux.md`,
// seção 7).
//
// O texto já tinha o histórico do editor (o do ProseMirror). As escolhas do trabalho (o tamanho em "todos os iguais", a
// margem, as Escolhas do autor, o modelo) ficavam fora dele, e o Ctrl+Z depois delas desfazia a última coisa escrita.
// Agora cada mudança de configuração entra no MESMO histórico, como um passo que não mexe no texto (`PassoDoApud`): ele
// guarda como a configuração estava antes e como ficou. Desfazer o passo devolve o "antes"; refazer, o "depois". A ordem
// é uma só, misturando texto e configuração, e uma mudança nova depois de desfazer apaga o que havia para refazer, como
// em qualquer mudança de texto.
//
// O que a tela faz com o "antes" e o "depois" (pôr o modelo, as escolhas, a pergunta do "O modelo mudou") é dela: o
// editor só guarda e devolve (`ligarAConfiguracao`). Cada mudança de configuração é um passo sozinho: ela fecha o grupo
// da digitação de antes e o da digitação de depois. O "só este" (a exceção gravada no bloco) também vira um passo
// sozinho, com uma marca (`despacharComoPasso`), para o "Desfazer" dos avisos desfazer só a mudança dele.
//
// Nada disto vai para o arquivo: o histórico vive enquanto o trabalho está aberto.

import { Extension } from "@tiptap/core";
import type { Node as NoDoPM, Schema } from "@tiptap/pm/model";
import { closeHistory, history, redoDepth, redoNoScroll, undoDepth, undoNoScroll } from "@tiptap/pm/history";
import { PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Step, StepMap, StepResult } from "@tiptap/pm/transform";
import type { EditorView } from "@tiptap/pm/view";

/** Um grupo de passos que podem deixar de valer juntos (no Editor de modelo, "Salvar" zera as regras). */
export interface GeracaoDosPassos {
  valida: boolean;
}

/** A geração de quem nunca zera (o trabalho). */
const SEMPRE = Object.freeze({ valida: true }) as GeracaoDosPassos;

/**
 * Um passo do Apud no histórico do editor: não muda o texto. Com `antes` e `depois`, é uma mudança de configuração;
 * sem eles, é só a marca de uma mudança do texto (para o "Desfazer" de um aviso achá-la). Desfeito, ele vira o inverso
 * (o "antes" passa a ser o "depois"): é assim que o histórico devolve a configuração de antes.
 */
export class PassoDoApud extends Step {
  constructor(
    readonly marca: number,
    readonly antes: unknown,
    readonly depois: unknown,
    readonly geracao: GeracaoDosPassos = SEMPRE,
  ) {
    super();
  }
  /** Uma mudança de configuração (e não só a marca). */
  get configuracao(): boolean {
    return this.depois !== undefined;
  }
  apply(doc: NoDoPM) {
    return StepResult.ok(doc);
  }
  getMap() {
    return StepMap.empty;
  }
  invert() {
    return new PassoDoApud(this.marca, this.depois, this.antes, this.geracao);
  }
  map() {
    return this;
  }
  toJSON() {
    // Nunca vai para o arquivo (o histórico não é gravado); a marca basta para reconhecê-lo.
    return { stepType: ID_DO_PASSO, marca: this.marca };
  }
  static fromJSON(_schema: Schema, json: { marca: number }) {
    return new PassoDoApud(json.marca, undefined, undefined);
  }
}

const ID_DO_PASSO = "apud-passo";
try {
  Step.jsonID(ID_DO_PASSO, PassoDoApud);
} catch {
  // Já registrado (o módulo foi lido de novo, no recarregar do vite): o primeiro vale.
}

/** O "Desfazer" de um aviso quando a pessoa já fez outra mudança depois: ele não desfaz a outra. */
export const FRASE_DO_DESFAZER_RECUSADO = "Você já fez outra mudança depois desta. Use Ctrl+Z para desfazer na ordem.";

let ultima = 0;
/** A marca da última mudança guardada no histórico (as marcas só crescem). */
export const ultimaMarca = () => ultima;

/** Quando há passos de uma geração zerada, o "pode desfazer" precisa olhar além do primeiro. */
let haGeracaoZerada = false;
/** "Salvar" no Editor de modelo: os passos desta geração deixam de valer. Devolve a geração nova. */
export function zerarGeracao(g: GeracaoDosPassos): GeracaoDosPassos {
  if (g !== SEMPRE) {
    g.valida = false;
    haGeracaoZerada = true;
  }
  return { valida: true };
}

/** A transação de um Ctrl+Z ou Ctrl+Y daqui leva esta marca (com "desfazer" ou "refazer"). */
const CHAVE_DO_ANDAR = new PluginKey("apudAndarNoHistorico");

const passosDoApud = (tr: Transaction): PassoDoApud[] => tr.steps.filter((s): s is PassoDoApud => s instanceof PassoDoApud);
const soPassosDoApud = (tr: Transaction) => tr.steps.length > 0 && tr.steps.every((s) => s instanceof PassoDoApud);
/** Um evento só com passos que não valem mais: o desfazer passa por ele sem parar. */
const soPassosZerados = (tr: Transaction) => soPassosDoApud(tr) && passosDoApud(tr).every((p) => !p.geracao.valida);

/** O que o próximo Ctrl+Z (ou Ctrl+Y) faria, sem fazer. */
function espiar(state: EditorState, refazer: boolean): Transaction | null {
  let tr: Transaction | null = null;
  (refazer ? redoNoScroll : undoNoScroll)(state, (t) => {
    tr = t;
  });
  return tr;
}

/** Acerta a transação do histórico antes de despachar: só a configuração não mexe no cursor nem na rolagem. */
function preparar(tr: Transaction, state: EditorState, refazer: boolean): Transaction {
  tr.setMeta(CHAVE_DO_ANDAR, refazer ? "refazer" : "desfazer");
  // O histórico põe o cursor onde ele estava quando a mudança foi feita; numa mudança só de configuração, ele fica
  // onde está agora (o texto não mudou), e a tela não rola.
  if (soPassosDoApud(tr)) return tr.setSelection(state.selection.map(tr.doc, tr.mapping));
  return tr.scrollIntoView();
}

/** Anda um passo no histórico (pulando os que não valem mais). `aceitar` pode recusar o passo antes de ele acontecer. */
function andar(view: EditorView, refazer: boolean, aceitar?: (tr: Transaction) => boolean): boolean {
  for (let i = 0; i < 1000; i++) {
    const tr = espiar(view.state, refazer);
    if (!tr) return false;
    const zerado = soPassosZerados(tr);
    if (!zerado && aceitar && !aceitar(tr)) return false;
    view.dispatch(preparar(tr, view.state, refazer));
    if (!zerado) return true;
  }
  return false;
}

/** O Ctrl+Z: desfaz o último passo, de texto ou de configuração. */
export const desfazer = (view: EditorView) => andar(view, false);
/** O Ctrl+Y: refaz o último passo desfeito. */
export const refazer = (view: EditorView) => andar(view, true);

function podeAndar(state: EditorState, refazer: boolean): boolean {
  if ((refazer ? redoDepth(state) : undoDepth(state)) === 0) return false;
  if (!haGeracaoZerada) return true;
  let s = state;
  for (let i = 0; i < 1000; i++) {
    const tr = espiar(s, refazer);
    if (!tr) return false;
    if (!soPassosZerados(tr)) return true;
    s = s.apply(tr);
  }
  return false;
}
/** Há o que desfazer (texto ou configuração)? O botão Desfazer só fica apagado sem nada dos dois. */
export const podeDesfazer = (state: EditorState) => podeAndar(state, false);
export const podeRefazer = (state: EditorState) => podeAndar(state, true);

/** Despacha a transação como um passo sozinho e devolve a marca dele (o "Desfazer" do aviso a usa). */
export function despacharComoPasso(view: EditorView, tr: Transaction): number {
  const marca = ++ultima;
  tr.step(new PassoDoApud(marca, undefined, undefined));
  view.dispatch(closeHistory(tr));
  // O grupo também fecha depois: o que vier em seguida é outro passo, mesmo escrito logo depois no mesmo bloco.
  view.dispatch(closeHistory(view.state.tr));
  return marca;
}

const aplicando = new WeakSet<EditorView>();
/** A tela está pondo uma configuração (dela ou do histórico): o que o editor faria sozinho com ela entra no mesmo passo. */
export const aplicandoConfiguracao = (view: EditorView) => aplicando.has(view);

/**
 * Uma mudança de configuração. `fazer` aplica a mudança na tela e devolve como a configuração ficou (ou null, se não deu
 * certo: nada entra no histórico). `junto` acrescenta ao mesmo passo o que o texto precisa (o número escrito à mão nos
 * títulos que sai com a numeração automática). Devolve a marca do passo, ou null.
 */
export function mudarConfiguracao(
  view: EditorView,
  antes: unknown,
  fazer: () => unknown,
  opcoes: { geracao?: GeracaoDosPassos; junto?: (tr: Transaction) => void } = {},
): number | null {
  aplicando.add(view);
  let depois: unknown;
  try {
    depois = fazer();
  } finally {
    aplicando.delete(view);
  }
  if (depois === null || depois === undefined) return null;
  const marca = ++ultima;
  const tr = view.state.tr.step(new PassoDoApud(marca, antes, depois, opcoes.geracao));
  opcoes.junto?.(tr);
  view.dispatch(closeHistory(tr));
  view.dispatch(closeHistory(view.state.tr));
  return marca;
}

/**
 * Liga o histórico à configuração da tela: a cada Ctrl+Z ou Ctrl+Y que passa por uma mudança de configuração, `aoAndar`
 * recebe como ela deve ficar. Devolve a função que desliga.
 */
export function ligarAConfiguracao(editor: { view: EditorView; on: (e: "transaction", f: (p: { transaction: Transaction }) => void) => unknown; off: (e: "transaction", f: (p: { transaction: Transaction }) => void) => unknown }, aoAndar: (estado: unknown) => void): () => void {
  const aoMudar = ({ transaction }: { transaction: Transaction }) => {
    if (!transaction.getMeta(CHAVE_DO_ANDAR)) return;
    const passos = passosDoApud(transaction).filter((p) => p.configuracao && p.geracao.valida);
    const ultimo = passos[passos.length - 1];
    if (!ultimo) return;
    const view = editor.view;
    aplicando.add(view);
    try {
      aoAndar(ultimo.depois);
    } finally {
      aplicando.delete(view);
    }
  };
  editor.on("transaction", aoMudar);
  return () => void editor.off("transaction", aoMudar);
}

/** A transação é a de um Ctrl+Z ou de um Ctrl+Y daqui. */
export const andouNoHistorico = (tr: Transaction): boolean => !!tr.getMeta(CHAVE_DO_ANDAR);

/** As marcas dos passos do Apud que um Ctrl+Z ou um Ctrl+Y desfez ou refez nesta transação (vazio em qualquer outra). */
export function marcasDoAndar(tr: Transaction): number[] {
  if (!tr.getMeta(CHAVE_DO_ANDAR)) return [];
  return passosDoApud(tr).map((p) => p.marca);
}

/** O passo do topo do histórico tem esta marca? */
const temAMarca = (tr: Transaction, marca: number) => passosDoApud(tr).some((p) => p.marca === marca);

/**
 * O "Desfazer" de um aviso: desfaz a mudança da marca, e só ela. Se a pessoa já fez outra coisa depois, não desfaz nada
 * (devolve false). Depois dele, o Ctrl+Z não desfaz a mesma mudança de novo (ela foi para o Ctrl+Y).
 */
export function desfazerOPasso(view: EditorView, marca: number): boolean {
  return andar(view, false, (tr) => temAMarca(tr, marca));
}

/**
 * Com a janela Configurações aberta: anda só pelo que foi mudado desde que ela abriu (as marcas a partir de `desde`).
 * Nunca desfaz o texto que está escondido atrás da janela.
 */
export function andarNaJanela(view: EditorView, acao: "desfazer" | "refazer", desde: number): boolean {
  return andar(view, acao === "refazer", (tr) => passosDoApud(tr).some((p) => p.marca >= desde));
}

/** O próximo Ctrl+Z desfaria um passo do Apud (uma configuração ou um "só este")? O colar e os avisos do texto o recusam. */
export function oTopoEPassoDoApud(state: EditorState): boolean {
  const tr = espiar(state, false);
  return !!tr && passosDoApud(tr).length > 0;
}

/**
 * O histórico do editor (no lugar do `undoRedo` do StarterKit): o mesmo do ProseMirror, com o Ctrl+Z e o Ctrl+Y daqui.
 * Fica com prioridade alta para o atalho ser este, e não um de fábrica.
 */
export const HistoricoUnico = Extension.create<{ depth: number; newGroupDelay: number }>({
  name: "historicoUnico",
  priority: 1000,
  addOptions() {
    return { depth: 100, newGroupDelay: 500 };
  },
  addProseMirrorPlugins() {
    return [history(this.options)];
  },
  addKeyboardShortcuts() {
    const d = () => desfazer(this.editor.view);
    const r = () => refazer(this.editor.view);
    return { "Mod-z": d, "Shift-Mod-z": r, "Mod-y": r, "Mod-я": d, "Shift-Mod-я": r };
  },
});
