// As barras da margem (R6k-4; em mel desde a etapa 10): com o menu do tamanho, da entrelinha ou do alinhamento aberto, cada bloco que vai
// mudar ganha uma barra de 3 px na margem esquerda do texto, forte nos blocos selecionados e suave nos outros (como a
// amostra da página do bloco, `.pb-barra`). Mudar o alcance ou o interruptor redesenha na hora, sem animação. Depois de
// escolher, as barras dos blocos que mudaram ficam cerca de 1,5 s e somem devagar; o Ctrl+Z e o Ctrl+Y mostram de novo
// onde a mudança desfeita (ou refeita) estava. Com "Reduzir o movimento", somem sem transição.
//
// As barras não entram no documento, no histórico nem na seleção, e não deslocam o texto: são desenhadas numa camada
// solta dentro da folha (a que rola), medida pelos blocos do editor. Não se confundem com o fio cinza da citação longa:
// ficam mais longe, na margem, em `mel`.

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { marcasDoAndar } from "./historico-unico";

export interface BarrasDoAlcance {
  /** As posições dos blocos do topo com a barra forte (os selecionados). */
  fortes: number[];
  /** As posições dos outros blocos que mudam (a barra suave). */
  suaves: number[];
  /** Depois de escolher (ou de um Ctrl+Z): as barras somem sozinhas. */
  sumindo: boolean;
}

const NENHUMA: BarrasDoAlcance = { fortes: [], suaves: [], sumindo: false };

export const CHAVE_DAS_BARRAS = new PluginKey<BarrasDoAlcance>("apudBarrasDoAlcance");

/** Quanto tempo as barras ficam depois de escolher (o sumiço leva mais 0,4 s, no CSS). */
export const TEMPO_DAS_BARRAS = 1500;
const TEMPO_DO_SUMICO = 400;

/** As posições que cada mudança do menu mexeu, pela marca do passo no histórico: o Ctrl+Z e o Ctrl+Y as mostram de novo. */
const mexidas = new Map<number, number[]>();

/** Guarda os blocos que a mudança da marca mexeu (o Ctrl+Z e o Ctrl+Y os mostram de novo). */
export function guardarAsBarras(marca: number, posicoes: readonly number[]) {
  mexidas.set(marca, [...posicoes]);
  // Só as últimas mudanças importam (o histórico guarda 100 passos).
  while (mexidas.size > 200) mexidas.delete(mexidas.keys().next().value as number);
}

const comMeta = (view: EditorView, meta: BarrasDoAlcance) => {
  const tr = view.state.tr.setMeta(CHAVE_DAS_BARRAS, meta).setMeta("addToHistory", false);
  view.dispatch(tr);
};

/** O menu abriu (ou o alcance mudou): as barras de quem vai mudar, sem animação. */
export const mostrarAsBarras = (view: EditorView, fortes: readonly number[], suaves: readonly number[]) => comMeta(view, { fortes: [...fortes], suaves: [...suaves], sumindo: false });
/** Depois de escolher: as barras dos blocos que mudaram ficam um pouco e somem. */
export const piscarAsBarras = (view: EditorView, posicoes: readonly number[]) => comMeta(view, { fortes: [...posicoes], suaves: [], sumindo: true });
/** O menu fechou sem escolher. */
export const tirarAsBarras = (view: EditorView) => comMeta(view, NENHUMA);

export const barrasAgora = (state: EditorState): BarrasDoAlcance => CHAVE_DAS_BARRAS.getState(state) ?? NENHUMA;

function mapear(b: BarrasDoAlcance, tr: Transaction): BarrasDoAlcance {
  if (!tr.docChanged || (!b.fortes.length && !b.suaves.length)) return b;
  const m = (ps: number[]) => ps.map((p) => tr.mapping.mapResult(p, 1)).filter((r) => !r.deleted).map((r) => r.pos);
  return { ...b, fortes: m(b.fortes), suaves: m(b.suaves) };
}

/** A camada das barras, dentro da folha que rola (ou, nos testes, ao lado do editor). */
function camadaDe(view: EditorView): HTMLElement | null {
  const lugar = (view.dom.closest(".folha") as HTMLElement | null) ?? view.dom.parentElement;
  if (!lugar) return null;
  const camada = document.createElement("div");
  camada.className = "barras-do-alcance";
  camada.setAttribute("aria-hidden", "true");
  lugar.appendChild(camada);
  return camada;
}

/** A marca que a folha leva enquanto há barras na margem. */
export const MARCA_DAS_BARRAS = "data-com-barras-do-alcance";

/** A barra (3 px) e a distância dela ao texto (12 px, `--esp-12` no CSS): o quanto ela fica à esquerda do bloco. */
const LARGURA_E_DISTANCIA = 15;
/** A folga mínima entre a barra e o começo do que se vê. */
const DA_BORDA = 2;

/** Desenha as barras: uma por bloco, medida pelo nó do editor (a altura do bloco, a 12 px da borda dele). */
function desenhar(view: EditorView, camada: HTMLElement, b: BarrasDoAlcance) {
  camada.replaceChildren();
  camada.toggleAttribute("data-sumindo", b.sumindo);
  const lugar = camada.parentElement;
  // Enquanto há barras (o menu aberto ou o piscar de depois da escolha), o ⚙ e a alça do bloco ficam escondidos: a barra
  // da margem passaria por cima deles (R6m-1; ver `.alca` e `.engrenagem` em texto-do-editor.css).
  lugar?.toggleAttribute(MARCA_DAS_BARRAS, b.fortes.length > 0 || b.suaves.length > 0);
  if (!lugar || (!b.fortes.length && !b.suaves.length)) return;
  const base = lugar.getBoundingClientRect();
  // Em tela estreita, a margem é curta e a gaveta da esquerda (a Estrutura) pode ficar por cima da folha: a barra nunca
  // fica escondida, encosta no começo do que se vê (a 15 px do texto quando há lugar; a 3 px, no mínimo).
  const gaveta = document.querySelector('.md-gaveta[data-lado="esquerda"][data-aberta]')?.getBoundingClientRect();
  const visivel = Math.max(base.left, gaveta && gaveta.right > base.left ? gaveta.right : base.left) + DA_BORDA;
  const fortes = new Set(b.fortes);
  for (const pos of [...b.fortes, ...b.suaves.filter((p) => !fortes.has(p))]) {
    const el = view.nodeDOM(pos) as HTMLElement | null;
    if (!el?.getBoundingClientRect) continue;
    const r = el.getBoundingClientRect();
    const barra = document.createElement("span");
    barra.className = "barras-do-alcance__barra";
    if (!fortes.has(pos)) barra.setAttribute("data-suave", "");
    barra.style.top = `${r.top - base.top + lugar.scrollTop}px`;
    barra.style.left = `${Math.max(r.left, visivel + LARGURA_E_DISTANCIA) - base.left + lugar.scrollLeft}px`;
    barra.style.height = `${r.height}px`;
    camada.appendChild(barra);
  }
}

/** A extensão das barras (no editor do trabalho e no Editor de modelo). */
export const BarrasDoAlcanceNoEditor = Extension.create({
  name: "barrasDoAlcance",
  addProseMirrorPlugins() {
    return [
      new Plugin<BarrasDoAlcance>({
        key: CHAVE_DAS_BARRAS,
        state: {
          init: () => NENHUMA,
          apply(tr, antes) {
            const meta = tr.getMeta(CHAVE_DAS_BARRAS) as BarrasDoAlcance | undefined;
            if (meta) return meta;
            // O Ctrl+Z ou o Ctrl+Y passou por uma mudança do menu: as barras dela voltam, e somem.
            const marcas = marcasDoAndar(tr);
            const posicoes = marcas.flatMap((m) => mexidas.get(m) ?? []);
            if (posicoes.length) return { fortes: posicoes, suaves: [], sumindo: true };
            return mapear(antes, tr);
          },
        },
        view(view) {
          const camada = camadaDe(view);
          let agora = barrasAgora(view.state);
          let relogio: ReturnType<typeof setTimeout> | undefined;
          const redesenhar = () => camada && desenhar(view, camada, barrasAgora(view.state));
          const aoMudarATela = () => {
            if (barrasAgora(view.state).fortes.length || barrasAgora(view.state).suaves.length) redesenhar();
          };
          window.addEventListener("resize", aoMudarATela);
          const programar = (b: BarrasDoAlcance) => {
            clearTimeout(relogio);
            if (!b.sumindo || (!b.fortes.length && !b.suaves.length)) return;
            // Com "Reduzir o movimento", o CSS não anima: elas somem de uma vez, no fim do tempo.
            const reduzido = document.documentElement.getAttribute("data-movimento") === "reduzido";
            relogio = setTimeout(() => {
              if (!view.isDestroyed && barrasAgora(view.state) === b) tirarAsBarras(view);
            }, TEMPO_DAS_BARRAS + (reduzido ? 0 : TEMPO_DO_SUMICO));
          };
          return {
            update(v) {
              const novas = barrasAgora(v.state);
              if (novas === agora) return;
              agora = novas;
              redesenhar();
              programar(novas);
            },
            destroy() {
              clearTimeout(relogio);
              window.removeEventListener("resize", aoMudarATela);
              camada?.parentElement?.removeAttribute(MARCA_DAS_BARRAS);
              camada?.remove();
            },
          };
        },
      }),
    ];
  },
});
