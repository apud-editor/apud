// O teorema, a definição e a demonstração no editor (R27c): a conta e as mudanças no texto. Quem desenha é enunciado-no-texto.ts;
// o que conta como enunciado, para tudo, é documento/enunciados.ts.
//
// O rótulo é um bloco ("Teorema 2.1", com o nome dentro), e o texto são os blocos seguintes com a marca `noEnunciado`. Como na página
// deitada (pagina-deitada.ts), não há fim para pôr. `cuidarDosEnunciados` olha cada mudança e mantém três coisas:
//   - o que nasce dentro de um enunciado é dele (o Enter, o colar, dividir ou trocar o tipo de um bloco);
//   - a marca sem rótulo acima sai: um título no meio encerra o enunciado, e o que vem depois é texto comum;
//   - o rótulo nunca fica sem texto embaixo, e depois do último enunciado há onde escrever.
// Os comandos que tiram blocos de propósito dizem isso com `comoFicou`.

import { Fragment, Slice, type Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, PluginKey, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { outroNomeValido } from "../documento/enunciados";
import type { EspecieDeEnunciado } from "../documento/modelo";
import {
  NO_DA_CITACAO_LONGA,
  NO_DA_EPIGRAFE,
  NO_DA_EQUACAO,
  NO_DA_FIGURA,
  NO_DA_PAGINA_EM_BRANCO,
  NO_DA_REFERENCIA_DA_OBRA,
  NO_DA_TABELA,
  NO_DO_ALGORITMO,
  NO_DO_CODIGO,
  NO_DO_ENUNCIADO,
  NO_DO_ESPACO,
} from "../documento/tiptap";
import { andouNoHistorico } from "./historico-unico";
import { blocosTocados, comoEsta, estaDeitado, inicioDoBloco, naMesmaFolha, trocados } from "./pagina-deitada";

/** Os blocos que podem ser de um enunciado: todos os do topo, menos os que o encerram. */
export const NOS_DO_ENUNCIADO = [
  "paragraph",
  "bulletList",
  "orderedList",
  "quebraDePagina",
  NO_DA_PAGINA_EM_BRANCO,
  NO_DA_EPIGRAFE,
  NO_DO_ESPACO,
  NO_DA_REFERENCIA_DA_OBRA,
  NO_DA_CITACAO_LONGA,
  NO_DA_FIGURA,
  NO_DA_TABELA,
  NO_DO_ALGORITMO,
  NO_DO_CODIGO,
  NO_DA_EQUACAO,
];
const PODEM_SER = new Set(NOS_DO_ENUNCIADO);

const CHAVE = new PluginKey("enunciado");
/** A transação que diz sozinha o que é de cada enunciado: `cuidarDosEnunciados` não dá a marca ao que ela pôs. */
export const comoFicou = (tr: Transaction): Transaction => tr.setMeta(CHAVE, "como-ficou");
/** A transação que leva o cursor para o nome, mesmo vazio. Sem isto, o nome vazio (que não aparece) não recebe o cursor. */
const NO_NOME = new PluginKey("nomeDoEnunciado");

export const ehRotulo = (no: NoPM | null | undefined): boolean => no?.type.name === NO_DO_ENUNCIADO;
export const temAMarca = (no: NoPM | null | undefined): boolean => no?.attrs.noEnunciado === true;
/** O bloco é de um enunciado, o rótulo também. */
const estaDentro = (no: NoPM | null | undefined): boolean => ehRotulo(no) || temAMarca(no);
/** Os dois estão na mesma folha e no mesmo enunciado (ou fora de todos). Só para vizinhos. */
export const naMesmaCaixa = (a: NoPM | null | undefined, b: NoPM | null | undefined): boolean => naMesmaFolha(a, b) && temAMarca(a) === temAMarca(b);
/** As marcas de um bloco que o que entra no lugar dele herda. */
export const marcasDaCaixa = (no: NoPM | null | undefined): Record<string, true> | null => {
  const marcas = { ...(estaDeitado(no) ? { deitada: true as const } : {}), ...(temAMarca(no) ? { noEnunciado: true as const } : {}) };
  return Object.keys(marcas).length ? marcas : null;
};

/** Um enunciado: os índices do rótulo e do último bloco, e onde ele começa e acaba no texto. */
export interface EnunciadoNoEditor {
  rotulo: number;
  ultimo: number;
  de: number;
  ate: number;
}

export function enunciadosDoEditor(doc: NoPM): EnunciadoNoEditor[] {
  const saida: EnunciadoNoEditor[] = [];
  doc.forEach((no, pos, i) => {
    if (ehRotulo(no)) return void saida.push({ rotulo: i, ultimo: i, de: pos, ate: pos + no.nodeSize });
    const aberto = saida.at(-1);
    if (temAMarca(no) && aberto?.ultimo === i - 1) Object.assign(aberto, { ultimo: i, ate: pos + no.nodeSize });
  });
  return saida;
}

/** O enunciado que tem o bloco `indice`. */
export function enunciadoDoBloco(doc: NoPM, indice: number): EnunciadoNoEditor | null {
  if (!estaDentro(doc.maybeChild(indice))) return null;
  return enunciadosDoEditor(doc).find((e) => e.rotulo <= indice && indice <= e.ultimo) ?? null;
}

const ehParagrafoVazio = (no: NoPM | null | undefined) => no?.type.name === "paragraph" && no.content.size === 0;
const ate = (tr: Transaction, pos: number, para: 1 | -1 = 1) => tr.setSelection(Selection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)), para));
/** O cursor no começo do texto de um enunciado. */
const noTexto = (tr: Transaction, e: Pick<EnunciadoNoEditor, "de">) => ate(tr, e.de + tr.doc.nodeAt(e.de)!.nodeSize);

/** O rótulo em que o cursor (ou o começo da seleção) está, com a posição dele. */
function rotuloDoCursor(estado: Pick<EditorState, "selection">): { no: NoPM; pos: number } | null {
  const { $from } = estado.selection;
  return $from.depth === 1 && ehRotulo($from.parent) ? { no: $from.parent, pos: $from.before(1) } : null;
}

// ---------------------------------------------------------------------------
// Pôr, mudar e tirar

/** O tipo pedido: a espécie e, em "outro", o nome que a pessoa escreveu. */
export interface TipoDoEnunciado {
  especie: EspecieDeEnunciado;
  outro?: string;
}

const atributosDoTipo = ({ especie, outro }: TipoDoEnunciado) => ({ especie, outro: especie === "outro" ? outroNomeValido(outro ?? "") || null : null });

/** O texto em que o cursor está pode ser de um enunciado: não num título, num glossário, numa figura nem numa célula. */
export function cabeEnunciado(estado: EditorState): boolean {
  const { $from } = estado.selection;
  const { primeiro, ultimo } = blocosTocados(estado);
  if (estado.selection.empty) {
    if ($from.depth === 0) return true;
    const no = estado.doc.child(primeiro);
    return ehRotulo(no) || ["paragraph", "bulletList", "orderedList", NO_DA_CITACAO_LONGA].includes(no.type.name);
  }
  // Um trecho de uma célula ou da legenda não é um bloco do texto.
  if (primeiro === ultimo && $from.depth > 1 && [NO_DA_FIGURA, NO_DA_TABELA, NO_DO_CODIGO, NO_DO_ALGORITMO, NO_DA_EPIGRAFE].includes(estado.doc.child(primeiro).type.name)) return false;
  for (let i = primeiro; i <= ultimo; i++) if (estaDentro(estado.doc.child(i)) || PODEM_SER.has(estado.doc.child(i).type.name)) return true;
  return false;
}

/** Muda o tipo do enunciado cujo rótulo está em `pos`. O nome, o código e o "com número" escolhido ficam. */
export function mudarOTipo(tr: Transaction, pos: number, tipo: TipoDoEnunciado): Transaction {
  const no = tr.doc.nodeAt(pos);
  return ehRotulo(no) ? tr.setNodeMarkup(pos, undefined, { ...no!.attrs, ...atributosDoTipo(tipo) }) : tr;
}

/** Tira o destaque: o rótulo some, com o nome, e o texto fica como texto comum. */
export function tirarODestaque(estado: EditorState, pos: number): Transaction | null {
  const indice = estado.doc.resolve(pos).index(0);
  const e = enunciadoDoBloco(estado.doc, indice);
  if (!e) return null;
  const tr = estado.tr;
  let p = e.de;
  for (let i = e.rotulo; i <= e.ultimo; i++) {
    const no = estado.doc.child(i);
    if (temAMarca(no)) tr.setNodeAttribute(p, "noEnunciado", null);
    p += no.nodeSize;
  }
  const doNome = estado.selection.from < e.de + estado.doc.child(e.rotulo).nodeSize && estado.selection.from > e.de;
  tr.delete(e.de, e.de + estado.doc.child(e.rotulo).nodeSize);
  if (doNome) ate(tr, e.de);
  return comoFicou(tr);
}

/** Um rótulo novo antes do bloco `primeiro`, com os blocos até `ultimo` dentro dele. O que sobra embaixo, de outro enunciado, fica solto. */
function destacar(tr: Transaction, primeiro: number, ultimo: number, tipo: TipoDoEnunciado): Transaction {
  const { doc } = tr;
  let pos = inicioDoBloco(doc, primeiro);
  const de = pos;
  for (let i = primeiro; i < doc.childCount; i++) {
    const no = doc.child(i);
    const dele = i <= ultimo;
    if (!dele && !temAMarca(no)) break;
    if (temAMarca(no) !== dele) tr.setNodeAttribute(pos, "noEnunciado", dele || null);
    pos += no.nodeSize;
  }
  const rotulo = tr.doc.type.schema.nodes[NO_DO_ENUNCIADO].create({ ...atributosDoTipo(tipo), ...(estaDeitado(doc.child(primeiro)) ? { deitada: true } : {}) });
  return comoFicou(tr.insert(de, rotulo));
}

/** Um enunciado vazio depois do bloco `indice`, com o cursor no texto dele. */
function vazioDepoisDe(estado: EditorState, indice: number, tipo: TipoDoEnunciado): Transaction {
  const pos = inicioDoBloco(estado.doc, indice + 1);
  const deitada = estaDeitado(estado.doc.maybeChild(indice)) ? { deitada: true } : null;
  const { nodes } = estado.schema;
  const tr = estado.tr.insert(pos, [nodes[NO_DO_ENUNCIADO].create({ ...atributosDoTipo(tipo), ...deitada }), nodes.paragraph.create({ noEnunciado: true, ...deitada })]);
  return comoFicou(noTexto(tr, { de: pos }));
}

/**
 * O menu Inserir e a "/":
 *   - com texto selecionado, os blocos dele viram um enunciado (sem apagar nada), até o próximo título;
 *   - num parágrafo vazio, é ele que vira; no começo de um com texto (a "/" ali), também;
 *   - no meio de um texto, entra um enunciado vazio embaixo;
 *   - num enunciado inteiro (ou no começo dele), só o tipo muda.
 */
export function porEnunciado(estado: EditorState, tipo: TipoDoEnunciado): Transaction | null {
  if (!cabeEnunciado(estado)) return null;
  const { doc, selection } = estado;
  let { primeiro, ultimo } = blocosTocados(estado);
  if (selection.empty) {
    if (selection.$from.depth === 0) return vazioDepoisDe(estado, primeiro - 1, tipo).scrollIntoView();
    const e = enunciadoDoBloco(doc, primeiro);
    const no = doc.child(primeiro);
    const noComeco = no.type.name === "paragraph" && selection.$from.parentOffset === 0;
    if (e && (primeiro === e.rotulo || (noComeco && primeiro === e.rotulo + 1))) return comoFicou(mudarOTipo(estado.tr, e.de, tipo)).scrollIntoView();
    if (!noComeco) return vazioDepoisDe(estado, e ? e.ultimo : primeiro, tipo).scrollIntoView();
    return noTexto(destacar(estado.tr, primeiro, primeiro, tipo), { de: inicioDoBloco(doc, primeiro) }).scrollIntoView();
  }
  // Os títulos do começo da seleção ficam de fora; o primeiro que vem depois encerra.
  while (primeiro <= ultimo && !estaDentro(doc.child(primeiro)) && !PODEM_SER.has(doc.child(primeiro).type.name)) primeiro++;
  if (primeiro > ultimo) return null;
  const e = enunciadoDoBloco(doc, primeiro);
  if (e && primeiro <= e.rotulo + 1) return comoFicou(mudarOTipo(estado.tr, e.de, tipo)).scrollIntoView();
  let fim = primeiro;
  while (fim < ultimo && PODEM_SER.has(doc.child(fim + 1).type.name)) fim++;
  const antes = selection.getBookmark();
  const tr = destacar(estado.tr, primeiro, fim, tipo);
  // A seleção continua no mesmo texto, agora sem o rótulo.
  return tr.setSelection(antes.map(tr.mapping).resolve(tr.doc)).scrollIntoView();
}

/** "Dar um nome": o cursor vai para o nome, no fim do que já está escrito. */
export function irParaONome(estado: EditorState, pos: number): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (!ehRotulo(no)) return null;
  return estado.tr.setSelection(TextSelection.create(estado.doc, pos + 1 + no!.content.size)).setMeta(NO_NOME, true).scrollIntoView();
}

/**
 * Um bloco (uma quebra, uma tabela, uma lista) pedido com o cursor no nome: o nome não se parte, e o cursor vai antes para o fim do
 * primeiro bloco do texto. Nulo com o cursor fora do nome.
 */
export function foraDoNome(estado: EditorState): Transaction | null {
  const r = rotuloDoCursor(estado);
  if (!r) return null;
  const tr = noTexto(estado.tr, { de: r.pos });
  const { $from } = tr.selection;
  return $from.parent.isTextblock ? tr.setSelection(TextSelection.create(tr.doc, $from.end())) : tr;
}

/** "Tirar o nome". */
export function tirarONome(estado: EditorState, pos: number): Transaction | null {
  const no = estado.doc.nodeAt(pos);
  if (!ehRotulo(no) || !no!.content.size) return null;
  const tr = estado.tr.delete(pos + 1, pos + 1 + no!.content.size);
  return rotuloDoCursor(estado)?.pos === pos ? noTexto(tr, { de: pos }) : tr;
}

/** "Com número" (ou sem): `null` volta ao que o modelo diz do tipo. */
export const comOuSemNumero = (estado: EditorState, pos: number, comNumero: boolean | null): Transaction => estado.tr.setNodeAttribute(pos, "comNumero", comNumero);

// ---------------------------------------------------------------------------
// As teclas

/**
 * O Enter: no nome, vai para o texto; num parágrafo vazio no fim, sai do enunciado, como numa lista (se já há uma linha vazia
 * embaixo, o cursor vai para ela). O que acabou de entrar, sem nome nem texto, deixa de ser um. Null nos outros lugares.
 */
export function enterNoEnunciado(estado: EditorState): Transaction | null {
  const doNome = rotuloDoCursor(estado);
  if (doNome) return noTexto(estado.tr, { de: doNome.pos }).scrollIntoView();
  const { $from, empty } = estado.selection;
  if (!empty || $from.depth !== 1 || !ehParagrafoVazio($from.parent) || !temAMarca($from.parent)) return null;
  const i = $from.index(0);
  const e = enunciadoDoBloco(estado.doc, i);
  if (!e || e.ultimo !== i) return null;
  const de = $from.before(1);
  if (e.rotulo === i - 1) return estado.doc.child(e.rotulo).content.size ? estado.tr : tirarODestaque(estado, e.de)!.scrollIntoView();
  const abaixo = estado.doc.maybeChild(i + 1);
  if (ehParagrafoVazio(abaixo) && naMesmaFolha(abaixo, $from.parent)) {
    const tr = estado.tr.delete(de, de + $from.parent.nodeSize);
    return comoFicou(tr.setSelection(TextSelection.create(tr.doc, de + 1))).scrollIntoView();
  }
  return comoFicou(estado.tr.setNodeAttribute(de, "noEnunciado", null)).scrollIntoView();
}

/** O Backspace: no começo do texto, tira o destaque e deixa o texto; no começo do nome, não apaga nada. */
export function backspaceNoEnunciado(estado: EditorState): Transaction | null {
  const { $from, empty } = estado.selection;
  if (!empty || $from.parentOffset !== 0 || $from.depth !== 1) return null;
  const doNome = rotuloDoCursor(estado);
  if (doNome) return doNome.no.content.size ? estado.tr : noTexto(estado.tr, { de: doNome.pos }).scrollIntoView();
  const e = enunciadoDoBloco(estado.doc, $from.index(0));
  return e && e.rotulo === $from.index(0) - 1 ? tirarODestaque(estado, e.de)!.scrollIntoView() : null;
}

/** O Delete no fim do nome não junta nada; no fim do bloco de cima, apaga a linha vazia ou tira o destaque do de baixo. */
export function deleteNoEnunciado(estado: EditorState): Transaction | null {
  const { $from, empty } = estado.selection;
  if (!empty || $from.depth < 1 || $from.parentOffset !== $from.parent.content.size) return null;
  if (rotuloDoCursor(estado)) return estado.tr;
  const abaixo = $from.after(1);
  if ($from.pos !== abaixo - $from.depth || !ehRotulo(estado.doc.nodeAt(abaixo))) return null;
  if (ehParagrafoVazio($from.parent) && $from.depth === 1) {
    const e = enunciadoDoBloco(estado.doc, $from.index(0));
    // O único parágrafo do enunciado de cima não some: o rótulo ficaria sem texto.
    if (e && e.rotulo === $from.index(0) - 1) return estado.tr;
    const tr = estado.tr.delete($from.before(1), abaixo);
    return noTexto(tr, { de: $from.before(1) }).scrollIntoView();
  }
  return tirarODestaque(estado, abaixo)!.scrollIntoView();
}

const UMA_PALAVRA = { frente: /^\s*(?:[\p{L}\p{N}]+|[^\s\p{L}\p{N}]+)?/u, tras: /(?:[\p{L}\p{N}]+|[^\s\p{L}\p{N}]+)?\s*$/u };

/**
 * O Ctrl+Delete e o Ctrl+Backspace no nome: a palavra, e nada além do nome. (O do navegador passava do nome para o texto que corre ao
 * lado dele e apagava o parágrafo inteiro.) Na beirada do nome, e no começo do texto, fazem o mesmo que sem o Ctrl.
 */
export function palavraNoEnunciado(estado: EditorState, para: "frente" | "tras"): Transaction | null {
  const beirada = para === "frente" ? deleteNoEnunciado(estado) : backspaceNoEnunciado(estado);
  if (beirada) return beirada;
  const r = rotuloDoCursor(estado);
  if (!r || !estado.selection.empty) return null;
  const { $from } = estado.selection;
  // Uma citação ou uma fórmula conta como uma palavra: aqui, um caractere que não é letra.
  const ler = (de: number, a: number) => r.no.textBetween(de, a, "", "\ufffc");
  const quanto = para === "frente" ? UMA_PALAVRA.frente.exec(ler($from.parentOffset, r.no.content.size))![0].length : UMA_PALAVRA.tras.exec(ler(0, $from.parentOffset))![0].length;
  if (!quanto) return estado.tr;
  return (para === "frente" ? estado.tr.delete($from.pos, $from.pos + quanto) : estado.tr.delete($from.pos - quanto, $from.pos)).scrollIntoView();
}

/** As setas entre o texto de cima, o nome e o texto: na tela, eles estão na mesma linha, e o navegador pula letras ali. */
export function setaNoEnunciado(estado: EditorState, para: "direita" | "esquerda"): Transaction | null {
  const { selection, doc } = estado;
  if (!(selection instanceof TextSelection) || !selection.empty) return null;
  const { $from } = selection;
  const aoFimDoDeCima = (pos: number) => {
    const antes = Selection.findFrom(doc.resolve(pos), -1);
    return antes ? estado.tr.setSelection(antes).scrollIntoView() : estado.tr;
  };
  const doNome = rotuloDoCursor(estado);
  if (para === "direita") {
    if ($from.parentOffset !== $from.parent.content.size) return null;
    if (doNome) return noTexto(estado.tr, { de: doNome.pos }).scrollIntoView();
    const abaixo = $from.after(1);
    const rotulo = $from.pos === abaixo - $from.depth ? doc.nodeAt(abaixo) : null;
    if (!ehRotulo(rotulo)) return null;
    return (rotulo!.content.size ? estado.tr.setSelection(TextSelection.create(doc, abaixo + 1)) : noTexto(estado.tr, { de: abaixo })).scrollIntoView();
  }
  if ($from.parentOffset !== 0) return null;
  if (doNome) return aoFimDoDeCima(doNome.pos);
  const de = $from.before(1);
  if ($from.pos !== de + $from.depth) return null;
  const rotulo = doc.resolve(de).nodeBefore;
  if (!ehRotulo(rotulo)) return null;
  return rotulo!.content.size ? estado.tr.setSelection(TextSelection.create(doc, de - 1)).scrollIntoView() : aoFimDoDeCima(de - rotulo!.nodeSize);
}

// ---------------------------------------------------------------------------
// O que cada mudança deixa certo

/** O que nasceu nesta mudança nasceu dentro de um enunciado? `doCursor`: o bloco em que ele estava antes dela. */
function nasceuDentro(antes: NoPM, { de, ateAntes }: { de: number; ateAntes: number }, doCursor: number): boolean {
  if (ateAntes > de) {
    for (let i = de; i < ateAntes; i++) if (!estaDentro(antes.child(i))) return false;
    return true;
  }
  const acima = de > 0 && estaDentro(antes.child(de - 1));
  return acima && (temAMarca(antes.maybeChild(de)) || doCursor === de - 1);
}

/** Tira a marca de quem não é bloco do topo (um parágrafo do enunciado que entrou numa lista ou numa célula). */
function semMarcaPorDentro(tr: Transaction, pos: number, no: NoPM) {
  no.descendants((filho, desloc) => {
    if (filho.attrs.noEnunciado) tr.setNodeAttribute(pos + 1 + desloc, "noEnunciado", null);
    return !filho.isTextblock;
  });
}

/** Onde está agora o bloco que uma das transações deixou em `pos`; -1 quando ele não existe mais. */
function agoraEm(transacoes: readonly Transaction[], k: number, pos: number, doc: NoPM): number {
  const p = transacoes.slice(k + 1).reduce((x, t) => t.mapping.map(x), pos);
  return p < doc.content.size && doc.resolve(p).depth === 0 ? p : -1;
}

export function cuidarDosEnunciados(transacoes: readonly Transaction[], antes: EditorState, estado: EditorState): Transaction | null {
  const mudou = transacoes.some((t) => t.docChanged);
  const tr = estado.tr;
  // O Ctrl+Z e o Ctrl+Y devolvem o texto como ele estava, e ele já estava certo.
  if (mudou && !transacoes.some(andouNoHistorico)) {
    /** Os rótulos cujo texto acabou de virar outra coisa (um título): eles somem, e não ganham um parágrafo vazio. */
    const semTexto = new Set<NoPM>();
    transacoes.forEach((t, k) => {
      if (!t.docChanged) return;
      const troca = trocados(t.before, t.doc);
      // (O que outro cuidado acrescentou, como a linha do fim do trabalho, não é do enunciado.)
      const naoMexer = t.getMeta(CHAVE) || t.getMeta("appendedTransaction");
      const dentro = !naoMexer && nasceuDentro(t.before, troca, (k ? transacoes[k - 1].selection : antes.selection).$from.index(0));
      let chegouRotulo = false;
      let pos = inicioDoBloco(t.doc, troca.de);
      for (let i = troca.de; i < troca.ateDepois; i++) {
        const no = t.doc.child(i);
        const agora = agoraEm(transacoes, k, pos, estado.doc);
        pos += no.nodeSize;
        chegouRotulo ||= ehRotulo(no);
        const noAgora = agora < 0 ? null : estado.doc.nodeAt(agora);
        if (!noAgora || noAgora.isInline) continue;
        // O que veio com o rótulo dele já traz a marca; o que vem depois dele, sem ela, é texto comum.
        if (dentro && !chegouRotulo && PODEM_SER.has(noAgora.type.name) && !temAMarca(noAgora)) tr.setNodeAttribute(agora, "noEnunciado", true);
        if (!PODEM_SER.has(no.type.name) && !ehRotulo(no) && troca.ateAntes > troca.de && i === troca.de && ehRotulo(t.doc.maybeChild(i - 1))) semTexto.add(t.doc.child(i - 1));
        semMarcaPorDentro(tr, agora, noAgora);
      }
      // Um rótulo entrou no meio de outro enunciado: o resto daquele não passa para este.
      if (!naoMexer && chegouRotulo && temAMarca(t.before.maybeChild(troca.ateAntes))) {
        const doDono = enunciadoDoBloco(t.before, troca.ateAntes);
        if (doDono && doDono.rotulo < troca.de)
          for (let i = troca.ateDepois; i < t.doc.childCount && temAMarca(t.doc.child(i)); i++) {
            const agora = agoraEm(transacoes, k, pos, estado.doc);
            pos += t.doc.child(i).nodeSize;
            if (agora >= 0 && temAMarca(estado.doc.nodeAt(agora))) tr.setNodeAttribute(agora, "noEnunciado", null);
          }
      }
    });
    acertarOsRotulos(tr, semTexto);
    recortouInteiros(transacoes, antes, tr);
    if (temAMarca(tr.doc.lastChild)) tr.insert(tr.doc.content.size, estado.schema.nodes.paragraph.create());
  }
  if (!tr.docChanged) return selecaoForaDoRotulo(transacoes, antes, estado);
  const daSelecao = selecaoForaDoRotulo(transacoes, antes, estado, tr);
  if (!transacoes.some((t) => t.docChanged && t.getMeta("addToHistory") !== false)) tr.setMeta("addToHistory", false);
  // A folha do rótulo é a do texto dele: a página deitada não a põe de volta (as duas regras se responderiam para sempre).
  return comoFicou(comoEsta(daSelecao ?? tr));
}

/** A marca sem rótulo acima sai; o rótulo sem texto ganha um parágrafo (ou some, se o texto dele virou um título); e a folha dele é a do texto. */
function acertarOsRotulos(tr: Transaction, semTexto: ReadonlySet<NoPM>) {
  const passos: (() => void)[] = [];
  const { doc } = tr;
  let aberto = false;
  doc.forEach((no, pos, i) => {
    if (temAMarca(no) && !aberto) passos.push(() => tr.setNodeAttribute(pos, "noEnunciado", null));
    aberto = ehRotulo(no) || (aberto && temAMarca(no));
    if (!ehRotulo(no)) return;
    const primeiro = doc.maybeChild(i + 1);
    if (temAMarca(primeiro)) {
      if (!naMesmaFolha(primeiro, no)) passos.push(() => tr.setNodeAttribute(pos, "deitada", estaDeitado(primeiro) || null));
      return;
    }
    const fim = pos + no.nodeSize;
    if (semTexto.has(no) && !no.content.size) passos.push(() => tr.delete(pos, fim));
    else passos.push(() => tr.insert(fim, tr.doc.type.schema.nodes.paragraph.create({ noEnunciado: true, ...(estaDeitado(no) ? { deitada: true } : {}) })));
  });
  // De trás para a frente: as posições de cima não mudam.
  for (const passo of passos.reverse()) passo();
}

/** O nome vazio não aparece, e o cursor não fica nele; e uma seleção que passa pelo nome começa (ou acaba) no texto. */
function selecaoForaDoRotulo(transacoes: readonly Transaction[], antes: EditorState, estado: EditorState, base?: Transaction): Transaction | null {
  const { selection, doc } = base ?? estado;
  if (!(selection instanceof TextSelection) || !transacoes.some((t) => t.selectionSet || t.docChanged)) return null;
  const { $from, $to, $anchor, $head } = selection;
  if (selection.empty) {
    if (!ehRotulo($from.parent) || $from.parent.content.size || transacoes.some((t) => t.getMeta(NO_NOME))) return null;
    // Quem apagou a última letra do nome continua nele.
    if (rotuloDoCursor(antes) && transacoes.some((t) => t.docChanged)) return null;
    if (rotuloDoCursor(antes)?.pos === $from.before(1)) return null;
    return noTexto(base ?? estado.tr, { de: $from.before(1) });
  }
  if ($from.sameParent($to) || (!ehRotulo($from.parent) && !ehRotulo($to.parent))) return null;
  const tr = base ?? estado.tr;
  const doTexto = (r: typeof $from) => (ehRotulo(r.parent) ? Selection.near(doc.resolve(r.after(1)), 1).$from : r);
  const [a, h] = [doTexto($anchor), doTexto($head)];
  tr.setSelection(TextSelection.between(a, h));
  // Quem começou a seleção no nome quis o enunciado, e não só o texto: a cópia leva o rótulo.
  return ehRotulo($from.parent) ? tr.setMeta(DESDE_O_ROTULO, true) : tr;
}

/** A seleção de agora começou no nome (ou no rótulo) do enunciado. */
export const DESDE_O_ROTULO = new PluginKey<boolean>("desdeORotulo");

// ---------------------------------------------------------------------------
// Copiar e recortar

/**
 * Os enunciados que a seleção leva inteiros, do começo do texto do primeiro bloco ao fim do último. Um só parágrafo selecionado não
 * conta (quem seleciona a frase quer a frase), a não ser que a seleção venha de cima ou do rótulo.
 */
export function inteirosNaSelecao(estado: EditorState): EnunciadoNoEditor[] {
  const { selection: sel, doc } = estado;
  if (sel.empty || sel instanceof NodeSelection) return [];
  return enunciadosDoEditor(doc).filter((e) => {
    if (e.ultimo === e.rotulo) return false;
    const comeco = Selection.near(doc.resolve(e.de + doc.child(e.rotulo).nodeSize), 1).from;
    const fim = Selection.near(doc.resolve(e.ate), -1).to;
    if (sel.from > comeco || sel.to < fim) return false;
    return sel.from <= e.de || e.ultimo > e.rotulo + 1 || DESDE_O_ROTULO.getState(estado) === true;
  });
}

/**
 * O que se copia leva o rótulo só com o enunciado inteiro, e ganha um código novo ao entrar (`identificadoresUnicos`). Um pedaço vai
 * como texto comum, sem rótulo e sem marca.
 */
export function semMeioEnunciado(slice: Slice, estado: EditorState): Slice {
  const { selection: sel, doc } = estado;
  const inteiros = inteirosNaSelecao(estado);
  if (!slice.content.childCount) return slice;
  if (!slice.content.firstChild!.isBlock && !inteiros.length) return slice;
  let { openStart, openEnd } = slice;
  let conteudo = slice.content;
  let primeiro = sel.$from.index(0);
  if (inteiros.length && sel.$from.sharedDepth(sel.to) > 0) {
    // Um parágrafo só, selecionado desde o rótulo: o recorte é o texto dele, e o bloco vem do próprio texto.
    conteudo = Fragment.from(doc.child(primeiro));
    openStart = openEnd = 0;
  }
  const deInteiros = new Set<number>();
  for (const e of inteiros) for (let i = e.rotulo; i <= e.ultimo; i++) deInteiros.add(i);
  const nos: NoPM[] = [];
  const quantos = conteudo.childCount;
  const comRotulo = inteiros.find((e) => e.rotulo === primeiro - 1);
  if (comRotulo) {
    nos.push(doc.child(comRotulo.rotulo));
    openStart = 0;
  }
  conteudo.forEach((no, _pos, k) => {
    const i = primeiro + k;
    if (deInteiros.has(i)) {
      if (k === 0) openStart = 0;
      if (k === quantos - 1) openEnd = 0;
      nos.push(no);
    } else if (ehRotulo(no)) {
      if (no.content.size) nos.push(doc.type.schema.nodes.paragraph.create(null, no.content));
      else if (k === 0) openStart = Math.min(openStart, 1);
    } else nos.push(temAMarca(no) ? no.type.create({ ...no.attrs, noEnunciado: null }, no.content, no.marks) : no);
  });
  const recorte = Fragment.from(nos);
  return new Slice(recorte, Math.min(openStart, nos[0]?.isTextblock ? 1 : openStart), openEnd);
}

/** O enunciado recortado inteiro leva o rótulo: o que sobra dele no texto é uma linha comum. */
function recortouInteiros(transacoes: readonly Transaction[], antes: EditorState, tr: Transaction) {
  if (!transacoes.some((t) => t.getMeta("uiEvent") === "cut")) return;
  for (const e of inteirosNaSelecao(antes).reverse()) {
    const pos = transacoes.reduce((p, t) => t.mapping.map(p, -1), e.de);
    const no = tr.doc.nodeAt(pos);
    const primeiro = no && tr.doc.nodeAt(pos + no.nodeSize);
    if (!ehRotulo(no) || !ehParagrafoVazio(primeiro)) continue;
    tr.setNodeAttribute(pos + no!.nodeSize, "noEnunciado", null).delete(pos, pos + no!.nodeSize);
  }
}

// ---------------------------------------------------------------------------
// Mudar de lugar

/** Há algum enunciado no texto? */
export const temEnunciado = (doc: NoPM): boolean => {
  for (let i = 0; i < doc.childCount; i++) if (ehRotulo(doc.child(i))) return true;
  return false;
};

/** Os blocos `primeiro` a `ultimo` e, com o rótulo ou o primeiro bloco de um enunciado entre eles, o enunciado todo: os dois não se separam. */
export function comOEnunciado(doc: NoPM, primeiro: number, ultimo: number): { primeiro: number; ultimo: number } {
  for (const e of enunciadosDoEditor(doc)) {
    if (e.rotulo > ultimo || e.rotulo + 1 < primeiro) continue;
    primeiro = Math.min(primeiro, e.rotulo);
    ultimo = Math.max(ultimo, e.ultimo);
  }
  return { primeiro, ultimo };
}

/**
 * Onde o grupo pode cair: nunca entre o rótulo e o texto de um enunciado (cai antes dele), e um enunciado não entra no meio de outro
 * (cai depois dele, ou antes, quando o mouse está na metade de cima). Um bloco do próprio enunciado pode virar o primeiro do texto.
 */
export function lacunaDoGrupo(doc: NoPM, primeiro: number, ultimo: number, lacuna: number): number {
  const e = enunciadosDoEditor(doc).find((x) => lacuna > x.rotulo && lacuna <= x.ultimo);
  if (!e || (primeiro <= e.rotulo && ultimo >= e.ultimo)) return lacuna;
  let levaRotulo = false;
  for (let i = primeiro; i <= ultimo; i++) levaRotulo ||= ehRotulo(doc.child(i));
  if (levaRotulo) return lacuna - e.rotulo - 1 <= (e.ultimo - e.rotulo) / 2 ? e.rotulo : e.ultimo + 1;
  return lacuna === e.rotulo + 1 && !(primeiro > e.rotulo && ultimo <= e.ultimo) ? e.rotulo : lacuna;
}

/**
 * Os blocos `primeiro` a `ultimo` acabaram de mudar de lugar: entre dois blocos de um enunciado, são dele; na beirada, continuam nele
 * só os que já eram; fora, são texto comum. `dono`: o rótulo do enunciado de onde eles saíram. Um grupo que leva rótulos fica como está.
 */
export function acertarNoEnunciado(tr: Transaction, primeiro: number, ultimo: number, dono: NoPM | null): Transaction {
  const { doc } = tr;
  for (let i = primeiro; i <= ultimo; i++) if (ehRotulo(doc.child(i))) return comoFicou(tr);
  const acima = enunciadoDoBloco(doc, primeiro - 1);
  const fica = !!acima && (temAMarca(doc.maybeChild(ultimo + 1)) || (!!dono && doc.child(acima.rotulo) === dono));
  let pos = inicioDoBloco(doc, primeiro);
  for (let i = primeiro; i <= ultimo; i++) {
    const no = doc.child(i);
    if (PODEM_SER.has(no.type.name) && temAMarca(no) !== fica) tr.setNodeAttribute(pos, "noEnunciado", fica || null);
    pos += no.nodeSize;
  }
  return comoFicou(tr);
}
