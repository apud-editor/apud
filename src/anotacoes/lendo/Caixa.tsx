// A caixa do pop-up "Anotar lendo" (R15e): cresce e encolhe até o tamanho do que está dentro, e se arrasta. O que anda lá dentro é de
// movimentos.ts (R15i).
//
// A janela do programa não muda de tamanho (R15h): a caixa anda dentro dela, a partir do canto que está parado, no mesmo quadro em
// que o conteúdo troca. Ninguém espera pelo programa. Ele só fica sabendo onde a caixa está, para que o resto da janela deixe passar
// os cliques ao PDF: ao crescer, na hora, o tamanho maior; ao encolher, no fim, o menor (o recorte, src-tauri/src/recorte.rs).

import { Component, useCallback, useEffect, useLayoutEffect, useRef, type PointerEvent as PointerDoReact, type ReactNode, type RefObject } from "react";
import { semMovimento } from "../../tema/movimento";
import type { JanelaDoPopUp } from "./janela";
import { areaDoCartao, juntas, mesmaArea, mesmaPosta, type Area, type Posta } from "./lugar";
import { CURVA, DOBRAR_MS, faltaDobrar, mesmaCena, mover, olhar, recolhido, tempoDoCartao, type Cena, type Olhada } from "./movimentos";

/** Depois de parar, o programa ainda espera isto para fechar o recorte. */
const FOLGA_MS = 20;
/** Mais que isto, com o botão do mouse apertado, é arrastar, e não clicar. */
const ARRASTAR_PX = 4;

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
  /** O movimento de agora, e o canto arredondado do último desenho parado, em px. */
  const andando = useRef<Animation | null>(null);
  const redondo = useRef(0);
  const eraCena = useRef(cena);
  /** O que se disse ao programa por último. */
  const dito = useRef<Area | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Arrastado, quem manda no lugar é o mouse: o que há a dizer espera soltar. */
  const arrastado = useRef(false);

  /** Onde a caixa está neste quadro, a partir do canto parado. */
  const agora = useCallback((): Area => {
    const [r, [x, y]] = [areaDe(caixa.current!), posta.current!.ancora];
    return { ...r, x: r.x - x, y: r.y - y };
  }, [caixa]);

  /** Põe a caixa no lugar, andando até lá neste tempo, ou de uma vez. */
  const colocar = useCallback(
    (ms: number): Area | null => {
      const [el, p] = [caixa.current, posta.current];
      if (!el || !p) return null;
      const a = areaDoCartao(p, alvo.current.largura, alvo.current.altura);
      const anda = ms > 0 && !semMovimento() && typeof el.animate === "function";
      const de = anda ? { ...agora(), canto: andando.current?.playState === "running" ? parseFloat(getComputedStyle(el).borderTopLeftRadius) : redondo.current } : null;
      andando.current?.cancel();
      andando.current = null;
      // O canto parado é o da folha de estilo, e não uma conta a cada quadro: ele não treme enquanto o resto anda.
      el.style.left = p.direita ? "auto" : `${a.x}px`;
      el.style.right = p.direita ? `${-(a.x + a.largura)}px` : "auto";
      el.style.top = p.baixo ? "auto" : `${a.y}px`;
      el.style.bottom = p.baixo ? `${-(a.y + a.altura)}px` : "auto";
      el.style.width = `${a.largura}px`;
      el.style.height = `${a.altura}px`;
      el.toggleAttribute("data-rola", a.altura < alvo.current.altura);
      el.toggleAttribute("data-baixo", p.baixo);
      const ancora = el.parentElement!;
      ancora.style.left = `${p.ancora[0]}px`;
      ancora.style.top = `${p.ancora[1]}px`;
      // O canto todo redondo da pastilha é metade da altura dela: dali ao do cartão, ele muda no mesmo passo do tamanho.
      redondo.current = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, a.altura / 2);
      if (!de) return a;
      const quadro = (q: Area, canto: number): Keyframe => ({ width: `${q.largura}px`, height: `${q.altura}px`, borderRadius: `${canto}px` });
      const quadros = [quadro(de, de.canto), quadro(a, redondo.current)];
      // Perto da borda da tela, um cartão grande não cabe a partir do canto: só então o lugar também anda.
      const [x, y] = [(q: Area) => (p.direita ? -(q.x + q.largura) : q.x), (q: Area) => (p.baixo ? -(q.y + q.altura) : q.y)];
      if (Math.abs(x(de) - x(a)) > 0.5) [de, a].forEach((q, i) => (quadros[i][p.direita ? "right" : "left"] = `${x(q)}px`));
      if (Math.abs(y(de) - y(a)) > 0.5) [de, a].forEach((q, i) => (quadros[i][p.baixo ? "bottom" : "top"] = `${y(q)}px`));
      andando.current = el.animate(quadros, { duration: ms, easing: CURVA, id: "al-caixa" });
      return a;
    },
    [caixa, agora],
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
          const la = colocar(0);
          if (la) dizer(la, true);
        });
    },
    [janela, colocar],
  );

  /** Vai de onde está até o lugar certo: o programa sabe já do caminho inteiro e, no fim, só do lugar. */
  const andar = useCallback(
    (de: Area, ate: Area, ms: number) => {
      clearTimeout(relogio.current);
      if (semMovimento()) return dizer(ate);
      dizer(juntas(de, ate));
      relogio.current = setTimeout(() => dizer(ate), ms + FOLGA_MS);
    },
    [dizer],
  );

  const ajustar = useCallback(
    (ms = DOBRAR_MS) => {
      const [el, d] = [caixa.current, dentro.current];
      if (!el || !d) return;
      // Mais a borda da caixa. A altura não se arredonda: enquanto algo se dobra, a caixa e o conteúdo andam a mesma conta. O que uma dobra
      // no meio do caminho ainda vai mudar já entra.
      const r = d.getBoundingClientRect();
      const [largura, altura] = [Math.ceil(r.width) + 2, r.height + faltaDobrar(d) + 2];
      if (largura === alvo.current.largura && Math.abs(altura - alvo.current.altura) < 0.3) return;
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
              const a = colocar(0);
              if (a) dizer(a);
            });
          return;
        }
      }
      if (primeira) return dizer(colocar(0)!);
      const de = agora();
      andar(de, colocar(ms)!, ms);
    },
    [caixa, janela, colocar, dizer, andar, agora],
  );

  useLayoutEffect(() => {
    const era = eraCena.current;
    eraCena.current = cena;
    ajustar(mesmaCena(era, cena) ? DOBRAR_MS : tempoDoCartao(era, cena));
  });
  useEffect(() => {
    if (!dentro.current || typeof ResizeObserver === "undefined") return;
    const olho = new ResizeObserver(() => ajustar());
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
      copia.style.cssText = `left:${nova.ancora[0] + a.x}px;top:${nova.ancora[1] + a.y}px;width:${a.largura}px;height:${a.altura}px`;
      el.closest(".al-raiz")?.append(copia);
      await desenhado();
      dito.current = a;
      await janela.arrumar(a).catch(() => null);
    }
    posta.current = nova;
    const la = colocar(0)!;
    copia?.remove();
    // Ainda se vê a cópia: o recorte só pode abrir quando ela tiver saído da tela.
    if (copia) await desenhado();
    if (arrastado.current) return;
    // Solto com um pedaço para fora da tela, ele entra.
    const [dx, dy] = nova.muda ? [0, 0] : [era.x - (nova.ancora[0] + la.x), era.y - (nova.ancora[1] + la.y)];
    if (Math.hypot(dx, dy) > 1 && !semMovimento() && typeof el.animate === "function") {
      el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0px 0px" }], { duration: DOBRAR_MS, easing: CURVA });
      andar({ ...la, x: la.x + dx, y: la.y + dy }, la, DOBRAR_MS);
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
        data-pastilha={recolhido(cena) ? "" : undefined}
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
          <Trocar cena={cena} caixa={caixa}>
            {children}
          </Trocar>
        </div>
      </div>
    </div>
  );
}

/** O conteúdo que muda sai de onde estava (movimentos.ts). É uma classe porque só ela vê a página como era antes da troca. */
class Trocar extends Component<{ cena: Cena; caixa: RefObject<HTMLDivElement | null>; children: ReactNode }> {
  getSnapshotBeforeUpdate({ cena: era }: { cena: Cena }) {
    return mesmaCena(era, this.props.cena) ? null : olhar(this.props.caixa.current);
  }
  componentDidUpdate({ cena: era }: { cena: Cena }, _: unknown, foto: Olhada | null) {
    if (foto && this.props.caixa.current) mover(this.props.caixa.current, foto, era, this.props.cena);
  }
  render() {
    return this.props.children;
  }
}
