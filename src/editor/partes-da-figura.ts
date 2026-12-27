// A figura com partes no editor (R26b): acrescentar, trocar, apagar e mudar a ordem das imagens de uma figura, a
// arrumação delas e as teclas. Funções puras sobre o estado do editor, como as de ilustracoes.ts; o desenho de cada
// parte fica em parte-da-figura-na-tela.ts, e a letra, que é só a ordem, em modelos/partes-da-figura.ts.
//
// Duas regras valem depois de qualquer mudança, no mesmo passo do Ctrl+Z (`cuidarDasPartes`):
//  - quando sobra uma imagem, a figura volta a ser comum: a legenda vai para o fim da nota, e quem apontava para a parte
//    passa a apontar para a figura;
//  - escrever, colar ou apagar por cima de um trecho que passa de uma legenda para a outra mexe só no texto. No editor, isso
//    juntaria os dois blocos, e a imagem do segundo sumiria sem ninguém pedir.

import { Extension } from "@tiptap/core";
import { Fragment, type Node as NoPM, type ResolvedPos, type Schema } from "@tiptap/pm/model";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection, Plugin, PluginKey, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { ReplaceStep } from "@tiptap/pm/transform";
import { ARRUMACAO_DE_PARTIDA, ehReferenciaCruzada, MAXIMO_DE_PARTES, type Arrumacao, type NotaDeRodape } from "../documento/modelo";
import { arrumacaoDoNo, NO_DA_FIGURA, NO_DA_NOTA, NO_DA_NOTA_DA_ILUSTRACAO, NO_DA_PARTE_DA_FIGURA, NO_DA_REFERENCIA_CRUZADA } from "../documento/tiptap";
import { formaDasPartes } from "../modelos/partes-da-figura";
import { andouNoHistorico } from "./historico-unico";
import type { TitulosDoTrabalho } from "./titulos";

/** Uma parte da figura no texto. */
export interface ParteNoEditor {
  pos: number;
  no: NoPM;
  /** A ordem dela na figura, a partir de 0. */
  indice: number;
}

const ehParte = (no: NoPM | null | undefined): no is NoPM => no?.type.name === NO_DA_PARTE_DA_FIGURA;

/** As partes da figura que começa em `pos`, na ordem (nenhuma, na figura comum). */
export function partesDaFigura(figura: NoPM, pos: number): ParteNoEditor[] {
  const partes: ParteNoEditor[] = [];
  figura.forEach((no, dentro) => {
    if (ehParte(no)) partes.push({ pos: pos + 1 + dentro, no, indice: partes.length });
  });
  return partes;
}

export interface ParteNaFigura extends ParteNoEditor {
  /** Onde a figura dela começa, e quantas partes a figura tem. */
  figura: number;
  quantas: number;
  porLinha: Arrumacao;
}

function naFigura($pos: ResolvedPos, pos: number): ParteNaFigura | null {
  const figura = $pos.node(1);
  if (figura?.type.name !== NO_DA_FIGURA) return null;
  const partes = partesDaFigura(figura, $pos.before(1));
  const parte = partes.find((p) => p.pos === pos);
  return parte ? { ...parte, figura: $pos.before(1), quantas: partes.length, porLinha: arrumacaoDoNo(figura.attrs) } : null;
}

/** A imagem selecionada (o clique nela), ou null. */
export function parteSelecionada(estado: EditorState): ParteNaFigura | null {
  const s = estado.selection;
  return s instanceof NodeSelection && ehParte(s.node) ? naFigura(s.$from, s.from) : null;
}

/** A parte onde o cursor escreve a legenda, ou null. */
export function parteDoCursor(estado: EditorState): ParteNaFigura | null {
  const { $from } = estado.selection;
  return ehParte($from.parent) ? naFigura($from, $from.before()) : null;
}

const novaParte = (schema: Schema, imagem: string): NoPM => schema.nodes[NO_DA_PARTE_DA_FIGURA].create({ imagem });
/** Uma mudança daqui: um Ctrl+Z só para ela, e `devolverAsImagens` a deixa passar. */
const comoFeita = (tr: Transaction): Transaction => closeHistory(tr.setMeta(CHAVE, true));
const figuraEm = (estado: EditorState, pos: number): NoPM | null => {
  const no = estado.doc.nodeAt(pos);
  return no?.type.name === NO_DA_FIGURA ? no : null;
};

/** Quantas imagens ainda cabem na figura. */
export const imagensQueCabem = (figura: NoPM): number => MAXIMO_DE_PARTES - (partesDaFigura(figura, 0).length || (figura.attrs.imagem ? 1 : 0));

/**
 * Acrescenta imagens à figura, no fim. A figura comum vira figura com partes: a imagem que já estava é a (a), e a largura
 * começa em 100%. As que passarem do limite ficam de fora. O cursor vai para a legenda da primeira que entrou.
 */
export function acrescentarImagens(estado: EditorState, pos: number, imagens: readonly string[]): Transaction | null {
  const figura = figuraEm(estado, pos);
  if (!figura) return null;
  const cabem = imagens.slice(0, imagensQueCabem(figura));
  if (!cabem.length) return null;
  const { schema } = estado;
  const atuais = partesDaFigura(figura, pos);
  const daFigura = String(figura.attrs.imagem ?? "");
  const tr = estado.tr;
  // A figura que ainda não tem imagem recebe a primeira.
  if (!atuais.length && !daFigura && cabem.length === 1) return tr.setNodeMarkup(pos, undefined, { ...figura.attrs, imagem: cabem[0] });
  const novas = [...(!atuais.length && daFigura ? [daFigura] : []), ...cabem].map((i) => novaParte(schema, i));
  const ultima = atuais.at(-1);
  const onde = ultima ? ultima.pos + ultima.no.nodeSize : pos + 1 + figura.child(0).nodeSize;
  tr.insert(onde, novas);
  if (!atuais.length) tr.setNodeMarkup(pos, undefined, { ...figura.attrs, imagem: "", porLinha: ARRUMACAO_DE_PARTIDA, largura: null });
  const aPrimeira = onde + novas.slice(0, novas.length - cabem.length).reduce((soma, n) => soma + n.nodeSize, 0);
  return comoFeita(tr.setSelection(TextSelection.create(tr.doc, aPrimeira + 1)).scrollIntoView());
}

/** Troca a imagem de uma parte; a legenda, a letra e quem aponta para ela continuam. */
export function trocarImagemDaParte(estado: EditorState, pos: number, imagem: string): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (!ehParte(no)) return null;
  const tr = estado.tr.setNodeMarkup(pos, undefined, { ...no.attrs, imagem });
  return comoFeita(tr.setSelection(NodeSelection.create(tr.doc, pos)));
}

/** Apaga uma parte, e seleciona a imagem que ficou no lugar dela (ou a de antes). */
export function apagarParte(estado: EditorState, pos: number): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (!ehParte(no)) return null;
  const tr = comoFeita(estado.tr.delete(pos, pos + no.nodeSize));
  const $la = tr.doc.resolve(pos);
  const vizinha = ehParte($la.nodeAfter) ? pos : ehParte($la.nodeBefore) ? pos - $la.nodeBefore.nodeSize : null;
  return tr.setSelection(vizinha === null ? Selection.near($la, -1) : NodeSelection.create(tr.doc, vizinha)).scrollIntoView();
}

/** Leva a parte da ordem `de` para a ordem `para`, na figura que começa em `figura`. Ela fica selecionada. */
export function moverParte(estado: EditorState, figura: number, de: number, para: number): Transaction | null {
  const no = figuraEm(estado, figura);
  const partes = no ? partesDaFigura(no, figura) : [];
  const parte = partes[de];
  const lugar = partes[para];
  if (!parte || !lugar || de === para) return null;
  const tr = estado.tr.delete(parte.pos, parte.pos + parte.no.nodeSize);
  const onde = para > de ? lugar.pos + lugar.no.nodeSize - parte.no.nodeSize : lugar.pos;
  tr.insert(onde, parte.no);
  return comoFeita(tr.setSelection(NodeSelection.create(tr.doc, onde)).scrollIntoView());
}

/** A arrumação: uma, duas ou três imagens por linha. */
export function arrumarPartes(estado: EditorState, pos: number, porLinha: Arrumacao): Transaction | null {
  const no = figuraEm(estado, pos);
  if (!no) return null;
  return comoFeita(estado.tr.setNodeMarkup(pos, undefined, { ...no.attrs, porLinha }));
}

/**
 * O que se cola com uma imagem selecionada: se são figuras, as imagens delas entram na figura, no fim (o título de uma
 * figura comum vira a legenda). Se não cabem todas, ou se vêm com outros blocos, entram no texto, depois da figura. Null
 * quando não há figura no que se cola.
 */
export function colarNaFigura(estado: EditorState, colado: Fragment): Transaction | null {
  const parte = parteSelecionada(estado);
  if (!parte || !colado.childCount) return null;
  const novas: NoPM[] = [];
  let soFiguras = true;
  colado.forEach((no) => {
    if (no.type.name !== NO_DA_FIGURA) return void (soFiguras = false);
    const partes = partesDaFigura(no, 0).map((p) => p.no.type.create({ ...p.no.attrs, id: null }, p.no.content));
    novas.push(...(partes.length ? partes : [estado.schema.nodes[NO_DA_PARTE_DA_FIGURA].create({ imagem: no.attrs.imagem }, no.child(0).content)]));
  });
  if (!novas.length) return null;
  const figura = estado.doc.nodeAt(parte.figura)!;
  if (!soFiguras || novas.some((n) => !n.attrs.imagem) || parte.quantas + novas.length > MAXIMO_DE_PARTES) {
    const depois = parte.figura + figura.nodeSize;
    const tr = estado.tr.insert(depois, colado);
    return comoFeita(tr.setSelection(Selection.near(tr.doc.resolve(depois + 1))).scrollIntoView());
  }
  const ultima = partesDaFigura(figura, parte.figura).at(-1)!;
  const onde = ultima.pos + ultima.no.nodeSize;
  const tr = estado.tr.insert(onde, novas);
  return comoFeita(tr.setSelection(NodeSelection.create(tr.doc, onde)).scrollIntoView());
}

/** Uma parte copiada sozinha vai como uma figura comum, com a legenda no lugar do título. */
export function figuraDaParte(parte: NoPM): NoPM {
  const { nodes } = parte.type.schema;
  const [titulo, ...resto] = nodes[NO_DA_FIGURA].createAndFill()!.content.content;
  return nodes[NO_DA_FIGURA].create({ imagem: parte.attrs.imagem }, [titulo.type.create(null, parte.content), ...resto]);
}

// ---------------------------------------------------------------------------
// Depois de cada mudança

/** O texto que uma mudança pôs no lugar da seleção, numa linha só. */
function oQueEntrou(tr: Transaction): Fragment {
  const passo = tr.steps.find((s): s is ReplaceStep => s instanceof ReplaceStep && s.slice.size > 0);
  if (!passo) return Fragment.empty;
  const { content } = passo.slice;
  if (content.firstChild?.isInline) return content;
  let texto = "";
  content.descendants((no) => {
    if (!no.isTextblock) return true;
    if (no.textContent) texto += (texto ? " " : "") + no.textContent;
    return false;
  });
  return texto ? Fragment.from(tr.doc.type.schema.text(texto)) : Fragment.empty;
}

/**
 * A seleção ia de uma legenda à outra (ou era uma imagem selecionada), e o que se escreveu, colou ou apagou levou imagens
 * embora: a figura volta como estava, só com a mudança no texto. Quem apaga uma imagem de propósito passa por `apagarParte`
 * ou pelo recortar.
 */
function devolverAsImagens(trs: readonly Transaction[], antes: EditorState, depois: EditorState): Transaction | null {
  const s = antes.selection;
  const imagemSelecionada = s instanceof NodeSelection && ehParte(s.node);
  if (trs.some((t) => t.getMeta(CHAVE) || andouNoHistorico(t))) return null;
  if (imagemSelecionada ? trs.some((t) => t.getMeta("uiEvent") === "cut") : !(s instanceof TextSelection) || s.empty || s.$from.depth < 2 || s.$from.sameParent(s.$to)) return null;
  if (s.$from.index(0) !== s.$to.index(0) && !imagemSelecionada) return null;
  const figura = s.$from.node(1);
  if (figura?.type.name !== NO_DA_FIGURA) return null;
  const quantas = partesDaFigura(figura, 0).length;
  if (!quantas) return null;
  const inicio = s.$from.before(1);
  let onde = inicio;
  for (const t of trs) {
    const m = t.mapping.mapResult(onde, 1);
    if (m.deletedAfter) return null;
    onde = m.pos;
  }
  const agora = depois.doc.nodeAt(onde);
  if (agora?.type.name !== NO_DA_FIGURA || partesDaFigura(agora, 0).length >= quantas) return null;

  // Na imagem selecionada, o que se escreve vai para o fim da legenda dela.
  const de = imagemSelecionada ? s.to - 1 : s.from;
  const ate = imagemSelecionada ? s.to - 1 : s.to;
  const entrou = oQueEntrou(trs[0]);
  let cursor = de;
  const filhos: NoPM[] = [];
  figura.forEach((filho, dentro) => {
    const comeco = inicio + 1 + dentro + 1;
    const fim = comeco + filho.content.size;
    if (ate < comeco || de > fim) return void filhos.push(filho);
    const resto = filho.content.cut(Math.max(ate - comeco, 0) > filho.content.size ? filho.content.size : Math.max(ate - comeco, 0));
    const comecaAqui = de >= comeco && de <= fim;
    let conteudo = filho.content.cut(0, comecaAqui ? de - comeco : 0);
    if (comecaAqui && filho.type.validContent(entrou)) {
      conteudo = conteudo.append(entrou);
      cursor = de + entrou.size;
    }
    filhos.push(filho.copy(conteudo.append(resto)));
  });
  const tr = depois.tr.replaceWith(onde, onde + agora.nodeSize, figura.type.create(agora.attrs, filhos));
  return tr.setSelection(TextSelection.near(tr.doc.resolve(onde + (cursor - inicio))));
}

/** Quem apontava para `de` passa a apontar para `para`, também dentro das notas de rodapé. */
function trocarOAlvo(tr: Transaction, de: string, para: string) {
  tr.doc.descendants((no, pos) => {
    if (no.type.name === NO_DA_REFERENCIA_CRUZADA && no.attrs.alvo === de) tr.setNodeMarkup(pos, undefined, { ...no.attrs, alvo: para });
    if (no.type.name !== NO_DA_NOTA) return;
    const dados = no.attrs.dados as NotaDeRodape | null;
    if (!dados?.trechos?.some((t) => ehReferenciaCruzada(t) && t.referenciaCruzada.alvo === de)) return;
    const trechos = dados.trechos.map((t) => (ehReferenciaCruzada(t) && t.referenciaCruzada.alvo === de ? { ...t, referenciaCruzada: { ...t.referenciaCruzada, alvo: para } } : t));
    tr.setNodeMarkup(pos, undefined, { ...no.attrs, dados: { ...dados, trechos } });
  });
}

/** Uma figura com uma parte só volta a ser comum. A que ficou sem nenhuma (o trecho apagado começava fora dela) vira o texto que restou. */
function acertarAsFiguras(depois: EditorState): Transaction | null {
  let tr: Transaction | null = null;
  const { nodes } = depois.schema;
  const figuras: { no: NoPM; pos: number }[] = [];
  depois.doc.forEach((no, pos) => void (no.type.name === NO_DA_FIGURA && figuras.push({ no, pos })));
  for (const { no, pos } of figuras.reverse()) {
    const partes = partesDaFigura(no, pos);
    if (partes.length > 1) {
      if (no.attrs.imagem || !no.attrs.porLinha) tr = (tr ?? depois.tr).setNodeMarkup(pos, undefined, { ...no.attrs, imagem: "", porLinha: arrumacaoDoNo(no.attrs) });
      continue;
    }
    if (!partes.length && !no.attrs.porLinha) continue;
    tr ??= depois.tr;
    if (!partes.length && !no.attrs.imagem) {
      const textos = no.content.content.filter((f) => f.content.size).map((f) => nodes.paragraph.create(null, f.content));
      if (textos.length || depois.doc.childCount === 1) tr.replaceWith(pos, pos + no.nodeSize, textos.length ? textos : nodes.paragraph.create());
      else tr.delete(pos, pos + no.nodeSize);
      continue;
    }
    const parte = partes[0]?.no;
    const legenda = parte?.content ?? Fragment.empty;
    const filhos = no.content.content
      .filter((f): boolean => !ehParte(f))
      .map((f) => {
        if (f.type.name !== NO_DA_NOTA_DA_ILUSTRACAO || !legenda.size) return f;
        const { content } = f;
        const espaco = content.size && !/\s$/.test(content.lastChild?.text ?? "") ? Fragment.from(depois.schema.text(" ")) : Fragment.empty;
        return f.copy(content.append(espaco).append(legenda));
      });
    const doId = parte?.attrs.id ? String(parte.attrs.id) : null;
    const id = no.attrs.id ?? doId;
    const cursorNela = depois.selection.from > pos && depois.selection.to < pos + no.nodeSize;
    tr.replaceWith(pos, pos + no.nodeSize, no.type.create({ ...no.attrs, id, imagem: parte ? parte.attrs.imagem : no.attrs.imagem, porLinha: null }, filhos, no.marks));
    // O cursor vai para o título, como ao inserir uma figura.
    if (cursorNela) tr.setSelection(TextSelection.create(tr.doc, pos + 2));
    if (doId && id !== doId) trocarOAlvo(tr, doId, id);
  }
  return tr;
}

export function cuidarDasPartes(trs: readonly Transaction[], antes: EditorState, depois: EditorState): Transaction | null {
  if (!trs.some((t) => t.docChanged)) return null;
  return devolverAsImagens(trs, antes, depois) ?? acertarAsFiguras(depois);
}

// ---------------------------------------------------------------------------
// As teclas

const cursorNaLegenda = (estado: EditorState, parte: ParteNoEditor): Transaction => estado.tr.setSelection(TextSelection.create(estado.doc, parte.pos + 1 + parte.no.content.size)).scrollIntoView();
const selecionar = (estado: EditorState, pos: number): Transaction => estado.tr.setSelection(NodeSelection.create(estado.doc, pos)).scrollIntoView();

/** A tecla com uma imagem selecionada. Null: a tecla não é das imagens. */
function teclaNaImagem(estado: EditorState, parte: ParteNaFigura, ev: KeyboardEvent, emCima: boolean): Transaction | true | null {
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return null;
  const partes = partesDaFigura(estado.doc.nodeAt(parte.figura)!, parte.figura);
  const passo = ev.key === "ArrowLeft" ? -1 : ev.key === "ArrowRight" ? 1 : 0;
  // Na ponta, a tecla é das imagens do mesmo jeito: o Alt+← não chega ao "voltar" do navegador.
  if (ev.altKey) return passo ? (moverParte(estado, parte.figura, parte.indice, parte.indice + passo) ?? true) : null;
  if (passo) return partes[parte.indice + passo] ? selecionar(estado, partes[parte.indice + passo].pos) : true;
  if (ev.key === "Backspace" || ev.key === "Delete") return apagarParte(estado, parte.pos);
  if (ev.key === "Enter" || ev.key === (emCima ? "ArrowUp" : "ArrowDown")) return cursorNaLegenda(estado, parte);
  if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
    // Para o lado sem a legenda: a imagem da outra linha, ou o que vem antes (ou depois) dela no texto.
    const outra = partes[parte.indice + (ev.key === "ArrowUp" ? -parte.porLinha : parte.porLinha)];
    if (outra) return selecionar(estado, outra.pos);
    if (ev.key === "ArrowDown") return estado.tr.setSelection(TextSelection.create(estado.doc, parte.figura + 2)).scrollIntoView();
    const de = Selection.findFrom(estado.doc.resolve(parte.figura), -1);
    return de ? estado.tr.setSelection(de).scrollIntoView() : true;
  }
  return null;
}

/** A tecla com o cursor numa legenda. */
function teclaNaLegenda(view: EditorView, parte: ParteNaFigura, ev: KeyboardEvent, emCima: boolean): Transaction | true | null {
  const { state } = view;
  // O Enter não parte a legenda em duas (a imagem ficaria repetida): vai para a legenda seguinte e, da última, para o título.
  if (ev.key === "Enter" && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
    const proxima = partesDaFigura(state.doc.nodeAt(parte.figura)!, parte.figura)[parte.indice + 1];
    return proxima ? cursorNaLegenda(state, proxima) : state.tr.setSelection(TextSelection.create(state.doc, parte.figura + 2)).scrollIntoView();
  }
  if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || !state.selection.empty) return null;
  // A seta que sai da legenda para o lado da imagem a seleciona: é o clique de quem usa só o teclado.
  if (ev.key === (emCima ? "ArrowDown" : "ArrowUp") && view.endOfTextblock(emCima ? "down" : "up")) return selecionar(state, parte.pos);
  return null;
}

const CHAVE = new PluginKey("partesDaFigura");

export const partesDaFiguraNoTexto = (titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "partesDaFigura",
    // Antes do Enter das listas fáceis e do colar; depois das listas abertas no cursor ("@", "#").
    priority: 1060,
    addProseMirrorPlugins() {
      const emCima = () => !!titulos.modelo && formaDasPartes(titulos.modelo).emCima;
      return [
        new Plugin({
          key: CHAVE,
          appendTransaction: cuidarDasPartes,
          props: {
            handleKeyDown(view, ev) {
              const imagem = parteSelecionada(view.state);
              const legenda = imagem ? null : parteDoCursor(view.state);
              const feito = imagem ? teclaNaImagem(view.state, imagem, ev, emCima()) : legenda ? teclaNaLegenda(view, legenda, ev, emCima()) : null;
              if (feito && feito !== true) view.dispatch(feito);
              return !!feito;
            },
            // Escrever com uma imagem selecionada escreve na legenda dela.
            handleTextInput(view, _de, _ate, texto) {
              const imagem = parteSelecionada(view.state);
              if (!imagem) return false;
              view.dispatch(cursorNaLegenda(view.state, imagem));
              view.dispatch(view.state.tr.insertText(texto).scrollIntoView());
              return true;
            },
            handlePaste(view, _ev, slice) {
              const imagem = parteSelecionada(view.state);
              if (!imagem) return false;
              const tr = colarNaFigura(view.state, slice.content);
              if (tr) view.dispatch(tr.setMeta("paste", true).setMeta("uiEvent", "paste"));
              // O texto colado vai para a legenda, por quem cuida do colar.
              else view.dispatch(cursorNaLegenda(view.state, imagem));
              return !!tr;
            },
          },
        }),
      ];
    },
  });
