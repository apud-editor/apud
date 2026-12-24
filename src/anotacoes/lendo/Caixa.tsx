// A caixa do pop-up "Anotar lendo" (R15e): cresce e encolhe até o tamanho do que está dentro, e se arrasta.
//
// A janela do programa não muda de tamanho (R15h): a caixa anda dentro dela, a partir do canto que está parado, no mesmo quadro em
// que o conteúdo troca. Ninguém espera pelo programa. Ele só fica sabendo onde a caixa está, para que o resto da janela deixe passar
// os cliques ao PDF: ao crescer, na hora, o tamanho maior; ao encolher, no fim, o menor (o recorte, src-tauri/src/recorte.rs).

import { Component, useCallback, useEffect, useLayoutEffect, useRef, type PointerEvent as PointerDoReact, type ReactNode, type RefObject } from "react";
import { semMovimento } from "../../tema/movimento";
import type { JanelaDoPopUp } from "./janela";
import { areaDoCartao, juntas, mesmaArea, mesmaPosta, type Area, type Posta } from "./lugar";

/** O tempo das gavetas (--tempo-gaveta) e uma folga. */
const CRESCER_MS = 260;
/** O que sai se apaga enquanto o que entra aparece: nunca há um cartão vazio. */
const TROCAR_MS = 100;
/** Mais que isto, com o botão do mouse apertado, é arrastar, e não clicar. */
const ARRASTAR_PX = 4;

/** O que a caixa mostra. Mudou, o de antes se apaga por cima do novo; o que é igual nos dois fica parado. */
export interface Cena {
  aberto: boolean;
  /** O que há embaixo do alto do cartão, ou na pastilha. */
  corpo: string;
  /** O que há embaixo do que se escreve. */
  resto: string;
}

interface Props {
  janela: JanelaDoPopUp;
  cena: Cena;
  caixa: RefObject<HTMLDivElement | null>;
  aoArrastar: (arrastando: boolean) => void;
  children: ReactNode;
}

const areaDe = (el: Element): Area => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, largura: r.width, altura: r.height };
};
/** Dois quadros da tela: o que se pôs na página já está desenhado. */
const desenhado = () =>
  new Promise<void>((pronto) => {
    const relogio = setTimeout(pronto, 100);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        clearTimeout(relogio);
        pronto();
      }),
    );
  });

export function Caixa({ janela, cena, caixa, aoArrastar, children }: Props) {
  const dentro = useRef<HTMLDivElement>(null);
  const posta = useRef<Posta | null>(null);
  /** O tamanho para onde a caixa vai. */
  const alvo = useRef({ largura: 0, altura: 0 });
  /** O que se disse ao programa por último. */
  const dito = useRef<Area | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Arrastado, quem manda no lugar é o mouse: o que há a dizer espera soltar. */
  const arrastado = useRef(false);

  /** Põe a caixa no lugar, andando até lá ou de uma vez. */
  const colocar = useCallback(
    (deUmaVez: boolean): Area | null => {
      const [el, p] = [caixa.current, posta.current];
      if (!el || !p) return null;
      const a = areaDoCartao(p, alvo.current.largura, alvo.current.altura);
      if (deUmaVez) el.style.transition = "none";
      // O canto parado é o da folha de estilo, e não uma conta a cada quadro: ele não treme enquanto o resto anda.
      el.style.left = p.direita ? "auto" : `${a.x}px`;
      el.style.right = p.direita ? `${-(a.x + a.largura)}px` : "auto";
      el.style.top = p.baixo ? "auto" : `${a.y}px`;
      el.style.bottom = p.baixo ? `${-(a.y + a.altura)}px` : "auto";
      el.style.width = `${a.largura}px`;
      el.style.height = `${a.altura}px`;
      el.toggleAttribute("data-rola", a.altura < alvo.current.altura);
      const ancora = el.parentElement!;
      ancora.style.left = `${p.ancora[0]}px`;
      ancora.style.top = `${p.ancora[1]}px`;
      if (deUmaVez) {
        void el.offsetWidth;
        el.style.transition = "";
      }
      return a;
    },
    [caixa],
  );

  /** Diz ao programa onde a caixa está. A resposta só importa se a janela teve de mudar de lugar (um monitor que saiu). */
  const dizer = useCallback(
    (a: Area, deNovo = false) => {
      if (!deNovo && mesmaArea(a, dito.current)) return;
      dito.current = a;
      if (arrastado.current) return;
      // Sem esperar a resposta do pedido de antes: o programa sabe qual é o mais novo.
      void janela
        .arrumar(a)
        .catch(() => null)
        .then((nova) => {
          if (dito.current !== a || arrastado.current || !nova || !posta.current || mesmaPosta(nova, posta.current)) return;
          posta.current = nova;
          const la = colocar(true);
          if (la) dizer(la, true);
        });
    },
    [janela, colocar],
  );

  /** Vai de onde está até o lugar certo: o programa sabe já do caminho inteiro e, no fim, só do lugar. */
  const andar = useCallback(
    (de: Area, ate: Area) => {
      clearTimeout(relogio.current);
      if (semMovimento()) return dizer(ate);
      dizer(juntas(de, ate));
      relogio.current = setTimeout(() => dizer(ate), CRESCER_MS);
    },
    [dizer],
  );
  /** Onde a caixa está neste quadro, a partir do canto parado. */
  const agora = useCallback((): Area => {
    const [r, [x, y]] = [areaDe(caixa.current!), posta.current!.ancora];
    return { ...r, x: r.x - x, y: r.y - y };
  }, [caixa]);

  const ajustar = useCallback(() => {
    const [el, d] = [caixa.current, dentro.current];
    if (!el || !d) return;
    // Mais a borda da caixa.
    const [largura, altura] = [Math.ceil(d.getBoundingClientRect().width) + 2, Math.ceil(d.getBoundingClientRect().height) + 2];
    if (largura === alvo.current.largura && altura === alvo.current.altura) return;
    const primeira = !alvo.current.largura;
    alvo.current = { largura, altura };
    if (!posta.current) {
      if (!primeira) return;
      posta.current = janela.posta();
      if (!posta.current) {
        void janela
          .arrumar(null)
          .catch(() => null)
          .then((p) => {
            // Não veio: a próxima mudança pergunta de novo.
            if (!p) return void (alvo.current = { largura: 0, altura: 0 });
            posta.current = p;
            const a = colocar(true);
            if (a) dizer(a);
          });
        return;
      }
    }
    if (primeira) return dizer(colocar(true)!);
    const de = agora();
    andar(de, colocar(false)!);
  }, [caixa, janela, colocar, dizer, andar, agora]);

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

  /** Solto, ele passa a crescer a partir de outro canto. O desenho não sai do lugar em que se soltou. */
  const soltar = async () => {
    const el = caixa.current;
    if (!el) return;
    clearTimeout(relogio.current);
    const nova = await janela.arrastar("soltou", areaDe(el)).catch(() => null);
    arrastado.current = false;
    if (!nova || !posta.current) return;
    const era = areaDe(el);
    let copia: HTMLElement | null = null;
    if (nova.muda) {
      // A janela vai andar, e o desenho dentro dela só anda depois. Uma cópia espera no lugar em que ele vai ficar: quando a janela
      // chega, o recorte já está nela, e na tela nada se mexeu.
      const a = areaDoCartao(nova, alvo.current.largura, alvo.current.altura);
      copia = el.cloneNode(true) as HTMLElement;
      copia.inert = true;
      copia.setAttribute("aria-hidden", "true");
      copia.style.cssText = `transition:none;left:${nova.ancora[0] + a.x}px;top:${nova.ancora[1] + a.y}px;width:${a.largura}px;height:${a.altura}px`;
      el.closest(".al-raiz")?.append(copia);
      await desenhado();
      dito.current = a;
      await janela.arrumar(a).catch(() => null);
    }
    posta.current = nova;
    const la = colocar(true)!;
    copia?.remove();
    // Ainda se vê a cópia: o recorte só pode abrir quando ela tiver saído da tela.
    if (copia) await desenhado();
    if (arrastado.current) return;
    // Solto com um pedaço para fora da tela, ele entra.
    const [dx, dy] = nova.muda ? [0, 0] : [era.x - (nova.ancora[0] + la.x), era.y - (nova.ancora[1] + la.y)];
    if (Math.hypot(dx, dy) > 1 && !semMovimento() && typeof el.animate === "function") {
      el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0px 0px" }], { duration: 240, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
      andar({ ...la, x: la.x + dx, y: la.y + dy }, la);
    } else dizer(la, true);
  };

  const soltouAgora = useRef(false);
  const pegar = (ev: PointerDoReact<HTMLElement>) => {
    const pega = (ev.target as Element).closest<HTMLElement>("[data-pega]");
    if (ev.button !== 0 || !pega) return;
    const [x, y, ponteiro] = [ev.screenX, ev.screenY, ev.pointerId];
    let movendo = false;
    let voo: Promise<void> | null = null;
    let falta = false;
    const pegou = janela.arrastar("pegou").catch(() => {});
    const levar = (): Promise<void> =>
      (voo = pegou
        .then(() => janela.arrastar("moveu"))
        .catch(() => {})
        .then(() => {
          voo = null;
          if (!falta) return;
          falta = false;
          return levar();
        }));
    const mexeu = (e: PointerEvent) => {
      if (!movendo) {
        if (Math.hypot(e.screenX - x, e.screenY - y) < ARRASTAR_PX) return;
        movendo = true;
        arrastado.current = true;
        try {
          pega.setPointerCapture(ponteiro);
        } catch {
          // O ponteiro já saiu.
        }
        aoArrastar(true);
      }
      if (voo) falta = true;
      else void levar();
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
        .then(soltar)
        .finally(() => aoArrastar(false));
    };
    window.addEventListener("pointermove", mexeu);
    window.addEventListener("pointerup", soltou);
    window.addEventListener("pointercancel", soltou);
  };

  return (
    <div className="al-ancora">
      <div
        ref={caixa}
        className="al-caixa"
        data-pastilha={cena.aberto ? undefined : ""}
        data-quadro-das-pecas=""
        onPointerDown={pegar}
        // Com o mouse em cima, o programa abre o recorte: o cartão pode crescer sem esperar.
        onPointerEnter={() => dito.current && dizer({ ...dito.current }, true)}
        onClickCapture={(e) => {
          if (!soltouAgora.current) return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div ref={dentro} className="al-dentro">
          <Trocar cena={cena} dentro={dentro}>
            {children}
          </Trocar>
        </div>
      </div>
    </div>
  );
}

/** O que rola dentro do cartão: a cópia começa rolada do mesmo jeito. */
const ROLAM = ".al-campo__lugar, .ap-menu__lista";

/** O conteúdo que sai não some de uma vez: uma cópia dele se apaga por cima do que entra. É uma classe porque só ela vê a página como
 * era antes da troca. */
class Trocar extends Component<{ cena: Cena; dentro: RefObject<HTMLDivElement | null>; children: ReactNode }> {
  getSnapshotBeforeUpdate({ cena: era }: { cena: Cena }) {
    const { cena, dentro } = this.props;
    const el = dentro.current;
    if (!el || semMovimento() || typeof el.animate !== "function" || (era.aberto === cena.aberto && era.corpo === cena.corpo && era.resto === cena.resto)) return null;
    const copia = el.cloneNode(true) as HTMLElement;
    copia.className = "al-saindo";
    copia.inert = true;
    copia.setAttribute("aria-hidden", "true");
    copia.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
    return { copia, rolados: Array.from(el.querySelectorAll(ROLAM), (x) => x.scrollTop) };
  }
  componentDidUpdate({ cena: era }: { cena: Cena }, _: unknown, saiu: { copia: HTMLElement; rolados: number[] } | null) {
    const { cena, dentro } = this.props;
    const el = dentro.current;
    if (!saiu || !el) return;
    // O alto do cartão e o que se escreve ficam parados, se estão nos dois.
    const [novos, ficam] = era.aberto !== cena.aberto ? [[el], ""] : era.corpo !== cena.corpo ? [el.querySelectorAll(".al-corpo, .al-lista, .al-pastilha"), ".al-alto"] : [el.querySelectorAll(".al-corpo > :not(.al-escrever)"), ".al-alto, .al-escrever"];
    if (ficam) saiu.copia.querySelectorAll<HTMLElement>(ficam).forEach((x) => (x.style.visibility = "hidden"));
    el.after(saiu.copia);
    saiu.copia.querySelectorAll(ROLAM).forEach((x, i) => (x.scrollTop = saiu.rolados[i] ?? 0));
    novos.forEach((x: Element) => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TROCAR_MS }));
    const some = saiu.copia.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TROCAR_MS, fill: "forwards" });
    some.onfinish = some.oncancel = () => saiu.copia.remove();
  }
  render() {
    return this.props.children;
  }
}
