// As peças do editor: o que ele aceita (títulos, parágrafos, listas, negrito,
// itálico, sobrescrito) e o que ele recusa de propósito.

import { pedacosNoDom } from "./previa-da-citacao";
import { Extension, Mark, Node, type Editor, type Range } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Superscript from "@tiptap/extension-superscript";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import Placeholder from "@tiptap/extension-placeholder";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import { NodeSelection, Plugin, PluginKey, Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { buscarBlocos, type TipoDeBloco } from "./blocos";
import {
  NO_DA_CITACAO,
  NO_DA_DEFINICAO,
  NO_DA_PALAVRA_DO_TERMO,
  NO_DA_PARTE,
  NO_DA_FONTE_DA_ILUSTRACAO,
  NO_DA_LISTA_DE_REFERENCIAS,
  NO_DA_REFERENCIA_DA_OBRA,
  NO_DA_PAGINA_EM_BRANCO,
  NO_DO_INDICE,
  MARCA_DO_TERMO,
  NO_DA_NOTA_DA_ILUSTRACAO,
  NO_DO_TITULO_DA_ILUSTRACAO,
  NOS_COM_EXCECOES,
  elementoDoNoDoEditor,
} from "../documento/tiptap";
import type { Citacao } from "../documento/modelo";
import { IdiomaDoTrechoNoEditor } from "./idioma-do-trecho";
import { CitacoesNoTexto, ControleDaJanela } from "./citacoes";
import { chamadaColaNaPalavra } from "../citacoes/sobrescrito";
import { pedacosDaNota, textoDaNotaComALatina, type ReferenciasDasNotas } from "../citacoes/notas";
import { arrobaRapido, arrobaDoPontoEVirgula, ControleDoArroba } from "./arroba";
import { ListasNoTexto } from "./listas-no-texto";
import { ControleDaEdicaoDaCitacao, pedirEdicao } from "./edicao-da-citacao";
import { aoApertarEnter, aoDigitar } from "./localizador-digitado";
import { ControleDoReconhecimento, reconhecerCitacaoEscrita } from "./reconhecer";
import { citacaoSelecionada, colagemDoApud } from "./citar";
import { nosDaFase3, type ControlesDosNos } from "./nos";
import { nosDaEpigrafe } from "./epigrafe";
import { DicasDasSecoes, dicaDoParagrafo } from "./dica-da-secao";
import { DICA_DA_LINHA_VAZIA, EspacoEntreBlocos, inicioDoTextoDeBaixo, linhaVaziaEntreBlocos, novoParagrafoNoMesmoBloco, sairParaOProximo, TecladoDaCitacao } from "./fluidez";
import { excecoesAoTrocarDeLista, TransformarBloco } from "./transformar";
import { ListaDoApud, ListaEmSequenciaDoApud, ParagrafoDoApud, TipoDoBlocoRapido, TituloDoApud } from "./tipo-do-bloco";
import { nosDasPartes, referenciaCruzadaNoEditor, ReferenciasCruzadasNoTexto } from "./partes";
import { ControleDaReferenciaCruzada, referenciaCruzadaRapida, type AlvosDeFora } from "./referencia-cruzada";
import { excecoesQueValem } from "../modelos/excecoes";
import type { Excecoes } from "../documento/modelo";
import { TitulosDoTrabalho, titulosAutomaticos } from "./titulos";
import { foraDaNormaNosBlocos } from "./fora-da-norma";
import { notaDoQuadroNoTexto } from "./nota-do-quadro";
import { destaqueDosBlocos } from "./destaque";
import { agendarOCartao, conteudoDoCartao, esconderOCartao } from "./cartao-da-citacao";
import { colarNaGrade, cursorNaGrade, planilhaColada, tabelaDaPlanilha } from "./ilustracoes";

// ---------------------------------------------------------------------------
// Colar como texto simples (decisão da versão 1). A exceção é o que foi
// copiado do próprio Apud com citações: aí as citações vêm junto.

/** Divide o texto colado em parágrafos: cada quebra de linha é um parágrafo novo. */
export function paragrafosColados(texto: string): string[] {
  return texto
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/[\t ]+/g, " ").replace(/ {2,}/g, " ").trim())
    .filter(Boolean);
}

const ColarSemFormatacao = Extension.create({
  name: "colarSemFormatacao",
  // Antes do colar da tabela (prosemirror-tables), que também quer a colagem
  // quando o cursor está numa tabela: a planilha tem de passar por aqui primeiro.
  priority: 1000,
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("colarSemFormatacao"),
        props: {
          handlePaste: (_view, event) => {
            // Trecho copiado do Apud: o editor cola como está, com as citações.
            if (colagemDoApud(event.clipboardData?.getData("text/html") ?? "")) return false;
            // Planilha (Excel, Calc, tabela do Word): dentro de uma tabela, preenche a grade; num parágrafo vazio, cria a tabela.
            // Só vale se o que foi copiado é uma tabela: texto comum com Tab não é planilha.
            const planilha = planilhaColada(
              event.clipboardData?.getData("text/plain") ?? "",
              event.clipboardData?.getData("text/html") ?? "",
            );
            const estado = editor.state;
            const naGrade = cursorNaGrade(estado);
            if (planilha) {
              const tr = naGrade ? colarNaGrade(estado, planilha) : tabelaDaPlanilha(estado, planilha);
              if (tr) {
                editor.view.dispatch(tr);
                return true;
              }
            }
            const partes = paragrafosColados(event.clipboardData?.getData("text/plain") ?? "");
            if (partes.length === 0) return true; // sem texto (uma imagem, por exemplo): ignora
            // A célula da tabela tem um parágrafo só: vários viram uma linha só, na própria célula.
            const conteudo =
              partes.length === 1 || naGrade
                ? { type: "text", text: partes.join(" ") }
                : partes.map((p) => ({ type: "paragraph", content: [{ type: "text", text: p }] }));
            editor.chain().focus().insertContent(conteudo).run();
            return true;
          },
          // Texto arrastado de fora também entra sem formatação.
          handleDrop: (_view, event, _slice, moved) => {
            if (moved) return false;
            const partes = paragrafosColados(event.dataTransfer?.getData("text/plain") ?? "");
            if (partes.length === 0) return false;
            editor.chain().focus().insertContent(partes.join(" ")).run();
            return true;
          },
        },
      }),
    ];
  },
});

// ---------------------------------------------------------------------------
// Listas mais fáceis de apagar e de sair
//
// - Backspace num item vazio apaga o item e o cursor volta para o fim do item de
//   cima, sem sair da lista. (Antes, o item virava um parágrafo depois da lista.)
// - Shift+Enter dentro da lista (desde a 3m-1, escolha do Francisco) cria um
//   parágrafo novo no mesmo item, como no Notion; para sair da lista, Enter num
//   item vazio. Na citação longa, o mesmo: um parágrafo novo da citação.
// - Shift+Enter fora da lista e da citação vai para o parágrafo de baixo, se ele estiver em branco.

/** Onde está o item de lista do cursor, se o cursor estiver num item. */
function itemDoCursor(state: EditorState) {
  const { $from, empty } = state.selection;
  if (!empty) return null;
  for (let d = $from.depth; d > 0; d--) {
    if ($from.node(d).type.name === "listItem") {
      const item = $from.node(d);
      const vazio = item.childCount === 1 && item.firstChild!.content.size === 0 && $from.parent === item.firstChild;
      return { $from, d, vazio };
    }
  }
  return null;
}

/**
 * Apaga o item vazio do cursor sem sair da lista. O cursor vai para o fim do
 * item de cima ou, se o item era o primeiro, para o começo do item de baixo.
 * Se o item for o único da sublista, apaga a sublista inteira (uma lista não pode ficar vazia).
 * Devolve null quando o item é o único da lista: aí não há onde ficar na lista.
 */
function apagarItemVazio(state: EditorState): Transaction | null {
  const info = itemDoCursor(state);
  if (!info?.vazio) return null;
  const { $from, d } = info;
  const lista = $from.node(d - 1);
  const sublistaInteira = lista.childCount === 1;
  if (sublistaInteira && d - 1 === 1) return null; // o único item da lista
  const [de, ate] = sublistaInteira ? [$from.before(d - 1), $from.after(d - 1)] : [$from.before(d), $from.after(d)];
  const [inicioDaLista, fimDaLista] = [$from.before(1), $from.after(1)];

  const anterior = Selection.findFrom(state.doc.resolve(de), -1, true);
  const seguinte = Selection.findFrom(state.doc.resolve(ate), 1, true);
  const tr = state.tr.delete(de, ate);
  if (anterior && anterior.from > inicioDaLista) {
    return tr.setSelection(TextSelection.create(tr.doc, tr.mapping.map(anterior.from, -1)));
  }
  if (seguinte && seguinte.from < fimDaLista) {
    return tr.setSelection(TextSelection.create(tr.doc, tr.mapping.map(seguinte.from, 1)));
  }
  return null;
}

/**
 * Enter no item vazio, que é o último de uma lista de dois ou mais itens: o item sai e o cursor vai
 * para o começo do parágrafo que já existe embaixo (em vez de criar um parágrafo vazio no meio,
 * que não sai no PDF). Null nos outros casos: aí o Enter de sempre age.
 */
function sairDaListaParaOTextoDeBaixo(state: EditorState): Transaction | null {
  const info = itemDoCursor(state);
  if (!info?.vazio || info.d !== 2) return null;
  const { $from } = info;
  const lista = $from.node(1);
  if (lista.childCount < 2 || $from.index(1) !== lista.childCount - 1) return null;
  const alvo = inicioDoTextoDeBaixo(state.doc, $from.after(1));
  if (alvo === null) return null;
  const tr = state.tr.delete($from.before(2), $from.after(2));
  return tr.setSelection(TextSelection.create(tr.doc, tr.mapping.map(alvo, 1)));
}

const ListasFaceis = Extension.create({
  name: "listasFaceis",
  // Antes dos atalhos normais das listas.
  priority: 1000,
  addKeyboardShortcuts() {
    return {
      Backspace: ({ editor }) => {
        const tr = apagarItemVazio(editor.state);
        if (!tr) return false; // deixa o Backspace normal agir
        editor.view.dispatch(tr.scrollIntoView());
        return true;
      },
      Enter: ({ editor }) => {
        const tr = sairDaListaParaOTextoDeBaixo(editor.state);
        if (!tr) return false;
        editor.view.dispatch(tr.scrollIntoView());
        return true;
      },
      // Sai do bloco e vai para o parágrafo de baixo (ou cria um), com a mão no teclado.
      "Alt-Enter": ({ editor }) => {
        const tr = sairParaOProximo(editor.state);
        if (!tr) return false;
        editor.view.dispatch(tr.scrollIntoView());
        return true;
      },
      "Shift-Enter": ({ editor }) => {
        const { state } = editor;
        // Etapa 3m-1: no item de lista e na citação longa, um parágrafo novo do mesmo bloco.
        const mesmo = novoParagrafoNoMesmoBloco(state);
        if (mesmo) {
          editor.view.dispatch(mesmo.scrollIntoView());
          return true;
        }
        // Fora da lista e da citação (num título ou parágrafo): vai para o parágrafo de baixo, se ele estiver em branco.
        if (itemDoCursor(state)) return true;
        const { $from } = state.selection;
        if ($from.depth < 1) return false;
        const fimDoBloco = $from.after(1);
        const abaixo = state.doc.nodeAt(fimDoBloco);
        if (abaixo?.type.name !== "paragraph" || abaixo.content.size !== 0) return true; // não faz nada
        editor.view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, fimDoBloco + 1)).scrollIntoView());
        return true;
      },
    };
  },
});

// ---------------------------------------------------------------------------
// Barra "/": digitar / abre a lista de blocos

export interface EstadoDaBarra {
  aberta: boolean;
  itens: TipoDeBloco[];
  selecionado: number;
  /** Onde desenhar a lista na tela. */
  posicao: { x: number; y: number } | null;
}

/** Guarda o estado da barra "/" e avisa a tela quando ele muda. */
export class ControleDaBarra {
  estado: EstadoDaBarra = { aberta: false, itens: [], selecionado: 0, posicao: null };
  private ouvintes = new Set<() => void>();
  private escolher: ((t: TipoDeBloco) => void) | null = null;
  /** Quem atende os blocos que precisam de uma pergunta (a tela do editor). */
  aoPedir: ((o: NonNullable<TipoDeBloco["pedir"]>) => void) | null = null;

  ouvir = (f: () => void) => {
    this.ouvintes.add(f);
    return () => this.ouvintes.delete(f);
  };
  ler = () => this.estado;

  mudar(parcial: Partial<EstadoDaBarra>) {
    this.estado = { ...this.estado, ...parcial };
    this.ouvintes.forEach((f) => f());
  }

  abrir(props: SuggestionProps<TipoDeBloco, TipoDeBloco>) {
    this.escolher = props.command;
    const r = props.clientRect?.();
    this.mudar({
      aberta: true,
      itens: props.items,
      selecionado: 0,
      posicao: r ? { x: r.left, y: r.bottom + 6 } : null,
    });
  }

  fechar() {
    this.escolher = null;
    this.mudar({ aberta: false });
  }

  confirmar(indice = this.estado.selecionado) {
    const t = this.estado.itens[indice];
    if (t && this.escolher) this.escolher(t);
  }

  tecla(e: KeyboardEvent): boolean {
    const n = this.estado.itens.length;
    if (!this.estado.aberta) return false;
    if (e.key === "Escape") {
      this.fechar();
      return true;
    }
    if (n === 0) return false;
    if (e.key === "ArrowDown") this.mudar({ selecionado: (this.estado.selecionado + 1) % n });
    else if (e.key === "ArrowUp") this.mudar({ selecionado: (this.estado.selecionado - 1 + n) % n });
    else if (e.key === "Enter" || e.key === "Tab") this.confirmar();
    else return false;
    return true;
  }
}

function barraDeBlocos(controle: ControleDaBarra) {
  return Extension.create({
    name: "barraDeBlocos",
    addProseMirrorPlugins() {
      return [
        Suggestion<TipoDeBloco, TipoDeBloco>({
          editor: this.editor,
          pluginKey: new PluginKey("barraDeBlocos"),
          char: "/",
          startOfLine: false,
          // Só abre no começo do texto ou depois de um espaço, para não atrapalhar "e/ou" e datas.
          allowedPrefixes: [" "],
          items: ({ query }) => buscarBlocos(query),
          command: ({ editor, range, props }: { editor: Editor; range: Range; props: TipoDeBloco }) => {
            props.aplicar(editor.chain().focus().deleteRange(range)).run();
            if (props.pedir) controle.aoPedir?.(props.pedir);
          },
          render: () => ({
            onStart: (p) => controle.abrir(p),
            onUpdate: (p) => controle.abrir(p),
            onExit: () => controle.fechar(),
            onKeyDown: ({ event }) => controle.tecla(event),
          }),
        }),
      ];
    },
  });
}

// ---------------------------------------------------------------------------
// Quebra de página: um bloco que a pessoa põe onde quiser (Ctrl+Enter, como no Word)

const QuebraDePagina = HorizontalRule.extend({
  name: "quebraDePagina",
  parseHTML() {
    return [{ tag: "div[data-quebra]" }];
  },
  renderHTML() {
    return ["div", { "data-quebra": "", class: "quebra", contenteditable: "false" }, ["span", {}, "Quebra de página"]];
  },
  // Sem atalhos de digitação ("---"): a quebra só entra quando a pessoa pede.
  addInputRules() {
    return [];
  },
  addKeyboardShortcuts() {
    return { "Mod-Enter": () => this.editor.commands.setHorizontalRule() };
  },
});

/**
 * A página em branco no texto (3n-1b): por enquanto, só o nó, para o bloco ir e
 * voltar do arquivo sem se perder. Entrar pelo menu Inserir e pela "/" e as
 * escolhas de contar e de mostrar o número são da 3n-4b.
 */
const PaginaEmBrancoNoEditor = Node.create({
  name: NO_DA_PAGINA_EM_BRANCO,
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      contar: { default: true, parseHTML: () => true, renderHTML: () => ({}) },
      mostrarNumero: { default: false, parseHTML: () => false, renderHTML: () => ({}) },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-pagina-em-branco]" }];
  },
  renderHTML() {
    return ["div", { "data-pagina-em-branco": "", class: "quebra", contenteditable: "false" }, ["span", {}, "Página em branco"]];
  },
});

/**
 * O índice remissivo no texto (3n-2b): uma linha com o que o bloco monta
 * ("Índice: assuntos e nomes") e quantas remissivas tem. Entra pelo menu
 * Inserir e pela "/"; a lista e as remissivas se escolhem na barra do bloco
 * (BarraDoIndice.tsx; 3n-4c-2).
 */
const NOMES_DAS_LISTAS_DO_INDICE: Record<string, string> = { todos: "assuntos e nomes", assuntos: "assuntos", nomes: "nomes" };
const IndiceNoEditor = Node.create({
  name: NO_DO_INDICE,
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      lista: { default: "todos", parseHTML: (el) => el.getAttribute("data-lista") ?? "todos", renderHTML: (a) => ({ "data-lista": a.lista }) },
      // As remissivas vão no HTML também: um índice copiado e colado não as perde.
      remissivas: {
        default: [],
        parseHTML: (el) => {
          try {
            const v = JSON.parse(el.getAttribute("data-remissivas") ?? "[]");
            return Array.isArray(v) ? v : [];
          } catch {
            return [];
          }
        },
        renderHTML: (a) => (Array.isArray(a.remissivas) && a.remissivas.length ? { "data-remissivas": JSON.stringify(a.remissivas) } : {}),
      },
    };
  },
  // Clicar na linha do índice seleciona o bloco (e abre a barra dele): sem isto, no fim do texto o clique vira um
  // cursor de lacuna depois do bloco (o plugin do gapcursor vem antes de selecionar a folha clicada).
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("selecionarOIndice"),
        props: {
          handleClickOn: (view, _pos, node, nodePos) => {
            if (node.type.name !== NO_DO_INDICE) return false;
            view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, nodePos)));
            return true;
          },
        },
      }),
    ];
  },
  parseHTML() {
    return [{ tag: "div[data-indice-remissivo]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const n = Array.isArray(node.attrs.remissivas) ? node.attrs.remissivas.length : 0;
    const rotulo = `Índice: ${NOMES_DAS_LISTAS_DO_INDICE[node.attrs.lista] ?? NOMES_DAS_LISTAS_DO_INDICE.todos}${n ? ` · ${n} ${n === 1 ? "remissiva" : "remissivas"}` : ""}`;
    return ["div", { ...HTMLAttributes, "data-indice-remissivo": "", class: "quebra", contenteditable: "false" }, ["span", {}, rotulo]];
  },
});

/**
 * A marca do termo do índice (3n-2b): a forma, o subcabeçalho e o tipo vão
 * nos atributos. O menu, o atalho e a janelinha (termo-do-indice.ts) são da
 * 3n-4c-2. Ela não se estende ao que se digita logo depois.
 */
const TermoDoIndiceNoEditor = Mark.create({
  name: MARCA_DO_TERMO,
  inclusive: false,
  addAttributes() {
    const atributo = (nome: string) => ({
      default: null,
      parseHTML: (el: HTMLElement) => el.getAttribute(`data-${nome}`),
      renderHTML: (a: Record<string, unknown>) => (a[nome] ? { [`data-${nome}`]: a[nome] } : {}),
    });
    return { forma: atributo("forma"), sub: atributo("sub"), tipo: atributo("tipo") };
  },
  parseHTML() {
    return [{ tag: "span[data-termo-do-indice]" }];
  },
  renderHTML({ mark, HTMLAttributes }) {
    // A marca à vista (3n-4c-2): sublinhado pontilhado (App.css), com a dica de como o termo entra no índice.
    const forma = typeof mark.attrs.forma === "string" ? mark.attrs.forma : "";
    const sub = typeof mark.attrs.sub === "string" ? mark.attrs.sub : "";
    const dica = `Índice${mark.attrs.tipo === "nome" ? " de nomes" : ""}${forma ? `: ${forma}` : ""}${sub ? ` › ${sub}` : ""}`;
    return ["span", { ...HTMLAttributes, "data-termo-do-indice": "", class: "termo-do-indice", title: dica }, 0];
  },
});

/** Insere uma quebra de página onde está o cursor; o texto depois do cursor vai para a página nova. */
export function inserirQuebra(editor: Editor) {
  editor.chain().focus().setHorizontalRule().run();
}

// ---------------------------------------------------------------------------
// Lista de referências: um bloco que a pessoa põe onde quiser (decisão de
// 20/11/2026: tudo o que sai no PDF tem um lugar no editor). O bloco mostra o
// título da norma (REFERÊNCIAS na ABNT, Referências na APA), que muda sozinho
// quando a pessoa troca a norma.

/** O que o editor mostra e que depende da norma do trabalho. Avisa quando muda. */
export class AparenciaDaNorma extends EventTarget {
  constructor(public rotuloDasReferencias = "Referências") {
    super();
  }

  mudar(rotulo: string) {
    this.rotuloDasReferencias = rotulo;
    this.dispatchEvent(new Event("mudou"));
  }
}

/**
 * O bloco "Referência da obra" (5f-3a): por enquanto, só o nó, para o bloco ir e
 * voltar do arquivo sem se perder (documento/tiptap.ts). A tela (mostrar a
 * referência montada, escolher a obra, "também na lista", escrever à mão) é da 5f-3b.
 */
function referenciaDaObraNoEditor(listas: ListasNoTexto) {
  return Node.create({
    name: NO_DA_REFERENCIA_DA_OBRA,
    group: "block",
    atom: true,
    selectable: true,
    draggable: false,
    addAttributes() {
      return {
        obra: { default: null, parseHTML: (el) => el.getAttribute("data-obra"), renderHTML: (a) => (a.obra ? { "data-obra": a.obra } : {}) },
        naLista: { default: false, parseHTML: () => false, renderHTML: () => ({}) },
        aMao: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
      };
    },
    parseHTML() {
      return [{ tag: "div[data-referencia-da-obra]" }];
    },
    renderHTML({ HTMLAttributes }) {
      return ["div", { ...HTMLAttributes, "data-referencia-da-obra": "", class: "referencia-da-obra", contenteditable: "false" }, "Referência da obra"];
    },
    addNodeView() {
      return ({ node, getPos }) => {
        let no = node;
        const caixa = document.createElement("div");
        caixa.className = "referencia-da-obra";
        caixa.setAttribute("data-referencia-da-obra", "");
        caixa.contentEditable = "false";
        // A tela do trabalho desenha a referência montada aqui dentro (telas/ReferenciaDaObraNoTexto.tsx).
        const corpo = document.createElement("div");
        corpo.className = "referencia-da-obra-corpo";
        corpo.setAttribute("data-obra-corpo", "");
        caixa.append(corpo);
        const desregistrar = listas.registrarObra({
          dom: corpo,
          ler: () => {
            const pos = getPos();
            return typeof pos === "number" ? { pos, no } : null;
          },
        });
        return {
          dom: caixa,
          // Trocar a obra, a marca "também na lista" e o texto à mão chegam por aqui; a referência se desenha de novo.
          update: (novo) => {
            if (novo.type !== no.type) return false;
            no = novo;
            listas.blocoMudou();
            // A obra ou a marca "também na lista" mudaram: a conta do processador muda também.
            listas.agendar(0);
            return true;
          },
          // O clique na referência é do bloco (abre a janelinha); o resto é do editor (selecionar o bloco).
          stopEvent: (ev) => ev.target instanceof Element && !!ev.target.closest("[data-obra-ref]"),
          ignoreMutation: () => true,
          destroy: desregistrar,
        };
      };
    },
  });
}

function listaDeReferenciasNoEditor(aparencia: AparenciaDaNorma, listas: ListasNoTexto) {
  return Node.create({
    name: NO_DA_LISTA_DE_REFERENCIAS,
    group: "block",
    atom: true,
    selectable: true,
    draggable: false,
    // As referências escritas à mão e as movidas nesta lista (5d-1b): vão e voltam com o
    // bloco (documento/tiptap.ts). As telas de escrever e mover são da 5d-2.
    addAttributes() {
      return {
        aMao: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
        movidas: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
      };
    },
    parseHTML() {
      return [{ tag: "div[data-lista-de-referencias]" }];
    },
    renderHTML() {
      return ["div", { "data-lista-de-referencias": "", class: "lista-referencias" }];
    },
    addNodeView() {
      return ({ node, getPos }) => {
        let no = node;
        const caixa = document.createElement("div");
        caixa.className = "lista-referencias";
        caixa.setAttribute("data-lista-de-referencias", "");
        caixa.contentEditable = "false";
        const titulo = document.createElement("strong");
        // A tela do trabalho desenha as referências montadas aqui dentro (telas/ListaDeReferenciasNoTexto.tsx).
        const corpo = document.createElement("div");
        corpo.className = "lista-referencias-corpo";
        corpo.setAttribute("data-lista-corpo", "");
        caixa.append(titulo, corpo);
        const mostrar = () => (titulo.textContent = aparencia.rotuloDasReferencias);
        mostrar();
        aparencia.addEventListener("mudou", mostrar);
        const desregistrar = listas.registrar({
          dom: corpo,
          ler: () => {
            const pos = getPos();
            return typeof pos === "number" ? { pos, no } : null;
          },
        });
        return {
          dom: caixa,
          // O que a pessoa mudou à mão (escrita e movidas) chega por aqui; a lista se desenha de novo.
          update: (novo) => {
            if (novo.type !== no.type) return false;
            no = novo;
            listas.blocoMudou();
            return true;
          },
          // Os cliques nas referências são da lista (abrem a janelinha); o resto é do editor (selecionar o bloco).
          stopEvent: (ev) => ev.target instanceof Element && !!ev.target.closest("[data-referencia], [data-lista-acao]"),
          ignoreMutation: () => true,
          destroy: () => {
            aparencia.removeEventListener("mudou", mostrar);
            desregistrar();
          },
        };
      };
    },
  });
}

// ---------------------------------------------------------------------------
// Citação: uma peça dentro do texto, que não se divide. O cursor pula por
// cima dela, e o Backspace a apaga inteira. Os dados ficam como estão no
// modelo do Apud (documento/referencias.ts).

/** Como a citação aparece no editor. A tela do trabalho troca pelo texto já na norma. */
export type DescreverCitacao = (c: Citacao) => string;

const descricaoSimples: DescreverCitacao = (c) => (c.tipo === "sem-referencia" ? `(${c.texto})` : "[citação]");


/**
 * O número de uma nota do Apud (14d) na citação do editor: o navegador o conta
 * com as notas da pessoa (o contador "nota-de-rodape" do CSS), na ordem do
 * texto, como o PDF numera as notas.
 */
function marcaDaNotaDoApud(): HTMLElement {
  const sup = document.createElement("sup");
  sup.className = "nota-do-apud";
  return sup;
}

export function citacaoNoEditor(
  descrever: DescreverCitacao,
  citacoes: CitacoesNoTexto,
  janela: ControleDaJanela,
  edicao: ControleDaEdicaoDaCitacao,
  /** A referência completa de uma obra para as notas do Apud (14d), quando o processador já a montou. */
  referenciaDaNota: ReferenciasDasNotas = () => undefined,
) {
  return Node.create({
    name: NO_DA_CITACAO,
    group: "inline",
    inline: true,
    atom: true,
    selectable: true,
    addAttributes() {
      return {
        dados: {
          default: null,
          parseHTML: (el) => {
            try {
              return JSON.parse(el.getAttribute("data-citacao") ?? "null");
            } catch {
              return null;
            }
          },
          renderHTML: (attrs) => ({ "data-citacao": JSON.stringify(attrs.dados) }),
        },
      };
    },
    parseHTML() {
      return [{ tag: "span[data-citacao]" }];
    },
    renderHTML({ node, HTMLAttributes }) {
      return ["span", { ...HTMLAttributes, class: "citacao" }, node.attrs.dados ? descrever(node.attrs.dados) : ""];
    },
    // Ao copiar para fora do Apud, a citação vai escrita na norma.
    renderText({ node }) {
      const m = citacoes.textoDe(node);
      // A nota do Apud (14d) não vai junto: fora do Apud, o número dela não teria nota; a que sai no lugar, vai.
      if (m) return [...m.pedacos, ...(m.nota && m.nota.numero === undefined ? pedacosDaNota(m.nota) : [])].map((p) => p.texto).join("");
      return node.attrs.dados ? descrever(node.attrs.dados) : "";
    },
    addKeyboardShortcuts() {
      return {
        // Com a citação selecionada (clique ou setas), Enter abre a janelinha de editar (a janela completa fica em "Mais opções…").
        Enter: ({ editor }) => {
          const sel = citacaoSelecionada(editor.state);
          if (!sel) return false;
          const caixa = (editor.view.nodeDOM(sel.pos) as HTMLElement | null)?.getBoundingClientRect();
          const c = editor.view.coordsAtPos(sel.pos);
          pedirEdicao(edicao, janela, sel.pos, sel.citacao, caixa ?? { left: c.left, top: c.top, bottom: c.bottom });
          return true;
        },
      };
    },
    // O localizador digitado depois da citação (decisão 24): ", 15" + espaço vira a página dela.
    // O caractere que fecha entra como foi escrito; a juntada vem à parte, para o Ctrl+Z desfazê-la sozinha.
    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: new PluginKey("localizadorDigitado"),
          props: {
            handleTextInput: (view, de, ate, texto) => aoDigitar(view, de, ate, texto),
            // Enter logo depois de ", 15" também fecha o localizador (o Enter segue depois como Enter).
            handleKeyDown: (view, ev) => (ev.key === "Enter" && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey ? aoApertarEnter(view) : false),
          },
        }),
      ];
    },
    addNodeView() {
      return ({ node, getPos, editor }) => {
        let atual = node;
        const dom = document.createElement("span");
        dom.setAttribute("role", "button");
        dom.tabIndex = -1;
        // O que está desenhado: com a mesma citação e o mesmo texto montado, não redesenha (14a-2: num trabalho
        // com 400 citações, cada pausa refazia as 400).
        let desenhado: { dados: unknown; m: unknown; cola: boolean } | null = null;
        const desenhar = () => {
          const dados = atual.attrs.dados as Citacao | null;
          const m = citacoes.textoDe(atual);
          // A chamada que começa sobrescrita (o número) cola na palavra de antes, como no PDF (14b-2): o espaço
          // que a pessoa deixou antes dela não aparece. Sem espaço antes, nada a colar.
          const pos = getPos();
          const antes = typeof pos === "number" ? editor.state.doc.resolve(pos).nodeBefore : null;
          const textoAntes = antes?.isText ? antes.text : undefined;
          // O número da nota do Apud (14d) também cola, como no PDF, quando a citação não deixa nada no texto.
          const cola = chamadaColaNaPalavra(m?.pedacos, textoAntes) || (!!m && m.nota?.numero !== undefined && !m.pedacos.length && /\s$/.test(textoAntes ?? ""));
          if (desenhado && desenhado.dados === dados && desenhado.m === m && desenhado.cola === cola) return;
          desenhado = { dados, m, cola };
          const avisos = m?.avisos ?? [];
          const apagada = avisos.some((a) => a.tipo === "referencia-apagada");
          dom.className = `citacao${avisos.length ? (apagada ? " aviso-grave" : " aviso") : ""}${cola ? " cola" : ""}`;
          // O que a citação diz e o que falta nela vêm no cartão ao passar o mouse (cartao-da-citacao.ts).
          // No sistema de notas (14d), o número da nota do Apud, na conta das notas da pessoa (o contador do CSS);
          // num título, a nota sai no lugar.
          const nota = m?.nota;
          const daNota = nota ? pedacosDaNota(nota, referenciaDaNota) : [];
          const comANota = nota?.numero !== undefined ? [marcaDaNotaDoApud()] : pedacosNoDom(daNota);
          dom.replaceChildren(...(m ? [...pedacosNoDom(m.pedacos), ...comANota] : [document.createTextNode(dados ? descrever(dados) : "")]));
          const comNota = nota?.numero !== undefined ? `${m!.pedacos.length ? ", " : ""}nota: ${textoDaNotaComALatina(nota, referenciaDaNota)}` : "";
          dom.setAttribute("aria-label", `Citação ${dom.textContent}${comNota}${avisos.length ? ". Com aviso: " + avisos.map((a) => a.mensagem).join(" ") : ""}. Enter para editar.`);
        };
        desenhar();
        citacoes.addEventListener("mudou", desenhar);
        dom.addEventListener("mouseenter", () => agendarOCartao(dom, () => conteudoDoCartao(citacoes.textoDe(atual), citacoes.referencias(), referenciaDaNota)));
        dom.addEventListener("mouseleave", esconderOCartao);
        dom.addEventListener("click", () => {
          esconderOCartao();
          const pos = getPos();
          const dados = atual.attrs.dados as Citacao | null;
          if (typeof pos === "number" && dados) pedirEdicao(edicao, janela, pos, dados, dom.getBoundingClientRect());
        });
        return {
          dom,
          update(novo) {
            if (novo.type !== atual.type) return false;
            atual = novo;
            desenhar();
            return true;
          },
          destroy() {
            citacoes.removeEventListener("mudou", desenhar);
            esconderOCartao();
          },
        };
      };
    },
  });
}

// ---------------------------------------------------------------------------

/**
 * As exceções "só este" de um bloco (etapa 2; listas, figuras e tabelas desde a 3d): um atributo do nó,
 * guardado como está no modelo do documento ({ "alinhamento": "centralizado" }).
 *   - Enter no fim do bloco começa um bloco sem a exceção; Enter no meio
 *     divide o bloco, e as duas partes ficam com ela (como no Word).
 *   - Trocar o tipo do bloco (parágrafo para título, Título 1 para Título 2)
 *     deixa só as exceções que o elemento novo aceita: um parágrafo com outra
 *     entrelinha vira um título sem ela.
 *   - O texto colado não traz exceções.
 * O bloco com exceção leva data-excecao, para a tela marcar.
 */
export const ExcecoesDoBloco = Extension.create({
  name: "excecoesDoBloco",
  addGlobalAttributes() {
    return [
      {
        types: [...NOS_COM_EXCECOES],
        attributes: {
          excecoes: {
            default: null,
            keepOnSplit: false,
            parseHTML: () => null,
            renderHTML: (attrs) => (attrs.excecoes ? { "data-excecao": "" } : {}),
          },
        },
      },
    ];
  },
  addProseMirrorPlugins() {
    return [new Plugin({ key: new PluginKey("excecoesQueValem"), appendTransaction: (trs, _antes, estado) => limparExcecoes(trs, estado) })];
  },
});

/**
 * O "só esta" da lista ao trocar os marcadores pela numeração (ou o contrário):
 * o recuo, o espaçamento e o alinhamento ficam; o marcador não, porque um sinal
 * escolhido para os marcadores (•) não serve para a numeração (1., 2., 3.).
 * Desde a 3m-1, mora em transformar.ts, que também troca o tipo das listas.
 */
export { excecoesAoTrocarDeLista };

type PropsDoComando = { state: EditorState; tr: Transaction; commands: { toggleList: (lista: string, item: string) => boolean } };

/** O comando de trocar de tipo de lista: o do TipTap, mais devolver à lista nova o "só esta" que ela tinha. */
export function trocarDeLista(para: "bulletList" | "orderedList") {
  return ({ state, tr, commands }: PropsDoComando): boolean => {
    const indice = state.selection.$from.index(0);
    const antes = state.doc.maybeChild(indice);
    let pos = 0;
    for (let i = 0; i < indice; i++) pos += state.doc.child(i).nodeSize;
    if (!commands.toggleList(para, "listItem")) return false;
    const trocou = antes && (antes.type.name === "bulletList" || antes.type.name === "orderedList") && antes.type.name !== para;
    const levam = trocou && antes.attrs.excecoes ? excecoesAoTrocarDeLista(antes.attrs.excecoes as Excecoes) : undefined;
    const novo = levam ? tr.doc.nodeAt(pos) : null;
    if (levam && novo?.type.name === para && !novo.attrs.excecoes) tr.setNodeMarkup(pos, undefined, { ...novo.attrs, excecoes: levam });
    return true;
  };
}

/**
 * Trocar a lista de marcadores pela numerada (e o contrário) recria a lista; sem
 * isto, ela perdia o "só esta" (limite conhecido da 3d).
 */
const ListasQueLevamAsExcecoes = Extension.create({
  name: "listasQueLevamAsExcecoes",
  // Depois das listas do TipTap (prioridade 100): o último comando com o nome é o que vale.
  priority: 50,
  addCommands() {
    // O tipo dos comandos vem das listas do TipTap; aqui só trocamos o corpo.
    return { toggleBulletList: () => trocarDeLista("bulletList"), toggleOrderedList: () => trocarDeLista("orderedList") } as never;
  },
});

/** Depois de cada mudança no texto, tira dos blocos as exceções que o elemento deles não aceita (o bloco mudou de tipo). */
export function limparExcecoes(trs: readonly Transaction[], estado: EditorState): Transaction | null {
  if (!trs.some((t) => t.docChanged)) return null;
  let tr: Transaction | null = null;
  estado.doc.forEach((no, pos) => {
    const ex = no.attrs.excecoes;
    const elemento = elementoDoNoDoEditor(no);
    if (!ex || !elemento) return;
    const valem = excecoesQueValem(elemento, ex) ?? null;
    if (JSON.stringify(valem) === JSON.stringify(ex)) return;
    tr = (tr ?? estado.tr).setNodeMarkup(pos, undefined, { ...no.attrs, excecoes: valem });
  });
  return tr;
}

export function extensoesDoApud(
  controle: ControleDaBarra,
  descrever: DescreverCitacao = descricaoSimples,
  aparencia: AparenciaDaNorma = new AparenciaDaNorma(),
  citacoes: CitacoesNoTexto = new CitacoesNoTexto(() => []),
  janela: ControleDaJanela = new ControleDaJanela(),
  controles?: ControlesDosNos,
  /** O "@" rápido e a citação escrita à mão. Sem isto (nos testes), o "@" é só um @. */
  rapido: { arroba: ControleDoArroba; reconhecimento: ControleDoReconhecimento; outraObra?: ControleDoArroba; edicao?: ControleDaEdicaoDaCitacao } = {
    arroba: new ControleDoArroba(),
    reconhecimento: new ControleDoReconhecimento(),
  },
  /** Os títulos automáticos (número em cinza, página nova). Sem isto, os títulos ficam sem marcas. */
  titulos: TitulosDoTrabalho = new TitulosDoTrabalho(),
  /** O texto das referências cruzadas ("Tabela 2"), etapa 3g. */
  referencias: ReferenciasCruzadasNoTexto = new ReferenciasCruzadasNoTexto(),
  /** A lista para escolher a figura ou tabela da referência cruzada (etapa 3g-2). */
  listaDaReferencia: ControleDaReferenciaCruzada = new ControleDaReferenciaCruzada(),
  /** As referências montadas dentro do bloco "Lista de referências" (5d-2). Sem isto (nos testes), o bloco mostra só o aviso. */
  listas: ListasNoTexto = new ListasNoTexto(() => Promise.resolve(null)),
) {
  return [
    // Etapa 3m-1: o Enter da citação longa. Primeiro da lista para ficar por último
    // entre os atalhos do Apud (o TipTap lê a lista ao contrário), antes só dos de fábrica.
    TecladoDaCitacao,
    StarterKit.configure({
      // Etapa 3m-2: o parágrafo, os títulos e as listas vêm abaixo, sem os atalhos de fábrica (tipo-do-bloco.ts).
      heading: false,
      paragraph: false,
      bulletList: false,
      orderedList: false,
      // Fora do Apud de propósito: são formatação, não significado. A citação
      // longa é um bloco próprio do Apud (nos.ts), no lugar do blockquote.
      blockquote: false,
      code: false,
      codeBlock: false,
      hardBreak: false,
      horizontalRule: false,
      link: false,
      strike: false,
      underline: false,
    }),
    ParagrafoDoApud,
    TituloDoApud.configure({ levels: [1, 2, 3, 4, 5] }),
    ListaDoApud,
    ListaEmSequenciaDoApud,
    // Ctrl+Shift+0 a 8 e a digitação no começo da linha (decisão 25).
    TipoDoBlocoRapido,
    Superscript,
    QuebraDePagina,
    EspacoEntreBlocos,
    TransformarBloco,
    ExcecoesDoBloco,
    ListasQueLevamAsExcecoes,
    titulosAutomaticos(titulos),
    foraDaNormaNosBlocos(titulos),
    notaDoQuadroNoTexto(titulos),
    destaqueDosBlocos,
    // 16d: a orientação cinza das seções vazias que vieram de um esqueleto.
    DicasDasSecoes,
    Placeholder.configure({
      placeholder: ({ node, pos, editor }) => {
        switch (node.type.name) {
          case "heading":
            return titulos.numera(node.attrs.level) ? "Título (o número, o Apud põe sozinho)" : "Título. Para numerar, escreva o número antes: 1.1 Contexto";
          case NO_DO_TITULO_DA_ILUSTRACAO:
            return "Título (o número, como “Figura 1”, o Apud põe sozinho)";
          case NO_DA_FONTE_DA_ILUSTRACAO:
            return "Fonte: de onde vem (ou marque “Elaborado pelo próprio autor”)";
          case NO_DA_NOTA_DA_ILUSTRACAO:
            return "Nota (opcional)";
          case NO_DA_PARTE:
            return "Título (a letra, como “A”, o Apud põe sozinho)";
          case NO_DA_PALAVRA_DO_TERMO:
            return "Termo";
          case NO_DA_DEFINICAO:
            return "Definição (Enter começa outro termo)";
          default:
            return dicaDoParagrafo(editor.state.doc, pos) ?? (linhaVaziaEntreBlocos(editor.state.doc, pos) ? DICA_DA_LINHA_VAZIA : "Escreva aqui. Digite / para escolher o tipo de bloco e @ para citar.");
        }
      },
    }),
    ColarSemFormatacao,
    ListasFaceis,
    barraDeBlocos(controle),
    arrobaRapido(rapido.arroba, janela),
    // O ";" logo depois de uma citação entre parênteses: escolher outra obra para a mesma citação (parte 3i).
    ...(rapido.outraObra ? [arrobaDoPontoEVirgula(rapido.outraObra, janela)] : []),
    reconhecerCitacaoEscrita(rapido.reconhecimento),
    citacaoNoEditor(descrever, citacoes, janela, rapido.edicao ?? new ControleDaEdicaoDaCitacao(), listas.referenciaDaNota),
    listaDeReferenciasNoEditor(aparencia, listas),
    referenciaDaObraNoEditor(listas),
    PaginaEmBrancoNoEditor,
    IndiceNoEditor,
    TermoDoIndiceNoEditor,
    // 3n-3b: o trecho em outro idioma.
    IdiomaDoTrechoNoEditor,
    ...nosDaEpigrafe(),
    ...nosDaFase3(controles, { citacoes, referencias }),
    ...nosDasPartes(referencias, titulos),
    referenciaCruzadaRapida(listaDaReferencia, titulos),
  ];
}

// ---------------------------------------------------------------------------
// A janela da nota (14c)

/**
 * O editorzinho da janela da nota: uma frase (ou um trecho) com negrito,
 * itálico e sobrescrito (nada de títulos, listas ou outra nota) e, desde a 14c,
 * a citação e a referência cruzada, que entram como no texto: o "@", o ";", a
 * citação escrita à mão (o sublinhado e o Tab) e o "#". Os controles são os do
 * texto (a tela abre as listas e as janelas para o editor da vez); as citações
 * têm o guardador da janela, que monta o texto com a nota no lugar dela.
 */
export function extensoesDaNota(opcoes: {
  descrever?: DescreverCitacao;
  /** O guardador das citações da janela (citar-na-nota.ts). */
  citacoes?: CitacoesNoTexto;
  janela?: ControleDaJanela;
  rapido?: { arroba: ControleDoArroba; reconhecimento: ControleDoReconhecimento; outraObra?: ControleDoArroba; edicao?: ControleDaEdicaoDaCitacao };
  titulos?: TitulosDoTrabalho;
  /** Os textos das referências cruzadas: os do texto principal. */
  referencias?: ReferenciasCruzadasNoTexto;
  listaDaReferencia?: ControleDaReferenciaCruzada;
  /** As figuras e tabelas do texto principal, para o "#". */
  alvos?: AlvosDeFora;
} = {}) {
  const janela = opcoes.janela ?? new ControleDaJanela();
  const rapido = opcoes.rapido ?? { arroba: new ControleDoArroba(), reconhecimento: new ControleDoReconhecimento() };
  const titulos = opcoes.titulos ?? new TitulosDoTrabalho();
  return [
    StarterKit.configure({
      blockquote: false,
      bulletList: false,
      code: false,
      codeBlock: false,
      hardBreak: false,
      heading: false,
      horizontalRule: false,
      link: false,
      listItem: false,
      listKeymap: false,
      orderedList: false,
      strike: false,
      underline: false,
    }),
    Superscript,
    // 3n-2b: o termo do índice também numa nota de rodapé.
    TermoDoIndiceNoEditor,
    // 3n-3b: e o trecho em outro idioma.
    IdiomaDoTrechoNoEditor,
    arrobaRapido(rapido.arroba, janela),
    ...(rapido.outraObra ? [arrobaDoPontoEVirgula(rapido.outraObra, janela)] : []),
    reconhecerCitacaoEscrita(rapido.reconhecimento),
    citacaoNoEditor(opcoes.descrever ?? descricaoSimples, opcoes.citacoes ?? new CitacoesNoTexto(() => []), janela, rapido.edicao ?? new ControleDaEdicaoDaCitacao()),
    // Só a peça: o plugin que atualiza os textos das referências é do texto principal (aqui não há figuras nem tabelas).
    referenciaCruzadaNoEditor(opcoes.referencias ?? new ReferenciasCruzadasNoTexto()),
    referenciaCruzadaRapida(opcoes.listaDaReferencia ?? new ControleDaReferenciaCruzada(), titulos, opcoes.alvos),
  ];
}
