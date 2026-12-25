// Os gestos que mudam o tamanho do texto (R20b): o Ctrl com a roda do mouse, a pinça do touchpad e a pinça numa tela de toque.
// Só valem sobre o texto e a Abertura. Fora deles não fazem nada, nem aumentam o programa inteiro.
//
// A pinça do touchpad não tem evento próprio: chega como a roda, com `ctrlKey` ligado e a tecla solta. O navegador diz nela o
// quanto os dedos se abriram (`deltaY` é -100 vezes o logaritmo da escala). Com o Ctrl de verdade, um passo da roda são 10 pontos.

import { useEffect, type RefObject } from "react";
import type { PincaDoTexto } from "./pinca-do-texto";

/** Um passo da roda do mouse vale isto em `deltaY`, e anda isto no tamanho. */
const PASSO_DA_RODA = 100;
const PONTOS_POR_PASSO = 10;
/** A roda contada em linhas, e não em pixels (nem todo mouse conta igual). */
const LINHA_DA_RODA = 100 / 3;
/** Acima disto num evento só, é a roda do mouse, mesmo sem o Ctrl ter sido visto (ele já estava apertado quando a janela abriu). */
const DE_MOUSE = 50;
/** O mouse que anda mais do que isto está olhando para outro ponto do texto. */
const OUTRO_PONTO = 4;
/** O gesto que volta antes disto continua o de antes, com a parte quebrada do tamanho: uma pinça lenta também sai dos 100%. */
const MESMO_GESTO_MS = 1000;

/** O tamanho depois de um evento da roda (com `ctrlKey`), a partir do de agora. */
export function tamanhoPelaRoda(agora: number, { deltaY, deltaMode }: { deltaY: number; deltaMode: number }, ctrlApertado: boolean): number {
  const delta = deltaMode === 1 ? deltaY * LINHA_DA_RODA : deltaMode === 2 ? deltaY * PASSO_DA_RODA : deltaY;
  return ctrlApertado || Math.abs(delta) >= DE_MOUSE ? agora - (delta / PASSO_DA_RODA) * PONTOS_POR_PASSO : agora * Math.exp(-delta / 100);
}

export function useGestosDoZoom(folha: RefObject<HTMLElement | null>, pinca: PincaDoTexto, vale: boolean) {
  useEffect(() => {
    const el = folha.current;
    if (!vale || !el) return;
    const noTexto = (alvo: EventTarget | null) => alvo instanceof Node && el.contains(alvo);

    let ctrl = false;
    const aoTeclar = (ev: KeyboardEvent) => void (ctrl = ev.type === "keydown" ? ev.ctrlKey || ev.key === "Control" : ev.ctrlKey && ev.key !== "Control");
    const aoSair = () => void (ctrl = false);

    let ultimo = { x: 0, y: 0, pedido: 0, quando: -Infinity };
    const aoRodar = (ev: WheelEvent) => {
      if (!ev.ctrlKey) {
        if (pinca.emCurso) pinca.terminar();
        return;
      }
      // Nem o programa inteiro cresce, nem a página rola junto.
      ev.preventDefault();
      if (!ev.deltaY || !noTexto(ev.target) || dedos) return;
      const agora = performance.now();
      const mesmoLugar = Math.hypot(ev.clientX - ultimo.x, ev.clientY - ultimo.y) <= OUTRO_PONTO;
      if (!pinca.emCurso || !mesmoLugar) {
        if (pinca.emCurso) pinca.terminar();
        const continua = mesmoLugar && agora - ultimo.quando < MESMO_GESTO_MS && Math.abs(ultimo.pedido - pinca.pedido) <= 4;
        pinca.comecar(ev.clientX, ev.clientY, continua ? ultimo.pedido : undefined);
        ultimo.x = ev.clientX;
        ultimo.y = ev.clientY;
      }
      pinca.mudar(tamanhoPelaRoda(pinca.pedido, ev, ctrl), ultimo.y, false);
      ultimo = { ...ultimo, pedido: pinca.pedido, quando: agora };
    };

    /** A pinça na tela: a distância entre os dedos e o tamanho que o texto tinha no começo. */
    let dedos: { distancia: number; tamanho: number } | null = null;
    const medir = ({ 0: a, 1: b }: TouchList) => ({
      distancia: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
    });
    /** O toque é sempre do elemento em que o dedo desceu: se ele sair da página no meio, só ele fica sabendo que o dedo saiu. */
    let tocados: EventTarget[] = [];
    const seguir = (novos: EventTarget[]) => {
      for (const nome of ["touchend", "touchcancel"]) {
        for (const t of tocados) t.removeEventListener(nome, aoSoltar);
        for (const t of novos) t.addEventListener(nome, aoSoltar);
      }
      tocados = novos;
    };
    const aoTocar = (ev: TouchEvent) => {
      if (ev.touches.length !== 2 || !Array.from(ev.touches).every((t) => noTexto(t.target))) {
        if (dedos) aoSoltar();
        return;
      }
      // Com dois dedos, nada rola nem clica; com um, continua como sempre.
      if (ev.cancelable) ev.preventDefault();
      const { distancia, x, y } = medir(ev.touches);
      seguir(Array.from(ev.touches, (t) => t.target));
      pinca.comecar(x, y);
      dedos = { distancia, tamanho: pinca.pedido };
    };
    const aoMover = (ev: TouchEvent) => {
      if (!dedos || ev.touches.length !== 2) return;
      if (ev.cancelable) ev.preventDefault();
      const { distancia, y } = medir(ev.touches);
      pinca.mudar((dedos.tamanho * distancia) / dedos.distancia, y, true);
    };
    const aoSoltar = () => {
      if (!dedos) return;
      dedos = null;
      seguir([]);
      pinca.terminar();
    };

    document.addEventListener("keydown", aoTeclar, true);
    document.addEventListener("keyup", aoTeclar, true);
    window.addEventListener("blur", aoSair);
    document.addEventListener("wheel", aoRodar, { passive: false });
    el.addEventListener("touchstart", aoTocar, { passive: false });
    el.addEventListener("touchmove", aoMover, { passive: false });
    el.addEventListener("touchend", aoSoltar);
    el.addEventListener("touchcancel", aoSoltar);
    return () => {
      seguir([]);
      document.removeEventListener("keydown", aoTeclar, true);
      document.removeEventListener("keyup", aoTeclar, true);
      window.removeEventListener("blur", aoSair);
      document.removeEventListener("wheel", aoRodar);
      el.removeEventListener("touchstart", aoTocar);
      el.removeEventListener("touchmove", aoMover);
      el.removeEventListener("touchend", aoSoltar);
      el.removeEventListener("touchcancel", aoSoltar);
    };
  }, [folha, pinca, vale]);
}
