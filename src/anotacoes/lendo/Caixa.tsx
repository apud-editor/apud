// A caixa do pop-up "Anotar lendo" (R15e): cresce e encolhe até o tamanho do que está dentro, e a janela do programa acompanha.
//
// A janela muda de uma vez, para o maior dos dois tamanhos, e só a caixa anda aos poucos dentro dela; ao encolher, a janela diminui
// no fim. Uma janela que muda de tamanho a cada quadro engasga no Windows. Parada, ela é sempre do tamanho da caixa: a parte
// transparente de uma janela maior roubaria os cliques do PDF.

import { useCallback, useEffect, useLayoutEffect, useRef, type PointerEvent as PointerDoReact, type ReactNode, type RefObject } from "react";
import { semMovimento } from "../../tema/movimento";
import type { JanelaDoPopUp } from "./janela";

/** O tempo das gavetas (--tempo-gaveta) e uma folga. */
const CRESCER_MS = 260;
/** Mais que isto, com o botão do mouse apertado, é arrastar, e não clicar. */
const ARRASTAR_PX = 4;

interface Props {
  janela: JanelaDoPopUp;
  /** Recolhido, é uma pastilha, toda redonda. */
  pastilha: boolean;
  caixa: RefObject<HTMLDivElement | null>;
  aoArrastar: (arrastando: boolean) => void;
  children: ReactNode;
}

export function Caixa({ janela, pastilha, caixa, aoArrastar, children }: Props) {
  const dentro = useRef<HTMLDivElement>(null);
  const alvo = useRef({ largura: 0, altura: 0 });
  /** O tamanho que a janela tem agora. */
  const daJanela = useRef({ largura: 0, altura: 0 });
  const vez = useRef(0);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fila = useRef<Promise<unknown>>(Promise.resolve());

  const noCanto = useCallback(
    ({ direita, baixo }: { direita: boolean; baixo: boolean }) => {
      const el = caixa.current;
      if (!el) return;
      el.dataset.direita = String(direita);
      el.dataset.baixo = String(baixo);
    },
    [caixa],
  );

  const ajustar = useCallback(() => {
    const [el, d] = [caixa.current, dentro.current];
    if (!el || !d) return;
    // Mais a borda da caixa.
    const [largura, altura] = [Math.ceil(d.getBoundingClientRect().width) + 2, Math.ceil(d.getBoundingClientRect().height) + 2];
    if (largura === alvo.current.largura && altura === alvo.current.altura) return;
    const primeira = !alvo.current.largura;
    alvo.current = { largura, altura };
    const esta = ++vez.current;
    clearTimeout(relogio.current);
    const arrumar = (l: number, a: number) =>
      (fila.current = fila.current.then(async () => {
        // Um pedido mais novo já vem atrás.
        if (esta !== vez.current) return;
        daJanela.current = { largura: l, altura: a };
        noCanto(await janela.arrumar(l, a).catch(() => janela.canto()));
      }));
    const porOTamanho = () => {
      el.style.width = `${largura}px`;
      el.style.height = `${altura}px`;
    };
    if (primeira) {
      porOTamanho();
      void arrumar(largura, altura);
      return;
    }
    void arrumar(Math.max(daJanela.current.largura, largura), Math.max(daJanela.current.altura, altura)).then(() => {
      if (esta !== vez.current) return;
      porOTamanho();
      if (semMovimento()) void arrumar(largura, altura);
      else relogio.current = setTimeout(() => void arrumar(largura, altura), CRESCER_MS);
    });
  }, [caixa, janela, noCanto]);

  useLayoutEffect(() => noCanto(janela.canto()), [janela, noCanto]);
  useLayoutEffect(ajustar);
  useEffect(() => {
    if (!dentro.current || typeof ResizeObserver === "undefined") return;
    const olho = new ResizeObserver(ajustar);
    olho.observe(dentro.current);
    return () => {
      olho.disconnect();
      clearTimeout(relogio.current);
    };
  }, [ajustar]);

  // ---- arrastar: pela pastilha ou pelo alto do cartão ----

  const soltouAgora = useRef(false);
  const pegar = (ev: PointerDoReact<HTMLElement>) => {
    const pega = (ev.target as Element).closest<HTMLElement>("[data-pega]");
    if (ev.button !== 0 || !pega) return;
    const [x, y, ponteiro] = [ev.screenX, ev.screenY, ev.pointerId];
    let movendo = false;
    let voo: Promise<void> | null = null;
    let falta = false;
    const pegou = janela.arrastar("pegou").catch(() => {});
    const andar = (): Promise<void> =>
      (voo = pegou
        .then(() => janela.arrastar("moveu"))
        .catch(() => {})
        .then(() => {
          voo = null;
          if (!falta) return;
          falta = false;
          return andar();
        }));
    const mexeu = (e: PointerEvent) => {
      if (!movendo) {
        if (Math.hypot(e.screenX - x, e.screenY - y) < ARRASTAR_PX) return;
        movendo = true;
        try {
          pega.setPointerCapture(ponteiro);
        } catch {
          // O ponteiro já saiu.
        }
        aoArrastar(true);
      }
      if (voo) falta = true;
      else void andar();
    };
    const soltou = () => {
      window.removeEventListener("pointermove", mexeu);
      window.removeEventListener("pointerup", soltou);
      window.removeEventListener("pointercancel", soltou);
      if (!movendo) return;
      // O clique que vem depois de arrastar não abre nem fecha nada.
      soltouAgora.current = true;
      setTimeout(() => (soltouAgora.current = false));
      falta = false;
      void Promise.resolve(voo)
        .then(() => janela.arrastar("soltou"))
        .catch(() => {})
        .then(() => {
          noCanto(janela.canto());
          aoArrastar(false);
        });
    };
    window.addEventListener("pointermove", mexeu);
    window.addEventListener("pointerup", soltou);
    window.addEventListener("pointercancel", soltou);
  };

  return (
    <div
      ref={caixa}
      className="al-caixa"
      data-pastilha={pastilha ? "" : undefined}
      onPointerDown={pegar}
      onClickCapture={(e) => {
        if (!soltouAgora.current) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div ref={dentro} className="al-dentro">
        {children}
      </div>
    </div>
  );
}
