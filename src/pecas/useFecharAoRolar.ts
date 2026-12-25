import { useEffect, useRef, type RefObject } from "react";
import { beiraDeCima, medirAAncora, type Ancora } from "./useFlutuar";
import { aoMudarDeTamanho, rolouPeloZoom } from "./zoom";

/**
 * O que a janelinha faz quando a tela rola (R14f):
 * - "ajustar" (o ⚙, as Propriedades da tabela): fecha depois de uns 40 px, porque o que ela ajusta já saiu do lugar;
 * - "escrever" (a nota, a citação, o termo, a referência à mão): só fecha quando o trecho dela sai da vista, e quem a usa avisa
 *   "… não salva", com "Continuar";
 * - "ficar": não fecha. É a de escrever que não guarda rascunho: fechar ali perderia o que foi escrito.
 * Quando o texto muda de tamanho (R20b), a de ajustar fecha, como nos 40 px, e as outras duas acompanham a palavra.
 */
export type AoRolar = "ajustar" | "escrever" | "ficar";

/** Quanto se rola antes de a janelinha de ajustar fechar. */
export const ROLAGEM_QUE_FECHA = 40;
/** A rolagem deste começo não conta: abrir a janelinha pode rolar a tela. */
export const ESPERA_DA_ROLAGEM = 350;

type Opcoes = {
  modo: AoRolar;
  caixa: RefObject<HTMLElement | null>;
  ancora: Ancora;
  aoFechar: () => void;
  /** As beiras do que está à vista: a barra de estado e o cabeçalho (os mesmos do `useFlutuar`). */
  acimaDe: string;
  abaixoDe: string;
};

const alturaRolada = (alvo: EventTarget | null): number => (alvo instanceof Element ? alvo.scrollTop : (document.scrollingElement?.scrollTop ?? 0));

/** Só conta a rolagem que leva o âncora junto: rolar a própria janelinha, uma lista aberta ou outra coluna não fecha nada. */
export function useFecharAoRolar({ modo, caixa, ancora, aoFechar, acimaDe, abaixoDe }: Opcoes) {
  const agora = useRef({ ancora, aoFechar, modo });
  agora.current = { ancora, aoFechar, modo };
  useEffect(() => {
    if (modo === "ficar") return;
    const inicial = agora.current.ancora;
    const ponto = "current" in inicial || "medir" in inicial ? null : inicial;
    // O âncora que é só um ponto da tela: o que está debaixo dele diz qual rolagem o leva.
    const doPonto = ponto ? (document.elementsFromPoint?.(ponto.left, (ponto.top + ponto.bottom) / 2).find((e) => !caixa.current?.contains(e)) ?? null) : null;
    const elemento = () => {
      const a = agora.current.ancora;
      return "current" in a ? a.current : "medir" in a ? a.dentroDe() : doPonto;
    };
    const comecos = new Map<EventTarget, number>();
    const marcar = () => {
      comecos.clear();
      for (let e: Element | null = elemento(); e; e = e.parentElement) comecos.set(e, e.scrollTop);
      comecos.set(document, alturaRolada(document));
    };
    marcar();
    const doPontoNoComeco = new Map(comecos);
    const saiuDaVista = (alvo: EventTarget): boolean => {
      const e = elemento();
      if (!e?.isConnected) return false;
      const andou = ponto ? alturaRolada(alvo) - (doPontoNoComeco.get(alvo) ?? 0) : 0;
      const r = ponto ? { top: ponto.top - andou, bottom: ponto.bottom - andou } : medirAAncora(agora.current.ancora);
      if (!r) return false;
      const barra = document.querySelector(acimaDe)?.getBoundingClientRect();
      const fundo = barra && barra.top > window.innerHeight / 2 ? barra.top : window.innerHeight;
      return r.bottom <= beiraDeCima(abaixoDe) || r.top >= fundo;
    };
    let valendo = false;
    const espera = window.setTimeout(() => {
      marcar();
      valendo = true;
    }, ESPERA_DA_ROLAGEM);
    const aoRolar = (ev: Event) => {
      const alvo = ev.target;
      const e = elemento();
      if (!valendo || !alvo || !e || !(alvo as Node).contains(e)) return;
      if (rolouPeloZoom()) return;
      const fecha = agora.current.modo === "ajustar" ? Math.abs(alturaRolada(alvo) - (comecos.get(alvo) ?? 0)) >= ROLAGEM_QUE_FECHA : saiuDaVista(alvo);
      if (fecha) agora.current.aoFechar();
    };
    window.addEventListener("scroll", aoRolar, true);
    const pararDeOuvir = aoMudarDeTamanho(() => agora.current.modo === "ajustar" && agora.current.aoFechar());
    return () => {
      pararDeOuvir();
      window.clearTimeout(espera);
      window.removeEventListener("scroll", aoRolar, true);
    };
  }, [modo, caixa, acimaDe, abaixoDe]);
}
