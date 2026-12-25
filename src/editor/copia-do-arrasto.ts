// Os movimentos do arrastar (R14e): a cópia que segue o mouse, o pouso, a volta e o deslizar dos vizinhos.
//
// Tudo é feito com `element.animate` e com nós que o ProseMirror não vigia (a cópia é filha de quem envolve o editor, e não
// do texto): nenhum atributo do editor muda, e o desfazer continua um só. Com o movimento reduzido, nada desliza: a cópia
// segue o mouse (é o próprio gesto) e, ao soltar, some na hora. Nada aqui espera a animação para fazer a mudança.

import { semMovimento } from "../tema/movimento";
import { zoomDe } from "../pecas/zoom";

export const CURVA = "cubic-bezier(.2,.8,.2,1)";
/** Quanto duram o pouso, o deslizar dos vizinhos e a volta. */
export const TEMPO_DO_POUSO = 220;
/** Acima disto a cópia é cortada em `ALTURA_CORTADA`, com o fim esmaecido. */
export const ALTURA_LIMITE = 260;
export const ALTURA_CORTADA = 240;

export interface Retangulo {
  left: number;
  top: number;
}

/** Só anima onde dá (num navegador de verdade) e onde a pessoa quer movimento. */
export function animar(el: Element, quadros: Keyframe[], opcoes: KeyframeAnimationOptions): Animation | null {
  if (semMovimento() || typeof el.animate !== "function") return null;
  return el.animate(quadros, { easing: CURVA, ...opcoes });
}

export interface Copia {
  /** A cópia anda com o mouse: quanto ele andou desde o começo. */
  mover(dx: number, dy: number): void;
  /** Vai até o lugar novo (o canto de cima à esquerda, na tela) e some. */
  pousar(destino: Retangulo): void;
  /** Volta para a origem e some. */
  voltar(): void;
  remover(): void;
}

// Só uma cópia por vez: um arrasto novo tira a que ainda estava pousando.
let anterior: (() => void) | null = null;

/**
 * Levanta a cópia de um ou vários elementos, um embaixo do outro, onde eles estão.
 * `pai`: onde a cópia é pendurada (dali vêm as regras de estilo). `envoltorio`: um molde que veste as cópias (o `.texto`).
 */
export function levantarCopia(pai: HTMLElement, itens: HTMLElement[], envoltorio?: HTMLElement): Copia {
  anterior?.();
  const rects = itens.map((i) => i.getBoundingClientRect());
  const topo = rects[0]?.top ?? 0;
  // Com o envoltório (o `.texto`), a cópia tem a largura da coluna do texto, e cada bloco guarda o recuo que tem nela.
  const molde = envoltorio?.getBoundingClientRect();
  const folgas = envoltorio ? getComputedStyle(envoltorio) : null;
  // O texto pode estar aumentado na tela (R20b): as medidas de cima já vêm da tela, e as do estilo, não.
  const zoomDoMolde = zoomDe(envoltorio);
  const folga = (v: string | undefined) => (parseFloat(v ?? "") || 0) * zoomDoMolde;
  const esquerda = molde ? molde.left + folga(folgas?.paddingLeft) : (rects[0]?.left ?? 0);
  const largura = molde ? molde.width - folga(folgas?.paddingLeft) - folga(folgas?.paddingRight) : (rects[0]?.width ?? 0);
  const altura = (rects.at(-1)?.bottom ?? topo) - topo;

  const copia = document.createElement("div");
  copia.className = "copia-do-arrasto";
  copia.setAttribute("aria-hidden", "true");
  copia.setAttribute("inert", "");
  const miolo = envoltorio ? (envoltorio.cloneNode(false) as HTMLElement) : document.createElement("div");
  miolo.classList.add("copia-do-arrasto__miolo");
  miolo.classList.remove("ProseMirror-focused");
  for (const item of itens) {
    const clone = item.cloneNode(true) as HTMLElement;
    clone.classList.remove("bloco-arrastado", "bloco-selecionado", "arrastada", "soltar-depois", "selecionado", "com-ajustes", "ProseMirror-selectednode");
    miolo.appendChild(clone);
  }
  // A cópia é só desenho: nada nela se escreve, se acha pelo id ou leva o foco.
  for (const el of [miolo, ...Array.from(miolo.querySelectorAll<HTMLElement>("*"))]) {
    el.removeAttribute("id");
    el.removeAttribute("contenteditable");
    el.removeAttribute("tabindex");
    el.removeAttribute("data-lugar");
    el.removeAttribute("data-chave");
    el.removeAttribute("data-faixa");
  }
  // Direto no elemento, para ganhar de qualquer regra do texto.
  Object.assign(miolo.style, { margin: "0", padding: "0", minHeight: "0", width: "100%", maxWidth: "none" });
  const primeiro = miolo.firstElementChild as HTMLElement | null;
  const ultimo = miolo.lastElementChild as HTMLElement | null;
  if (primeiro) primeiro.style.marginTop = "0";
  if (ultimo) ultimo.style.marginBottom = "0";
  copia.appendChild(miolo);
  // Dentro da Abertura aumentada, a caixa da cópia volta aos px da tela (é onde o mouse anda), e só o desenho dela cresce.
  const zoomDoPai = zoomDe(pai);
  if (zoomDoPai !== 1) {
    copia.style.zoom = String(1 / zoomDoPai);
    miolo.style.zoom = String(zoomDoPai);
  }
  copia.style.width = `${largura}px`;
  if (altura > ALTURA_LIMITE) {
    copia.classList.add("copia-do-arrasto--cortada");
    copia.style.height = `${ALTURA_CORTADA}px`;
  }
  copia.style.left = `${esquerda}px`;
  copia.style.top = `${topo}px`;
  pai.appendChild(copia);
  // Um ancestral com `transform` mudaria a origem do `fixed`: acerta pela medida.
  const onde = copia.getBoundingClientRect();
  const base = { left: esquerda + (esquerda - onde.left), top: topo + (topo - onde.top) };
  copia.style.left = `${base.left}px`;
  copia.style.top = `${base.top}px`;

  let dx = 0;
  let dy = 0;
  const posto = () => `translate(${dx}px, ${dy}px)`;
  const remover = () => {
    copia.remove();
    if (anterior === remover) anterior = null;
  };
  anterior = remover;

  const irAte = (x: number, y: number) => {
    const animacao = animar(copia, [{ transform: posto() }, { transform: `translate(${x}px, ${y}px)` }], { duration: TEMPO_DO_POUSO, fill: "forwards" });
    if (!animacao) return remover();
    animacao.onfinish = remover;
    animacao.oncancel = remover;
  };

  return {
    mover(x, y) {
      dx = x;
      dy = y;
      copia.style.transform = posto();
    },
    pousar: (destino) => irAte(destino.left - esquerda, destino.top - topo),
    voltar: () => irAte(0, 0),
    remover,
  };
}

/** Esconde o elemento de verdade enquanto a cópia chega nele. */
export function esconderAteOPouso(el: Element): void {
  animar(el, [{ opacity: 0 }, { opacity: 0 }], { duration: TEMPO_DO_POUSO, easing: "linear" });
}

/** Onde cada um está, guardado por uma chave que sobrevive à mudança. Chaves repetidas entram em fila, na ordem. */
export function medirAntes<K>(itens: readonly (readonly [K, Element])[]): Map<K, DOMRect[]> {
  const antes = new Map<K, DOMRect[]>();
  for (const [chave, el] of itens) {
    const fila = antes.get(chave) ?? [];
    fila.push(el.getBoundingClientRect());
    antes.set(chave, fila);
  }
  return antes;
}

/** Depois da mudança: quem saiu do lugar desliza até o novo. `pular`: os que a cópia já leva. */
export function deslizar<K>(antes: Map<K, DOMRect[]>, depois: readonly (readonly [K, Element])[], pular: ReadonlySet<Element> = new Set(), tempo = TEMPO_DO_POUSO): void {
  if (semMovimento()) return;
  const janela = window.innerHeight;
  for (const [chave, el] of depois) {
    const de = antes.get(chave)?.shift();
    if (!de || pular.has(el)) continue;
    const para = el.getBoundingClientRect();
    const zoom = zoomDe(el);
    const dx = (de.left - para.left) / zoom;
    const dy = (de.top - para.top) / zoom;
    // Fora da tela, antes e depois: não há o que ver.
    if ((!dx && !dy) || (de.bottom < 0 && para.bottom < 0) || (de.top > janela && para.top > janela)) continue;
    animar(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: tempo });
  }
}
