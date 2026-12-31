// Quais blocos aparecem em destaque (etapa 2d da v2): o editor é limpo por padrão.
//
// - o bloco sob o mouse ganha contorno tracejado e a etiqueta do tipo na margem (`bloco-sobre`);
// - o bloco do cursor (ou os da seleção) ganha a moldura de mel contínua e a etiqueta (`bloco-selecionado`);
// - o bloco que está sendo arrastado fica esmaecido (`bloco-arrastado`);
// - "Ver elementos" põe a etiqueta em todos os blocos de uma vez, sem contorno (`ver-elementos` no texto).
//
// Tudo é só desenho (decorações do ProseMirror): nada disso entra no arquivo nem no PDF. O CSS está
// em src/estilo/. Quem diz o bloco sob o mouse e o que se arrasta é a tela (Ajustes.tsx), por `destacar`.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { NO_DO_CODIGO } from "../documento/tiptap";
import { textoComAsFormulas } from "./equacoes-no-texto";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

export interface EstadoDoDestaque {
  /** O índice do bloco sob o mouse. */
  sobre: number | null;
  /** O índice do bloco que está sendo arrastado (o primeiro, quando são vários: W5). */
  arrastando: number | null;
  /** O último dos blocos arrastados juntos; nulo quando é um só. */
  arrastandoAte?: number | null;
  /** "Ver elementos": a etiqueta em todos os blocos. */
  verTudo: boolean;
}

const CHAVE = new PluginKey<EstadoDoDestaque>("destaqueDosBlocos");

const VAZIO: EstadoDoDestaque = { sobre: null, arrastando: null, arrastandoAte: null, verTudo: false };

/**
 * Faz o editor ler já o cursor que o navegador acabou de pôr. O aviso do navegador (`selectionchange`) vem um pouco depois do
 * clique, e quem redesenha o texto nesse meio-tempo devolve o cursor ao lugar antigo. No toque isso acontecia quase sempre:
 * o dedo não passa por cima do bloco antes, e o destaque dele muda junto com o clique (R20b). O aviso de verdade, quando
 * chega, não encontra nada de novo.
 */
function lerOCursorDoNavegador(view: EditorView) {
  if (view.composing || !view.hasFocus()) return;
  view.dom.ownerDocument.dispatchEvent(new Event("selectionchange"));
}

/** Muda uma parte do destaque (só desenho: não entra no histórico do Ctrl+Z). */
export function destacar(view: EditorView, mudanca: Partial<EstadoDoDestaque>) {
  const atual = CHAVE.getState(view.state) ?? VAZIO;
  const novo = { ...atual, ...mudanca };
  if (novo.sobre === atual.sobre && novo.arrastando === atual.arrastando && (novo.arrastandoAte ?? null) === (atual.arrastandoAte ?? null) && novo.verTudo === atual.verTudo) return;
  lerOCursorDoNavegador(view);
  view.dispatch(view.state.tr.setMeta(CHAVE, mudanca).setMeta("addToHistory", false));
}

export const destaqueAtual = (estado: EditorState): EstadoDoDestaque => CHAVE.getState(estado) ?? VAZIO;

/** Os índices dos blocos do topo que a seleção toca. */
export function blocosDaSelecao(estado: EditorState): number[] {
  const { from, to } = estado.selection;
  const indices: number[] = [];
  estado.doc.forEach((no, inicio, indice) => {
    const fim = inicio + no.nodeSize;
    // O cursor sozinho conta no bloco em que está; uma faixa conta nos blocos que ela cobre de verdade.
    if (from === to ? from >= inicio && from <= fim : from < fim && to > inicio) indices.push(indice);
  });
  return indices;
}

/** "1 palavra", "18 palavras". */
export function rotuloDasPalavras(texto: string): string {
  const n = texto.trim() ? texto.trim().split(/\s+/).length : 0;
  return `${n} ${n === 1 ? "palavra" : "palavras"}`;
}

function desenhar(estado: EditorState): DecorationSet {
  const { sobre, arrastando, arrastandoAte } = destaqueAtual(estado);
  const selecionados = new Set(blocosDaSelecao(estado));
  const marcas: Decoration[] = [];
  estado.doc.forEach((no, inicio, indice) => {
    const classes: string[] = [];
    if (selecionados.has(indice)) classes.push("bloco-selecionado");
    else if (indice === sobre) classes.push("bloco-sobre");
    if (arrastando !== null && indice >= arrastando && indice <= (arrastandoAte ?? arrastando)) classes.push("bloco-arrastado");
    if (!classes.length) return;
    // O número de palavras só no bloco selecionado (quando é um só), em cima à direita (R6b).
    const atributos: Record<string, string> = { class: classes.join(" ") };
    // No bloco de texto sem nada dentro, não: a contagem e a dica do bloco vazio usam o mesmo `::before` (R14a). Num código também não: ele não se conta.
    const vazio = (no.isTextblock && no.content.size === 0) || no.type.name === NO_DO_CODIGO;
    if (selecionados.size === 1 && selecionados.has(indice) && !vazio) atributos["data-palavras"] = rotuloDasPalavras(textoComAsFormulas(no));
    marcas.push(Decoration.node(inicio, inicio + no.nodeSize, atributos));
  });
  return DecorationSet.create(estado.doc, marcas);
}

export const destaqueDosBlocos = Extension.create({
  name: "destaqueDosBlocos",
  addProseMirrorPlugins() {
    return [
      new Plugin<EstadoDoDestaque>({
        key: CHAVE,
        state: {
          init: () => VAZIO,
          apply(tr, valor) {
            const pedido = tr.getMeta(CHAVE) as Partial<EstadoDoDestaque> | undefined;
            // Os índices dos blocos mudam quando o texto muda: o "sob o mouse" e o "arrastando" ficam para a tela refazer.
            const base = tr.docChanged ? { ...valor, sobre: null, arrastando: null, arrastandoAte: null } : valor;
            return pedido ? { ...base, ...pedido } : base;
          },
        },
        props: {
          decorations: desenhar,
          // "Ver elementos" é uma classe no texto todo.
          attributes: (estado): Record<string, string> => (destaqueAtual(estado).verTudo ? { class: "ver-elementos" } : {}),
        },
      }),
    ];
  },
});
