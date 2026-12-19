// As peças do editor para as partes do trabalho (etapa 3g): o começo de um
// apêndice ou anexo, o glossário e a referência cruzada ("ver Tabela 2").
//
// Na 3g-1, só o necessário para nada se perder ao abrir e salvar: os nós, o
// texto da referência cruzada (o mesmo número do PDF), o identificador de cada
// figura e tabela e o Enter dentro do glossário. O desenho (o "APÊNDICE A –"
// em cinza, a linha "Página nova", a lista para escolher o alvo) é da 3g-2.
//
// A conversão com o modelo do Apud fica em documento/tiptap.ts.

import { Extension, Node } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { especieDaFigura, type Bloco } from "../documento/modelo";
import {
  NO_DA_DEFINICAO,
  NO_DA_FIGURA,
  NO_DA_PALAVRA_DO_TERMO,
  NO_DA_PARTE,
  NO_DA_REFERENCIA_CRUZADA,
  NO_DA_TABELA,
  NO_DO_GLOSSARIO,
  NO_DO_TERMO,
} from "../documento/tiptap";
import { REFERENCIA_SEM_ALVO, ilustracoesPeloId, numerarIlustracoes, textoDaReferencia } from "../modelos/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { acrescentarTermo, backspaceNoGlossario } from "./partes-na-tela";
import type { TitulosDoTrabalho } from "./titulos";

// ---------------------------------------------------------------------------
// O identificador das figuras e tabelas

/** Um identificador novo para uma figura ou tabela ("il-" e oito letras e números). */
export function novoIdDeIlustracao(): string {
  const letras = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return `il-${[...bytes].map((b) => letras[b % letras.length]).join("")}`;
}

const ehIlustracao = (no: NoPM) => no.type.name === NO_DA_FIGURA || no.type.name === NO_DA_TABELA;

/**
 * Depois de uma mudança, nenhum identificador se repete: copiar e colar uma
 * figura deixa a original com o dela (as referências cruzadas continuam
 * apontando para ela) e dá à cópia um novo. A cópia é a que está no trecho que
 * a mudança acabou de escrever. Recortar e colar, ou arrastar, mantém o
 * identificador (só há um). Figura sem identificador fica sem: ela ganha um
 * quando alguém aponta para ela (assim, abrir um trabalho antigo não o muda).
 */
export function identificadoresUnicos(trs: readonly Transaction[], estado: EditorState): Transaction | null {
  if (!trs.some((t) => t.docChanged)) return null;
  // Os trechos escritos pelas mudanças, no documento de agora.
  const escritos: Array<[number, number]> = [];
  trs.forEach((t, k) => {
    t.steps.forEach((passo, i) => {
      passo.getMap().forEach((_a, _b, de, ate) => {
        let inicio = de;
        let fim = ate;
        for (let j = i + 1; j < t.steps.length; j++) {
          inicio = t.steps[j].getMap().map(inicio, -1);
          fim = t.steps[j].getMap().map(fim, 1);
        }
        for (let m = k + 1; m < trs.length; m++) {
          inicio = trs[m].mapping.map(inicio, -1);
          fim = trs[m].mapping.map(fim, 1);
        }
        escritos.push([inicio, fim]);
      });
    });
  });
  const lugares = new Map<string, number[]>();
  estado.doc.forEach((no, pos) => {
    if (!ehIlustracao(no) || typeof no.attrs.id !== "string" || !no.attrs.id) return;
    lugares.set(no.attrs.id, [...(lugares.get(no.attrs.id) ?? []), pos]);
  });
  let tr: Transaction | null = null;
  for (const posicoes of lugares.values()) {
    if (posicoes.length < 2) continue;
    const escrita = (pos: number) => escritos.some(([de, ate]) => pos >= de && pos < ate);
    // Fica com o identificador a primeira que não acabou de ser escrita (ou a primeira de todas).
    const fica = posicoes.find((p) => !escrita(p)) ?? posicoes[0];
    for (const pos of posicoes) {
      if (pos === fica) continue;
      const no = estado.doc.nodeAt(pos)!;
      tr = (tr ?? estado.tr).setNodeMarkup(pos, undefined, { ...no.attrs, id: novoIdDeIlustracao() });
    }
  }
  return tr;
}

// ---------------------------------------------------------------------------
// O texto da referência cruzada: a mesma conta do PDF

/**
 * As figuras e tabelas do editor como blocos, só com o que a numeração lê (a espécie e o identificador). Com a
 * numeração por capítulo, entram também os títulos de nível 1 e os começos de apêndice e de anexo (só o nível, o
 * "só este" e a letra), porque o número leva o do capítulo ("Figura 2.1").
 */
export function ilustracoesDoEditor(doc: NoPM): Bloco[] {
  const blocos: Bloco[] = [];
  doc.forEach((no) => {
    if (no.type.name === NO_DA_FIGURA) {
      // 3n-2a: a espécie é o nome que o modelo lista (ou "grafico" e "quadro", dos arquivos antigos).
      const especie = especieDaFigura(no.attrs.especie);
      blocos.push({ tipo: "figura", imagem: "", titulo: [], fonte: [], ...(especie ? { especie } : {}), ...(no.attrs.id ? { id: no.attrs.id } : {}) });
    } else if (no.type.name === NO_DA_TABELA) {
      // O quadro feito como tabela (3l-1) conta como Quadro, onde o modelo tem a espécie.
      blocos.push({ tipo: "tabela", linhas: [], cabecalho: 0, titulo: [], fonte: [], ...(no.attrs.especie === "quadro" ? { especie: "quadro" as const } : {}), ...(no.attrs.id ? { id: no.attrs.id } : {}) });
    } else if (no.type.name === "heading" && no.attrs.level === 1 && (no.textContent.trim().length > 0 || no.content.content.some((f) => !f.isText))) {
      blocos.push({ tipo: "titulo", nivel: 1, trechos: [{ texto: "x" }], ...(no.attrs.excecoes ? { excecoes: no.attrs.excecoes } : {}) });
    } else if (no.type.name === NO_DA_PARTE) {
      blocos.push({ tipo: no.attrs.tipo === "anexo" ? "anexo" : "apendice", trechos: [] });
    } else if (no.type.name === NO_DO_GLOSSARIO) {
      blocos.push({ tipo: "glossario", termos: [] });
    }
  });
  return blocos;
}

/** O texto de cada referência cruzada ("Tabela 2"), pelo identificador do alvo. */
export function textosDasReferencias(doc: NoPM, modelo: ModeloResolvido): Map<string, string> {
  const alvos = ilustracoesPeloId(numerarIlustracoes(ilustracoesDoEditor(doc), modelo));
  return new Map([...alvos].map(([id, n]) => [id, textoDaReferencia(n)]));
}

/** O texto das referências do trabalho, que a peça de cada uma mostra. Avisa quando muda. */
export class ReferenciasCruzadasNoTexto extends EventTarget {
  private textos = new Map<string, string>();
  private chave = "";

  /** O texto de uma referência: "Tabela 2", ou o aviso de que a figura ou tabela foi apagada. */
  textoDe(alvo: string): { texto: string; apagada: boolean } {
    const t = this.textos.get(alvo);
    return t ? { texto: t, apagada: false } : { texto: REFERENCIA_SEM_ALVO, apagada: true };
  }

  atualizar(doc: NoPM, modelo: ModeloResolvido | null) {
    if (!modelo) return;
    const textos = textosDasReferencias(doc, modelo);
    const chave = JSON.stringify([...textos]);
    if (chave === this.chave) return;
    this.chave = chave;
    this.textos = textos;
    this.dispatchEvent(new Event("mudou"));
  }
}

// ---------------------------------------------------------------------------
// Os nós

/** O começo de um apêndice ou anexo: um bloco com o título da parte. */
const ParteDepoisDoTexto = Node.create({
  name: NO_DA_PARTE,
  group: "block",
  content: "inline*",
  defining: true,
  addAttributes() {
    return {
      tipo: {
        default: "apendice",
        parseHTML: (el) => (el.getAttribute("data-parte") === "anexo" ? "anexo" : "apendice"),
        renderHTML: (a) => ({ "data-parte": a.tipo }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-parte]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", { ...HTMLAttributes, class: "parte-depois" }, 0];
  },
});

/** O glossário: os termos, cada um com a palavra e a definição. */
const Glossario = Node.create({
  name: NO_DO_GLOSSARIO,
  group: "block",
  content: `${NO_DO_TERMO}+`,
  isolating: true,
  defining: true,
  parseHTML() {
    return [{ tag: "div[data-glossario]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", { "data-glossario": "", class: "glossario", ...("data-excecao" in HTMLAttributes ? { "data-excecao": "" } : {}) }, 0];
  },
});

const TermoDoGlossario = Node.create({
  name: NO_DO_TERMO,
  content: `${NO_DA_PALAVRA_DO_TERMO} ${NO_DA_DEFINICAO}`,
  isolating: true,
  parseHTML() {
    return [{ tag: "div[data-termo]" }];
  },
  renderHTML() {
    return ["div", { "data-termo": "", class: "termo-do-glossario" }, 0];
  },
});

const PalavraDoTermo = Node.create({
  name: NO_DA_PALAVRA_DO_TERMO,
  content: "text*",
  defining: true,
  parseHTML() {
    return [{ tag: "span[data-palavra-do-termo]" }];
  },
  renderHTML() {
    return ["span", { "data-palavra-do-termo": "", class: "palavra-do-termo", "data-dica": "Termo" }, 0];
  },
});

const DefinicaoDoTermo = Node.create({
  name: NO_DA_DEFINICAO,
  content: "inline*",
  defining: true,
  parseHTML() {
    return [{ tag: "span[data-definicao-do-termo]" }];
  },
  renderHTML() {
    return ["span", { "data-definicao-do-termo": "", class: "definicao-do-termo", "data-dica": "Definição" }, 0];
  },
});

/**
 * O Enter no glossário: na palavra, vai para a definição; na definição, começa
 * um termo novo logo abaixo. Null quando o cursor não está no glossário.
 */
export function enterNoGlossario(estado: EditorState): Transaction | null {
  const { $from } = estado.selection;
  if (!estado.selection.empty || $from.depth < 3) return null;
  const parte = $from.node($from.depth);
  const termo = $from.node($from.depth - 1);
  if (termo.type.name !== NO_DO_TERMO) return null;
  const inicioDoTermo = $from.before($from.depth - 1);
  if (parte.type.name === NO_DA_PALAVRA_DO_TERMO) {
    // Dentro do termo (+1), depois da palavra, dentro da definição (+1).
    const dentroDaDefinicao = inicioDoTermo + 1 + termo.child(0).nodeSize + 1;
    return estado.tr.setSelection(TextSelection.create(estado.doc, dentroDaDefinicao));
  }
  if (parte.type.name !== NO_DA_DEFINICAO) return null;
  const s = estado.schema;
  const novo = s.nodes[NO_DO_TERMO].create(null, [s.nodes[NO_DA_PALAVRA_DO_TERMO].create(), s.nodes[NO_DA_DEFINICAO].create()]);
  const depois = inicioDoTermo + termo.nodeSize;
  const tr = estado.tr.insert(depois, novo);
  return tr.setSelection(TextSelection.create(tr.doc, depois + 2)).scrollIntoView();
}

const EnterNoGlossario = Extension.create({
  name: "enterNoGlossario",
  // Antes do Enter das listas fáceis e do StarterKit.
  priority: 1050,
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const tr = enterNoGlossario(editor.state);
        if (!tr) return false;
        editor.view.dispatch(tr);
        return true;
      },
    };
  },
});

/** O Backspace no glossário: apaga o termo vazio (junta com o de cima) e, no começo da definição, volta para a palavra. */
const BackspaceNoGlossario = Extension.create({
  name: "backspaceNoGlossario",
  priority: 1050,
  addKeyboardShortcuts() {
    return {
      Backspace: ({ editor }) => {
        const tr = backspaceNoGlossario(editor.state);
        if (!tr) return false;
        editor.view.dispatch(tr);
        return true;
      },
    };
  },
});

/** O que o glossário tem além dos termos, só no desenho: a dica "No PDF, em ordem alfabética" no alto e o botão "+ Termo" no fim. */
const GlossarioNaTela = Extension.create({
  name: "glossarioNaTela",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("glossarioNaTela"),
        props: {
          decorations(estado) {
            const marcas: Decoration[] = [];
            estado.doc.forEach((no, pos) => {
              if (no.type.name !== NO_DO_GLOSSARIO) return;
              marcas.push(
                Decoration.widget(
                  pos + 1,
                  () => {
                    const dica = document.createElement("div");
                    dica.className = "glossario-dica";
                    dica.contentEditable = "false";
                    dica.textContent = "No PDF, em ordem alfabética";
                    return dica;
                  },
                  { side: -1, key: "glossario-dica", ignoreSelection: true },
                ),
                Decoration.widget(
                  pos + no.nodeSize - 1,
                  (view) => {
                    const botao = document.createElement("button");
                    botao.type = "button";
                    botao.className = "glossario-novo";
                    botao.contentEditable = "false";
                    botao.textContent = "+ Termo";
                    botao.setAttribute("data-dica", "Acrescentar um termo ao glossário (ou aperte Enter na definição)");
                    // mousedown, e não click: assim o editor não perde o cursor.
                    botao.addEventListener("mousedown", (ev) => {
                      ev.preventDefault();
                      const tr = acrescentarTermo(view.state, pos);
                      if (tr) view.dispatch(tr);
                      view.focus();
                    });
                    return botao;
                  },
                  { side: 1, key: `glossario-novo-${pos}`, ignoreSelection: true },
                ),
              );
            });
            return DecorationSet.create(estado.doc, marcas);
          },
        },
      }),
    ];
  },
});

/**
 * A referência cruzada: uma peça dentro da frase, como a citação, que não se
 * divide. Mostra "Tabela 2" (a conta do PDF); em vermelho quando a figura ou
 * tabela não existe mais. Também no editorzinho da janela da nota (14c), com os
 * textos do texto principal.
 */
export const referenciaCruzadaNoEditor = (referencias: ReferenciasCruzadasNoTexto) =>
  Node.create({
    name: NO_DA_REFERENCIA_CRUZADA,
    group: "inline",
    inline: true,
    atom: true,
    selectable: true,
    addAttributes() {
      return {
        alvo: {
          default: null,
          parseHTML: (el) => el.getAttribute("data-referencia-cruzada"),
          renderHTML: (a) => (a.alvo ? { "data-referencia-cruzada": a.alvo } : {}),
        },
      };
    },
    parseHTML() {
      return [{ tag: "span[data-referencia-cruzada]" }];
    },
    renderHTML({ node, HTMLAttributes }) {
      return ["span", { ...HTMLAttributes, class: "referencia-cruzada" }, referencias.textoDe(String(node.attrs.alvo ?? "")).texto];
    },
    // Ao copiar para fora do Apud, a referência vai como texto ("Tabela 2").
    renderText({ node }) {
      return referencias.textoDe(String(node.attrs.alvo ?? "")).texto;
    },
    addNodeView() {
      return ({ node }) => {
        let atual = node;
        const dom = document.createElement("span");
        const desenhar = () => {
          const { texto, apagada } = referencias.textoDe(String(atual.attrs.alvo ?? ""));
          dom.className = `referencia-cruzada${apagada ? " aviso-grave" : ""}`;
          dom.textContent = texto;
          dom.setAttribute("data-dica", apagada ? "Atenção: a figura ou tabela desta referência não está mais no trabalho. Clique para escolher outra." : "Referência a uma figura ou tabela: o número muda sozinho. Clique para trocar o alvo.");
        };
        desenhar();
        referencias.addEventListener("mudou", desenhar);
        return {
          dom,
          update(novo) {
            if (novo.type !== atual.type) return false;
            atual = novo;
            desenhar();
            return true;
          },
          destroy: () => referencias.removeEventListener("mudou", desenhar),
        };
      };
    },
  });

const CHAVE = new PluginKey("partesDoTrabalho");

/** Os identificadores únicos e o texto das referências cruzadas, que segue o texto e o modelo. */
const partesDoTrabalho = (referencias: ReferenciasCruzadasNoTexto, titulos: TitulosDoTrabalho) =>
  Extension.create({
    name: "partesDoTrabalho",
    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: CHAVE,
          appendTransaction: (trs, _antes, estado) => identificadoresUnicos(trs, estado),
          view(v) {
            referencias.atualizar(v.state.doc, titulos.modelo);
            const parar = titulos.ouvir(() => referencias.atualizar(v.state.doc, titulos.modelo));
            return {
              update: (vista, antes) => {
                if (!vista.state.doc.eq(antes.doc)) referencias.atualizar(vista.state.doc, titulos.modelo);
              },
              destroy: parar,
            };
          },
        }),
      ];
    },
  });

export const nosDasPartes = (referencias: ReferenciasCruzadasNoTexto, titulos: TitulosDoTrabalho) => [
  ParteDepoisDoTexto,
  Glossario,
  TermoDoGlossario,
  PalavraDoTermo,
  DefinicaoDoTermo,
  EnterNoGlossario,
  BackspaceNoGlossario,
  GlossarioNaTela,
  referenciaCruzadaNoEditor(referencias),
  partesDoTrabalho(referencias, titulos),
];
