// As peças do editor para as partes do trabalho (etapa 3g): o começo de um
// apêndice ou anexo, o glossário e a referência cruzada ("ver Tabela 2").
//
// Na 3g-1, só o necessário para nada se perder ao abrir e salvar: os nós, o
// texto da referência cruzada (o mesmo número do PDF), o identificador de cada
// figura, tabela e título e o Enter dentro do glossário. O desenho (o "APÊNDICE A –"
// em cinza, a linha "Página nova", a lista para escolher o alvo) é da 3g-2.
//
// A conversão com o modelo do Apud fica em documento/tiptap.ts.

import { Extension, Node } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { ehReferenciaCruzada, especieDaFigura, type Bloco, type LinhaCitada, type NotaDeRodape, type ReferenciaCruzada } from "../documento/modelo";
import {
  linhasDaEquacaoDoNo,
  NO_DA_DEFINICAO,
  NO_DA_EQUACAO,
  NO_DO_ENUNCIADO,
  NO_DA_FIGURA,
  NO_DA_NOTA,
  NO_DA_PALAVRA_DO_TERMO,
  NO_DA_PARTE,
  NO_DA_PARTE_DA_FIGURA,
  NO_DA_REFERENCIA_CRUZADA,
  NO_DA_TABELA,
  NO_DO_ALGORITMO,
  NO_DO_CODIGO,
  NO_DO_GLOSSARIO,
  NO_DO_TERMO,
  NOS_DAS_ILUSTRACOES,
} from "../documento/tiptap";
import { CODIGO_DA_LINHA } from "../documento/codigo";
import { codigoNovo } from "../documento/codigo-novo";
import { CODIGO_DO_ENUNCIADO, CODIGO_DO_ITEM } from "../documento/enunciados";
import { CODIGO_DA_EQUACAO, semLinhasVazias } from "../documento/equacao";
import { CODIGO_DA_SECAO, textoDaReferenciaCruzada } from "../modelos/alvos";
import { comecaAFraseNoTexto, referenciaDoNo, TextosDosAlvos } from "./alvos-no-editor";
import { ehLinhaDoAlgoritmo, linhasDoBloco } from "./algoritmo-no-texto";
import { idNaCopia, simNaoNaCopia } from "./copia-do-apud";
import { partesDaFigura } from "./partes-da-figura";
import { acrescentarTermo, backspaceNoGlossario } from "./partes-na-tela";
import type { TitulosDoTrabalho } from "./titulos";

// ---------------------------------------------------------------------------
// O identificador dos alvos da referência cruzada

/** Um identificador novo para uma figura ou tabela ("il-" e oito letras e números). */
export const novoIdDeIlustracao = (): string => codigoNovo("il-");
/** Um identificador novo para um título, um apêndice ou um anexo ("sec-…"). */
export const novoIdDeSecao = (): string => codigoNovo(CODIGO_DA_SECAO);
/** Um identificador novo para uma equação ou uma linha dela ("eq-…"). */
export const novoIdDeEquacao = (): string => codigoNovo(CODIGO_DA_EQUACAO);
/** R27c: o de um enunciado e o de um item de lista. */
export const novoIdDeEnunciado = (): string => codigoNovo(CODIGO_DO_ENUNCIADO);
export const novoIdDeItem = (): string => codigoNovo(CODIGO_DO_ITEM);
/** R27d-1: o de uma linha de um código de programação. */
export const novoIdDeLinha = (): string => codigoNovo(CODIGO_DA_LINHA);

const ehIlustracao = (no: NoPM) => NOS_DAS_ILUSTRACOES.includes(no.type.name);
const linhasCitadasDoNo = (no: NoPM) => (no.type.name === NO_DO_CODIGO && (no.attrs.linhasCitadas as LinhaCitada[] | null)) || [];
const ehParteDaFigura = (no: NoPM) => no.type.name === NO_DA_PARTE_DA_FIGURA;
const ehEquacao = (no: NoPM) => no.type.name === NO_DA_EQUACAO;
const ehEnunciado = (no: NoPM) => no.type.name === NO_DO_ENUNCIADO;
const ehItem = (no: NoPM) => no.type.name === "listItem";
const ehSecao = (no: NoPM) => no.type.name === "heading" || no.type.name === NO_DA_PARTE;
const idDoNo = (no: NoPM): string | null => (typeof no.attrs.id === "string" && no.attrs.id ? no.attrs.id : null);

/** Os códigos que alguma referência do texto aponta, também as de dentro das notas. */
function apontados(doc: NoPM): Set<string> {
  const ids = new Set<string>();
  doc.descendants((no) => {
    if (no.type.name === NO_DA_REFERENCIA_CRUZADA && no.attrs.alvo) ids.add(String(no.attrs.alvo));
    if (no.type.name === NO_DA_NOTA) for (const t of (no.attrs.dados as NotaDeRodape | null)?.trechos ?? []) if (ehReferenciaCruzada(t)) ids.add(t.referenciaCruzada.alvo);
  });
  return ids;
}

/**
 * Depois de uma mudança, nenhum identificador se repete: copiar e colar uma
 * figura deixa a original com o dela (as referências cruzadas continuam
 * apontando para ela) e dá à cópia um novo. A cópia é a que está no trecho que
 * a mudança acabou de escrever. Recortar e colar, ou arrastar, mantém o
 * identificador (só há um). Figura sem identificador fica sem: ela ganha um
 * quando alguém aponta para ela (assim, abrir um trabalho antigo não o muda).
 *
 * O título, o apêndice e o anexo (R23) só têm código quando alguém aponta para
 * eles: a cópia fica sem nenhum. O Enter no meio de um título também faz dois
 * com o mesmo código: fica com ele o de cima, ou o de baixo, quando o de cima
 * ficou vazio. E o título colado que ninguém deste trabalho aponta perde o que
 * trouxe do outro. A parte de uma figura (R26b), a equação e cada linha dela
 * (R27a-1) seguem a mesma regra do título, e também o enunciado, o item de lista (R27c) e a linha
 * citada de um código (R27d-1) ou de um algoritmo (R27d-2).
 */
export function identificadoresUnicos(trs: readonly Transaction[], estado: EditorState): Transaction | null {
  if (!trs.some((t) => t.docChanged)) return null;
  // Onde cada identificador está: no nó de `pos`, numa linha da equação que está ali ou numa linha citada do código de programação.
  interface Lugar {
    pos: number;
    linha?: number;
    citada?: string;
  }
  const lugares = new Map<string, Lugar[]>();
  const anotar = (id: string | null | undefined, lugar: Lugar) => {
    if (id) lugares.set(id, [...(lugares.get(id) ?? []), lugar]);
  };
  estado.doc.forEach((no, pos) => {
    if (ehIlustracao(no) || ehSecao(no) || ehEquacao(no) || ehEnunciado(no)) anotar(idDoNo(no), { pos });
    if (no.type.name === NO_DA_FIGURA) for (const p of partesDaFigura(no, pos)) anotar(idDoNo(p.no), { pos: p.pos });
    if (ehEquacao(no)) linhasDaEquacaoDoNo(no.attrs.linhas).forEach((l, linha) => anotar(l.id, { pos, linha }));
    for (const l of linhasCitadasDoNo(no)) anotar(l.id, { pos, citada: l.id });
    // R27d-2: a linha de um algoritmo é um nó, com o código nela.
    if (no.type.name === NO_DO_ALGORITMO) for (const l of linhasDoBloco(no, pos)) anotar(idDoNo(l.no), { pos: l.pos });
    // R27c: os itens de uma lista, também os de dentro de outro item.
    if (no.type.name === "bulletList" || no.type.name === "orderedList")
      no.descendants((filho, desloc) => {
        if (ehItem(filho)) anotar(idDoNo(filho), { pos: pos + 1 + desloc });
        return !filho.isTextblock;
      });
  });
  const colou = trs.some((t) => t.getMeta("paste") || t.getMeta("uiEvent") === "paste");
  if (!colou && ![...lugares.values()].some((l) => l.length > 1)) return null;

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
  const escrita = (pos: number) => escritos.some(([de, ate]) => pos >= de && pos < ate);
  const noEm = (pos: number) => estado.doc.nodeAt(pos)!;
  // (O item de lista dividido no começo, como o título: o texto dele é o de baixo.)
  const temConteudo = (pos: number) =>
    ehItem(noEm(pos)) ? temAlgo(noEm(pos).firstChild!) : !(ehSecao(noEm(pos)) || ehLinhaDoAlgoritmo(noEm(pos))) || temAlgo(noEm(pos));
  const temAlgo = (no: NoPM) => no.content.content.some((f) => !f.isText || f.text!.trim());
  const usados = colou ? apontados(estado.doc) : null;
  let tr: Transaction | null = null;
  const trocar = ({ pos, linha, citada }: Lugar, id: string | null) => {
    tr ??= estado.tr;
    // (Trocar os atributos não muda as posições: a equação pode mudar mais de uma vez, no conjunto e nas linhas.)
    const { attrs } = tr.doc.nodeAt(pos)!;
    if (citada) {
      const outras = (attrs.linhasCitadas as LinhaCitada[]).filter((l) => l.id !== citada);
      return void tr.setNodeMarkup(pos, undefined, { ...attrs, linhasCitadas: outras.length ? outras : null });
    }
    if (linha === undefined) return void tr.setNodeMarkup(pos, undefined, { ...attrs, id });
    const linhas = semLinhasVazias(linhasDaEquacaoDoNo(attrs.linhas).map((l, i) => (i === linha ? { ...(l.semNumero ? { semNumero: true as const } : {}), ...(id ? { id } : {}) } : l)));
    tr.setNodeMarkup(pos, undefined, { ...attrs, linhas: linhas.length ? linhas : null });
  };
  for (const [id, osDoId] of lugares) {
    // Fica com o identificador a primeira que não acabou de ser escrita (ou a primeira de todas), entre as que têm algo escrito.
    const comConteudo = osDoId.filter((l) => temConteudo(l.pos));
    const candidatas = comConteudo.length ? comConteudo : osDoId;
    const fica = candidatas.find((l) => !escrita(l.pos)) ?? candidatas[0];
    for (const lugar of osDoId) {
      const no = noEm(lugar.pos);
      const soQuemEApontado = !!lugar.citada || ehSecao(no) || ehParteDaFigura(no) || ehEquacao(no) || ehEnunciado(no) || ehItem(no) || ehLinhaDoAlgoritmo(no);
      if (lugar !== fica) trocar(lugar, soQuemEApontado ? null : novoIdDeIlustracao());
      else if (usados && !usados.has(id) && soQuemEApontado && escrita(lugar.pos)) trocar(lugar, null);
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
    } else if (no.type.name === NO_DO_CODIGO) {
      blocos.push({ tipo: "codigo", codigo: "", titulo: [], fonte: [], ...(no.attrs.id ? { id: no.attrs.id } : {}) });
    } else if (no.type.name === NO_DO_ALGORITMO) {
      blocos.push({ tipo: "algoritmo", linhas: [], titulo: [], fonte: [], ...(no.attrs.id ? { id: no.attrs.id } : {}) });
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

const marcasDoComeco = new WeakMap<NoPM, string>();

/** Quais referências começam uma frase, em cada bloco do texto: só o bloco que mudou se lê de novo. */
function referenciasNoComecoDoTexto(doc: NoPM): string {
  const saida: string[] = [];
  doc.forEach((bloco) => {
    let marcas = marcasDoComeco.get(bloco);
    if (marcas === undefined) {
      let m = "";
      bloco.descendants((no, pos) => {
        if (no.type.name === NO_DA_REFERENCIA_CRUZADA) m += comecaAFraseNoTexto(bloco, pos) ? "1" : "0";
      });
      marcasDoComeco.set(bloco, (marcas = m));
    }
    if (marcas) saida.push(marcas);
  });
  return saida.join(",");
}

/** O texto das referências do trabalho, que a peça de cada uma mostra. Avisa quando muda. */
export class ReferenciasCruzadasNoTexto extends EventTarget {
  private textos: ReturnType<TextosDosAlvos["ler"]> = new Map();
  private chave = "";
  private readonly conta = new TextosDosAlvos();

  /**
   * O texto de uma referência: "Tabela 2", "seção 2.1", ou o aviso de que o alvo foi apagado. `semNumero` (R27a-1): a equação
   * está no texto, mas ficou sem número, e a referência também não diz nada; é um aviso com a mesma cor.
   */
  textoDe(r: ReferenciaCruzada, noComeco = false): { texto: string; apagada: boolean; semNumero?: true } {
    const alvo = this.textos.get(r.alvo);
    return { texto: textoDaReferenciaCruzada(this.textos, r, noComeco), apagada: !alvo, ...(alvo?.semNumero ? { semNumero: true as const } : {}) };
  }

  /** Se o texto de alguma muda no começo da frase (R27o-3): "Equação (3)", e não "Eq. (3)". */
  mudaNoComeco = false;

  atualizar(doc: NoPM, titulos: TitulosDoTrabalho) {
    if (!titulos.modelo) return;
    const textos = this.conta.ler(doc, titulos);
    if (textos === this.textos && !this.mudaNoComeco) return;
    if (textos !== this.textos) this.mudaNoComeco = [...textos.values()].some((a) => a.noComeco);
    const chave = JSON.stringify([[...textos], this.mudaNoComeco ? referenciasNoComecoDoTexto(doc) : ""]);
    this.textos = textos;
    if (chave === this.chave) return;
    this.chave = chave;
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
      // O código que a referência cruzada aponta (R23).
      id: idNaCopia,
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

const separadorDoTermo = () => {
  const e = document.createElement("span");
  e.className = "termo-separador";
  e.contentEditable = "false";
  e.textContent = ": ";
  return e;
};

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
              // Os dois-pontos são uma peça de verdade, e não só estilo: sem nada entre os dois, o navegador punha o que se digita na
              // definição vazia no fim do termo (R27s).
              no.forEach((termo, desvio) => {
                const lugar = pos + 1 + desvio + 1 + termo.child(0).nodeSize;
                marcas.push(Decoration.widget(lugar, separadorDoTermo, { side: -1, key: "termo-separador", ignoreSelection: true }));
              });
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
 * divide. Mostra "Tabela 2" ou "seção 2.1" (a conta do PDF); em vermelho quando
 * o alvo não existe mais. Também no editorzinho da janela da nota (14c), com os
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
        // R23: só o "2.1", e não "seção 2.1".
        soNumero: simNaoNaCopia("soNumero"),
      };
    },
    parseHTML() {
      return [{ tag: "span[data-referencia-cruzada]" }];
    },
    renderHTML({ node, HTMLAttributes }) {
      return ["span", { ...HTMLAttributes, class: "referencia-cruzada" }, referencias.textoDe(referenciaDoNo(node)).texto];
    },
    // Ao copiar para fora do Apud, a referência vai como texto ("Tabela 2").
    renderText({ node }) {
      return referencias.textoDe(referenciaDoNo(node)).texto;
    },
    addNodeView() {
      return ({ node, getPos, editor }) => {
        let atual = node;
        const dom = document.createElement("span");
        const noComeco = () => {
          const pos = referencias.mudaNoComeco ? getPos() : undefined;
          const { doc } = editor.state;
          return pos !== undefined && doc.nodeAt(pos)?.type === atual.type && comecaAFraseNoTexto(doc, pos);
        };
        const desenhar = () => {
          const { texto, apagada, semNumero } = referencias.textoDe(referenciaDoNo(atual), noComeco());
          dom.className = `referencia-cruzada${apagada || semNumero ? " aviso-grave" : ""}`;
          dom.textContent = texto;
          dom.setAttribute("data-dica", apagada ? "Atenção: o que esta referência apontava não está mais no trabalho. Clique para escolher outro alvo." : semNumero ? "Atenção: a equação que esta referência aponta está sem número. Clique para escolher outro alvo." : "Referência cruzada: o número muda sozinho. Clique para trocar o alvo.");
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
            const refazer = () => referencias.atualizar(v.state.doc, titulos);
            refazer();
            const parar = [titulos.ouvir(refazer), titulos.ouvirOTitulo(refazer)];
            return {
              update: (vista, antes) => {
                if (!vista.state.doc.eq(antes.doc)) referencias.atualizar(vista.state.doc, titulos);
              },
              destroy: () => parar.forEach((f) => f()),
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
