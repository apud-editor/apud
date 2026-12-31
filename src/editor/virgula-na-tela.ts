// A coluna "Pela vírgula" no texto (R27e-2): as vírgulas ficam uma embaixo da outra também enquanto se escreve.
//
// O texto da célula não muda: só ganha recuo dos dois lados. Cada célula é o centro da coluna, como no PDF, e o recuo dá a ela a
// mesma largura das outras: à esquerda, o que falta para a maior parte antes da vírgula; à direita, o que falta para a maior depois.
//
// A medida é refeita quando o texto da tabela, a largura dela ou as letras mudam, sempre antes de a tela se desenhar. Ela só mexe
// no texto se o recuo mudou de verdade, e o recuo não entra na medida: por isso ela não pode chamar a si mesma sem parar.

import { Extension } from "@tiptap/core";
import type { Node as NoPM } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { TableMap } from "@tiptap/pm/tables";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import type { Trecho } from "../documento/modelo";
import { numeroDaCelula, sinalDecimalDoIdioma, type NumeroDaCelula, type SinalDecimal } from "../documento/numero-na-celula";
import { NO_DA_FORMULA } from "../documento/tiptap";
import { escreverFormula, umaLinha } from "../equacoes/latex";
import type { No } from "../equacoes/ler";
import { aoCarregarAPeca, desenhoDoCodigo } from "../equacoes/peca";
import { aoMudarOIdiomaDoTexto, idiomaDoTexto } from "./idioma-do-texto";
import { linhasDeCabecalho } from "./tabela";

export const PELA_VIRGULA = "pela vírgula";

/** Um número da coluna, com o lugar dele no documento. */
export interface NumeroNaTela {
  /** Onde a célula começa. */
  celula: number;
  /** Onde o texto dela começa e acaba. */
  de: number;
  ate: number;
  /** Onde ele se parte: um lugar do texto ou, dentro de uma fórmula, a fórmula e a metade de antes. */
  corte: { pos: number; antes?: No[] };
}

/** O número de uma célula do editor: cada pedaço do parágrafo é um trecho, na ordem dele. */
function daCelula(celula: NoPM, pos: number, idioma: SinalDecimal): NumeroNaTela | null {
  const paragrafo = celula.firstChild;
  if (!paragrafo?.isTextblock || celula.childCount > 1) return null;
  const de = pos + 2;
  const lugares: number[] = [];
  const trechos: Trecho[] = [];
  paragrafo.forEach((n, onde) => {
    lugares.push(de + onde);
    const altoOuBaixo = n.marks.some((m) => m.type.name === "superscript" || m.type.name === "subscript");
    if (n.isText) trechos.push({ texto: n.text ?? "", ...(altoOuBaixo ? { marcas: ["sobrescrito" as const] } : {}) });
    else if (n.type.name === NO_DA_FORMULA) trechos.push({ formula: String(n.attrs.formula ?? ""), ...(typeof n.attrs.vale === "string" ? { vale: n.attrs.vale } : {}) });
    else trechos.push({ nota: { trechos: [] } });
  });
  const numero: NumeroDaCelula | null = numeroDaCelula(trechos, idioma);
  if (!numero) return null;
  const { corte } = numero;
  return { celula: pos, de, ate: de + paragrafo.content.size, corte: "metades" in corte ? { pos: lugares[corte.trecho], antes: corte.metades[0] } : { pos: lugares[corte.trecho] + corte.letra } };
}

/** Os números de cada coluna "Pela vírgula" de uma grade. O cabeçalho e a célula juntada para o lado ficam no centro. */
export function numerosDaGrade(grade: NoPM, posDaGrade: number, idioma: SinalDecimal): NumeroNaTela[][] {
  let tem = false;
  grade.descendants((n) => {
    if (n.attrs.alinhamento === PELA_VIRGULA) tem = true;
    return !tem && !n.isTextblock;
  });
  if (!tem) return [];
  const mapa = TableMap.get(grade);
  const cabecalho = linhasDeCabecalho(grade);
  const colunas = new Map<number, NumeroNaTela[]>();
  const vistas = new Set<number>();
  mapa.map.forEach((onde, k) => {
    if (vistas.has(onde)) return;
    vistas.add(onde);
    const celula = grade.nodeAt(onde);
    if (!celula || celula.attrs.alinhamento !== PELA_VIRGULA || Math.floor(k / mapa.width) < cabecalho || (celula.attrs.colspan ?? 1) > 1) return;
    const numero = daCelula(celula, posDaGrade + 1 + onde, idioma);
    if (numero) colunas.set(k % mapa.width, [...(colunas.get(k % mapa.width) ?? []), numero]);
  });
  return [...colunas.values()];
}

/** O recuo dos dois lados de uma célula, em px do estilo. */
export interface Recuo {
  antes: number;
  depois: number;
}
/** As medidas de um número: o que há antes e depois da vírgula, e a largura que a célula tem para o texto. */
export interface MedidaDoNumero extends Recuo {
  cabe: number;
}

/**
 * O recuo de cada número de uma coluna, ou nenhum quando o conjunto não cabe: aí as células ficam no centro, como as outras. Uma
 * medida que não se tem (o texto já quebrou a linha) quer dizer que não cabe.
 */
export function recuosDaColuna(medidas: readonly (MedidaDoNumero | null)[]): Recuo[] | null {
  if (!medidas.length || medidas.some((m) => !m)) return null;
  const todas = medidas as readonly MedidaDoNumero[];
  const antes = Math.max(...todas.map((m) => m.antes));
  const depois = Math.max(...todas.map((m) => m.depois));
  if (todas.some((m) => antes + depois > m.cabe + 0.5)) return null;
  const redondo = (n: number) => Math.round(n * 10) / 10;
  return todas.map((m) => ({ antes: redondo(antes - m.antes), depois: redondo(depois - m.depois) }));
}

const chave = new PluginKey<DecorationSet>("virgulaNaTela");

/** Mede um pedaço de fórmula, fora da vista, com a letra da célula. */
class Regua {
  private readonly peca = document.createElement("span");
  private readonly guardadas = new Map<string, number>();
  constructor(private readonly view: EditorView) {
    this.peca.setAttribute("aria-hidden", "true");
    this.peca.className = "eq-desenho regua-da-virgula";
  }
  largura(nos: No[], celula: HTMLElement): number | null {
    if (!nos.length) return 0;
    const codigo = escreverFormula(umaLinha(nos));
    const { fontSize } = getComputedStyle(celula);
    const guardada = this.guardadas.get(`${fontSize} ${codigo}`);
    if (guardada !== undefined) return guardada;
    const html = desenhoDoCodigo(codigo, "frase");
    const pai = this.view.dom.parentElement;
    if (html === null || !pai) return null;
    if (this.peca.parentElement !== pai) pai.append(this.peca);
    this.peca.style.fontSize = fontSize;
    this.peca.innerHTML = html;
    // O zoom é do texto (`.texto`), e a régua fica ao lado dele: a largura já é a do estilo.
    const largura = this.peca.getBoundingClientRect().width;
    if (this.guardadas.size > 500) this.guardadas.clear();
    this.guardadas.set(`${fontSize} ${codigo}`, largura);
    return largura;
  }
  esquecer() {
    this.guardadas.clear();
  }
  sair() {
    this.peca.remove();
  }
}

/** O retângulo do que está entre dois lugares do texto, ou null quando ele quebra a linha. */
function retangulo(view: EditorView, de: number, ate: number): { left: number; right: number } | null {
  const faixa = document.createRange();
  const a = view.domAtPos(de, 1);
  const b = view.domAtPos(ate, -1);
  faixa.setStart(a.node, a.offset);
  faixa.setEnd(b.node, b.offset);
  const partes = [...faixa.getClientRects()].filter((r) => r.width > 0);
  if (!partes.length) return null;
  const altura = Math.max(...partes.map((r) => r.height));
  // Duas linhas: um pedaço começa abaixo de onde outro acaba.
  if (Math.max(...partes.map((r) => r.top)) >= Math.min(...partes.map((r) => r.bottom)) && altura > 0) return null;
  return { left: Math.min(...partes.map((r) => r.left)), right: Math.max(...partes.map((r) => r.right)) };
}

function medir(view: EditorView, n: NumeroNaTela, regua: Regua): MedidaDoNumero | null {
  const dom = view.nodeDOM(n.celula);
  if (!(dom instanceof HTMLElement)) return null;
  const caixa = dom.getBoundingClientRect();
  if (!caixa.width) return null;
  // Com zoom, a tela mede maior do que o estilo pede.
  const zoom = Math.abs(caixa.width / dom.offsetWidth - 1) < 0.01 ? 1 : caixa.width / dom.offsetWidth;
  const tudo = retangulo(view, n.de, n.ate);
  if (!tudo) return null;
  let corte: number;
  if (n.corte.antes) {
    const formula = view.nodeDOM(n.corte.pos);
    const antes = regua.largura(n.corte.antes, dom);
    if (!(formula instanceof HTMLElement) || antes === null) return null;
    corte = formula.getBoundingClientRect().left + antes * zoom;
  } else if (n.corte.pos <= n.de) corte = tudo.left;
  else if (n.corte.pos >= n.ate) corte = tudo.right;
  else corte = retangulo(view, n.de, n.corte.pos)?.right ?? tudo.right;
  const { paddingLeft, paddingRight, borderLeftWidth, borderRightWidth } = getComputedStyle(dom);
  const beirada = [paddingLeft, paddingRight, borderLeftWidth, borderRightWidth].reduce((s, x) => s + (parseFloat(x) || 0), 0);
  return { antes: Math.max(0, corte - tudo.left) / zoom, depois: Math.max(0, tudo.right - corte) / zoom, cabe: caixa.width / zoom - beirada };
}

/** Os recuos do texto inteiro, como decorações das células. */
function decorar(view: EditorView, regua: Regua): Decoration[] {
  const saida: Decoration[] = [];
  const idioma = sinalDecimalDoIdioma(idiomaDoTexto());
  view.state.doc.descendants((no, pos) => {
    if (no.type.name !== "table") return !no.isTextblock;
    for (const numeros of numerosDaGrade(no, pos, idioma)) {
      const recuos = recuosDaColuna(numeros.map((n) => medir(view, n, regua)));
      recuos?.forEach((r, k) => {
        const celula = view.state.doc.nodeAt(numeros[k].celula);
        if (celula) saida.push(Decoration.node(numeros[k].celula, numeros[k].celula + celula.nodeSize, { class: "na-virgula", style: `--antes-da-virgula: ${r.antes}px; --depois-da-virgula: ${r.depois}px` }, { recuo: `${r.antes} ${r.depois}` }));
      });
    }
    return false;
  });
  // Na ordem do texto, como o editor as devolve: a conta anda coluna por coluna.
  return saida.sort((a, b) => a.from - b.from);
}

const iguais = (velhas: readonly Decoration[], novas: readonly Decoration[]) =>
  velhas.length === novas.length && velhas.every((d, i) => d.from === novas[i].from && d.to === novas[i].to && (d.spec as { recuo: string }).recuo === (novas[i].spec as { recuo: string }).recuo);

export const VirgulaNaTela = Extension.create({
  name: "virgulaNaTela",
  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: chave,
        state: {
          init: () => DecorationSet.empty,
          apply: (tr, marcas) => (tr.getMeta(chave) as DecorationSet | undefined) ?? (tr.docChanged ? marcas.map(tr.mapping, tr.doc) : marcas),
        },
        props: { decorations: (state) => chave.getState(state) },
        view(view) {
          if (typeof ResizeObserver === "undefined") return {};
          const regua = new Regua(view);
          let quadro = 0;
          let tabelas: Element[] = [];
          const agendar = () => {
            if (!quadro) quadro = requestAnimationFrame(agora);
          };
          const observador = new ResizeObserver(() => agendar());
          const agora = () => {
            quadro = 0;
            if (view.isDestroyed) return;
            // Só as tabelas que têm uma célula assim se observam: a largura delas muda sem o texto mudar.
            const deHoje = [...view.dom.querySelectorAll(`table:has([data-alinhamento="${PELA_VIRGULA}"])`)];
            if (deHoje.length !== tabelas.length || deHoje.some((t, i) => t !== tabelas[i])) {
              observador.disconnect();
              deHoje.forEach((t) => observador.observe(t));
              tabelas = deHoje;
            }
            const velhas = chave.getState(view.state)?.find() ?? [];
            if (!deHoje.length && !velhas.length) return;
            const novas = decorar(view, regua);
            if (!iguais(velhas, novas)) view.dispatch(view.state.tr.setMeta(chave, DecorationSet.create(view.state.doc, novas)).setMeta("addToHistory", false));
          };
          const recomecar = () => {
            regua.esquecer();
            agendar();
          };
          const paradas = [aoCarregarAPeca(recomecar), aoMudarOIdiomaDoTexto(agendar)];
          document.fonts?.addEventListener?.("loadingdone", recomecar);
          agendar();
          return {
            // Uma mudança só do recuo não muda o texto, e não chama a medida de novo.
            update: (_, antes) => {
              if (antes.doc !== view.state.doc) agendar();
            },
            destroy: () => {
              cancelAnimationFrame(quadro);
              observador.disconnect();
              paradas.forEach((parar) => parar());
              document.fonts?.removeEventListener?.("loadingdone", recomecar);
              regua.sair();
            },
          };
        },
      }),
    ];
  },
});
