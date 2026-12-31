// O modo foco dentro do texto (R6d; reforma-decisoes-ux.md, seção 3.2, e reforma-decisoes-visual.md, seção 7, "Escrever").
// Segue o iA Writer, em três tons, e não tem opção nenhuma:
// - a frase do cursor, na cor normal (`foco-frase`);
// - o resto do parágrafo do cursor, um pouco apagado (`foco-paragrafo`);
// - os outros parágrafos, bem apagados (a classe `modo-foco` no texto: a cor `foco-outros`).
// As citações perdem o fundo: só a cor (o CSS, em src/estilo/modo-foco.css).
// Também aqui: a linha do cursor fica parada um pouco acima do meio da tela, e o texto sobe enquanto se escreve.
//
// Tudo é só desenho (decorações do ProseMirror e a rolagem): nada disso entra no arquivo nem no PDF.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Node as NoPM } from "@tiptap/pm/model";
import { ehLinhaDoAlgoritmo } from "./algoritmo-no-texto";
import { MARCA_DA_PECA, fraseDoCursor } from "./frases";
import { semMovimento } from "../tema/movimento";
import { lerTextoNaTela } from "../tema/texto-na-tela";

/** Onde a linha do cursor fica na altura da folha: um pouco acima do meio (42 % de cima para baixo). */
export const ALTURA_DO_CURSOR = 0.42;

/** O tempo de entrar e sair do modo foco, igual ao `--tempo-foco` do tema (0,36 s). */
export const TEMPO_DO_FOCO_MS = 360;

interface EstadoDoFoco {
  ligado: boolean;
  /** A última mudança de seleção veio do mouse (clique ou arrasto): o texto não anda para a linha do cursor. */
  peloMouse: boolean;
}

const CHAVE = new PluginKey<EstadoDoFoco>("modoFoco");
const VAZIO: EstadoDoFoco = { ligado: false, peloMouse: false };

/** Liga ou desliga o modo foco no texto (só desenho: não entra no histórico do Ctrl+Z). */
export function ligarOFoco(view: EditorView, ligado: boolean) {
  if ((CHAVE.getState(view.state) ?? VAZIO).ligado === ligado) return;
  view.dispatch(view.state.tr.setMeta(CHAVE, { ligado }).setMeta("addToHistory", false));
}

export const focoLigado = (estado: EditorState): boolean => (CHAVE.getState(estado) ?? VAZIO).ligado;

/** O texto de um parágrafo como a frase o lê: cada peça que não é texto (citação, nota) vale um caractere; a quebra de linha, um "\n". */
export function textoDoParagrafo(no: NoPM): { texto: string; posicoes: number[]; tamanhos: number[] } {
  let texto = "";
  const posicoes: number[] = [];
  const tamanhos: number[] = [];
  no.forEach((filho, deslocamento) => {
    if (filho.isText) {
      const t = filho.text ?? "";
      for (let i = 0; i < t.length; i++) {
        posicoes.push(deslocamento + i);
        tamanhos.push(1);
      }
      texto += t;
      return;
    }
    posicoes.push(deslocamento);
    tamanhos.push(filho.nodeSize);
    texto += filho.type.name === "hardBreak" ? "\n" : MARCA_DA_PECA;
  });
  return { texto, posicoes, tamanhos };
}

/** A linha do programa em que o cursor está. */
function linhaDoCursor(texto: string, cursor: number): { de: number; ate: number } | null {
  const de = texto.lastIndexOf("\n", cursor - 1) + 1;
  const quebra = texto.indexOf("\n", cursor);
  const ate = quebra < 0 ? texto.length : quebra;
  return ate > de ? { de, ate } : null;
}

/** As marcas do modo foco para um estado: o parágrafo do cursor e a frase dele. Vazio sem cursor num parágrafo. */
export function marcasDoFoco(estado: EditorState): Decoration[] {
  const { selection } = estado;
  if (!(selection instanceof TextSelection)) return [];
  const $cursor = selection.$head;
  const pai = $cursor.parent;
  if (!pai.isTextblock || !pai.content.size) return [];
  const inicio = $cursor.start();
  const marcas = [Decoration.inline(inicio, inicio + pai.content.size, { class: "foco-paragrafo" })];
  const { texto, posicoes, tamanhos } = textoDoParagrafo(pai);
  // Num programa (R27d-1) e num algoritmo (R27d-2), o que se escreve por vez é a linha.
  const frase = pai.type.spec.code || ehLinhaDoAlgoritmo(pai) ? linhaDoCursor(texto, $cursor.parentOffset) : fraseDoCursor(texto, $cursor.parentOffset);
  if (frase) {
    const de = inicio + posicoes[frase.de]!;
    const ate = inicio + posicoes[frase.ate - 1]! + tamanhos[frase.ate - 1]!;
    if (ate > de) marcas.push(Decoration.inline(de, ate, { class: "foco-frase" }));
  }
  return marcas;
}

/** O alto da linha do cursor na tela, ou null (sem cursor à mostra, ou fora do navegador). */
function topoDoCursor(view: EditorView): number | null {
  try {
    return view.coordsAtPos(view.state.selection.head).top;
  } catch {
    return null;
  }
}

const folhaDoTexto = (view: EditorView) => view.dom.closest<HTMLElement>(".folha");

/**
 * Põe a linha do cursor na altura do modo foco (`ALTURA_DO_CURSOR` da folha). A conta usa onde a linha está no texto e
 * não a rolagem de agora, então vale também no meio de uma rolagem suave. Só rola quando falta mais de 1 px.
 */
export function centralizarOCursor(view: EditorView, suave = true) {
  const folha = folhaDoTexto(view);
  const topo = topoDoCursor(view);
  if (!folha || topo === null) return;
  const caixa = folha.getBoundingClientRect();
  const alvo = folha.scrollTop + (topo - caixa.top) - caixa.height * ALTURA_DO_CURSOR;
  const destino = Math.max(0, Math.min(alvo, folha.scrollHeight - folha.clientHeight));
  if (Math.abs(destino - folha.scrollTop) < 1) return;
  if (!suave || semMovimento() || typeof requestAnimationFrame !== "function") {
    folha.scrollTop = destino;
    return;
  }
  rolarAte(folha, destino);
}

/** A rolagem de cada folha que está andando: o destino de agora e o quadro seguinte. */
const rolagens = new WeakMap<HTMLElement, { destino: number; quadro: number }>();

/**
 * Leva a folha até `destino` aos poucos: a cada quadro anda uma fração do que falta (sai rápido, chega macio). Um pedido
 * novo no meio da rolagem só troca o destino. É feita à mão, e não com a rolagem suave do navegador, porque ele
 * cancela essa rolagem quando o texto muda a cada tecla.
 */
function rolarAte(folha: HTMLElement, destino: number) {
  const andando = rolagens.get(folha);
  if (andando) {
    andando.destino = destino;
    return;
  }
  const estado = { destino, quadro: 0 };
  rolagens.set(folha, estado);
  // A pessoa rolou, tocou ou clicou: a tela é dela, e a rolagem para onde está (R20c).
  const acabar = () => {
    cancelAnimationFrame(estado.quadro);
    rolagens.delete(folha);
    for (const tipo of GESTOS_DA_PESSOA) folha.removeEventListener?.(tipo, acabar);
  };
  for (const tipo of GESTOS_DA_PESSOA) folha.addEventListener?.(tipo, acabar, { passive: true });
  const passo = () => {
    const falta = estado.destino - folha.scrollTop;
    // "Reduzir o movimento" ligado no meio da rolagem: chega de uma vez.
    if (Math.abs(falta) < 1 || semMovimento()) {
      folha.scrollTop = estado.destino;
      acabar();
      return;
    }
    const antes = folha.scrollTop;
    folha.scrollTop += falta * 0.3;
    // O navegador arredonda a rolagem: um passo pequeno demais não sai do lugar, e a conta nunca acabaria.
    if (folha.scrollTop === antes) {
      folha.scrollTop = estado.destino;
      acabar();
      return;
    }
    estado.quadro = requestAnimationFrame(passo);
  };
  estado.quadro = requestAnimationFrame(passo);
}

const GESTOS_DA_PESSOA = ["wheel", "touchstart", "pointerdown"] as const;

/**
 * Entrando ou saindo do modo foco, a linha do cursor desliza em 0,36 s: ao entrar, da altura em que estava até a do modo
 * foco; ao sair, ela fica onde estava na tela (o cabeçalho volta e o texto acompanha). `topoAntes` é onde a linha estava
 * antes de a tela mudar. Com "reduzir movimento", ajusta de uma vez. Devolve a função que para.
 */
export function deslizarOCursor(view: EditorView, entrando: boolean, topoAntes: number | null, ms = TEMPO_DO_FOCO_MS): () => void {
  const folha = folhaDoTexto(view);
  if (!folha || topoAntes === null) return () => undefined;
  const alvoFinal = () => {
    const caixa = folha.getBoundingClientRect();
    return entrando ? caixa.top + caixa.height * ALTURA_DO_CURSOR : topoAntes;
  };
  const ajustar = (desejado: number) => {
    const agora = topoDoCursor(view);
    if (agora !== null) folha.scrollTop += agora - desejado;
  };
  if (semMovimento() || ms <= 0 || typeof requestAnimationFrame !== "function") {
    ajustar(alvoFinal());
    return () => undefined;
  }
  const comeco = performance.now();
  let quadro = 0;
  const passo = (agora: number) => {
    // "Reduzir o movimento" ligado no meio do deslizar: termina de uma vez.
    const p = semMovimento() ? 1 : Math.min(1, (agora - comeco) / ms);
    // A curva do tema (sai rápido, chega macio), aproximada por um suavizado de grau 3.
    const e = 1 - Math.pow(1 - p, 3);
    ajustar(topoAntes + (alvoFinal() - topoAntes) * e);
    if (p < 1) quadro = requestAnimationFrame(passo);
  };
  quadro = requestAnimationFrame(passo);
  return () => cancelAnimationFrame(quadro);
}

/** O alto da linha do cursor na tela, para quem vai mudar a tela e precisa guardá-lo antes (`deslizarOCursor`). */
export const topoDoCursorNaTela = topoDoCursor;

export const modoFocoNoTexto = Extension.create({
  name: "modoFocoNoTexto",
  addProseMirrorPlugins() {
    return [
      new Plugin<EstadoDoFoco>({
        key: CHAVE,
        state: {
          init: () => VAZIO,
          apply(tr, valor) {
            const pedido = tr.getMeta(CHAVE) as Partial<EstadoDoFoco> | undefined;
            let novo = pedido ? { ...valor, ...pedido } : valor;
            // Uma seleção feita com o mouse não leva o texto; qualquer outra mudança (digitar, as setas) leva.
            if (tr.getMeta("pointer") === true) novo = { ...novo, peloMouse: true };
            else if (tr.docChanged || tr.selectionSet) novo = { ...novo, peloMouse: false };
            return novo;
          },
        },
        props: {
          decorations(estado) {
            const { ligado } = CHAVE.getState(estado) ?? VAZIO;
            return ligado ? DecorationSet.create(estado.doc, marcasDoFoco(estado)) : DecorationSet.empty;
          },
          attributes: (estado): Record<string, string> => ((CHAVE.getState(estado) ?? VAZIO).ligado ? { class: "modo-foco" } : {}),
          // No modo foco quem leva o cursor à tela é este plugin (o padrão do ProseMirror só o deixaria à vista).
          handleScrollToSelection(view) {
            const { ligado, peloMouse } = CHAVE.getState(view.state) ?? VAZIO;
            // "Linha do cursor no meio da tela" (R20c): a mesma rolagem, sem o resto do modo.
            if (!ligado && !(lerTextoNaTela().linhaNoMeio && view.dom.closest(".na-tela"))) return false;
            if (!peloMouse) centralizarOCursor(view);
            return true;
          },
        },
      }),
    ];
  },
});
