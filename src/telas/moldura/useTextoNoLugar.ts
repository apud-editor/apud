// Põe o texto no lugar (R6a): a coluna do texto e as margens vêm da conta (lugar-do-texto.ts) e o deslocamento é medido
// na tela, para o texto ficar no centro da janela quando nada está aberto à direita e ir para a esquerda quando uma coluna
// abre (a "opção C"). Aqui o texto vai de uma vez para o lugar final, e ele é medido uma vez só por mudança; quem o faz
// deslizar junto com as gavetas, sem refazer a página a cada quadro, é o useColunasQueAndam.ts (R18b).
//
// A linha do cursor fica na mesma altura da tela quando o texto muda de largura (pendência 7; M-16 e M-42).

import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Editor as EditorTipTap } from "@tiptap/react";
import { avisarQueOTextoMudouDeTamanho } from "../../pecas/zoom";
import { cercarAMudancaDoTexto, larguraDoTexto, lerTextoNaTela } from "../../tema/texto-na-tela";
import { definirZoom, lerZoom, mostrandoAPinca, ouvirZoom, ZOOM_NORMAL } from "../zoom-do-texto";
import { COLUNA_DO_TEXTO, TEXTO_MINIMO, lugarDoTexto, rolagemParaManterOCursor, type Lugar, type Situacao } from "./lugar-do-texto";
import { PincaDoTexto } from "./pinca-do-texto";
import { pontoDoTeclado, type PontoParado } from "./ponto-parado";
import type { ColunasQueAndam } from "./useColunasQueAndam";

/** O espaço que a etiqueta do tipo do bloco pede à esquerda do texto (texto-do-editor.css): 80 px de largura e 62 px até a caixa do
 *  bloco, que passa 8 px do texto. A etiqueta não cresce com o zoom; a folga do bloco, sim. */
export const espacoDaEtiqueta = (zoom: number): number => 80 + 62 - 8 + (8 * zoom) / 100;

/** Quanto a área do texto anda para a direita, dentro da folha: o bastante para o centro dela cair no centro da janela,
 *  sem passar da borda direita da folha nem da esquerda. Com a Prévia ao lado (R18c), o centro é o do espaço entre a
 *  Estrutura (ou a borda) e a Prévia: a folha inteira, com a barra de rolagem (`folhaInteira`). */
export function deslocamentoDoTexto(janela: number, esquerdaDaFolha: number, larguraDaFolha: number, area: number, folhaInteira?: number): number {
  const centro = folhaInteira !== undefined ? Math.round((folhaInteira - area) / 2) : (janela - area) / 2 - esquerdaDaFolha;
  return Math.max(0, Math.min(centro, larguraDaFolha - area));
}

/** A largura da folha da página deitada (R26a): a coluna do texto na proporção da página de verdade, deixando à direita a mesma
 *  margem da esquerda. Sem lugar para crescer, a da coluna. */
export const larguraDaFolhaDeitada = (coluna: number, proporcao: number, larguraDaFolha: number, deslocar: number, margem: number): number =>
  Math.max(coluna, Math.min(Math.round(coluna * proporcao), larguraDaFolha - deslocar - 2 * margem));

/** O alto da linha do cursor na tela, se ela está à mostra na folha. */
function topoDoCursor(editor: EditorTipTap | null, folha: HTMLElement): number | null {
  if (!editor || editor.isDestroyed) return null;
  try {
    const { top } = editor.view.coordsAtPos(editor.state.selection.head);
    const caixa = folha.getBoundingClientRect();
    return top >= caixa.top && top <= caixa.bottom ? top : null;
  } catch {
    return null;
  }
}

/** Só escreve o que mudou: cada uma destas medidas, escrita de novo, faz o navegador rever o estilo do trabalho inteiro. */
function escrever(el: HTMLElement, nome: string, valor: string) {
  if (el.style.getPropertyValue(nome) !== valor) el.style.setProperty(nome, valor);
}

/** O que a tela de escrita diz: a situação da janela, sem o zoom, e se ele vale ali (no Editor de modelo, não). */
export interface OndeOTextoFica {
  situacao: Omit<Situacao, "zoom" | "larguraDaColuna">;
  comZoom: boolean;
  /** Quantas vezes a página deitada do modelo é mais larga que a em pé, no texto (R26a). */
  proporcaoDaDeitada: number;
}

/**
 * Põe o texto no lugar e, com o zoom (R20b), no tamanho. O zoom não passa pelo React: a tela do trabalho não precisa se refazer
 * para o texto crescer. Devolve a pinça, para os gestos (useGestosDoZoom.ts).
 */
export function useTextoNoLugar(folha: RefObject<HTMLElement | null>, onde: OndeOTextoFica, editor: EditorTipTap | null, colunas?: ColunasQueAndam): PincaDoTexto {
  const atual = useRef({ onde, editor });
  atual.current = { onde, editor };
  /** O tamanho com que o texto está na página (nulo antes da primeira vez: abrir o trabalho não é mudar de tamanho). */
  const posto = useRef<number | null>(null);
  const presoPelosDedos = useRef<{ ponto: PontoParado; altura: number } | null>(null);
  /** Quem está mudando o tamanho é a pinça, que acabou ou parou. */
  const assentando = useRef(false);

  const zoomAgora = () => (atual.current.onde.comZoom ? lerZoom() : ZOOM_NORMAL);
  /** O lugar do texto com o zoom dado e, onde o "Texto na tela" vale (não no Editor de modelo), a largura escolhida (R20c). */
  const lugarCom = (zoom: number, larguraDaColuna = atual.current.onde.comZoom ? larguraDoTexto(lerTextoNaTela()) : undefined) =>
    lugarDoTexto({ ...atual.current.onde.situacao, zoom, ...(larguraDaColuna ? { larguraDaColuna } : {}) });

  /** O deslocamento da coluna neste lugar, medindo a folha. */
  const deslocamentoNa = (el: HTMLElement, { coluna, margem, previa }: Lugar) =>
    Math.round(deslocamentoDoTexto(window.innerWidth, el.getBoundingClientRect().left, el.clientWidth, coluna + 2 * margem, previa && !previa.noLugar ? el.offsetWidth : undefined));

  /** Escreve as medidas na folha e rola o que for preciso para o ponto olhado não sair do lugar: o que a pinça segura ou, sem
   *  ela, a linha do cursor (com o zoom mudando e ela fora da vista, o meio da tela). */
  const arrumar = (preso: { ponto: PontoParado; altura: number } | null = null) => {
    const el = folha.current;
    if (!el) return;
    // O lugar mudou no meio de uma pinça (uma coluna abriu, a janela mudou de largura): ela acaba ali, no tamanho a que chegou.
    if (pinca.emCurso && !assentando.current) pinca.terminar();
    const zoom = zoomAgora();
    const mudouOTamanho = posto.current !== null && zoom !== posto.current;
    const ponto = preso?.ponto ?? (mudouOTamanho ? pontoDoTeclado(el, atual.current.editor) : null);
    const antes = preso?.altura ?? (mudouOTamanho ? ponto?.altura() ?? null : topoDoCursor(atual.current.editor, el));
    pinca.limpar();
    posto.current = zoom;
    escrever(el, "--md-zoom", zoom === ZOOM_NORMAL ? "" : String(zoom / 100));
    const lugar = lugarCom(zoom);
    escrever(el, "--md-coluna", `${lugar.coluna}px`);
    escrever(el, "--md-margem", `${lugar.margem}px`);
    const deslocar = deslocamentoNa(el, lugar);
    escrever(el, "--md-deslocar", `${deslocar}px`);
    escrever(el, "--md-largura-da-folha", `${larguraDaFolhaDeitada(lugar.coluna, atual.current.onde.proporcaoDaDeitada, el.clientWidth, deslocar, lugar.margem)}px`);
    // A "Largura do texto" é do texto corrido: a Abertura fica na de sempre, no mesmo centro (R20c).
    const daAbertura = lugarCom(zoom, COLUNA_DO_TEXTO);
    const largura = daAbertura.coluna === lugar.coluna ? null : daAbertura;
    escrever(el, "--md-coluna-da-abertura", largura ? `${largura.coluna}px` : "");
    escrever(el, "--md-margem-da-abertura", largura ? `${largura.margem}px` : "");
    escrever(el, "--md-deslocar-da-abertura", largura ? `${Math.max(0, deslocar + lugar.margem - largura.margem + Math.round((lugar.coluna - largura.coluna) / 2))}px` : "");
    // A etiqueta do tipo mora à esquerda do bloco: sem o espaço dela, ela sai (moldura.css).
    el.toggleAttribute("data-sem-etiqueta", deslocar + lugar.margem < espacoDaEtiqueta(zoom));
    // Aumentado sem lugar para crescer, o texto cabe menos por linha do que em qualquer janela a 100%: a palavra comprida demais
    // para a célula da tabela quebra, em vez de empurrar a tabela para fora da folha (tabela-e-figura.css).
    el.toggleAttribute("data-coluna-justa", (lugar.coluna * 100) / zoom < TEXTO_MINIMO);
    if (antes !== null) {
      const depois = ponto ? ponto.altura() : topoDoCursor(atual.current.editor, el);
      if (depois !== null) el.scrollTop += ponto ? depois - antes : rolagemParaManterOCursor(antes, depois);
    }
    if (mudouOTamanho || preso) avisarQueOTextoMudouDeTamanho();
  };
  const arrumarRef = useRef(arrumar);
  arrumarRef.current = arrumar;

  const [pinca] = useState(
    () =>
      new PincaDoTexto({
        folha: () => folha.current,
        zoom: zoomAgora,
        coluna: (zoom) => {
          const lugar = lugarCom(zoom);
          return { esquerda: (folha.current ? deslocamentoNa(folha.current, lugar) : 0) + lugar.margem, largura: lugar.coluna, area: lugar.coluna + 2 * lugar.margem };
        },
        aoComecar: () => colunas?.parar(),
        assentar: (zoom, preso) => {
          const sozinho = zoom === posto.current;
          assentando.current = true;
          presoPelosDedos.current = preso;
          definirZoom(zoom);
          presoPelosDedos.current = null;
          // Os dedos voltaram ao tamanho de antes: nada mudou para avisar a tela, mas o desenho aumentado ainda sai dela.
          if (sozinho) arrumarRef.current(preso);
          assentando.current = false;
        },
      }),
  );

  // A coluna do texto muda uma vez, quando o lugar muda.
  const { coluna, margem, estrutura, direita } = lugarDoTexto(onde.situacao);
  useLayoutEffect(() => arrumarRef.current(), [coluna, margem, estrutura, direita, onde.comZoom, onde.proporcaoDaDeitada]);

  // O tamanho mudou: pelo rodapé, pelo menu, pelo teclado ou porque os dedos pararam.
  useLayoutEffect(
    () =>
      ouvirZoom(() => {
        if (pinca.emCurso && !assentando.current) {
          if (mostrandoAPinca()) return;
          // Um botão ou um atalho no meio de uma pinça: vale o que a pessoa pediu por último, e ela sai de cena.
          pinca.desistir();
        }
        if (zoomAgora() !== posto.current) arrumarRef.current(presoPelosDedos.current);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  useLayoutEffect(() => () => pinca.desistir(), [pinca]);

  // O "Texto na tela" mudou (R20c): a regra dos botões do zoom. Mede-se antes o que a pessoa está olhando (a linha do cursor ou,
  // fora da vista, o meio da tela), e depois ela volta para a mesma altura.
  useLayoutEffect(
    () =>
      cercarAMudancaDoTexto(() => {
        const el = folha.current;
        if (!el || !atual.current.onde.comZoom) return () => {};
        if (pinca.emCurso) pinca.terminar();
        const ponto = pontoDoTeclado(el, atual.current.editor);
        const antes = ponto?.altura() ?? null;
        return () => {
          arrumarRef.current();
          const depois = antes === null ? null : ponto!.altura();
          if (depois !== null) el.scrollTop += depois - antes!;
          avisarQueOTextoMudouDeTamanho();
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // A folha muda de largura (as gavetas andando, a janela mudando): o deslocamento acompanha.
  useLayoutEffect(() => {
    const el = folha.current;
    if (!el) return;
    // No meio do movimento, a folha está com uma largura emprestada; quando ele acaba, ela volta, e o texto se confere. No meio
    // de uma pinça, quem arruma é ela.
    const fazer = () => {
      if (!colunas?.emMovimento && !pinca.emCurso) arrumarRef.current();
    };
    const aoMudarAJanela = () => {
      colunas?.parar();
      arrumarRef.current();
    };
    const observador = typeof ResizeObserver === "function" ? new ResizeObserver(fazer) : null;
    observador?.observe(el);
    window.addEventListener("resize", aoMudarAJanela);
    return () => {
      observador?.disconnect();
      window.removeEventListener("resize", aoMudarAJanela);
    };
  }, [folha, colunas, pinca]);
  return pinca;
}
