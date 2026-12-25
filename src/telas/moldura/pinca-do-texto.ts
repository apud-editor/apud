// A pinça e o Ctrl com a roda do mouse (R20b): o texto acompanha os dedos sem engasgar.
//
// Refazer a página inteira a cada quadro custa uns 50 ms num trabalho de 50 páginas. Por isso, no meio do gesto só o desenho dela
// cresce (`transform`, que a placa de vídeo faz sozinha), como as colunas que andam (useColunasQueAndam.ts). Quando os dedos
// param, ou saem, a página vai de uma vez ao tamanho final (`assentar`), e o ponto olhado continua na mesma altura da tela.
//
// Para os lados, o texto cresce a partir do meio da coluna, que é o lugar dele: a palavra debaixo dos dedos pode andar para o
// lado, mas não muda de linha nem de altura.

import { ZOOM_NORMAL, dentroDosLimites, mostrarZoom, tamanhoDaPinca } from "../zoom-do-texto";
import { avisarQueOTextoMudouDeTamanho, zoomDe } from "../../pecas/zoom";
import { pontoNaTela, type PontoParado } from "./ponto-parado";

/** Parado por este tempo, o texto vai ao tamanho final. */
export const PARADA_DOS_DEDOS_MS = 140;
/** A marca que a folha leva no meio do gesto: a alça, o ⚙ e o que mais fica solto na margem somem (moldura.css). */
export const MARCA_DA_PINCA = "data-na-pinca";

/** Onde a coluna do texto fica num zoom, em px da tela, a partir da borda esquerda da folha. */
export interface ColunaNaFolha {
  /** Onde a letra começa e a largura da linha. */
  esquerda: number;
  largura: number;
  /** A largura toda, com as margens. */
  area: number;
}

interface Peca {
  el: HTMLElement;
  /** O canto dela no conteúdo da folha (sem o desenho aumentado), e o zoom em que ela já está. */
  esquerda: number;
  topo: number;
  zoom: number;
}

interface Gesto {
  /** O tamanho que os dedos pedem, com a parte quebrada, e o que o texto tem na página. */
  pedido: number;
  daPagina: number;
  ponto: PontoParado | null;
  /** A altura dos dedos na tela agora, e a do conteúdo da folha que estava debaixo deles no começo. */
  dedos: number;
  noConteudo: number;
  pecas: Peca[];
  topoDaFolha: number;
  alturaDaFolha: number;
  /** Onde o texto começa e acaba no conteúdo da folha. */
  comeco: number;
  fim: number;
  coluna: ColunaNaFolha;
}

interface Opcoes {
  folha: () => HTMLElement | null;
  /** O tamanho que o texto tem na página, em porcentagem. */
  zoom: () => number;
  coluna: (zoom: number) => ColunaNaFolha;
  /** Antes de medir: nada pode estar no meio de outro movimento. */
  aoComecar: () => void;
  /** A página vai a este tamanho, com o ponto nesta altura da tela. Quem atende chama `limpar` antes de medir. */
  assentar: (zoom: number, preso: { ponto: PontoParado; altura: number } | null) => void;
}

/** O tamanho do desenho no meio do gesto: o pedido, preso em 100% quando está perto. */
export const doDesenho = (pedido: number): number => (tamanhoDaPinca(pedido) === ZOOM_NORMAL ? ZOOM_NORMAL : pedido);

export class PincaDoTexto {
  private gesto: Gesto | null = null;
  private quadro = 0;
  private relogio: ReturnType<typeof setTimeout> | undefined;
  /** Os dedos continuam na tela quando param. */
  private segue = false;

  constructor(private o: Opcoes) {}

  get emCurso() {
    return this.gesto !== null;
  }

  /** Os dedos (ou o mouse) chegaram a este ponto da tela. `pedido`: o do gesto de há pouco, quando este o continua. */
  comecar(x: number, y: number, pedido = this.o.zoom()) {
    if (this.gesto) this.assentar();
    this.o.aoComecar();
    this.medir(pontoDe(this.o.folha(), x, y), y, pedido);
  }

  /** O tamanho pedido até agora, com a parte quebrada: quem soma os passos da roda parte dele. */
  get pedido(): number {
    return this.gesto?.pedido ?? this.o.zoom();
  }

  /** Os dedos pedem este tamanho, e o meio deles está nesta altura da tela. Parados, a página se refaz; `segue`: eles ainda estão
   *  na tela, e o gesto continua dali (a roda não avisa quando acaba: parada, acabou). */
  mudar(pedido: number, y: number, segue: boolean) {
    const g = this.gesto;
    if (!g) return;
    g.pedido = Math.max(dentroDosLimites(0), Math.min(dentroDosLimites(Infinity), pedido));
    g.dedos = y;
    if (!this.quadro) this.quadro = requestAnimationFrame(this.pintar);
    this.segue = segue;
    this.esperarAParada();
  }

  private esperarAParada() {
    clearTimeout(this.relogio);
    this.relogio = setTimeout(() => this.assentar(this.segue), PARADA_DOS_DEDOS_MS);
  }

  /** Os dedos saíram. */
  terminar() {
    this.assentar();
  }

  /** Tira o desenho aumentado: a página volta a valer pelo que ela mede. */
  limpar() {
    cancelAnimationFrame(this.quadro);
    this.quadro = 0;
    clearTimeout(this.relogio);
    for (const { el } of this.gesto?.pecas ?? []) for (const nome of ["transform", "transform-origin", "will-change"]) el.style.removeProperty(nome);
    this.gesto = null;
  }

  /** Sai no meio, sem mudar nada (a tela fechou). */
  desistir() {
    this.limpar();
    this.o.folha()?.removeAttribute(MARCA_DA_PINCA);
    mostrarZoom(null);
  }

  private medir(ponto: PontoParado | null, y: number, pedido: number) {
    const folha = this.o.folha();
    if (!folha) return;
    const caixa = folha.getBoundingClientRect();
    const rolado = folha.scrollTop;
    const pecas = Array.from(folha.children)
      .filter((c): c is HTMLElement => c instanceof HTMLElement && (c.matches(".ab") || !!c.querySelector(".ab, .texto")))
      .map((el) => {
        const r = el.getBoundingClientRect();
        return { el, esquerda: r.left - caixa.left, topo: r.top - caixa.top + rolado, fim: r.bottom - caixa.top + rolado, zoom: zoomDe(el) };
      });
    if (!pecas.length) return;
    for (const { el } of pecas) {
      el.style.setProperty("transform-origin", "0 0");
      el.style.setProperty("will-change", "transform");
    }
    folha.setAttribute(MARCA_DA_PINCA, "");
    this.gesto = {
      pedido,
      daPagina: this.o.zoom(),
      ponto,
      dedos: y,
      noConteudo: y - caixa.top + rolado,
      pecas,
      topoDaFolha: caixa.top,
      alturaDaFolha: folha.clientHeight,
      comeco: Math.min(...pecas.map((p) => p.topo)),
      fim: Math.max(...pecas.map((p) => p.fim)),
      coluna: this.o.coluna(this.o.zoom()),
    };
  }

  private pintar = () => {
    this.quadro = 0;
    const g = this.gesto;
    const folha = this.o.folha();
    if (!g || !folha) return;
    const zoom = doDesenho(g.pedido);
    const escala = zoom / g.daPagina;
    const alvo = this.o.coluna(zoom);
    // A rolagem que a página terá neste tamanho, com o ponto debaixo dos dedos: no começo e no fim do trabalho, ela para na borda.
    const final = g.comeco + escala * (g.fim - g.comeco);
    const pedida = g.comeco + escala * (g.noConteudo - g.comeco) - (g.dedos - g.topoDaFolha);
    const rolagem = Math.max(0, Math.min(final - g.alturaDaFolha, pedida));
    const meio = alvo.esquerda + alvo.largura / 2;
    const meioDeAntes = g.coluna.esquerda + g.coluna.largura / 2;
    for (const p of g.pecas) {
      const x = meio - escala * (meioDeAntes - p.esquerda) - p.esquerda;
      const y = (escala - 1) * (p.topo - g.comeco) + folha.scrollTop - rolagem;
      p.el.style.setProperty("transform", `translate(${x / p.zoom}px, ${y / p.zoom}px) scale(${escala})`);
    }
    mostrarZoom(zoom);
    avisarQueOTextoMudouDeTamanho();
    // A coluna já não cabe: o desenho passaria da folha. A página se refaz ali mesmo, com as linhas quebrando em outro lugar.
    // A espera pela parada recomeça: sem ela, a roda, que não avisa quando acaba, deixaria o gesto aberto.
    if (escala * g.coluna.largura > alvo.area) {
      this.assentar(true);
      this.esperarAParada();
    }
  };

  /** A página vai ao tamanho de agora. `segue`: os dedos continuam ali, e o gesto recomeça dele. */
  private assentar(segue = false): void {
    const g = this.gesto;
    if (!g) return;
    if (this.quadro) {
      cancelAnimationFrame(this.quadro);
      this.pintar();
      // O próprio desenho pode ter assentado a página.
      if (this.gesto !== g) return segue ? undefined : this.assentar();
    }
    const altura = g.ponto?.altura() ?? null;
    this.o.assentar(tamanhoDaPinca(g.pedido), g.ponto && altura !== null ? { ponto: g.ponto, altura } : null);
    if (segue) this.medir(g.ponto, g.ponto?.altura() ?? g.dedos, g.pedido);
    else this.o.folha()?.removeAttribute(MARCA_DA_PINCA);
  }
}

const pontoDe = (folha: HTMLElement | null, x: number, y: number) => (folha ? pontoNaTela(folha, x, y) : null);
