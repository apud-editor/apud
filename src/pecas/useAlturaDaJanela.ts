// A janela que muda de altura com ela aberta (R18b): o alto fica parado e o pé desliza, em 0,24 s (Exportar, ao trocar o
// formato; Novo modelo, em "O de uma revista"). A janela nasce no centro e se prende ali: o que chega um instante depois
// a faz crescer para baixo. Quem sabe quanto ela ainda pode crescer (`vaiCrescer`: Exportar) a faz nascer num alto em que a
// maior versão cabe, e ele não se mexe mais. Nas outras, só se a altura nova não couber na tela é que o alto sobe, o bastante
// para caber, no mesmo movimento. Quando a janela do programa muda de tamanho, ela volta ao lugar de nascer.

import { useLayoutEffect, type RefObject } from "react";
import { animar } from "../tema/saida";
import { TEMPO_DA_JANELA } from "./movimento-das-pecas";

/** Onde o alto da janela fica com a altura nova: onde estava, ou mais em cima, se o pé passaria de `fim`. */
export const altoDaJanela = (alto: number, altura: number, comeco: number, fim: number): number => Math.max(comeco, Math.min(alto, fim - altura));

export function useAlturaDaJanela(janela: RefObject<HTMLElement | null>, parada?: boolean, vaiCrescer = 0) {
  useLayoutEffect(() => {
    const el = janela.current;
    const veu = el?.parentElement;
    if (!el || !veu || parada || typeof ResizeObserver === "undefined") return;
    /** O lugar de repouso: o alto (sem contar o movimento de abrir) e a altura. */
    let alto = 0;
    let altura = 0;
    let andando: Animation | null = null;
    let conteudo = "";
    /** A altura de cada parte. O movimento muda a da janela e a do miolo, mas não estas. */
    const doConteudo = () => partes().map((p) => (p as HTMLElement).offsetHeight).join(" ");
    // O que dá a altura dela: a faixa do título, o pé e o que está dentro do miolo.
    const partes = () => Array.from(el.querySelectorAll(":scope > :not(.ap-janela__miolo), :scope > .ap-janela__miolo > *"));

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
      altura = el.offsetHeight;
      const folga = parseFloat(getComputedStyle(veu).paddingTop);
      alto = altoDaJanela(el.offsetTop, altura + vaiCrescer, folga, veu.clientHeight - folga);
      conteudo = doConteudo();
      prender();
    };
    const conferir = () => {
      // O aviso pode vir sem nada ter mudado, até no meio do movimento: mexer nele o faria parar por um instante.
      const agoraTem = doConteudo();
      if (agoraTem === conteudo) return;
      conteudo = agoraTem;
      // Onde ela está na tela: parada, a página já tem a altura nova, e vale a guardada; no meio de um movimento, a medida.
      const agora = andando ? { altura: el.offsetHeight, alto: el.offsetTop } : { altura, alto };
      parar();
      const nova = el.offsetHeight;
      if (Math.abs(nova - agora.altura) < 1) {
        altura = nova;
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
    const observador = new ResizeObserver(conferir);
    const observar = () => {
      for (const parte of partes()) observador.observe(parte);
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
  }, [janela, parada, vaiCrescer]);
}
