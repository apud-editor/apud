// O desenho do teorema, da definição e da demonstração no texto (R27c): o rótulo ("Teorema 2.1"), o nome entre os parênteses do
// programa, o itálico do texto, o □ do fim e o traço fino que diz onde ele começa e acaba. O que é de cada enunciado e o que muda no
// texto é enunciado.ts; o número é a conta do PDF (modelos/enunciados.ts); as cores e as medidas, src/estilo/enunciados.css.
//
// O rótulo flutua à esquerda, e o primeiro parágrafo corre ao lado dele: os dois saem na mesma linha, e o parágrafo continua um bloco
// como os outros (a moldura, a alça e o ⚙ não mudam).

import { Extension, Node } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView, type NodeView } from "@tiptap/pm/view";
import { ESPECIES_DE_ENUNCIADO, type Bloco, type EspecieDeEnunciado, type Trecho } from "../documento/modelo";
import { NO_DA_CITACAO, NO_DA_EQUACAO, NO_DO_ENUNCIADO } from "../documento/tiptap";
import { fechoDoRotulo, formaDosEnunciados, nomePedeParenteses, numerarEnunciados, type NumeroDoEnunciado } from "../modelos/enunciados";
import type { ModeloResolvido } from "../modelos/tipos";
import { blocoParaAConta } from "./alvos-no-editor";
import { atributoNaCopia, idNaCopia } from "./copia-do-apud";
import {
  backspaceNoEnunciado,
  cuidarDosEnunciados,
  deleteNoEnunciado,
  DESDE_O_ROTULO,
  ehRotulo,
  enterNoEnunciado,
  foraDoNome,
  palavraNoEnunciado,
  enunciadosDoEditor,
  NOS_DO_ENUNCIADO,
  semMeioEnunciado,
  setaNoEnunciado,
  type EnunciadoNoEditor,
} from "./enunciado";
import type { TitulosDoTrabalho } from "./titulos";
import { outroNomeValido } from "../documento/enunciados";

/** O que o rótulo mostra. */
export interface RotuloNaTela {
  /** "Teorema 2.1". */
  texto: string;
  italico?: true;
  /** O programa põe os parênteses em volta do nome. */
  parenteses?: true;
  /** O que fecha o rótulo: "." ou " —". */
  fecho: string;
}

/** Quem abre o menu do rótulo (a tela do editor): a posição do rótulo e o botão clicado. */
export type AbrirOMenuDoEnunciado = (pos: number, botao: HTMLElement) => void;

const ESPECIE = "rotuloDoEnunciado";

function rotuloDasMarcas(marcas: readonly Decoration[]): RotuloNaTela {
  for (const m of marcas) {
    const guardado = (m.spec as Record<string, unknown>)[ESPECIE];
    if (typeof guardado === "string") return JSON.parse(guardado) as RotuloNaTela;
  }
  return { texto: "", fecho: "" };
}

const span = (classe: string) => {
  const e = document.createElement("span");
  e.className = classe;
  return e;
};

class VistaDoRotulo implements NodeView {
  readonly dom = document.createElement("div");
  readonly contentDOM = span("enunciado__nome");
  private readonly rotulo = span("enunciado__rotulo");
  private readonly parenteses = span("enunciado__parenteses");
  private readonly fecho = span("enunciado__fecho");

  constructor(
    private atual: NoPM,
    private readonly view: EditorView,
    private readonly getPos: () => number | undefined,
    marcas: readonly Decoration[],
    private readonly abrir: () => AbrirOMenuDoEnunciado | null,
  ) {
    this.dom.className = "enunciado";
    this.rotulo.contentEditable = "false";
    this.rotulo.setAttribute("role", "button");
    this.rotulo.setAttribute("aria-haspopup", "menu");
    this.rotulo.tabIndex = -1;
    this.rotulo.dataset.dica = "Mudar o tipo, dar um nome";
    this.fecho.contentEditable = "false";
    this.parenteses.append(this.contentDOM);
    this.dom.append(this.rotulo, this.parenteses, this.fecho);
    // O cursor não sai de onde está: o clique é do botão.
    this.rotulo.addEventListener("mousedown", (ev) => ev.preventDefault());
    this.rotulo.addEventListener("click", () => this.abrirOMenu());
    this.rotulo.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowDown") {
        ev.preventDefault();
        this.abrirOMenu();
      } else if (ev.key === "Escape" || ev.key === "ArrowRight" || ev.key === "Tab") {
        ev.preventDefault();
        this.view.focus();
      }
    });
    this.pintar(marcas);
  }

  private abrirOMenu() {
    const pos = this.getPos();
    if (pos !== undefined && this.view.editable) this.abrir()?.(pos, this.rotulo);
  }

  private pintar(marcas: readonly Decoration[]) {
    const r = rotuloDasMarcas(marcas);
    if (this.rotulo.textContent !== r.texto) this.rotulo.textContent = r.texto;
    this.rotulo.setAttribute("aria-label", `${r.texto}: opções`);
    if (this.fecho.textContent !== r.fecho) this.fecho.textContent = r.fecho;
    this.dom.toggleAttribute("data-italico", !!r.italico);
    this.parenteses.toggleAttribute("data-postos", !!r.parenteses);
    this.dom.toggleAttribute("data-sem-nome", !this.atual.content.size);
  }

  update(novo: NoPM, marcas: readonly Decoration[]) {
    if (novo.type !== this.atual.type) return false;
    this.atual = novo;
    this.pintar(marcas);
    return true;
  }

  stopEvent = (ev: Event) => ev.target instanceof globalThis.Node && this.rotulo.contains(ev.target);
  // Só o nome é do texto.
  ignoreMutation = (m: { type: string; target: globalThis.Node }) => m.type !== "selection" && !this.contentDOM.contains(m.target);
}

/** O rótulo de um enunciado, com o nome dentro. */
export const enunciadoNoEditor = (abrir: () => AbrirOMenuDoEnunciado | null) =>
  Node.create({
    name: NO_DO_ENUNCIADO,
    // Fora do grupo "block": ele só entra no topo do texto, nunca num item de lista nem numa célula.
    group: "rotulo",
    content: "inline*",
    isolating: true,
    defining: true,
    selectable: false,
    addAttributes() {
      return {
        id: idNaCopia,
        especie: atributoNaCopia<EspecieDeEnunciado>("especie", "teorema", (v) => ESPECIES_DE_ENUNCIADO.find((e) => e === v)),
        outro: atributoNaCopia<string | null>("outro", null, (v) => (typeof v === "string" ? outroNomeValido(v) || undefined : undefined)),
        comNumero: atributoNaCopia<boolean | null>("comNumero", null, (v) => (typeof v === "boolean" ? v : undefined)),
      };
    },
    parseHTML() {
      return [{ tag: "div[data-enunciado]" }];
    },
    renderHTML({ HTMLAttributes }) {
      return ["div", { ...HTMLAttributes, "data-enunciado": "" }, 0];
    },
    addNodeView() {
      return ({ node, view, getPos, decorations }) => new VistaDoRotulo(node, view, getPos as () => number | undefined, decorations as readonly Decoration[], abrir);
    },
  });

// ---------------------------------------------------------------------------
// As marcas do desenho

const LETRA: Trecho = { texto: "x" };

/**
 * O rótulo de cada enunciado do texto, pela ordem. O que ainda não tem nada escrito não conta no trabalho; na tela, ele já mostra o
 * número que vai ter quando a primeira letra entrar.
 */
export function rotulosDoTexto(blocos: readonly Bloco[], indices: readonly number[], modelo: ModeloResolvido): Map<number, NumeroDoEnunciado> {
  const numeros = new Map(numerarEnunciados(blocos, modelo).map((n) => [n.indice, n]));
  for (const i of indices) {
    if (numeros.has(i)) continue;
    const comLetra = [...blocos];
    comLetra.splice(i + 1, 1, { tipo: "paragrafo", noEnunciado: true, trechos: [LETRA] });
    const n = numerarEnunciados(comLetra, modelo).find((x) => x.indice === i);
    if (n) numeros.set(i, n);
  }
  return numeros;
}

const temAlgo = (b: Bloco) => b.tipo !== "quebra" && b.tipo !== "paginaEmBranco" && b.tipo !== "espaco" && !(b.tipo === "paragrafo" && !b.trechos.length);

/** Onde acaba o texto de um bloco, para o □ ficar na última linha dele: dentro do último parágrafo. Null no que não é de texto. */
function fimDoTexto(no: NoPM, pos: number): number | null {
  let p = pos + no.nodeSize;
  let n: NoPM = no;
  while (!n.isTextblock) {
    if (n.type.name !== no.type.name && !["listItem", "bulletList", "orderedList"].includes(n.type.name)) return null;
    if (!n.lastChild) return null;
    n = n.lastChild;
    p -= 1;
  }
  return p - 1;
}

/** Os algarismos e os parênteses ficam retos no meio do itálico, como no LaTeX. */
const RETOS = /[0-9()[\]]+/g;
const retosDoNo = new WeakMap<NoPM, [number, number][]>();
function osRetos(no: NoPM): [number, number][] {
  let achados = retosDoNo.get(no);
  if (achados) return achados;
  achados = [];
  no.descendants((filho, desloc) => {
    if (filho.isText) for (const m of filho.text!.matchAll(RETOS)) achados!.push([desloc + m.index, desloc + m.index + m[0].length]);
    // A legenda, a fonte e o que há na figura e na tabela não vão em itálico.
    return true;
  });
  retosDoNo.set(no, achados);
  return achados;
}
const DE_TEXTO = new Set(["paragraph", "bulletList", "orderedList"]);

/** O texto que uma citação mostra, para saber se ela já traz os parênteses. */
type TextoDaCitacao = (no: NoPM) => string;

function desenhar(doc: NoPM, titulos: TitulosDoTrabalho, textoDaCitacao: TextoDaCitacao): DecorationSet {
  const { modelo } = titulos;
  const enunciados = enunciadosDoEditor(doc);
  if (!modelo || !enunciados.length) return DecorationSet.empty;
  const blocos = doc.content.content.map(blocoParaAConta);
  const numeros = rotulosDoTexto(blocos, enunciados.map((e) => e.rotulo), modelo);
  const marcas: Decoration[] = [];
  enunciados.forEach((e, ordem) => {
    const n = numeros.get(e.rotulo);
    const rotulo = doc.child(e.rotulo);
    if (n) marcas.push(...marcasDoEnunciado(doc, e, ordem, n, rotulo.childCount === 1 && rotulo.firstChild!.type.name === NO_DA_CITACAO ? textoDaCitacao(rotulo.firstChild!) : rotulo.textContent || "x"));
  });
  return DecorationSet.create(doc, marcas);
}

function marcasDoEnunciado(doc: NoPM, e: EnunciadoNoEditor, ordem: number, n: NumeroDoEnunciado, escrito: string): Decoration[] {
  const marcas: Decoration[] = [];
  const naTela: RotuloNaTela = {
    texto: n.numero === undefined ? n.palavra : `${n.palavra} ${n.numero}`,
    ...(n.rotuloEmItalico ? { italico: true as const } : {}),
    ...((n.nome.length ? nomePedeParenteses(n, escrito) : n.nomeEntreParenteses) ? { parenteses: true as const } : {}),
    fecho: fechoDoRotulo(n),
  };
  const primeiro = doc.maybeChild(e.rotulo + 1);
  const correJunto = primeiro?.type.name === "paragraph";
  marcas.push(
    Decoration.widget(e.de, pecaDoTraco(ordem), { side: -1, key: `traco-do-enunciado-${ordem}`, ignoreSelection: true }),
    Decoration.node(
      e.de,
      e.de + doc.child(e.rotulo).nodeSize,
      { class: correJunto ? "enunciado--com-texto" : "enunciado--sozinho", "data-enunciado-da-tela": String(ordem), "data-tipo-do-enunciado": n.palavra, style: `--ancora-do-enunciado: --enunciado-${ordem}` },
      { [ESPECIE]: JSON.stringify(naTela) },
    ),
  );
  // O □ vai no último bloco que põe algo na página.
  let comFim = e.ultimo;
  while (comFim > e.rotulo + 1 && !temAlgo(blocoParaAConta(doc.child(comFim)))) comFim--;
  let pos = e.de + doc.child(e.rotulo).nodeSize;
  for (let i = e.rotulo + 1; i <= e.ultimo; i++) {
    const no = doc.child(i);
    const fim = pos + no.nodeSize;
    const italico = n.textoEmItalico && DE_TEXTO.has(no.type.name);
    const doFim = n.fim && i === comFim;
    marcas.push(
      Decoration.node(pos, fim, {
        class: `no-enunciado${i === e.rotulo + 1 ? " no-enunciado--primeiro" : ""}${i === e.ultimo ? " no-enunciado--ultimo" : ""}${italico ? " no-enunciado--italico" : ""}`,
        "data-enunciado-da-tela": String(ordem),
        ...(i === e.ultimo ? { style: `--ancora-do-fim: --enunciado-${ordem}-fim` } : {}),
        ...(doFim && no.type.name === NO_DA_EQUACAO ? { "data-fim": n.fim } : {}),
      }),
    );
    if (italico) for (const [de, ate] of osRetos(no)) marcas.push(Decoration.inline(pos + 1 + de, pos + 1 + ate, { class: "letra-reta" }));
    if (doFim && no.type.name !== NO_DA_EQUACAO) {
      const noTexto = fimDoTexto(no, pos);
      marcas.push(Decoration.widget(noTexto ?? fim, sinalDoFim(n.fim, noTexto === null), { side: noTexto === null ? -1 : 1, key: `fim-${n.fim}-${noTexto === null}`, ignoreSelection: true }));
    }
    pos = fim;
  }
  return marcas;
}

/** O traço fino à esquerda, do rótulo ao último bloco: o CSS o prende nos dois (`anchor-name`). */
const pecaDoTraco = (ordem: number) => (): HTMLElement => {
  const el = document.createElement("div");
  el.className = "traco-do-enunciado";
  el.contentEditable = "false";
  el.setAttribute("aria-hidden", "true");
  el.dataset.traco = String(ordem);
  el.style.setProperty("top", `anchor(--enunciado-${ordem} top)`);
  el.style.setProperty("bottom", `anchor(--enunciado-${ordem}-fim bottom)`);
  el.style.setProperty("left", `calc(anchor(--enunciado-${ordem} left) - var(--esp-12))`);
  return el;
};

/** O □ na margem direita da última linha; `sozinho`: numa linha dele, embaixo de uma figura ou de uma tabela. */
const sinalDoFim = (sinal: string, sozinho: boolean) => (): HTMLElement => {
  const el = document.createElement(sozinho ? "div" : "span");
  el.className = sozinho ? "fim-da-demonstracao fim-da-demonstracao--sozinho" : "fim-da-demonstracao";
  el.contentEditable = "false";
  const letra = span("fim-da-demonstracao__sinal");
  letra.textContent = sinal;
  el.append(letra);
  return el;
};

// ---------------------------------------------------------------------------
// O plugin

interface Desenho {
  marcas: DecorationSet;
}
const CHAVE = new PluginKey<Desenho>("enunciadoNoTexto");

/**
 * O nome onde o cursor está mostra o lugar dele mesmo vazio. É uma decoração, e não um atributo posto à mão no bloco: ao sair da tela, o
 * TipTap troca o VistaDoRotulo pelo desenho simples, o editor lê o atributo como uma mudança no texto, desenha o bloco de novo, e quem o
 * põe o põe outra vez, sem fim (R27l).
 */
function comOCursorNoNome(estado: EditorState, marcas: DecorationSet): DecorationSet {
  const { $from } = estado.selection;
  if ($from.depth !== 1 || !ehRotulo($from.parent)) return marcas;
  return marcas.add(estado.doc, [Decoration.node($from.before(1), $from.after(1), { "data-no-nome": "" })]);
}

/** O traço aparece no enunciado do mouse. */
function marcarOMouse(view: EditorView, ordem: string | null) {
  for (const el of Array.from(view.dom.querySelectorAll<HTMLElement>(":scope > .traco-do-enunciado"))) el.toggleAttribute("data-mouse", ordem !== null && el.dataset.traco === ordem);
}

/** O que a conta e o desenho leem do texto mudou? Escrever num parágrafo comum não refaz nada. */
function mudouOQueConta(antes: NoPM, agora: NoPM): boolean {
  const conta = (doc: NoPM) => doc.content.content.filter((no) => ehRotulo(no) || no.attrs.noEnunciado || no.type.name === "heading" || ["apendice", "anexo"].includes(blocoParaAConta(no).tipo));
  const [a, b] = [conta(antes), conta(agora)];
  return a.length !== b.length || a.some((no, i) => no !== b[i]);
}

export interface OQueOEnunciadoLe {
  titulos: TitulosDoTrabalho;
  textoDaCitacao: TextoDaCitacao;
  /** Avisa quando o texto das citações muda; devolve como parar de ouvir. */
  ouvirAsCitacoes: (f: () => void) => () => void;
}

export const enunciadosNoTexto = ({ titulos, textoDaCitacao, ouvirAsCitacoes }: OQueOEnunciadoLe) =>
  Extension.create({
    name: "enunciadosNoTexto",
    // Antes do Enter da página deitada, do das listas e do de sempre.
    priority: 1060,
    addGlobalAttributes() {
      return [
        {
          types: NOS_DO_ENUNCIADO,
          attributes: {
            noEnunciado: {
              default: null,
              keepOnSplit: true,
              parseHTML: (el) => (el.hasAttribute("data-no-enunciado") ? true : null),
              renderHTML: (attrs) => (attrs.noEnunciado ? { "data-no-enunciado": "" } : {}),
            },
          },
        },
        // O código que uma referência aponta ("item (iii) do teorema 2.1"); só existe quando alguém aponta para o item.
        { types: ["listItem"], attributes: { id: idNaCopia } },
      ];
    },
    addKeyboardShortcuts() {
      const fazer = (que: (e: EditorState) => ReturnType<typeof enterNoEnunciado>) => () => {
        const tr = que(this.editor.state);
        if (!tr) return false;
        this.editor.view.dispatch(tr);
        return true;
      };
      return {
        Enter: fazer(enterNoEnunciado),
        // A quebra de página e o Espaço, pedidos com o cursor no nome: primeiro o cursor vai para o texto, e quem os põe é o de sempre.
        ...Object.fromEntries(["Mod-Enter", "Mod-Shift-Enter"].map((t) => [t, () => (fazer(foraDoNome)(), false)])),
        Backspace: fazer(backspaceNoEnunciado),
        Delete: fazer(deleteNoEnunciado),
        "Mod-Backspace": fazer((e) => palavraNoEnunciado(e, "tras")),
        "Mod-Delete": fazer((e) => palavraNoEnunciado(e, "frente")),
        ArrowRight: fazer((e) => setaNoEnunciado(e, "direita")),
        ArrowLeft: fazer((e) => setaNoEnunciado(e, "esquerda")),
        // Pelo teclado, o menu do rótulo: Shift+Tab no nome ou no primeiro bloco leva ao rótulo, e o Enter o abre.
        "Shift-Tab": () => {
          const { view, state } = this.editor;
          const { $from } = state.selection;
          if ($from.depth !== 1) return false;
          const i = $from.index(0);
          const e = enunciadosDoEditor(state.doc).find((x) => x.rotulo === i || x.rotulo === i - 1);
          const botao = e && (view.nodeDOM(e.de) as HTMLElement | null)?.querySelector<HTMLElement>(".enunciado__rotulo");
          if (!botao) return false;
          botao.focus();
          return true;
        },
      };
    },
    addProseMirrorPlugins() {
      return [
        new Plugin<boolean>({
          key: DESDE_O_ROTULO,
          state: {
            init: () => false,
            apply: (tr, antes) => (tr.getMeta(DESDE_O_ROTULO) === true ? true : tr.selectionSet || tr.docChanged ? false : antes),
          },
          appendTransaction: cuidarDosEnunciados,
          props: {
            transformCopied: (recorte, view) => semMeioEnunciado(recorte, view.state),
          },
        }),
        new Plugin<Desenho>({
          key: CHAVE,
          state: {
            init: (_, estado) => ({ marcas: desenhar(estado.doc, titulos, textoDaCitacao) }),
            apply(tr, antes, velho) {
              if (tr.getMeta(CHAVE)) return { marcas: desenhar(tr.doc, titulos, textoDaCitacao) };
              if (!tr.docChanged) return antes;
              return mudouOQueConta(velho.doc, tr.doc) ? { marcas: desenhar(tr.doc, titulos, textoDaCitacao) } : { marcas: antes.marcas.map(tr.mapping, tr.doc) };
            },
          },
          props: {
            decorations: (estado) => comOCursorNoNome(estado, CHAVE.getState(estado)?.marcas ?? DecorationSet.empty),
            handleDOMEvents: {
              mousemove: (view, ev) => {
                const el = ev.target instanceof Element ? ev.target.closest<HTMLElement>("[data-enunciado-da-tela]") : null;
                marcarOMouse(view, el?.dataset.enunciadoDaTela ?? null);
                return false;
              },
              mouseleave: (view) => {
                marcarOMouse(view, null);
                return false;
              },
            },
          },
          view(v) {
            const refazer = () => {
              if (!v.isDestroyed) v.dispatch(v.state.tr.setMeta(CHAVE, true).setMeta("addToHistory", false));
            };
            const parar = [titulos.ouvir(refazer), ouvirAsCitacoes(() => temNomeDeCitacao(v.state.doc) && refazer())];
            const marcarOCursor = (view: EditorView) => {
              const i = view.state.selection.$from.index(0);
              const ordem = enunciadosDoEditor(view.state.doc).findIndex((e) => e.rotulo <= i && i <= e.ultimo);
              for (const el of Array.from(view.dom.querySelectorAll<HTMLElement>(":scope > .traco-do-enunciado"))) el.toggleAttribute("data-cursor", el.dataset.traco === String(ordem));
            };
            marcarOCursor(v);
            return { update: (view) => marcarOCursor(view), destroy: () => parar.forEach((f) => f()) };
          },
        }),
      ];
    },
  });

/** Algum nome é só uma citação: os parênteses dependem do texto dela. */
function temNomeDeCitacao(doc: NoPM): boolean {
  return doc.content.content.some((no) => ehRotulo(no) && no.childCount === 1 && no.firstChild!.type.name === NO_DA_CITACAO);
}

/** As escolhas do modelo para os enunciados deste editor; null sem modelo. */
export const formaNoEditor = (titulos: TitulosDoTrabalho) => (titulos.modelo ? formaDosEnunciados(titulos.modelo) : null);
