// A referência cruzada pela tela (etapa 3g-2): escolher a figura, a tabela, a
// seção (R23), o apêndice ou o anexo a que o texto aponta ("ver Tabela 2", "ver
// seção 2.1"), numa lista embaixo do cursor, como a do "@".
//
// Três jeitos de abrir a lista (a mesma, com o que o texto tem):
//   - Inserir › Referência cruzada… (menu do cabeçalho);
//   - a barra "/" (bloco "Referência cruzada");
//   - o sinal "#" no texto (como o "@" das citações).
// E um quarto, para trocar o alvo: clicar na peça (ou Enter nela).
//
// O sinal é o "#", e não o "&" que o Francisco sugeriu no exemplo: na APA o "&"
// é a escrita normal de "Silva & Souza" (a lista abriria o tempo todo). O "#"
// quase não aparece no texto acadêmico. Como o "@", só abre no começo do
// parágrafo ou depois de um espaço, e fecha sozinho com um espaço.
//
// A parte daqui é a lógica (funções puras sobre o estado do ProseMirror e o
// controle da lista), testada sem navegador. A tela da lista está em Editor.tsx.

import { CLASSE_DO_SINAL_SEM_BUSCA } from "./sinal-da-busca";
import { Extension, type Editor, type Range } from "@tiptap/core";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import type { Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, Selection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { atributosDaEquacao, equacaoDosAtributos, NO_DA_EQUACAO, NO_DO_ENUNCIADO, NO_DA_FIGURA, NO_DA_PARTE, NO_DA_PARTE_DA_FIGURA, NO_DA_REFERENCIA_CRUZADA, NO_DA_TABELA, NO_DO_ALGORITMO, NO_DO_CODIGO } from "../documento/tiptap";
import { comOCodigo, linhasDoCodigo } from "../documento/equacao";
import { codigoInteiro } from "../equacoes/ler";
import { alvoSeOferece } from "../modelos/alvos";
import { ehFormula, type LinhaCitada, type ReferenciaCruzada, type Trecho } from "../documento/modelo";
import { alvosDoEditor, referenciaDoNo } from "./alvos-no-editor";
import { simplificar } from "./blocos";
import { novoIdDeEnunciado, novoIdDeEquacao, novoIdDeIlustracao, novoIdDeItem, novoIdDeLinha, novoIdDeSecao } from "./partes";
import { lugarNaLegenda } from "./partes-da-figura";
import { linhasDoBloco } from "./algoritmo-no-texto";
import { cursorNoCodigo } from "./codigo-no-texto";
import type { Posicao } from "./posicao";
import type { TitulosDoTrabalho } from "./titulos";

/** Uma figura, tabela, equação, seção, apêndice ou anexo do texto, que a referência pode apontar. */
export interface AlvoDaReferencia {
  /** A posição do bloco no documento. */
  pos: number;
  tipo: "figura" | "parte" | "tabela" | "equacao" | "titulo" | "apendice" | "anexo" | "enunciado" | "item" | "codigo" | "algoritmo" | "linha";
  /** Numa equação com um número em cada linha, ou letras (R27a-1), e num código de programação (R27d-1): qual linha é, a partir de 0. */
  linha?: number;
  /** A linha é de um algoritmo (R27d-2), e não de um código. */
  doAlgoritmo?: true;
  /** O identificador; null no que ninguém apontou ainda (ganha um quando alguém aponta). */
  id: string | null;
  /** "Figura 1", "seção 2.1": o que a referência escreve (a mesma conta do PDF, modelos/alvos.ts). */
  texto: string;
  /** O número, ou a letra, sozinho; sem ele quando o alvo não tem. */
  numero?: string;
  /** O título escrito, a legenda da parte de uma figura (só o texto) ou a fórmula em texto. Vazio quando ainda não tem. */
  titulo: string;
  /** O que o alvo tem escrito, quando há fórmula: a lista a desenha (R27a-2). Da equação, o código; do título, os trechos dele. */
  formula?: string;
  trechos?: Trecho[];
  /** O nível de um título, para o recuo dele na lista. */
  nivel?: number;
}

/** A ordem dos grupos da lista: as figuras primeiro, como sempre foi; depois os códigos de programação (R27d-1), as equações, os enunciados (R27c), as seções, os apêndices e os anexos. */
const GRUPO: Record<AlvoDaReferencia["tipo"], number> = { figura: 0, parte: 0, tabela: 0, codigo: 1, algoritmo: 1, linha: 1, equacao: 2, enunciado: 3, item: 3, titulo: 4, apendice: 5, anexo: 5 };
export const NOMES_DOS_GRUPOS = ["Figuras e tabelas", "Códigos e algoritmos", "Equações", "Teoremas e definições", "Seções", "Apêndices e anexos"] as const;
export const grupoDoAlvo = (alvo: AlvoDaReferencia): (typeof NOMES_DOS_GRUPOS)[number] => NOMES_DOS_GRUPOS[GRUPO[alvo.tipo]];

/** O que o texto tem para apontar, por grupo e, em cada grupo, na ordem do texto. */
export function alvosDaReferencia(doc: NoPM, titulos: TitulosDoTrabalho): AlvoDaReferencia[] {
  return alvosDoEditor(doc, titulos)
    .filter((a) => alvoSeOferece(a) && (a.bloco.tipo !== "titulo" || a.titulo))
    .map(({ pos, bloco, parte, equacao, linhaDoCodigo, id, texto, numero, titulo }) => ({
      pos,
      tipo: parte ? ("parte" as const) : bloco.tipo === "lista" ? ("item" as const) : linhaDoCodigo !== undefined ? ("linha" as const) : bloco.tipo,
      ...(equacao?.linha !== undefined ? { linha: equacao.linha } : linhaDoCodigo !== undefined ? { linha: linhaDoCodigo, ...(bloco.tipo === "algoritmo" ? { doAlgoritmo: true as const } : {}) } : {}),
      id: id ?? null,
      texto,
      ...(numero ? { numero } : {}),
      titulo,
      ...(bloco.tipo === "titulo" ? { nivel: bloco.nivel } : {}),
      ...(bloco.tipo === "equacao" ? { formula: equacao?.linha === undefined ? codigoInteiro(bloco) : linhasDoCodigo(bloco)[equacao.linha] } : {}),
      ...((bloco.tipo === "titulo" || bloco.tipo === "apendice" || bloco.tipo === "anexo") && bloco.trechos.some(ehFormula) ? { trechos: bloco.trechos } : {}),
    }))
    .sort((a, b) => GRUPO[a.tipo] - GRUPO[b.tipo]);
}

/** Quantas linhas de um código de programação (R27d-1) a lista mostra de uma vez. */
const LINHAS_NA_LISTA = 30;

/** A lista com no máximo essas linhas de cada código: um programa comprido não esconde o que vem depois dele. */
export function comPoucasLinhas(alvos: AlvoDaReferencia[], deAgora?: string): AlvoDaReferencia[] {
  const quantas = new Map<number, number>();
  return alvos.filter((a) => {
    if (a.tipo !== "linha") return true;
    const n = (quantas.get(a.pos) ?? 0) + 1;
    quantas.set(a.pos, n);
    return n <= LINHAS_NA_LISTA || (!!deAgora && a.id === deAgora);
  });
}

/**
 * Os alvos que combinam com o que foi digitado (o número, o nome ou o título). Sem busca, todos, menos as linhas de um código
 * (R27d-1): elas aparecem quando se digita o número ("#7"), "linha" ou um pedaço delas. Só com algarismos, procura-se o número da
 * linha, e não o que está escrito nela. Com um número na busca, o que tem esse número vem primeiro, e depois os que começam por
 * ele (R27o-1: "#2.1" punha a seção 1.2.1 antes da 2.1).
 */
export function filtrarAlvos(alvos: AlvoDaReferencia[], busca: string): AlvoDaReferencia[] {
  const q = simplificar(busca.trim());
  if (!q) return alvos.filter((a) => a.tipo !== "linha");
  const achados = alvos.filter((a) => (a.tipo === "linha" && /^\d+$/.test(q) ? a.numero!.startsWith(q) : simplificar(`${a.texto} ${a.titulo}`).includes(q)));
  return comPoucasLinhas(/\d/.test(q) ? achados.map((a) => ({ a, lugar: lugarPeloNumero(a, q) })).sort((x, y) => x.lugar - y.lugar).map((x) => x.a) : achados);
}

/** 0: o número é o da busca; 1: começa por ela; 2: a busca está no meio do número, no nome ou no título. */
function lugarPeloNumero({ numero = "" }: AlvoDaReferencia, q: string): 0 | 1 | 2 {
  const n = simplificar(numero);
  return n === q ? 0 : n.startsWith(q) ? 1 : 2;
}

/**
 * Os alvos sem o que se digita agora (`digitado`, o "#" e a busca): num título ou numa legenda, a própria busca faz parte
 * do título, e ele combinaria sempre com ela, apontando para si mesmo.
 */
export function semOQueSeDigita(doc: NoPM, alvos: AlvoDaReferencia[], cursor: number, digitado: string): AlvoDaReferencia[] {
  const fim = (a: AlvoDaReferencia) => {
    let ate = a.pos + (doc.nodeAt(a.pos)?.nodeSize ?? 0);
    // R27d-1: o enunciado sem nome se acha pelo começo do texto, que está nos blocos depois do rótulo.
    if (a.tipo === "enunciado") for (let no = doc.nodeAt(ate); no?.attrs.noEnunciado; no = doc.nodeAt(ate)) ate += no.nodeSize;
    return ate;
  };
  // Sem número (como na APA), o título de uma seção está também no texto da referência. Já o "#" de dentro de um código é do programa.
  const sem = (t: string) => t.replace(digitado, "").trim();
  // R27d-2: num passo de um algoritmo, o "#" é do texto dele, e só dele.
  const noPasso = (a: AlvoDaReferencia) => {
    const no = doc.nodeAt(a.pos);
    const passo = no?.type.name === NO_DO_ALGORITMO ? linhasDoBloco(no, a.pos)[a.linha!] : undefined;
    return !!passo && cursor > passo.pos && cursor < passo.pos + passo.no.nodeSize;
  };
  return alvos.map((a) => ((a.tipo === "linha" ? noPasso(a) : cursor > a.pos && cursor < fim(a)) ? { ...a, texto: sem(a.texto), titulo: sem(a.titulo), trechos: undefined } : a));
}

/**
 * Põe a referência no lugar do trecho de..ate (um ponto, quando de == ate) e leva
 * o cursor para depois dela. Se o alvo ainda não tem identificador (figura de um
 * trabalho antigo), ele ganha um NA MESMA MUDANÇA: o Ctrl+Z desfaz as duas coisas.
 */
export function inserirReferenciaCruzada(estado: EditorState, de: number, ate: number, alvo: AlvoDaReferencia, deFora = false): Transaction | null {
  const id = idDoAlvo(alvo);
  const tr = estado.tr;
  // `deFora` (14c): o alvo é do texto principal, e a referência entra na janela da nota; ele já tem o identificador (alvoComIdentificador).
  if (deFora ? id.novo : !comIdentificador(estado, tr, alvo, id)) return null;
  const no = estado.schema.nodes[NO_DA_REFERENCIA_CRUZADA].create({ alvo: id.valor });
  const [la, fim] = lugarNaLegenda(tr.doc, de, ate);
  tr.replaceWith(la, fim, no);
  return tr.setSelection(Selection.near(tr.doc.resolve(la + no.nodeSize), 1)).scrollIntoView();
}

/** Troca o alvo da referência que está em `pos` (o alvo sem identificador ganha um, na mesma mudança). "Só o número" continua como estava. */
export function trocarReferenciaCruzada(estado: EditorState, pos: number, alvo: AlvoDaReferencia, deFora = false): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (no?.type.name !== NO_DA_REFERENCIA_CRUZADA) return null;
  const id = idDoAlvo(alvo);
  const tr = estado.tr;
  if (deFora ? id.novo : !comIdentificador(estado, tr, alvo, id)) return null;
  tr.setNodeMarkup(pos, undefined, { ...no.attrs, alvo: id.valor });
  return tr.scrollIntoView();
}

/** Liga ou desliga "só o número" na referência que está em `pos`. */
export function mostrarSoONumero(estado: EditorState, pos: number, soNumero: boolean): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (no?.type.name !== NO_DA_REFERENCIA_CRUZADA) return null;
  return estado.tr.setNodeMarkup(pos, undefined, { ...no.attrs, soNumero });
}

/** Apaga a referência que está em `pos`. */
export function apagarReferenciaCruzada(estado: EditorState, pos: number): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (no?.type.name !== NO_DA_REFERENCIA_CRUZADA) return null;
  const tr = estado.tr.delete(pos, pos + no.nodeSize);
  return tr.setSelection(Selection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)), -1)).scrollIntoView();
}

/** Se a seleção é uma referência cruzada (depois de um clique ou de setas), onde ela está. */
export function referenciaSelecionada(estado: EditorState): { pos: number; alvo: string } | null {
  const s = estado.selection;
  if (!(s instanceof NodeSelection) || s.node.type.name !== NO_DA_REFERENCIA_CRUZADA) return null;
  return { pos: s.from, alvo: String(s.node.attrs.alvo ?? "") };
}

const CODIGO_NOVO: Record<AlvoDaReferencia["tipo"], () => string> = { figura: novoIdDeIlustracao, parte: novoIdDeIlustracao, tabela: novoIdDeIlustracao, codigo: novoIdDeIlustracao, algoritmo: novoIdDeIlustracao, linha: novoIdDeLinha, equacao: novoIdDeEquacao, enunciado: novoIdDeEnunciado, item: novoIdDeItem, titulo: novoIdDeSecao, apendice: novoIdDeSecao, anexo: novoIdDeSecao };
const idDoAlvo = (alvo: AlvoDaReferencia) => (alvo.id ? { valor: alvo.id, novo: false } : { valor: CODIGO_NOVO[alvo.tipo](), novo: true });

/**
 * O alvo do texto principal com o identificador (14c): a referência que entra na janela da nota
 * aponta para o texto principal. Se o alvo ainda não tem identificador, ganha um ali (`tr`, para o texto principal), antes de a referência entrar na nota.
 */
export function alvoComIdentificador(estado: EditorState, alvo: AlvoDaReferencia): { alvo: AlvoDaReferencia; tr: Transaction | null } | null {
  if (alvo.id) return { alvo, tr: null };
  const id = idDoAlvo(alvo);
  const tr = estado.tr;
  if (!comIdentificador(estado, tr, alvo, id)) return null;
  return { alvo: { ...alvo, id: id.valor }, tr };
}

/**
 * De onde vêm os alvos da lista (14c). No texto, do próprio editor. Na janela da nota, do texto
 * principal: `doc` dá o que há para apontar, e `identificar` dá o identificador ao alvo que não tem.
 */
export interface AlvosDeFora {
  doc: () => NoPM;
  identificar: (alvo: AlvoDaReferencia) => AlvoDaReferencia | null;
}

const NO_DO_ALVO: Record<Exclude<AlvoDaReferencia["tipo"], "linha">, string> = { figura: NO_DA_FIGURA, parte: NO_DA_PARTE_DA_FIGURA, tabela: NO_DA_TABELA, codigo: NO_DO_CODIGO, algoritmo: NO_DO_ALGORITMO, equacao: NO_DA_EQUACAO, enunciado: NO_DO_ENUNCIADO, item: "listItem", titulo: "heading", apendice: NO_DA_PARTE, anexo: NO_DA_PARTE };

/** Dá o identificador novo ao alvo, quando ele ainda não tinha. Falso se o alvo não está mais onde estava. */
function comIdentificador(estado: EditorState, tr: Transaction, alvo: AlvoDaReferencia, id: { valor: string; novo: boolean }): boolean {
  const no = estado.doc.nodeAt(alvo.pos);
  // A linha é de um programa ou de um algoritmo.
  if (!no || (alvo.tipo === "linha" ? no.type.name !== NO_DO_CODIGO && no.type.name !== NO_DO_ALGORITMO : no.type.name !== NO_DO_ALVO[alvo.tipo])) return false;
  if (!id.novo) return true;
  // O código de uma linha da equação fica na linha: a referência a acompanha quando outra entra antes dela.
  if (alvo.tipo === "linha" && no.type.name === NO_DO_ALGORITMO) {
    const linha = linhasDoBloco(no, alvo.pos)[alvo.linha!];
    if (!linha) return false;
    tr.setNodeAttribute(linha.pos, "id", id.valor);
    return true;
  }
  if (alvo.tipo === "linha") {
    const linhasCitadas = [...((no.attrs.linhasCitadas as LinhaCitada[] | null) ?? []), { id: id.valor, linha: alvo.linha! }].sort((a, b) => a.linha - b.linha);
    tr.setNodeMarkup(alvo.pos, undefined, { ...no.attrs, linhasCitadas });
    return true;
  }
  const attrs = alvo.tipo === "equacao" ? atributosDaEquacao(comOCodigo(equacaoDosAtributos(no.attrs), id.valor, alvo.linha)) : { id: id.valor };
  tr.setNodeMarkup(alvo.pos, undefined, { ...no.attrs, ...attrs });
  return true;
}

// ---------------------------------------------------------------------------
// A lista

export type ItemDaReferencia =
  | { tipo: "alvo"; alvo: AlvoDaReferencia; /** É o alvo da peça que está sendo trocada. */ atual: boolean }
  /** Só ao trocar, quando o alvo de agora tem número: liga ou desliga "só o número" (R23). */
  | { tipo: "soNumero"; ligar: boolean; alvo: AlvoDaReferencia }
  /** Só ao trocar: tira a referência do texto. */
  | { tipo: "apagar" };

export interface EstadoDaListaDeReferencia {
  aberta: boolean;
  itens: ItemDaReferencia[];
  /** -1: nenhum escolhido (nada combina); aí Enter e Tab seguem como sempre. */
  selecionado: number;
  posicao: Posicao | null;
  modo: "inserir" | "trocar";
  /** Aberta para inserir pelo menu ou pela "/" (e não pelo sinal "#"): o pé ensina o sinal (R11d). */
  peloMenu: boolean;
  /** O texto não tem nada para apontar (a lista explica o que fazer). */
  semAlvos: boolean;
}

const FECHADA: EstadoDaListaDeReferencia = { aberta: false, itens: [], selecionado: -1, posicao: null, modo: "inserir", peloMenu: false, semAlvos: false };

/** Guarda o estado da lista e avisa a tela quando ele muda. */
export class ControleDaReferenciaCruzada {
  estado: EstadoDaListaDeReferencia = FECHADA;
  /** A lista foi aberta por menu, "/" ou clique (e não pelo sinal): quem fecha e cuida das teclas é a extensão. */
  manual = false;
  private ouvintes = new Set<() => void>();
  private escolher: ((i: ItemDaReferencia) => void) | null = null;

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  private mudar(e: EstadoDaListaDeReferencia) {
    this.estado = e;
    this.ouvintes.forEach((f) => f());
  }

  /** A lista aberta pelo sinal "#": o que combina com o que vem depois dele. */
  abrirPeloSinal(p: SuggestionProps<AlvoDaReferencia, AlvoDaReferencia>, aoEscolher: (a: AlvoDaReferencia) => void, semAlvos: boolean) {
    this.manual = false;
    this.escolher = (i) => i.tipo === "alvo" && aoEscolher(i.alvo);
    const r = p.clientRect?.();
    this.mudar({
      aberta: true,
      itens: p.items.map((alvo) => ({ tipo: "alvo", alvo, atual: false })),
      selecionado: p.items.length ? 0 : -1,
      posicao: r ? { x: r.left, y: r.bottom + 6, acima: r.top - 6 } : null,
      modo: "inserir",
      peloMenu: false,
      semAlvos,
    });
  }

  /** A lista aberta pelo menu, pela "/" ou por um clique na peça. */
  abrirManual(alvos: AlvoDaReferencia[], posicao: Posicao | null, modo: "inserir" | "trocar", deAgora: ReferenciaCruzada | null, aoEscolher: (i: ItemDaReferencia) => void) {
    this.manual = true;
    this.escolher = aoEscolher;
    const itens: ItemDaReferencia[] = alvos.map((alvo) => ({ tipo: "alvo", alvo, atual: !!deAgora && !!alvo.id && alvo.id === deAgora.alvo }));
    const apontado = alvos.find((a) => !!deAgora && !!a.id && a.id === deAgora.alvo);
    if (modo === "trocar" && apontado?.numero) itens.push({ tipo: "soNumero", ligar: !deAgora?.soNumero, alvo: apontado });
    if (modo === "trocar") itens.push({ tipo: "apagar" });
    const atual = itens.findIndex((i) => i.tipo === "alvo" && i.atual);
    this.mudar({ aberta: true, itens, selecionado: atual >= 0 ? atual : itens.length ? 0 : -1, posicao, modo, peloMenu: modo === "inserir", semAlvos: alvos.length === 0 });
  }

  fechar() {
    this.escolher = null;
    this.manual = false;
    if (this.estado.aberta) this.mudar({ ...this.estado, aberta: false });
  }

  confirmar(indice = this.estado.selecionado) {
    const item = this.estado.itens[indice];
    if (item && this.escolher) this.escolher(item);
  }

  /** As setas andam; Enter e Tab escolhem; Esc fecha (só na lista manual: na do sinal o Esc é da própria extensão). */
  tecla(e: KeyboardEvent): boolean {
    if (!this.estado.aberta) return false;
    const n = this.estado.itens.length;
    if (e.key === "Escape" && this.manual) {
      this.fechar();
      return true;
    }
    if (n === 0) return false;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const passo = e.key === "ArrowDown" ? 1 : -1;
      this.mudar({ ...this.estado, selecionado: (Math.max(this.estado.selecionado, 0) + passo + n) % n });
      return true;
    }
    if ((e.key === "Enter" || e.key === "Tab") && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
      // Nada combina e a pessoa não escolheu nada: Enter continua sendo Enter.
      if (this.estado.selecionado < 0) return false;
      this.confirmar();
      return true;
    }
    return false;
  }
}

/** Onde a lista fica: embaixo do ponto `pos` do texto (ou em cima, se embaixo não couber; a tela decide). */
export function posicaoDoPonto(view: EditorView, pos: number): Posicao {
  const c = view.coordsAtPos(pos);
  return { x: c.left, y: c.bottom + 6, acima: c.top - 6 };
}

const CHAVE_DO_SINAL = new PluginKey("referenciaCruzadaRapida");
const CHAVE_DO_MANUAL = new PluginKey("referenciaCruzadaManual");

/** O sinal que abre a lista no texto. */
export const SINAL_DA_REFERENCIA = "#";

/**
 * Liga a lista ao editor: o sinal "#", o clique na peça (troca o alvo), as
 * teclas da lista aberta à mão e o jeito de abrir a lista no cursor
 * (`abrirNoCursor`, para o menu e a barra "/").
 */
export function referenciaCruzadaRapida(controle: ControleDaReferenciaCruzada, titulos: TitulosDoTrabalho, deFora?: AlvosDeFora) {
  /** O que a lista oferece: o do editor, ou (na janela da nota) o do texto principal. */
  const alvos = (doc: NoPM) => alvosDaReferencia(deFora ? deFora.doc() : doc, titulos);
  /** O que combina com o que se digitou depois do sinal. */
  const queCombinam = (doc: NoPM, cursor: number, busca: string) =>
    filtrarAlvos(deFora ? alvos(doc) : semOQueSeDigita(doc, alvos(doc), cursor, SINAL_DA_REFERENCIA + busca), busca);
  /** O alvo pronto para entrar: na janela da nota, já com o identificador no texto principal. */
  const pronto = (alvo: AlvoDaReferencia) => (deFora ? deFora.identificar(alvo) : alvo);
  /** Abre a lista para trocar o alvo da peça em `pos`. */
  const abrirParaTrocar = (view: EditorView, pos: number) => {
    const no = view.state.doc.nodeAt(pos);
    if (no?.type.name !== NO_DA_REFERENCIA_CRUZADA) return;
    controle.abrirManual(comPoucasLinhas(alvos(view.state.doc), referenciaDoNo(no).alvo), posicaoDoPonto(view, pos), "trocar", referenciaDoNo(no), (item) => {
      let tr: Transaction | null = null;
      if (item.tipo === "apagar") tr = apagarReferenciaCruzada(view.state, pos);
      else if (item.tipo === "soNumero") tr = mostrarSoONumero(view.state, pos, item.ligar);
      else {
        const alvo = pronto(item.alvo);
        tr = alvo && trocarReferenciaCruzada(view.state, pos, alvo, !!deFora);
      }
      controle.fechar();
      if (tr) view.dispatch(tr);
      view.focus();
    });
  };

  return Extension.create({
    name: "referenciaCruzadaRapida",
    // Antes dos atalhos do editor (o Enter das listas fáceis e do glossário).
    priority: 1090,
    addProseMirrorPlugins() {
      return [
        Suggestion<AlvoDaReferencia, AlvoDaReferencia>({
          decorationEmptyClass: CLASSE_DO_SINAL_SEM_BUSCA,
          editor: this.editor,
          pluginKey: CHAVE_DO_SINAL,
          char: SINAL_DA_REFERENCIA,
          startOfLine: false,
          allowedPrefixes: [" "],
          allowSpaces: false,
          // Se o que foi digitado depois do sinal não combina com nada, a lista some sozinha: a pessoa está escrevendo.
          allow: ({ state, range }) => {
            if (cursorNoCodigo(state)) return false;
            const digitado = state.doc.textBetween(range.from + 1, range.to, undefined, "￼");
            return !digitado || queCombinam(state.doc, range.from, digitado).length > 0;
          },
          items: ({ query, editor }) => queCombinam(editor.state.doc, editor.state.selection.from, query),
          command: ({ editor, range, props }: { editor: Editor; range: Range; props: AlvoDaReferencia }) => {
            const alvo = pronto(props);
            const tr = alvo && inserirReferenciaCruzada(editor.state, range.from, range.to, alvo, !!deFora);
            if (tr) editor.view.dispatch(tr);
          },
          render: () => {
            const abrir = (p: SuggestionProps<AlvoDaReferencia, AlvoDaReferencia>) => {
              const semAlvos = alvos(p.editor.state.doc).length === 0;
              // O TipTap avisa primeiro sem os itens, e logo depois com eles: aberta vazia, a lista escolhia o lado (embaixo da
              // linha) pelo tamanho errado, e perto do pé da janela só cabiam três linhas dela (R23).
              if (!semAlvos && !p.items.length) return;
              controle.abrirPeloSinal(p, (alvo) => p.command(alvo), semAlvos);
            };
            return {
              onStart: abrir,
              onUpdate: abrir,
              onExit: () => controle.fechar(),
              onKeyDown: ({ event }) => controle.tecla(event),
            };
          },
        }),
        new Plugin({
          key: CHAVE_DO_MANUAL,
          props: {
            // Clicar na peça abre a lista para trocar o alvo ou apagar a referência.
            handleClickOn(view, _pos, no, posDoNo) {
              if (no.type.name !== NO_DA_REFERENCIA_CRUZADA) return false;
              view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, posDoNo)));
              abrirParaTrocar(view, posDoNo);
              return true;
            },
            handleKeyDown(view, ev) {
              // A lista aberta à mão: as setas, Enter e Esc são dela.
              if (controle.estado.aberta && controle.manual) return controle.tecla(ev);
              // Enter na peça selecionada abre a lista de trocar (o jeito de teclado do clique).
              if (ev.key === "Enter" && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
                const s = referenciaSelecionada(view.state);
                if (s) {
                  abrirParaTrocar(view, s.pos);
                  return true;
                }
              }
              return false;
            },
            handleDOMEvents: {
              blur: () => {
                if (controle.manual) controle.fechar();
                return false;
              },
            },
          },
          // A lista aberta à mão fecha quando o cursor ou o texto mudam (ela é do ponto onde foi aberta).
          view: () => ({
            update(view, antes) {
              if (!controle.manual || !controle.estado.aberta) return;
              if (!view.state.selection.eq(antes.selection) || !view.state.doc.eq(antes.doc)) controle.fechar();
            },
          }),
        }),
      ];
    },
  });
}

/** Abre a lista no cursor (o menu Inserir e a barra "/"): a pessoa escolhe e a referência entra onde o cursor está. */
export function abrirReferenciaNoCursor(view: EditorView, controle: ControleDaReferenciaCruzada, titulos: TitulosDoTrabalho) {
  const { from, to, head } = view.state.selection;
  controle.abrirManual(comPoucasLinhas(alvosDaReferencia(view.state.doc, titulos)), posicaoDoPonto(view, head), "inserir", null, (item) => {
    if (item.tipo !== "alvo") return;
    const tr = inserirReferenciaCruzada(view.state, from, to, item.alvo);
    controle.fechar();
    if (tr) view.dispatch(tr);
    view.focus();
  });
}
