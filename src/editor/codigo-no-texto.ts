// O bloco de código no editor (R27d-1): o que ele guarda, as teclas de quem escreve nele, o destaque das palavras e os números das
// linhas. É uma ilustração como a tabela: o título, o programa, a fonte e a nota.
//
// O programa é um texto só, com as quebras de linha dentro dele: nada é traduzido, e o que se vê é o que sai. O destaque e os números
// são só desenho (decorações), feitos pela mesma conta do PDF e do Word (codigo/destaque.ts), e não entram no arquivo.

import { Extension, InputRule, Node } from "@tiptap/core";
import type { Node as NoPM, ResolvedPos } from "@tiptap/pm/model";
import { Plugin, PluginKey, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { ReplaceStep } from "@tiptap/pm/transform";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { carregarOsDestaques, linhasDestacadas, temAsGramaticas, type DestaqueDoCodigo, type PedacoDoCodigo } from "../codigo/destaque";
import { codigoDeFora, comecosDasLinhas, linhasCitadasDepois, linhasCitadasQueValem, nomeDaLinguagem, semAQuebraDoFim } from "../documento/codigo";
import type { Codigo, LinhaCitada } from "../documento/modelo";
import {
  editorDosBlocos,
  NO_DA_FONTE_DA_ILUSTRACAO,
  NO_DA_NOTA_DA_ILUSTRACAO,
  NO_DO_CODIGO,
  NO_DO_TEXTO_DO_CODIGO,
  NO_DO_TITULO_DA_ILUSTRACAO,
} from "../documento/tiptap";
import { destaqueDoCodigo } from "../modelos/ilustracoes";
import { atributoNaCopia, idNaCopia, simNaoNaCopia, tituloCurtoNaCopia } from "./copia-do-apud";
import { marcasDaCaixa } from "./enunciado";
import { sairParaOProximo } from "./fluidez";
import { andouNoHistorico } from "./historico-unico";
import { MARCA_DE_CODIGO } from "./marca-de-codigo";
import { novoIdDeIlustracao } from "./partes";
import type { TitulosDoTrabalho } from "./titulos";

// ---------------------------------------------------------------------------
// O que o bloco guarda

const BlocoDeCodigo = Node.create({
  name: NO_DO_CODIGO,
  group: "block",
  content: `${NO_DO_TITULO_DA_ILUSTRACAO} ${NO_DO_TEXTO_DO_CODIGO} ${NO_DA_FONTE_DA_ILUSTRACAO} ${NO_DA_NOTA_DA_ILUSTRACAO}`,
  isolating: true,
  defining: true,
  addAttributes() {
    return {
      id: idNaCopia,
      linguagem: atributoNaCopia<string | null>("linguagem", null, nomeDaLinguagem),
      numerarLinhas: simNaoNaCopia("numerarLinhas"),
      // As linhas que uma referência cruzada aponta vão na cópia, como o `id`: recortar e colar o código noutro lugar não as perde.
      linhasCitadas: {
        default: null,
        parseHTML: (el: HTMLElement) => {
          try {
            const lidas = linhasCitadasQueValem(JSON.parse(el.getAttribute("data-linhas-citadas") ?? "null"), textoDoPre(el.querySelector("pre")));
            return lidas.length ? lidas : null;
          } catch {
            return null;
          }
        },
        renderHTML: (a: Record<string, unknown>) => (a.linhasCitadas ? { "data-linhas-citadas": JSON.stringify(a.linhasCitadas) } : {}),
      },
      duasColunas: simNaoNaCopia("duasColunas"),
      fontePropria: simNaoNaCopia("fontePropria"), tituloCurto: tituloCurtoNaCopia,
    };
  },
  parseHTML() {
    return [{ tag: "div[data-bloco-de-codigo]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", { ...HTMLAttributes, "data-bloco-de-codigo": "", class: "codigo" }, 0];
  },
});

/** Na cópia, o programa que começa numa linha em branco diz isso à parte: quem lê uma página joga fora a primeira linha vazia de um `<pre>`. */
const COMECA_EM_BRANCO = "data-comeca-em-branco";
const textoDoPre = (pre: Element | null): string => (pre?.hasAttribute(COMECA_EM_BRANCO) ? "\n" : "") + (pre?.textContent ?? "");

const TextoDoCodigo = Node.create({
  name: NO_DO_TEXTO_DO_CODIGO,
  content: "text*",
  marks: "",
  code: true,
  whitespace: "pre",
  defining: true,
  parseHTML() {
    return [
      {
        tag: "pre[data-texto-do-codigo]",
        preserveWhitespace: "full",
        contentElement: (no) => {
          const pre = no as HTMLElement;
          const texto = textoDoPre(pre);
          pre.removeAttribute(COMECA_EM_BRANCO);
          if (texto !== pre.textContent) pre.prepend("\n");
          return pre;
        },
      },
    ];
  },
  renderHTML({ node }) {
    // Sem corretor nem tradução: um risco vermelho embaixo de cada nome do programa não ajuda ninguém.
    return ["pre", { "data-texto-do-codigo": "", ...(node.textContent.startsWith("\n") ? { [COMECA_EM_BRANCO]: "" } : {}), class: "codigo-texto", spellcheck: "false", translate: "no", autocorrect: "off", autocapitalize: "off" }, 0];
  },
});

// ---------------------------------------------------------------------------
// Onde o cursor está

export const ehTextoDoCodigo = (no: NoPM | null | undefined): boolean => no?.type.name === NO_DO_TEXTO_DO_CODIGO;

/** O ponto está num código: num bloco ou num trecho da frase. Ali, "@", "#", "/" e a citação escrita à mão são só texto. */
export function noCodigo($pos: ResolvedPos): boolean {
  if ($pos.parent.type.spec.code) return true;
  return !!$pos.nodeBefore?.marks.some((m) => m.type.name === MARCA_DE_CODIGO) && $pos.marks().some((m) => m.type.name === MARCA_DE_CODIGO);
}

/** O mesmo, contando com a marca que a pessoa acabou de ligar (Ctrl+E) e ainda não escreveu nada. */
export const cursorNoCodigo = (estado: EditorState): boolean =>
  noCodigo(estado.selection.$from) || (estado.selection.empty && !!estado.storedMarks?.some((m) => m.type.name === MARCA_DE_CODIGO));

export interface CodigoDoCursor {
  /** Onde o bloco começa, e ele. */
  pos: number;
  no: NoPM;
  /** Onde o programa começa, e ele. */
  inicio: number;
  codigo: string;
  /** A seleção, dentro do programa. */
  de: number;
  ate: number;
}

/** O programa em que a seleção está inteira, ou null. */
export function codigoDoCursor(estado: EditorState): CodigoDoCursor | null {
  const { $from, $to } = estado.selection;
  if (!(estado.selection instanceof TextSelection) || !ehTextoDoCodigo($from.parent) || !$from.sameParent($to)) return null;
  const d = $from.depth - 1;
  return { pos: $from.before(d), no: $from.node(d), inicio: $from.start(), codigo: $from.parent.textContent, de: $from.parentOffset, ate: $to.parentOffset };
}

/** Onde o programa de um bloco de código começa (a posição do primeiro caractere). */
export function inicioDoPrograma(no: NoPM, pos: number): number {
  let achado = pos;
  no.forEach((filho, desvio) => void (ehTextoDoCodigo(filho) && (achado = pos + 1 + desvio + 1)));
  return achado;
}

/** O que o programa vazio diz. */
export const DICA_DO_CODIGO_VAZIO = "Cole ou escreva o código. Ctrl+Enter sai dele";

// ---------------------------------------------------------------------------
// Pôr

/** Um código novo, vazio ou com o que se colou. */
export const blocoDeCodigoNovo = (codigo = "", linguagem?: string): Codigo => ({ tipo: "codigo", id: novoIdDeIlustracao(), codigo: semAQuebraDoFim(codigoDeFora(codigo)), ...(linguagem ? { linguagem } : {}), titulo: [], fonte: [] });

/**
 * O código entra depois do bloco do cursor, ou no lugar do parágrafo vazio, e o cursor vai para dentro do programa: é ali que a
 * pessoa cola ou escreve primeiro. O título fica logo em cima.
 */
export function inserirCodigo(estado: EditorState, bloco: Codigo, tr = estado.tr): Transaction {
  const { $from, to } = tr.selection;
  const topo = $from.depth ? $from.node(1) : null;
  const vazio = topo?.type.name === "paragraph" && !topo.content.size;
  const de = topo ? (vazio ? $from.before(1) : $from.after(1)) : to;
  const json = editorDosBlocos([bloco]).content![0];
  const marcas = marcasDaCaixa(topo);
  const no = estado.schema.nodeFromJSON(marcas ? { ...json, attrs: { ...json.attrs, ...marcas } } : json);
  tr.replaceWith(de, vazio ? $from.after(1) : de, no);
  const fim = de + no.nodeSize;
  if (!tr.doc.resolve(fim).nodeAfter) tr.insert(fim, estado.schema.nodes.paragraph.create());
  return tr.setSelection(TextSelection.create(tr.doc, inicioDoPrograma(no, de) + bloco.codigo.length)).scrollIntoView();
}

/** Uma linha vazia logo depois do código do cursor, com o cursor nela: o lugar do que não cabe dentro dele. */
export function linhaDepoisDoCodigo(estado: EditorState): Transaction | null {
  const c = codigoDoCursor(estado);
  if (!c) return null;
  const fim = c.pos + c.no.nodeSize;
  const tr = estado.tr.insert(fim, estado.schema.nodes.paragraph.create(marcasDaCaixa(c.no)));
  return tr.setSelection(TextSelection.create(tr.doc, fim + 1)).scrollIntoView();
}

// ---------------------------------------------------------------------------
// As teclas

/** O recuo que o programa já usa: a tabulação, ou o menor recuo com espaços (2 ou 4). Num código sem recuo, quatro espaços. */
export function unidadeDoRecuo(codigo: string): string {
  const recuos = codigo.match(/^[ \t]+(?=\S)/gm) ?? [];
  if (recuos.some((r) => r.startsWith("\t"))) return "\t";
  const menor = Math.min(...recuos.map((r) => r.length));
  return " ".repeat(menor === 2 ? 2 : 4);
}

const trocar = (estado: EditorState, c: CodigoDoCursor, de: number, ate: number, texto: string): Transaction =>
  texto ? estado.tr.replaceWith(c.inicio + de, c.inicio + ate, estado.schema.text(texto)) : estado.tr.delete(c.inicio + de, c.inicio + ate);

const selecionar = (tr: Transaction, c: CodigoDoCursor, de: number, ate = de) => tr.setSelection(TextSelection.create(tr.doc, c.inicio + de, c.inicio + ate)).scrollIntoView();

/** O Enter: a linha nova começa com o recuo da de cima. */
export function enterNoCodigo(estado: EditorState): Transaction | null {
  const c = codigoDoCursor(estado);
  if (!c) return null;
  const comeco = c.codigo.lastIndexOf("\n", c.de - 1) + 1;
  const recuo = /^[ \t]*/.exec(c.codigo.slice(comeco, c.de))![0];
  const texto = `\n${recuo}`;
  return selecionar(trocar(estado, c, c.de, c.ate, texto), c, c.de + texto.length);
}

/** As linhas que a seleção toca, como posições no programa. Uma seleção que acaba no começo de uma linha não a toca. */
function linhasDaSelecao(c: CodigoDoCursor): { de: number; ate: number } {
  const de = c.codigo.lastIndexOf("\n", c.de - 1) + 1;
  const ultima = c.ate > c.de && c.codigo[c.ate - 1] === "\n" ? c.ate - 1 : c.ate;
  const quebra = c.codigo.indexOf("\n", ultima);
  return { de, ate: quebra < 0 ? c.codigo.length : quebra };
}

/** O Tab: com o cursor, recua até a parada seguinte; com um trecho selecionado, recua as linhas dele. */
export function tabNoCodigo(estado: EditorState): Transaction | null {
  const c = codigoDoCursor(estado);
  if (!c) return null;
  const unidade = unidadeDoRecuo(c.codigo);
  if (c.de === c.ate) {
    const coluna = c.de - (c.codigo.lastIndexOf("\n", c.de - 1) + 1);
    const texto = unidade === "\t" ? unidade : " ".repeat(unidade.length - (coluna % unidade.length));
    return selecionar(trocar(estado, c, c.de, c.ate, texto), c, c.de + texto.length);
  }
  return mudarAsLinhas(estado, c, (linha) => (linha.trim() ? unidade + linha : linha));
}

/** O Shift+Tab: volta um recuo na linha do cursor ou nas selecionadas. Sem recuo, não faz nada, mas a tecla é do código. */
export function shiftTabNoCodigo(estado: EditorState): Transaction | null {
  const c = codigoDoCursor(estado);
  if (!c) return null;
  const quanto = unidadeDoRecuo(c.codigo) === "  " ? 2 : 4;
  return mudarAsLinhas(estado, c, (linha) => linha.replace(new RegExp(`^(?:\\t| {1,${quanto}}(?!\\t)| *\\t)`), ""));
}

function mudarAsLinhas(estado: EditorState, c: CodigoDoCursor, mudar: (linha: string) => string): Transaction {
  const { de, ate } = linhasDaSelecao(c);
  const antes = c.codigo.slice(de, ate).split("\n");
  const tr = estado.tr;
  let p = de;
  // Linha a linha, e só o começo de cada uma: a seleção e as linhas citadas ficam no lugar.
  let desvio = 0;
  let primeiro = 0;
  antes.forEach((linha, i) => {
    const nova = mudar(linha);
    if (nova !== linha) {
      const comeco = c.inicio + p + desvio;
      if (nova.length > linha.length) tr.insertText(nova.slice(0, nova.length - linha.length), comeco);
      else tr.delete(comeco, comeco + linha.length - nova.length);
      desvio += nova.length - linha.length;
    }
    if (i === 0) primeiro = desvio;
    p += linha.length + 1;
  });
  if (!tr.docChanged) return tr;
  const { anchor, head } = estado.selection;
  if (c.de === c.ate) return selecionar(tr, c, Math.max(de, c.de + desvio));
  const [a, b] = [Math.max(de, c.de + (c.de === de && primeiro > 0 ? 0 : primeiro)), c.ate + desvio];
  return tr.setSelection(TextSelection.create(tr.doc, c.inicio + (anchor <= head ? a : b), c.inicio + (anchor <= head ? b : a))).scrollIntoView();
}

/** O Backspace no começo do programa: um código sem nada escrito volta a ser uma linha vazia; nos outros, não junta com o título. */
export function backspaceNoCodigo(estado: EditorState): Transaction | null {
  const c = codigoDoCursor(estado);
  if (!c || c.de || c.ate) return null;
  if (c.no.textContent || c.no.childCount !== 4 || c.no.children.some((f) => f.content.size)) return estado.tr;
  const tr = estado.tr.replaceWith(c.pos, c.pos + c.no.nodeSize, estado.schema.nodes.paragraph.create(marcasDaCaixa(c.no)));
  return tr.setSelection(TextSelection.create(tr.doc, c.pos + 1)).scrollIntoView();
}

/** O Delete no fim do programa não puxa a fonte para dentro dele. */
export function deleteNoCodigo(estado: EditorState): Transaction | null {
  const c = codigoDoCursor(estado);
  return c && c.de === c.ate && c.ate === c.codigo.length ? estado.tr : null;
}

/** O Tab no título de um código vai para o programa, como o da tabela vai para a primeira célula. */
export function doTituloAoCodigo(estado: EditorState): Transaction | null {
  const { $from } = estado.selection;
  if ($from.parent.type.name !== NO_DO_TITULO_DA_ILUSTRACAO || $from.depth < 2 || $from.node(-1).type.name !== NO_DO_CODIGO) return null;
  const d = $from.depth - 1;
  return estado.tr.setSelection(TextSelection.create(estado.doc, inicioDoPrograma($from.node(d), $from.before(d)))).scrollIntoView();
}

/**
 * No teclado brasileiro, a crase apertada duas vezes chega ao programa como duas letras da mesma tecla: a primeira completa as três e abre
 * o código, e a segunda cairia dentro dele. Até a tecla seguinte, ela não entra.
 */
function semACraseQueSobra() {
  let acabouDeAbrir = false;
  return new Plugin({
    key: new PluginKey("craseQueSobra"),
    appendTransaction: (trs) => {
      if (trs.some((t) => t.getMeta(ABRIU_COM_CRASES))) acabouDeAbrir = true;
      return null;
    },
    props: {
      handleKeyDown: () => ((acabouDeAbrir = false), false),
      handleTextInput(view, _de, _ate, texto) {
        const sobra = acabouDeAbrir && texto === "`" && codigoDoCursor(view.state)?.codigo === "";
        acabouDeAbrir = false;
        return sobra;
      },
    },
  });
}
const ABRIU_COM_CRASES = "abriuComCrases";

const TeclasDoCodigo = Extension.create({
  name: "teclasDoCodigo",
  // Antes de todos os que usam o Enter e o Tab: dentro do programa, eles são dele.
  priority: 1300,
  addKeyboardShortcuts() {
    const fazer = (conta: (e: EditorState) => Transaction | null) => () => {
      const tr = conta(this.editor.state);
      if (!tr) return false;
      if (tr.docChanged || tr.selectionSet) this.editor.view.dispatch(tr);
      return true;
    };
    const sair = fazer((e) => (codigoDoCursor(e) ? sairParaOProximo(e)?.scrollIntoView() ?? null : null));
    const apagar = fazer(backspaceNoCodigo);
    const adiante = fazer(deleteNoCodigo);
    return {
      Enter: fazer(enterNoCodigo),
      "Shift-Enter": fazer(enterNoCodigo),
      "Mod-Enter": sair,
      "Alt-Enter": sair,
      Tab: () => fazer(tabNoCodigo)() || fazer(doTituloAoCodigo)(),
      "Shift-Tab": fazer(shiftTabNoCodigo),
      Backspace: apagar,
      "Mod-Backspace": apagar,
      Delete: adiante,
      "Mod-Delete": adiante,
    };
  },
  addProseMirrorPlugins: () => [semACraseQueSobra()],
  addInputRules() {
    return [
      // Três crases num parágrafo vazio. No teclado brasileiro, a crase apertada duas vezes escreve duas de uma vez: podem ser quatro.
      new InputRule({
        find: /^`{3,}$/,
        handler: ({ state, range }) => {
          const { $from } = state.selection;
          if ($from.depth !== 1 || $from.parent.type.name !== "paragraph" || $from.parent.content.size !== $from.parentOffset) return null;
          if ($from.parent.textContent.replace(/`/g, "")) return null;
          const { tr } = state;
          tr.delete(range.from, range.to);
          const vazio = tr.doc.resolve(range.from);
          const no = noDoCodigo(state, vazio.parent);
          tr.replaceWith(vazio.before(1), vazio.after(1), no);
          const fim = vazio.before(1) + no.nodeSize;
          if (!tr.doc.resolve(fim).nodeAfter) tr.insert(fim, state.schema.nodes.paragraph.create());
          tr.setSelection(TextSelection.create(tr.doc, inicioDoPrograma(no, vazio.before(1)))).setMeta(ABRIU_COM_CRASES, true);
        },
      }),
    ];
  },
});

/** Um bloco de código vazio, com a folha deitada e o enunciado do parágrafo que ele substitui. O identificador vem ao ser apontado. */
function noDoCodigo(estado: Pick<EditorState, "schema">, doLugar: NoPM): NoPM {
  const { nodes } = estado.schema;
  return nodes[NO_DO_CODIGO].create(marcasDaCaixa(doLugar), [nodes[NO_DO_TITULO_DA_ILUSTRACAO].create(), nodes[NO_DO_TEXTO_DO_CODIGO].create(), nodes[NO_DA_FONTE_DA_ILUSTRACAO].create(), nodes[NO_DA_NOTA_DA_ILUSTRACAO].create()]);
}

// ---------------------------------------------------------------------------
// As linhas citadas acompanham o texto

const textoDoFragmento = (s: ReplaceStep) => s.slice.content.textBetween(0, s.slice.content.size, "\n");

/** Depois de uma mudança, onde ficou cada linha citada ("linha 7 do Código 1"). O desfazer e o refazer já trazem o lugar certo. */
export function acompanharAsLinhas(trs: readonly Transaction[], antes: EditorState, depois: EditorState): Transaction | null {
  if (!trs.some((t) => t.docChanged) || trs.some(andouNoHistorico)) return null;
  const citados: { pos: number; de: unknown; citadas: LinhaCitada[]; codigo: string }[] = [];
  antes.doc.forEach((no, pos) => {
    const citadas = no.type.name === NO_DO_CODIGO ? (no.attrs.linhasCitadas as LinhaCitada[] | null) : null;
    if (citadas?.length) citados.push({ pos, de: citadas, citadas, codigo: programaDe(no) });
  });
  if (!citados.length) return null;
  for (const t of trs)
    t.steps.forEach((passo, i) => {
      const doc = t.docs[i + 1] ?? t.doc;
      for (const c of citados) {
        if (c.pos < 0) continue;
        const velho = t.docs[i].nodeAt(c.pos)!;
        const { pos, deleted } = passo.getMap().mapResult(c.pos, 1);
        const novo = deleted ? null : doc.nodeAt(pos);
        if (novo?.type.name !== NO_DO_CODIGO) {
          c.pos = -1;
          continue;
        }
        const inicio = inicioDoPrograma(velho, c.pos);
        const codigo = programaDe(novo);
        if (codigo !== c.codigo) {
          const direto = passo instanceof ReplaceStep && passo.from >= inicio && passo.to <= inicio + c.codigo.length;
          c.citadas = linhasCitadasDepois(c.citadas, c.codigo, direto ? { de: passo.from - inicio, ate: passo.to - inicio, texto: textoDoFragmento(passo) } : oQueMudou(c.codigo, codigo));
          c.codigo = codigo;
        }
        c.pos = pos;
      }
    });
  let tr: Transaction | null = null;
  for (const c of citados) {
    const no = c.pos < 0 ? null : depois.doc.nodeAt(c.pos);
    // Se a própria mudança já disse quais são as linhas citadas (uma referência nova), vale o que ela disse.
    if (!no || no.attrs.linhasCitadas !== c.de || JSON.stringify(c.citadas) === JSON.stringify(c.de)) continue;
    tr = (tr ?? depois.tr).setNodeAttribute(c.pos, "linhasCitadas", c.citadas.length ? c.citadas : null);
  }
  return tr;
}

/**
 * O que sobra de um programa num parágrafo, quando a pessoa apaga (ou escreve por cima de) uma seleção que começa no texto e acaba no
 * código: as linhas dele viram as do parágrafo. Num programa a linha nova é uma letra; no texto, ela se perderia.
 */
export function linhasForaDoCodigo(trs: readonly Transaction[], antes: EditorState, depois: EditorState): Transaction | null {
  const { $from, $to } = antes.selection;
  if (!trs.some((t) => t.docChanged) || trs.some(andouNoHistorico) || !ehTextoDoCodigo($to.parent) || $from.sameParent($to)) return null;
  const { $from: $agora } = depois.selection;
  const { parent } = $agora;
  if (!parent.inlineContent || parent.type.spec.code || !parent.textContent.includes("\n")) return null;
  const quebra = depois.schema.nodes.hardBreak;
  const tr = depois.tr;
  const onde: number[] = [];
  parent.descendants((no, pos) => {
    if (no.isText) for (const m of no.text!.matchAll(/\n/g)) onde.push($agora.start() + pos + m.index);
  });
  for (const pos of onde.reverse()) tr.replaceWith(pos, pos + 1, quebra && parent.type.contentMatch.matchType(quebra) ? quebra.create() : depois.schema.text(" "));
  return tr;
}

/** O programa de um bloco de código. */
export function programaDe(no: NoPM): string {
  for (const f of no.children) if (ehTextoDoCodigo(f)) return f.textContent;
  return "";
}

/** O pedaço que mudou entre dois textos: o que sobra tirando o começo e o fim iguais. */
function oQueMudou(antes: string, depois: string): { de: number; ate: number; texto: string } {
  let de = 0;
  while (de < antes.length && de < depois.length && antes[de] === depois[de]) de++;
  let fim = 0;
  while (fim < antes.length - de && fim < depois.length - de && antes[antes.length - 1 - fim] === depois[depois.length - 1 - fim]) fim++;
  return { de, ate: antes.length - fim, texto: depois.slice(de, depois.length - fim) };
}

// ---------------------------------------------------------------------------
// O destaque e os números

/** A classe de cada tipo de pedaço (codigo-no-texto.css), conforme o destaque do modelo. Sem cores, só as palavras e os comentários
 *  têm desenho próprio: marcar os outros só deixaria um código comprido mais lento de escrever. */
const classeDoPedaco = (p: PedacoDoCodigo, colorido: boolean) => (p.tipo && (colorido || p.tipo === "palavra" || p.tipo === "comentario") ? `cod-${p.tipo}` : null);

const NUMERO_DA_LINHA = () => {
  const n = document.createElement("span");
  n.className = "codigo-numero";
  n.contentEditable = "false";
  n.setAttribute("aria-hidden", "true");
  return n;
};

/** Os desenhos de um bloco de código, com as posições contadas do começo do programa. Guardados pelo próprio nó. */
interface DesenhoDoCodigo {
  linhas: PedacoDoCodigo[][];
  comecos: number[];
}
const desenhos = new WeakMap<NoPM, DesenhoDoCodigo>();

function desenhoDe(texto: NoPM, linguagem: string | undefined): DesenhoDoCodigo {
  let d = desenhos.get(texto);
  if (!d) {
    const codigo = texto.textContent;
    desenhos.set(texto, (d = { linhas: linhasDestacadas(codigo, linguagem), comecos: comecosDasLinhas(codigo) }));
  }
  return d;
}

/** A partir deste tamanho, o destaque espera a pessoa parar de escrever: até lá, as cores de antes acompanham o texto. */
const CODIGO_GRANDE = 20_000;
const ESPERA_DO_DESTAQUE = 250;

function decoracoesDoBloco(no: NoPM, pos: number, destaque: DestaqueDoCodigo): Decoration[] {
  const saida: Decoration[] = [];
  const inicio = inicioDoPrograma(no, pos);
  const texto = no.children.find(ehTextoDoCodigo);
  if (!texto) return saida;
  const linguagem = (no.attrs.linguagem as string | null) ?? undefined;
  const numerar = no.attrs.numerarLinhas === true;
  const colorido = destaque === "colorido";
  if (numerar || colorido) {
    const { comecos } = desenhoDe(texto, linguagem);
    saida.push(Decoration.node(inicio - 1, inicio - 1 + texto.nodeSize, { ...(numerar ? { "data-numeradas": "", style: `--algarismos: ${String(comecos.length).length}` } : {}), ...(colorido ? { "data-colorido": "" } : {}) }));
  }
  if (numerar) {
    const { comecos } = desenhoDe(texto, linguagem);
    for (const c of comecos) saida.push(Decoration.widget(inicio + c, NUMERO_DA_LINHA, { side: -1, key: "numero-da-linha", ignoreSelection: true }));
  }
  if (destaque === "nenhum" || !linguagem || !temAsGramaticas()) return saida;
  const { linhas, comecos } = desenhoDe(texto, linguagem);
  linhas.forEach((pedacos, i) => {
    let p = inicio + comecos[i];
    for (const pedaco of pedacos) {
      const classe = classeDoPedaco(pedaco, colorido);
      if (classe) saida.push(Decoration.inline(p, p + pedaco.texto.length, { class: classe }));
      p += pedaco.texto.length;
    }
  });
  return saida;
}

interface EstadoDoDesenho {
  decoracoes: DecorationSet;
  /** Os blocos de código da última vez, na ordem: o que não mudou não se refaz. */
  blocos: { no: NoPM; pos: number }[];
  destaque: DestaqueDoCodigo;
  /** Um código grande mudou, e o destaque dele ainda é o de antes. */
  atrasado: boolean;
}

const CHAVE = new PluginKey<EstadoDoDesenho>("codigoNoTexto");
const REFAZER = "refazer";

const blocosDeCodigo = (doc: NoPM) => {
  const saida: { no: NoPM; pos: number }[] = [];
  doc.forEach((no, pos) => void (no.type.name === NO_DO_CODIGO && saida.push({ no, pos })));
  return saida;
};

const mesmoDesenho = (a: NoPM, b: NoPM) =>
  a === b || (a.attrs.linguagem === b.attrs.linguagem && a.attrs.numerarLinhas === b.attrs.numerarLinhas && a.children.find(ehTextoDoCodigo) === b.children.find(ehTextoDoCodigo));

/** Num código grande, a mudança de dentro de uma linha não espera o destaque: ele vem quando a pessoa para de escrever. */
function podeEsperar(velho: NoPM, no: NoPM): boolean {
  if (velho.attrs.linguagem !== no.attrs.linguagem || velho.attrs.numerarLinhas !== no.attrs.numerarLinhas) return false;
  const [antes, depois] = [programaDe(velho), programaDe(no)];
  if (depois.length <= CODIGO_GRANDE) return false;
  return !no.attrs.numerarLinhas || comecosDasLinhas(antes).length === comecosDasLinhas(depois).length;
}

function desenharTudo(doc: NoPM, destaque: DestaqueDoCodigo): EstadoDoDesenho {
  const blocos = blocosDeCodigo(doc);
  return { decoracoes: blocos.length ? DecorationSet.create(doc, blocos.flatMap((b) => decoracoesDoBloco(b.no, b.pos, destaque))) : DecorationSet.empty, blocos, destaque, atrasado: false };
}

/** O destaque e os números, na tela. */
function desenhoDosCodigos(titulos: TitulosDoTrabalho) {
  const deAgora = (): DestaqueDoCodigo => (titulos.modelo && destaqueDoCodigo(titulos.modelo)) || "negrito e itálico";
  return new Plugin<EstadoDoDesenho>({
    key: CHAVE,
    state: {
      init: (_c, estado) => desenharTudo(estado.doc, deAgora()),
      apply(tr, antes) {
        const destaque = deAgora();
        if (tr.getMeta(CHAVE) === REFAZER || destaque !== antes.destaque) return desenharTudo(tr.doc, destaque);
        if (!tr.docChanged) return antes;
        const blocos = blocosDeCodigo(tr.doc);
        if (!blocos.length && !antes.blocos.length) return antes;
        const deAntes = new Map(antes.blocos.map((b) => [tr.mapping.map(b.pos, 1), b.no]));
        let { atrasado } = antes;
        let refazer = false;
        for (const { no, pos } of blocos) {
          const velho = deAntes.get(pos);
          if (velho && mesmoDesenho(velho, no)) continue;
          if (velho && podeEsperar(velho, no)) atrasado = true;
          else refazer = true;
        }
        // Refazer de uma vez, e não tirar os de um código e pôr os novos: tirar é o que mais demora num código de milhares de linhas.
        if (refazer) return desenharTudo(tr.doc, destaque);
        const decoracoes = antes.decoracoes.map(tr.mapping, tr.doc);
        return { decoracoes, blocos, destaque, atrasado };
      },
    },
    props: { decorations: (estado) => CHAVE.getState(estado)?.decoracoes },
    view(view) {
      let espera: ReturnType<typeof setTimeout> | undefined;
      const refazer = () => void (!view.isDestroyed && view.dispatch(view.state.tr.setMeta(CHAVE, REFAZER).setMeta("addToHistory", false)));
      const carregar = (v: EditorView) => {
        if (temAsGramaticas() || !CHAVE.getState(v.state)?.blocos.some((b) => b.no.attrs.linguagem)) return;
        void carregarOsDestaques().then(() => temAsGramaticas() && refazer());
      };
      const aoMudarOModelo = () => void (CHAVE.getState(view.state)?.blocos.length && deAgora() !== CHAVE.getState(view.state)?.destaque && refazer());
      carregar(view);
      const parar = titulos.ouvir(aoMudarOModelo);
      return {
        update(v, anterior) {
          if (v.state.doc === anterior.doc) return;
          carregar(v);
          if (!CHAVE.getState(v.state)?.atrasado) return;
          clearTimeout(espera);
          espera = setTimeout(refazer, ESPERA_DO_DESTAQUE);
        },
        destroy() {
          clearTimeout(espera);
          parar();
        },
      };
    },
  });
}

const DesenhoDoCodigo = (titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "desenhoDoCodigo",
    addProseMirrorPlugins() {
      return [desenhoDosCodigos(titulos), new Plugin({ key: new PluginKey("linhasCitadas"), appendTransaction: acompanharAsLinhas }), new Plugin({ key: new PluginKey("linhasForaDoCodigo"), appendTransaction: linhasForaDoCodigo })];
    },
  });

/** Leva a seleção para o programa de um bloco de código. */
export const irAoPrograma = (estado: EditorState, pos: number): Transaction | null => {
  const no = estado.doc.nodeAt(pos);
  return no?.type.name === NO_DO_CODIGO ? estado.tr.setSelection(Selection.near(estado.doc.resolve(inicioDoPrograma(no, pos)))) : null;
};

export const codigoNoEditor = (titulos: TitulosDoTrabalho) => [BlocoDeCodigo, TextoDoCodigo, TeclasDoCodigo, DesenhoDoCodigo(titulos)];
