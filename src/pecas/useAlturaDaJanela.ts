// A janela que muda de altura com ela aberta (R18b): o alto fica parado e o pé desliza, em 0,24 s (Exportar, ao trocar o
// formato; Novo modelo, em "O de uma revista"). A janela nasce no centro e se prende ali: o que chega um instante depois
// a faz crescer para baixo. Só se a altura nova não couber na tela é que o alto sobe, o bastante para caber, no mesmo
// movimento. Quando a janela do programa muda de tamanho, ela volta ao centro.

import { useLayoutEffect, type RefObject } from "react";
import { animar } from "../tema/saida";
import { TEMPO_DA_JANELA } from "./movimento-das-pecas";

/** Onde o alto da janela fica com a altura nova: onde estava, ou mais em cima, se o pé passaria de `fim`. */
export const altoDaJanela = (alto: number, altura: number, comeco: number, fim: number): number => Math.max(comeco, Math.min(alto, fim - altura));

export function useAlturaDaJanela(janela: RefObject<HTMLElement | null>, parada?: boolean) {
  useLayoutEffect(() => {
    const el = janela.current;
    const veu = el?.parentElement;
    if (!el || !veu || parada || typeof ResizeObserver === "undefined") return;
    /** O lugar de repouso: o alto (sem contar o movimento de abrir) e a altura. */
    let alto = 0;
    let altura = 0;
    let andando: Animation | null = null;

    const parar = () => {
      andando?.cancel();
      andando = null;
      el.removeAttribute("data-mudando");
    };
    const prender = () => {
      // Em relação ao começo do véu, sem a folga dele.
      el.style.setProperty("margin-top", `${alto - parseFloat(getComputedStyle(veu).paddingTop)}px`);
      el.style.setProperty("align-self", "flex-start");
    };
    const centrar = () => {
      parar();
      el.style.removeProperty("margin-top");
      el.style.removeProperty("align-self");
      alto = el.offsetTop;
      altura = el.offsetHeight;
      prender();
    };
    const conferir = () => {
      // Onde ela está na tela: parada, a página já tem a altura nova, e vale a guardada; no meio de um movimento, a medida.
      const agora = andando ? { altura: el.offsetHeight, alto: el.offsetTop } : { altura, alto };
      const tempo = andando?.currentTime ?? 0;
      const deAntes = andando;
      deAntes?.cancel();
      const nova = el.offsetHeight;
      if (Math.abs(nova - altura) < 1) {
        // Nada mudou (o que mudou foi por causa do próprio movimento): ele continua de onde estava.
        if (deAntes) {
          deAntes.play();
          deAntes.currentTime = tempo;
        }
        return;
      }
      const folga = parseFloat(getComputedStyle(veu).paddingTop);
      const novoAlto = altoDaJanela(alto, nova, folga, veu.clientHeight - folga);
      alto = novoAlto;
      altura = nova;
      prender();
      // Enquanto o pé desliza, o miolo não ganha uma barra de rolagem que não vai ficar.
      const miolo = el.querySelector(".ap-janela__miolo");
      const cabe = !!miolo && miolo.scrollHeight <= miolo.clientHeight + 1;
      andando = animar(el, { height: [`${agora.altura}px`, `${nova}px`], marginTop: [`${agora.alto - folga}px`, `${novoAlto - folga}px`] }, TEMPO_DA_JANELA);
      if (!andando) return;
      el.toggleAttribute("data-mudando", cabe);
      const este = andando;
      este.onfinish = () => este === andando && parar();
    };

    centrar();
    // O que dá a altura dela: a faixa do título, o pé e o que está dentro do miolo. O miolo em si muda a cada quadro do movimento.
    const observador = new ResizeObserver(conferir);
    const observar = () => {
      for (const parte of Array.from(el.querySelectorAll(":scope > :not(.ap-janela__miolo), :scope > .ap-janela__miolo > *"))) observador.observe(parte);
    };
    observar();
    const mudou = new MutationObserver(() => {
      observar();
      conferir();
    });
    mudou.observe(el, { childList: true });
    const miolo = el.querySelector(".ap-janela__miolo");
    if (miolo) mudou.observe(miolo, { childList: true });
    window.addEventListener("resize", centrar);
    return () => {
      parar();
      observador.disconnect();
      mudou.disconnect();
      window.removeEventListener("resize", centrar);
    };
  }, [janela, parada]);
}
