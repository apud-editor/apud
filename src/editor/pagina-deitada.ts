// A página deitada no editor (R26a): a conta e as mudanças no texto. Quem desenha a folha é folha-deitada.ts.
//
// Cada bloco do topo pode ter a marca `deitada`; os vizinhos com ela formam uma folha só. Não há começo nem fim para pôr, e
// por isso nada pode faltar: o que não tem a marca está em pé.
//
// O cuidado é a marca não se perder no caminho: o Enter, o colar, dividir ou trocar o tipo de um bloco criam blocos novos, e um
// deles sem a marca partiria a folha em duas. Em vez de cada comando cuidar disso, `cuidarDaFolha` olha cada mudança do texto
// e dá a marca ao que nasceu dentro de uma folha. Os comandos que tiram blocos da folha de propósito (sair com o Enter, "Pôr em
// pé", o "+" da margem) dizem isso com `comoEsta`.
//
// A outra regra: depois de uma folha sempre há onde escrever em pé, também no fim do trabalho.

import { Extension } from "@tiptap/core";
import { Fragment, Slice, type Node as NoPM } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import {
  NO_DA_CITACAO_LONGA,
  NO_DA_EPIGRAFE,
  NO_DA_EQUACAO,
  NO_DA_FIGURA,
  NO_DA_LISTA_DE_REFERENCIAS,
  NO_DA_PAGINA_EM_BRANCO,
  NO_DA_PARTE,
  NO_DA_REFERENCIA_DA_OBRA,
  NO_DA_TABELA,
  NO_DO_ALGORITMO,
  NO_DO_CODIGO,
  NO_DO_ENUNCIADO,
  NO_DO_ESPACO,
  NO_DO_GLOSSARIO,
  NO_DO_INDICE,
} from "../documento/tiptap";
import { andouNoHistorico } from "./historico-unico";

/** Os blocos do topo do texto: todos podem ficar deitados. */
export const NOS_QUE_DEITAM = [
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "quebraDePagina",
  NO_DA_PAGINA_EM_BRANCO,
  NO_DA_EPIGRAFE,
  NO_DO_ESPACO,
  NO_DA_LISTA_DE_REFERENCIAS,
  NO_DA_REFERENCIA_DA_OBRA,
  NO_DA_PARTE,
  NO_DO_GLOSSARIO,
  NO_DO_INDICE,
  NO_DA_CITACAO_LONGA,
  NO_DA_FIGURA,
  NO_DA_TABELA,
  NO_DO_ALGORITMO,
  NO_DO_CODIGO,
  NO_DA_EQUACAO,
  NO_DO_ENUNCIADO,
];

/** O nome da ação que desfaz a folha: o botão dela e o item do menu Inserir. */
export const NOME_DE_POR_EM_PE = "Pôr em pé";

const CHAVE = new PluginKey("paginaDeitada");
/** A transação que diz sozinha o que fica deitado: `cuidarDaFolha` não mexe no que ela pôs. */
export const comoEsta = (tr: Transaction): Transaction => tr.setMeta(CHAVE, "como-esta");

export const estaDeitado = (no: NoPM | null | undefined): boolean => no?.attrs.deitada === true;
/** Os dois estão na mesma folha (ou os dois em pé). Só para vizinhos. */
export const naMesmaFolha = (a: NoPM | null | undefined, b: NoPM | null | undefined): boolean => estaDeitado(a) === estaDeitado(b);

/** Uma folha: os índices do primeiro e do último bloco dela, e onde ela começa e acaba no texto. */
export interface Folha {
  primeiro: number;
  ultimo: number;
  de: number;
  ate: number;
}

/** As folhas deitadas do texto, na ordem. */
export function folhasDoTexto(doc: NoPM): Folha[] {
  const folhas: Folha[] = [];
  doc.forEach((no, pos, i) => {
    if (!estaDeitado(no)) return;
    const aberta = folhas.at(-1);
    if (aberta?.ultimo === i - 1) Object.assign(aberta, { ultimo: i, ate: pos + no.nodeSize });
    else folhas.push({ primeiro: i, ultimo: i, de: pos, ate: pos + no.nodeSize });
  });
  return folhas;
}

const vazio = (no: NoPM | null | undefined) => no?.type.name === "paragraph" && no.content.size === 0;

/** A folha é só um parágrafo sem nada escrito (a que acabou de entrar). */
export const folhaVazia = (doc: NoPM, f: Folha): boolean => f.primeiro === f.ultimo && vazio(doc.child(f.primeiro));

/** Os blocos do topo que a seleção toca. A que acaba no começo do bloco seguinte não conta com ele. */
export function blocosTocados(estado: Pick<EditorState, "selection">): { primeiro: number; ultimo: number } {
  const { $from, $to } = estado.selection;
  if ($from.depth === 0) return { primeiro: $from.index(), ultimo: Math.max($from.index(), $to.index() - ($to.pos > $from.pos && $to.depth === 0 ? 1 : 0)) };
  const primeiro = $from.index(0);
  const naBeira = $to.pos > $from.pos && $to.index(0) > primeiro && ($to.depth === 0 || $to.pos === $to.start(1));
  return { primeiro, ultimo: naBeira ? $to.index(0) - 1 : $to.index(0) };
}

/** Tudo o que a seleção toca está deitado: a ação do menu é "Pôr em pé". */
export function selecaoDeitada(estado: EditorState): boolean {
  const { primeiro, ultimo } = blocosTocados(estado);
  for (let i = primeiro; i <= ultimo; i++) if (!estaDeitado(estado.doc.maybeChild(i))) return false;
  return true;
}

export const inicioDoBloco = (doc: NoPM, indice: number): number => {
  let pos = 0;
  for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
  return pos;
};

/** Põe (ou tira) a marca nos blocos `primeiro` a `ultimo`. */
function marcar(tr: Transaction, primeiro: number, ultimo: number, deitar: boolean): Transaction {
  let pos = inicioDoBloco(tr.doc, primeiro);
  for (let i = primeiro; i <= ultimo; i++) {
    const no = tr.doc.child(i);
    if (estaDeitado(no) !== deitar) tr.setNodeAttribute(pos, "deitada", deitar ? true : null);
    pos += no.nodeSize;
  }
  return tr;
}

/** Os blocos em que se escreve: com o cursor num deles, sem seleção, a página deitada entra vazia, depois dele. */
const DE_ESCREVER = new Set(["paragraph", "heading", "bulletList", "orderedList", NO_DA_CITACAO_LONGA, NO_DA_EPIGRAFE, NO_DO_GLOSSARIO, NO_DA_PARTE]);

/** Uma folha nova depois do bloco `indice` (ou no começo, com -1), vazia e com o cursor dentro. */
function folhaVaziaDepoisDe(estado: EditorState, indice: number): Transaction {
  const pos = inicioDoBloco(estado.doc, indice + 1);
  const tr = estado.tr.insert(pos, estado.schema.nodes.paragraph.create({ deitada: true }));
  return comoEsta(tr.setSelection(TextSelection.create(tr.doc, pos + 1)));
}

/**
 * "Página deitada": deita os blocos selecionados, inteiros; sem seleção, a tabela ou a figura do cursor. Com o cursor num
 * texto, entra uma folha vazia depois do bloco dele; num parágrafo vazio, é ele que deita.
 */
export function deitar(estado: EditorState): Transaction {
  const sel = estado.selection;
  const { primeiro, ultimo } = blocosTocados(estado);
  if (sel.empty) {
    const no = sel.$from.depth ? estado.doc.child(primeiro) : null;
    if (!no) return folhaVaziaDepoisDe(estado, primeiro - 1).scrollIntoView();
    if (DE_ESCREVER.has(no.type.name) && !vazio(no)) return folhaVaziaDepoisDe(estado, primeiro).scrollIntoView();
  }
  return comoEsta(marcar(estado.tr, primeiro, ultimo, true)).scrollIntoView();
}

/** "Pôr em pé": as folhas que a seleção toca (ou a que tem o bloco `indice`) voltam ao texto, com tudo o que há nelas. */
export function porEmPe(estado: EditorState, indice?: number): Transaction | null {
  const { primeiro, ultimo } = indice === undefined ? blocosTocados(estado) : { primeiro: indice, ultimo: indice };
  const folhas = folhasDoTexto(estado.doc).filter((f) => f.primeiro <= ultimo && f.ultimo >= primeiro);
  if (!folhas.length) return null;
  const tr = estado.tr;
  for (const f of folhas) marcar(tr, f.primeiro, f.ultimo, false);
  return comoEsta(tr);
}

/** O item do menu Inserir: deita ou, com tudo já deitado, põe em pé. */
export const deitarOuPorEmPe = (estado: EditorState): Transaction | null => (selecaoDeitada(estado) ? porEmPe(estado) : deitar(estado));

/**
 * O Enter num parágrafo vazio no fim da folha sai dela, como numa lista: a linha vazia fica em pé, embaixo (se já há uma, o
 * cursor vai para ela). Null nos outros lugares.
 */
export function enterSaiDaFolha(estado: EditorState): Transaction | null {
  const { $from, empty } = estado.selection;
  if (!empty || $from.depth !== 1 || !vazio($from.parent) || !estaDeitado($from.parent)) return null;
  const i = $from.index(0);
  const abaixo = estado.doc.maybeChild(i + 1);
  if (estaDeitado(abaixo)) return null;
  const de = $from.before(1);
  if (vazio(abaixo)) {
    // A folha que era só esta linha some com ela.
    const tr = estado.tr.delete(de, de + $from.parent.nodeSize);
    return comoEsta(tr.setSelection(TextSelection.create(tr.doc, de + 1))).scrollIntoView();
  }
  return comoEsta(estado.tr.setNodeAttribute(de, "deitada", null)).scrollIntoView();
}

/** Escrever embaixo do que está na folha: o cursor vai para o fim dela ou, se o último bloco não é de texto, nasce um parágrafo. */
export function escreverNoFimDaFolha(estado: EditorState, f: Folha): Transaction {
  const ultimo = estado.doc.child(f.ultimo);
  if (ultimo.isTextblock) return estado.tr.setSelection(TextSelection.create(estado.doc, f.ate - 1));
  return folhaVaziaDepoisDe(estado, f.ultimo);
}

/**
 * Virar lista aqui poderia juntar um bloco deitado com um em pé, ou um de um teorema com um de fora (R27c): a seleção atravessa a
 * beirada, ou há uma lista do outro lado dela.
 */
export function listaNaBeirada({ doc, selection }: Pick<EditorState, "doc" | "selection">): boolean {
  const { primeiro, ultimo } = blocosTocados({ selection });
  const juntos = (a: NoPM | null, b: NoPM | null) => naMesmaFolha(a, b) && a?.attrs.noEnunciado === b?.attrs.noEnunciado;
  for (let i = primeiro; i < ultimo; i++) if (!juntos(doc.maybeChild(i), doc.maybeChild(i + 1))) return true;
  const listaDoOutroLado = (vizinho: NoPM | null, no: NoPM | null) => !!vizinho && /List$/.test(vizinho.type.name) && !juntos(vizinho, no);
  return listaDoOutroLado(doc.maybeChild(primeiro - 1), doc.maybeChild(primeiro)) || listaDoOutroLado(doc.maybeChild(ultimo + 1), doc.maybeChild(ultimo));
}

/**
 * Os blocos `primeiro` a `ultimo` acabaram de mudar de lugar: entre dois deitados, eles deitam; entre dois em pé, ficam em pé;
 * na beirada de uma folha, continuam como estavam. Um grupo que leva uma folha inteira (e não um pedaço dela) a leva deitada:
 * `inteiras` diz os índices, no grupo, dos blocos dessas folhas.
 */
export function acertarNoLugar(tr: Transaction, primeiro: number, ultimo: number, inteiras: ReadonlySet<number> = new Set()): Transaction {
  const doc = tr.doc;
  const antes = estaDeitado(doc.maybeChild(primeiro - 1));
  const depois = estaDeitado(doc.maybeChild(ultimo + 1));
  if (antes === depois) for (let i = primeiro; i <= ultimo; i++) if (antes || !inteiras.has(i - primeiro)) marcar(tr, i, i, antes);
  return comoEsta(tr);
}

/** Dos blocos `primeiro` a `ultimo`, os de folhas que estão inteiras entre eles (o índice conta do primeiro). Um bloco sozinho não conta. */
export function folhasInteiras(doc: NoPM, primeiro: number, ultimo: number): Set<number> {
  const saida = new Set<number>();
  if (primeiro === ultimo) return saida;
  for (const f of folhasDoTexto(doc)) if (f.primeiro >= primeiro && f.ultimo <= ultimo) for (let i = f.primeiro; i <= f.ultimo; i++) saida.add(i - primeiro);
  return saida;
}

// ---------------------------------------------------------------------------
// A folha não se parte

/** Os blocos do topo que uma mudança trocou: de `de` até `ateAntes` no texto de antes, até `ateDepois` no de agora. */
export function trocados(antes: NoPM, depois: NoPM) {
  const menor = Math.min(antes.childCount, depois.childCount);
  let de = 0;
  while (de < menor && antes.child(de) === depois.child(de)) de++;
  let ateAntes = antes.childCount;
  let ateDepois = depois.childCount;
  while (ateAntes > de && ateDepois > de && antes.child(ateAntes - 1) === depois.child(ateDepois - 1)) {
    ateAntes--;
    ateDepois--;
  }
  return { de, ateAntes, ateDepois };
}

/** O que nasceu nesta mudança nasceu dentro de uma folha? `doCursor`: o bloco em que ele estava antes dela. */
function nasceuNaFolha(antes: NoPM, { de, ateAntes }: { de: number; ateAntes: number }, doCursor: number): boolean {
  if (ateAntes > de) {
    for (let i = de; i < ateAntes; i++) if (!estaDeitado(antes.child(i))) return false;
    return true;
  }
  const acima = de > 0 && estaDeitado(antes.child(de - 1));
  const abaixo = estaDeitado(antes.maybeChild(de));
  // Na beirada, o bloco novo é de quem o pediu: o do cursor.
  return (acima && abaixo) || (acima && doCursor === de - 1) || (abaixo && doCursor === de);
}

/** Tira a marca de quem não é bloco do topo (um parágrafo deitado que entrou numa lista ou numa célula). */
function semMarcaPorDentro(tr: Transaction, pos: number, no: NoPM) {
  no.descendants((filho, desloc) => {
    if (filho.attrs.deitada) tr.setNodeAttribute(pos + 1 + desloc, "deitada", null);
    return !filho.isTextblock;
  });
}

/** Depois de cada mudança no texto: o que nasceu dentro de uma folha fica nela, e depois da última há onde escrever em pé. */
export function cuidarDaFolha(transacoes: readonly Transaction[], antes: EditorState, estado: EditorState): Transaction | null {
  const mudou = transacoes.some((t) => t.docChanged);
  const tr = estado.tr;
  // O Ctrl+Z e o Ctrl+Y devolvem o texto como ele estava, e ele já estava certo.
  if (mudou && !transacoes.some(andouNoHistorico)) {
    transacoes.forEach((t, k) => {
      if (!t.docChanged) return;
      const troca = trocados(t.before, t.doc);
      const naFolha = !t.getMeta(CHAVE) && nasceuNaFolha(t.before, troca, (k ? transacoes[k - 1].selection : antes.selection).$from.index(0));
      let pos = inicioDoBloco(t.doc, troca.de);
      for (let i = troca.de; i < troca.ateDepois; i++) {
        const no = t.doc.child(i);
        const agora = transacoes.slice(k + 1).reduce((p, seguinte) => seguinte.mapping.map(p), pos);
        pos += no.nodeSize;
        const noAgora = agora < estado.doc.content.size && estado.doc.resolve(agora).depth === 0 ? estado.doc.nodeAt(agora) : null;
        if (!noAgora || noAgora.isInline) continue;
        if (naFolha && !estaDeitado(noAgora)) tr.setNodeAttribute(agora, "deitada", true);
        semMarcaPorDentro(tr, agora, noAgora);
      }
    });
  }
  if (estaDeitado(tr.doc.lastChild)) tr.insert(tr.doc.content.size, estado.schema.nodes.paragraph.create());
  if (!tr.docChanged) return null;
  if (!mudou || !transacoes.some((t) => t.docChanged && t.getMeta("addToHistory") !== false)) tr.setMeta("addToHistory", false);
  return comoEsta(tr);
}

// ---------------------------------------------------------------------------
// O copiar

/** A primeira (ou a última) posição do cursor dentro de um bloco do topo. */
function pontaDoBloco(doc: NoPM, pos: number, fim: boolean): number {
  let no = doc.nodeAt(pos)!;
  let p = fim ? pos + no.nodeSize : pos;
  while (!no.isTextblock && !no.isAtom && no.childCount) {
    no = fim ? no.lastChild! : no.firstChild!;
    p += fim ? -1 : 1;
  }
  return no.isTextblock ? p + (fim ? -1 : 1) : p;
}

/**
 * O que se copia leva a folha só quando ela vai inteira: um pedaço dela, colado noutro lugar, é texto comum. A folha inteira na
 * ponta do que se copiou vai fechada: aberta, o primeiro parágrafo dela se juntaria ao do cursor e ficaria em pé.
 */
export function semMeiaFolha(slice: Slice, estado: EditorState): Slice {
  const { selection: sel, doc } = estado;
  if (!slice.content.childCount || !slice.content.firstChild!.isBlock) return slice;
  let { openStart, openEnd } = slice;
  const primeiro = sel.$from.index(0);
  // Dentro de um bloco só (um trecho, uma célula), nada do topo foi junto.
  const doTopo = sel instanceof NodeSelection ? sel.$from.depth === 0 : sel.$from.sharedDepth(sel.to) === 0;
  const inteiros = new Set<number>();
  if (doTopo)
    for (const f of folhasDoTexto(doc)) {
      const comecoDentro = sel.from <= pontaDoBloco(doc, f.de, false);
      const fimDentro = sel.to >= pontaDoBloco(doc, inicioDoBloco(doc, f.ultimo), true);
      if (!comecoDentro || !fimDentro) continue;
      for (let i = f.primeiro; i <= f.ultimo; i++) inteiros.add(i - primeiro);
      if (f.primeiro === primeiro) openStart = 0;
      if (f.ultimo - primeiro === slice.content.childCount - 1) openEnd = 0;
    }
  const nos: NoPM[] = [];
  slice.content.forEach((no, _pos, i) => nos.push(no.attrs.deitada && !inteiros.has(i) ? no.type.create({ ...no.attrs, deitada: null }, no.content, no.marks) : no));
  return new Slice(Fragment.from(nos), openStart, openEnd);
}

export const PaginaDeitada = Extension.create({
  name: "paginaDeitada",
  // Antes do Enter de sempre e do da lista (que não age num parágrafo do topo).
  priority: 1050,
  addGlobalAttributes() {
    return [
      {
        types: NOS_QUE_DEITAM,
        attributes: {
          deitada: {
            default: null,
            keepOnSplit: true,
            parseHTML: (el) => (el.hasAttribute("data-deitada") ? true : null),
            renderHTML: (attrs) => (attrs.deitada ? { "data-deitada": "" } : {}),
          },
        },
      },
    ];
  },
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const tr = enterSaiDaFolha(editor.state);
        if (!tr) return false;
        editor.view.dispatch(tr);
        return true;
      },
    };
  },
  addProseMirrorPlugins() {
    return [new Plugin({ key: CHAVE, appendTransaction: cuidarDaFolha, props: { transformCopied: (slice, view) => semMeiaFolha(slice, view.state) } })];
  },
});
