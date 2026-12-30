import { useLayoutEffect, useRef, type RefObject } from "react";
import { alturaDaPeca, posicionar, quadroDasPecas, type Retangulo } from "./posicao";
import { aoMudarDeTamanho } from "./zoom";

/** Um lugar do texto que não é um elemento (o cursor, um trecho): mede-se de novo a cada vez, e a peça acompanha a palavra quando a
 *  tela rola ou o texto muda de tamanho (R20b). `dentroDe`: o elemento que o contém. */
export type AncoraNoTexto = { medir: () => Retangulo | null; dentroDe: () => Element | null };

/** O âncora: um elemento (o botão, o campo), um lugar do texto ou um ponto da tela (um clique com o botão direito). */
export type Ancora = RefObject<Element | null> | AncoraNoTexto | Retangulo;

/** Onde o âncora está na tela agora. */
export function medirAAncora(a: Ancora): Retangulo | null {
  if ("medir" in a) return a.medir();
  return "current" in a ? (a.current?.getBoundingClientRect() ?? null) : a;
}

type Opcoes = {
  aberta: boolean;
  ancora: Ancora;
  caixa: RefObject<HTMLElement | null>;
  /** A folga entre o âncora e a peça: `--esp-4` no menu (4 px), `--esp-8` na janelinha (8 px). */
  folga: number;
  /** A distância mínima da borda da janela. */
  margem?: number;
  /** A largura da peça, em px. Sem isto a peça tem a largura do conteúdo. */
  largura?: number;
  /** A peça tem a largura do âncora (a lista de um campo). */
  igualarAoAncora?: boolean;
  /** A altura máxima da peça, em px: uma lista comprida rola por dentro em vez de ocupar a tela (R8c). Nunca passa do que a janela dá. */
  alturaMaxima?: number;
  /** Um seletor do que fica na beira de baixo da tela (a barra de estado): a peça não passa dele (R7u-2). */
  acimaDe?: string;
  /** Um seletor do que fica na beira de cima da tela (o cabeçalho e a barra): a peça não passa dele (R8e). */
  abaixoDe?: string;
  /** A lista que abre no texto e encolhe com a busca (R18b): escolhe o lado ao abrir, pela maior altura que pode ter, e fica nele
   * até fechar. Aberta para cima, o pé dela fica junto da linha. */
  ladoFixo?: boolean;
  /** Só para a galeria: a peça fica onde o CSS a põe (dentro do palco), sem calcular a posição. */
  parada?: boolean;
  /** O que cresce ou anda enquanto a peça está aberta (a fórmula em que se escreve): a peça o segue. Tem de ser a mesma função em cada desenho. */
  seguir?: () => Element | null;
};

/** A beira de baixo do que fica no alto da tela (o cabeçalho, a barra), contando só o que está à vista. */
export function beiraDeCima(seletor: string): number {
  let beira = 0;
  for (const e of Array.from(document.querySelectorAll(seletor))) {
    const b = e.getBoundingClientRect();
    if (b.height <= 0 || b.bottom >= window.innerHeight / 2) continue;
    const estilo = getComputedStyle(e);
    if (estilo.visibility === "hidden" || Number(estilo.opacity) === 0) continue;
    beira = Math.max(beira, b.bottom);
  }
  return beira;
}

/**
 * Põe a peça embaixo do âncora, sem sair da janela (a conta está em posicao.ts), e a recoloca quando a janela muda de
 * tamanho ou algo rola. A peça tem `position: fixed` no CSS; aqui só entram `left`, `top` e `max-height`, que dependem
 * do lugar onde ela abriu e por isso não podem estar no CSS.
 */
export function useFlutuar({ aberta, ancora, caixa, folga, margem = 8, largura, igualarAoAncora, alturaMaxima, acimaDe, abaixoDe, ladoFixo, parada, seguir }: Opcoes) {
  const lado = useRef<"cima" | "baixo" | null>(null);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!aberta) lado.current = null;
    if (!aberta || !el || parada) return;
    const colocar = () => {
      // O botão de onde a peça abriu saiu da página (a lista se rearrumou: W8): a medida dele daria zero, e a peça iria para o
      // canto da janela. Ela fica onde estava; se ainda não tinha lugar, fica escondida até ter.
      const doAncora = "current" in ancora ? ancora.current : null;
      if (doAncora && !doAncora.isConnected) {
        if (!el.style.left) el.style.setProperty("visibility", "hidden");
        return;
      }
      const ref = medirAAncora(ancora);
      if (!ref) return;
      el.style.removeProperty("visibility");
      el.style.setProperty("max-height", "");
      const quadro = quadroDasPecas();
      const larguraDoQuadro = quadro.right - quadro.left;
      // O cursor é um âncora sem largura (a lista do "@", da "/" e do "#"): vale a largura pedida (R9b, W14).
      const larguraPedida = igualarAoAncora && ref.right > ref.left ? ref.right - ref.left : largura;
      if (larguraPedida) el.style.setProperty("width", `${Math.min(larguraPedida, larguraDoQuadro - 2 * margem)}px`);
      const r = el.getBoundingClientRect();
      // A beira de baixo da janela é a de cima da barra de estado, quando há uma (R7u-2).
      const barra = acimaDe ? document.querySelector(acimaDe)?.getBoundingClientRect() : null;
      const fundo = barra && barra.top > window.innerHeight / 2 ? Math.min(quadro.bottom, barra.top) : quadro.bottom;
      // A beira de cima é a de baixo do cabeçalho e da barra, quando estão à vista (no modo foco, somem; R8e).
      const topo = abaixoDe ? beiraDeCima(abaixoDe) : 0;
      const p = posicionar({
        ancora: { left: ref.left - quadro.left, top: ref.top - quadro.top, right: ref.right - quadro.left, bottom: ref.bottom - quadro.top },
        peca: { largura: r.width, altura: alturaDaPeca(r.height, alturaMaxima) },
        janela: { largura: larguraDoQuadro, altura: fundo - quadro.top },
        folga,
        margem,
        topo,
        ...(ladoFixo ? { lado: lado.current, alturaParaOLado: Math.max(r.height, alturaMaxima ?? 0) } : {}),
      });
      lado.current = p.paraCima ? "cima" : "baixo";
      el.style.setProperty("left", `${p.left + quadro.left}px`);
      el.style.setProperty("top", `${p.top + quadro.top}px`);
      el.style.setProperty("max-height", `${alturaMaxima ? Math.min(alturaMaxima, p.alturaMaxima) : p.alturaMaxima}px`);
      el.dataset.lado = p.paraCima ? "cima" : "baixo";
      el.dataset.alinhamento = p.alinhadaADireita ? "direita" : "esquerda";
    };
    colocar();
    // Rolar a lista de dentro da peça não a muda de lugar: recolocar tira o `max-height` por um instante, a lista deixa de rolar e
    // volta para o topo (a roda do mouse não passava da 1ª tela de um menu comprido; R8c).
    const aoRolar = (e: Event) => {
      if (e.target instanceof Node && el.contains(e.target)) return;
      colocar();
    };
    window.addEventListener("resize", colocar);
    window.addEventListener("scroll", aoRolar, true);
    const pararDeOuvir = aoMudarDeTamanho(colocar);
    // O conteúdo cresce depois de aberta (o "Texto antes e depois" da citação): a peça se recoloca. Aberta para cima, ela
    // cresce para cima e não cobre o que foi clicado (R8e, pendência 43c). A altura que ela mesma põe não refaz a conta.
    let alturaPosta = el.getBoundingClientRect().height;
    const observador =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            const agora = el.getBoundingClientRect().height;
            if (Math.abs(agora - alturaPosta) < 1) return;
            colocar();
            alturaPosta = el.getBoundingClientRect().height;
          });
    for (const filho of Array.from(el.querySelectorAll(":scope > *, :scope > * > *"))) observador?.observe(filho);
    // O âncora que cresce enquanto se escreve nele (a fórmula na frase pode passar para a linha de baixo): a peça o segue.
    const seguido = seguir?.();
    const doAncoraQueCresce = seguido && typeof ResizeObserver !== "undefined" ? new ResizeObserver(colocar) : null;
    if (seguido) doAncoraQueCresce?.observe(seguido);
    return () => {
      window.removeEventListener("resize", colocar);
      window.removeEventListener("scroll", aoRolar, true);
      pararDeOuvir();
      observador?.disconnect();
      doAncoraQueCresce?.disconnect();
    };
  }, [aberta, ancora, caixa, folga, margem, largura, igualarAoAncora, alturaMaxima, acimaDe, abaixoDe, ladoFixo, parada, seguir]);
}
