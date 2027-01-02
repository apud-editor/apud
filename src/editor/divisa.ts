// Arrastar a divisa entre as colunas da tabela (etapa 3l-2), como no Word e no
// Google Docs.
//
// A divisa só aparece quando o mouse passa perto da borda de uma coluna
// (revelação progressiva, como no Notion). Enquanto se arrasta, o balãozinho
// mostra os números ("30% | 70%") e a tabela já se desenha com eles; ao soltar,
// as larguras vão para a tabela numa transação só (um Ctrl+Z desfaz). O Esc,
// no meio do arrasto, volta como estava.
//
// A conta é a de tabela.ts (arrastarDivisa): a divisa do meio troca espaço entre
// as duas colunas vizinhas, e a borda da direita muda a última coluna e a tabela.
// Aqui só se mede a tela: a largura do texto em pixels é a largura do lugar da
// grade (o "tableWrapper"), e o arquivo guarda porcentagens dela (3l-1).

import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { TableMap } from "@tiptap/pm/tables";
import type { EditorView } from "@tiptap/pm/view";
import { arrastarDivisa, largurasDaGrade, porLarguras, porcentagemEscrita, repartir } from "./tabela";
import { completarLarguras, larguraDaTabela } from "../documento/tabela";
import { zoomDe } from "../pecas/zoom";

/** Quantos pixels de cada lado da borda ainda pegam a divisa. */
const PERTO = 5;

/**
 * Desenha as larguras (em % da largura do texto) nas colunas de uma grade da
 * tela: cada coluna com a parte dela na tabela, e a tabela com a soma (como no
 * PDF). Sem larguras, as colunas ficam como sempre (iguais, na largura da tela).
 */
export function desenharLarguras(table: HTMLTableElement, colgroup: HTMLTableColElement, larguras: readonly (number | null)[]) {
  const colunas = larguras.length;
  while (colgroup.children.length > colunas) colgroup.lastChild!.remove();
  while (colgroup.children.length < colunas) colgroup.appendChild(document.createElement("col"));
  const soma = larguras.reduce<number>((a, b) => a + (b ?? 0), 0);
  larguras.forEach((l, k) => ((colgroup.children[k] as HTMLElement).style.width = l && soma ? `${(l * 100) / soma}%` : ""));
  table.style.width = soma && soma < 100 && larguras.every((l) => l) ? `${soma}%` : "";
  // Com larguras escolhidas, a palavra não se quebra no meio: a letra do editor é maior que a do
  // PDF, e uma coluna estreita cresce na tela o que a palavra pedir (o PDF segue a porcentagem).
  table.classList.toggle("com-larguras", soma > 0);
}

/** O que a tela mostra de uma grade: onde cada borda de coluna está (em x) e quanto vale a largura do texto. */
export interface GradeNaTela {
  posDaGrade: number;
  no: NoPM;
  lugar: HTMLElement;
  table: HTMLTableElement;
  colgroup: HTMLTableColElement;
  divisa: HTMLElement;
  balao: HTMLElement;
  /** As n + 1 bordas, da esquerda da primeira coluna à direita da última, em x da janela. */
  bordas: number[];
  topo: number;
  base: number;
  /** A largura do texto em pixels (100% do arquivo). */
  larguraDoTexto: number;
}

/** Mede a grade que começa em "posDaGrade" na tela. Null quando ela não está desenhada. */
export function gradeNaTela(view: EditorView, posDaGrade: number): GradeNaTela | null {
  const no = view.state.doc.nodeAt(posDaGrade);
  const lugar = view.nodeDOM(posDaGrade) as HTMLElement | null;
  if (!no || no.type.name !== "table" || !lugar?.classList?.contains("tableWrapper")) return null;
  const table = lugar.querySelector("table");
  const colgroup = table?.querySelector("colgroup");
  const divisa = lugar.querySelector<HTMLElement>(":scope > .divisa-da-coluna");
  const balao = lugar.querySelector<HTMLElement>(":scope > .balao-da-divisa");
  if (!table || !colgroup || !divisa || !balao) return null;
  const mapa = TableMap.get(no);
  const n = mapa.width;
  const bordas: number[] = Array(n + 1).fill(NaN);
  const vistas = new Set<number>();
  for (const celula of mapa.map) {
    if (vistas.has(celula)) continue;
    vistas.add(celula);
    const dom = view.nodeDOM(posDaGrade + 1 + celula) as HTMLElement | null;
    if (!dom?.getBoundingClientRect) continue;
    const r = dom.getBoundingClientRect();
    const c = mapa.colCount(celula);
    const fim = c + (Number(no.nodeAt(celula)?.attrs.colspan) || 1);
    if (Number.isNaN(bordas[c])) bordas[c] = r.left;
    if (Number.isNaN(bordas[fim])) bordas[fim] = r.right;
  }
  // Uma borda que nenhuma célula mostra (todas juntadas por cima dela) fica no meio das vizinhas.
  for (let k = 0; k <= n; k++) {
    if (!Number.isNaN(bordas[k])) continue;
    let a = k - 1;
    while (a >= 0 && Number.isNaN(bordas[a])) a--;
    let b = k + 1;
    while (b <= n && Number.isNaN(bordas[b])) b++;
    if (a < 0 || b > n) return null;
    bordas[k] = bordas[a] + ((bordas[b] - bordas[a]) * (k - a)) / (b - a);
  }
  const rt = table.getBoundingClientRect();
  const estilo = getComputedStyle(lugar);
  // Em px da tela, como as bordas e o mouse: com o zoom do texto (R20b), o que se lê do estilo ainda não cresceu.
  const larguraDoTexto = (lugar.clientWidth - (parseFloat(estilo.paddingLeft) || 0) - (parseFloat(estilo.paddingRight) || 0)) * zoomDe(lugar);
  if (!(larguraDoTexto > 0)) return null;
  return { posDaGrade, no, lugar, table, colgroup, divisa, balao, bordas, topo: rt.top, base: rt.bottom, larguraDoTexto };
}

/**
 * As larguras de agora, em % da largura do texto. Numa tabela automática, as que
 * a tela mostra (o primeiro arrasto, ou o primeiro número escrito, fixa as
 * colunas como estão, na largura do texto).
 */
export function largurasDeAgora(view: EditorView, posDaGrade: number): number[] | null {
  const no = view.state.doc.nodeAt(posDaGrade);
  if (!no) return null;
  const lidas = largurasDaGrade(no);
  if (lidas.some((l) => l)) return completarLarguras(lidas) ?? null;
  const g = gradeNaTela(view, posDaGrade);
  const n = lidas.length;
  if (!g) return repartir(lidas.map(() => 1), 100);
  const medidas = g.bordas.slice(1).map((x, k) => Math.max(0, x - g.bordas[k]));
  const total = Math.min(100, Math.round((larguraDaTabela(medidas) / g.larguraDoTexto) * 100)) || 100;
  return n ? repartir(medidas, Math.max(total, n)) : null;
}

/** A divisa de "borda" (1 a n) no lugar dela, e o balão com os números. */
function mostrar(g: GradeNaTela, borda: number, x: number, larguras: readonly number[] | null) {
  const caixa = g.lugar.getBoundingClientRect();
  // Na grade que rola, o lugar conta do começo dela, e não do que está à vista.
  const esquerda = x - caixa.left + g.lugar.scrollLeft;
  g.lugar.classList.add("com-divisa");
  g.divisa.style.left = `${esquerda}px`;
  g.divisa.style.top = `${g.topo - caixa.top}px`;
  g.divisa.style.height = `${g.base - g.topo}px`;
  if (!larguras) {
    g.balao.textContent = "";
    g.lugar.classList.remove("arrastando");
    return;
  }
  const n = larguras.length;
  g.balao.textContent =
    borda < n
      ? `${porcentagemEscrita(larguras[borda - 1])}% | ${porcentagemEscrita(larguras[borda])}%`
      : `coluna ${porcentagemEscrita(larguras[n - 1])}% · tabela ${porcentagemEscrita(larguraDaTabela(larguras))}%`;
  g.balao.style.left = `${esquerda}px`;
  g.balao.style.top = `${g.topo - caixa.top}px`;
  g.lugar.classList.add("arrastando");
}

function esconder(lugar: HTMLElement | null | undefined) {
  lugar?.classList.remove("com-divisa", "arrastando");
}

/** A grade (posição) da célula sob o mouse, se houver. */
function gradeSobOMouse(view: EditorView, alvo: EventTarget | null): number | null {
  const el = alvo instanceof Element ? alvo.closest(".tableWrapper") : null;
  if (!el || !view.dom.contains(el)) return null;
  const corpo = el.querySelector("table > tbody");
  if (!corpo) return null;
  let pos: number;
  try {
    pos = view.posAtDOM(corpo, 0);
  } catch {
    return null;
  }
  const $p = view.state.doc.resolve(pos);
  for (let d = $p.depth; d >= 0; d--) if ($p.node(d).type.name === "table") return d === 0 ? null : $p.before(d);
  return null;
}

/** A borda (1 a n) perto do mouse, ou null. A borda da esquerda da tabela não se arrasta. */
function bordaPerto(g: GradeNaTela, x: number, y: number): number | null {
  if (y < g.topo - 2 || y > g.base + 2) return null;
  let melhor: number | null = null;
  let distancia = PERTO + 1;
  for (let k = 1; k < g.bordas.length; k++) {
    const d = Math.abs(x - g.bordas[k]);
    if (d <= PERTO && d < distancia) {
      melhor = k;
      distancia = d;
    }
  }
  return melhor;
}

const CHAVE = new PluginKey("divisaDasColunas");

interface Arrasto {
  g: GradeNaTela;
  borda: number;
  inicioX: number;
  iniciais: number[];
  atuais: number[];
  parar: () => void;
}

export const divisaDasColunas = new Plugin({
  key: CHAVE,
  view(view) {
    let sobre: { lugar: HTMLElement; posDaGrade: number; borda: number } | null = null;
    let arrasto: Arrasto | null = null;

    const soltar = (aplicar: boolean) => {
      if (!arrasto) return;
      const a = arrasto;
      arrasto = null;
      a.parar();
      esconder(a.g.lugar);
      const mudou = a.atuais.some((l, k) => l !== a.iniciais[k]) || largurasDaGrade(a.g.no).every((l) => !l);
      const tr = aplicar && mudou ? porLarguras(view.state, a.g.posDaGrade, a.atuais) : null;
      if (tr) {
        view.dispatch(tr);
        // O arrasto é uma edição: o editor fica com o foco, para o Ctrl+Z desfazer na hora.
        view.focus();
      } else desenharLarguras(a.g.table, a.g.colgroup, largurasDaGrade(view.state.doc.nodeAt(a.g.posDaGrade) ?? a.g.no));
    };

    const comecar = (ev: MouseEvent): boolean => {
      if (!sobre || !view.editable) return false;
      const g = gradeNaTela(view, sobre.posDaGrade);
      const iniciais = g && largurasDeAgora(view, sobre.posDaGrade);
      if (!g || !iniciais || iniciais.length !== g.bordas.length - 1) return false;
      const borda = sobre.borda;
      const mover = (e: MouseEvent) => {
        if (!arrasto) return;
        const delta = ((e.clientX - arrasto.inicioX) / g.larguraDoTexto) * 100;
        arrasto.atuais = arrastarDivisa(arrasto.iniciais, borda, delta);
        desenharLarguras(g.table, g.colgroup, arrasto.atuais);
        // Depois de redesenhar, a borda está no lugar novo.
        const agora = gradeNaTela(view, g.posDaGrade);
        if (agora) mostrar(agora, borda, agora.bordas[borda], arrasto.atuais);
      };
      const subir = () => soltar(true);
      const tecla = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          soltar(false);
        }
      };
      window.addEventListener("mousemove", mover);
      window.addEventListener("mouseup", subir);
      window.addEventListener("keydown", tecla, true);
      document.body.classList.add("arrastando-divisa");
      arrasto = {
        g,
        borda,
        inicioX: ev.clientX,
        iniciais,
        atuais: iniciais,
        parar: () => {
          window.removeEventListener("mousemove", mover);
          window.removeEventListener("mouseup", subir);
          window.removeEventListener("keydown", tecla, true);
          document.body.classList.remove("arrastando-divisa");
        },
      };
      mostrar(g, borda, g.bordas[borda], iniciais);
      return true;
    };

    const aoMover = (ev: MouseEvent) => {
      if (arrasto) return;
      const posDaGrade = view.editable ? gradeSobOMouse(view, ev.target) : null;
      const g = posDaGrade === null ? null : gradeNaTela(view, posDaGrade);
      const borda = g ? bordaPerto(g, ev.clientX, ev.clientY) : null;
      if (!g || borda === null) {
        if (sobre) esconder(sobre.lugar);
        sobre = null;
        return;
      }
      if (sobre && sobre.lugar !== g.lugar) esconder(sobre.lugar);
      sobre = { lugar: g.lugar, posDaGrade: g.posDaGrade, borda };
      mostrar(g, borda, g.bordas[borda], null);
    };
    const aoSair = () => {
      if (arrasto || !sobre) return;
      esconder(sobre.lugar);
      sobre = null;
    };
    const aoApertar = (ev: MouseEvent) => {
      if (ev.button !== 0 || !(ev.target instanceof Element) || !ev.target.classList.contains("divisa-da-coluna")) return;
      if (comecar(ev)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };

    view.dom.addEventListener("mousemove", aoMover);
    view.dom.addEventListener("mouseleave", aoSair);
    // Na captura: antes da seleção de células do ProseMirror, que também ouve o botão do mouse.
    view.dom.addEventListener("mousedown", aoApertar, true);
    return {
      update() {
        if (!arrasto && sobre && !view.dom.contains(sobre.lugar)) sobre = null;
      },
      destroy() {
        soltar(false);
        view.dom.removeEventListener("mousemove", aoMover);
        view.dom.removeEventListener("mouseleave", aoSair);
        view.dom.removeEventListener("mousedown", aoApertar, true);
      },
    };
  },
});
