// Os movimentos da janela, do menu e da janelinha (R18b): o que abre, entra; o que fecha, sai.
//
// - A janela: o véu aparece em 0,16 s e ela sobe 12 px em 0,24 s; ao fechar, os dois somem em 0,12 s, e ela desce 6 px. Uma
//   janela que abre no lugar de outra troca só o cartão: o véu não pisca.
// - O menu e a janelinha: aparecem e descem 6 px (ou sobem, se abrem para cima) em 0,14 s, e somem em 0,1 s. Um menu que
//   toma o lugar de outro no mesmo instante (o vizinho, na barra de menus) troca de uma vez.
//
// A peça sai da página na hora em que fecha; quem some é uma cópia dela (src/tema/saida.ts).

import { useLayoutEffect, useRef, type RefObject } from "react";
import { animar, deixarSair, podeAnimar } from "../tema/saida";

export const TEMPO_DO_VEU = 160;
export const TEMPO_DA_JANELA = 240;
export const TEMPO_DA_JANELA_SAINDO = 120;
export const TEMPO_DO_MENU = 140;
export const TEMPO_DO_MENU_SAINDO = 100;

/** O pop-up "Anotar lendo" tem os movimentos dele (R15i): lá, as peças só trocam. */
const noPopUp = () => document.querySelector("[data-quadro-das-pecas]") !== null;

/** As cópias que acabaram de ficar no lugar de um menu, neste mesmo instante: se outro abre agora, é uma troca. */
let menusDeAgora: HTMLElement[] = [];

/** O menu e a janelinha. Chame depois do `useFlutuar`: é ele que diz para que lado a peça abriu (`data-lado`). */
export function useEntrarESairDoMenu(caixa: RefObject<HTMLElement | null>, parada?: boolean) {
  const copia = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el || parada || noPopUp()) return;
    // No modo de desenvolvimento, o React monta tudo duas vezes: a cópia da primeira não é de ninguém que saiu.
    copia.current?.remove();
    menusDeAgora = menusDeAgora.filter((c) => c !== copia.current);
    if (menusDeAgora.length) for (const c of menusDeAgora) c.remove();
    // `translate`, e não `transform`: a medida que escolhe o lugar da peça olha só a largura e a altura dela.
    else animar(el, { opacity: [0, 1], translate: [`0 ${el.dataset.lado === "cima" ? 6 : -6}px`, "0 0"] }, TEMPO_DO_MENU);
    menusDeAgora = [];
    return () => {
      const { opacity, translate } = getComputedStyle(el);
      copia.current = deixarSair(el, TEMPO_DO_MENU_SAINDO, (c) => {
        c.style.translate = translate;
        animar(c, { opacity: [opacity, 0] }, TEMPO_DO_MENU_SAINDO, "linear", { fill: "forwards" });
      });
      if (!copia.current) return;
      menusDeAgora.push(copia.current);
      queueMicrotask(() => (menusDeAgora = []));
    };
  }, [caixa, parada]);
}

/** O véu que está sumindo agora: a janela que abre no lugar da que fechou fica com ele. */
let veuSaindo: HTMLElement | null = null;

/** A janela, com o véu em volta. */
export function useEntrarESairDaJanela(janela: RefObject<HTMLElement | null>, parada?: boolean) {
  const copia = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const el = janela.current;
    const veu = el?.parentElement;
    if (!el || !veu || parada || noPopUp()) return;
    if (copia.current) {
      if (veuSaindo === copia.current) veuSaindo = null;
      copia.current.remove();
    }
    if (podeAnimar()) {
      const deAntes = veuSaindo?.isConnected ? veuSaindo : null;
      veuSaindo = null;
      if (deAntes) {
        // O véu fica como estava; só o cartão de antes some, por baixo do novo.
        const forca = Number(getComputedStyle(deAntes).opacity);
        deAntes.style.backgroundColor = "transparent";
        const cor = getComputedStyle(veu).backgroundColor;
        if (forca < 1) animar(veu, { backgroundColor: [`color-mix(in srgb, ${cor} ${forca * 100}%, transparent)`, cor] }, TEMPO_DO_VEU, "linear");
        animar(el, { opacity: [0, 1] }, TEMPO_DO_VEU, "linear");
      } else animar(veu, { opacity: [0, 1] }, TEMPO_DO_VEU, "linear");
      animar(el, { translate: ["0 12px", "0 0"] }, TEMPO_DA_JANELA);
    }
    return () => {
      const { opacity } = getComputedStyle(veu);
      const { translate, opacity: doCartao } = getComputedStyle(el);
      copia.current = deixarSair(veu, TEMPO_DA_JANELA_SAINDO, (c) => {
        animar(c, { opacity: [opacity, 0] }, TEMPO_DA_JANELA_SAINDO, "linear", { fill: "forwards" });
        const cartao = c.querySelector<HTMLElement>(".ap-janela");
        if (cartao) cartao.style.opacity = doCartao;
        animar(cartao, { translate: [translate === "none" ? "0 0" : translate, "0 6px"] }, TEMPO_DA_JANELA_SAINDO, undefined, { fill: "forwards" });
      });
      veuSaindo = copia.current;
    };
  }, [janela, parada]);
}
