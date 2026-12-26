// Levar trabalhos para uma pasta, arrastando (R14e). Feito com o mouse (apertar, mover, soltar), e não com o arrastar do
// navegador, porque a imagem dele não se controla. Uma etiqueta segue o mouse; soltar numa pasta da coluna (ou em "Todos os
// trabalhos") leva; fora dela, na pasta em que já estão ou com Esc, a etiqueta volta para o cartão e nada muda.
//
// Quem recebe tem `data-destino` (o nome da pasta, ou vazio para "fora de todas"). Perto da borda, a tela rola sozinha,
// como o arrastar do navegador fazia.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent as MouseDoReact } from "react";
import { partesDoArquivo } from "../../arquivos/armazenamento";
import { animar } from "../../editor/copia-do-arrasto";
import { medidorDaRolagem, velocidadeDaRolagem } from "../../editor/rolagem-ao-arrastar";
import Icone from "../../pecas/Icone";

/** Quanto o mouse precisa andar (em px) para um clique no cartão virar arrastar. */
const LIMIAR = 4;
/** A etiqueta fica logo abaixo e à direita do mouse. */
const AFASTAMENTO = 12;
const TEMPO_DE_ENTRAR = 200;
const TEMPO_DO_PULSO = 400;

/** O destino: a pasta, `null` (fora de todas) ou `undefined` (nenhum). */
export type Destino = string | null | undefined;

export function useArrastarTrabalhos({ nomeDe, aoSoltar }: { nomeDe: (arquivo: string) => string; aoSoltar: (arquivos: string[], pasta: string | null) => void }) {
  const [arrastando, setArrastando] = useState<string[] | null>(null);
  const [alvo, setAlvo] = useState<Destino>(undefined);
  const [etiqueta, setEtiqueta] = useState<string | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const ponto = useRef({ x: 0, y: 0 });
  const encerrar = useRef<(() => void) | null>(null);
  useEffect(() => () => encerrar.current?.(), []);

  const por = () => {
    if (caixa.current) caixa.current.style.transform = `translate(${ponto.current.x + AFASTAMENTO}px, ${ponto.current.y + AFASTAMENTO}px)`;
  };
  // A etiqueta nasce já no lugar do mouse.
  useLayoutEffect(por, [etiqueta]);

  /** A etiqueta vai até um lugar e some: para dentro do ícone da pasta, ou de volta ao cartão. */
  const despedir = (ate: { x: number; y: number }, escala: number) => {
    const el = caixa.current;
    const some = () => setEtiqueta(null);
    const animacao =
      el && animar(el, [{ transform: el.style.transform, opacity: 1 }, { transform: `translate(${ate.x}px, ${ate.y}px) scale(${escala})`, opacity: 0 }], { duration: TEMPO_DE_ENTRAR, fill: "forwards" });
    if (!animacao) return some();
    animacao.onfinish = some;
  };

  const apertar = useCallback(
    (ev: MouseDoReact, vao: string[]) => {
      // O ⋯, o círculo de escolher e a etiqueta da pasta são botões: deles não se arrasta.
      if (ev.button !== 0 || (ev.target as HTMLElement).closest(".tt-mais, .tt-circulo, .tt-etiqueta-da-pasta")) return;
      encerrar.current?.();
      const cartao = ev.currentTarget as HTMLElement;
      const inicio = { x: ev.clientX, y: ev.clientY };
      let comecou = false;
      let destino: Destino = undefined;
      let receptor: HTMLElement | null = null;
      let quadro = 0;
      // Rola sozinho, perto da borda, o que estiver na coluna do mouse: os trabalhos ou a lista das pastas (R21).
      const rolaveis = Array.from(document.querySelectorAll<HTMLElement>("[data-rola]"));

      const acharDestino = (alvoDoMouse: EventTarget | null) => {
        const el = alvoDoMouse instanceof Element ? alvoDoMouse.closest<HTMLElement>("[data-destino]") : null;
        const pasta = el ? el.dataset.destino || null : undefined;
        // A pasta em que todos já estão não recebe.
        const serve = pasta !== undefined && vao.some((a) => partesDoArquivo(a).pasta !== pasta);
        destino = serve ? pasta : undefined;
        receptor = serve ? el : null;
        setAlvo(destino);
      };

      const medidor = medidorDaRolagem();
      const rolar = (agora: number) => {
        const rolavel = rolaveis.find((el) => {
          const { left, right } = el.getBoundingClientRect();
          return ponto.current.x >= left && ponto.current.x <= right;
        });
        if (rolavel) {
          const r = rolavel.getBoundingClientRect();
          const passo = medidor.passo(velocidadeDaRolagem(ponto.current.y, r.top, r.bottom), agora);
          if (passo) {
            const antes = rolavel.scrollTop;
            rolavel.scrollTop += passo;
            if (rolavel.scrollTop !== antes) acharDestino(document.elementFromPoint?.(ponto.current.x, ponto.current.y) ?? null);
          }
        }
        quadro = requestAnimationFrame(rolar);
      };

      const aoMover = (e: MouseEvent) => {
        // O botão foi solto fora da janela: o arrasto acabou sem levar nada.
        if (comecou && e.buttons === 0) return terminar(false);
        ponto.current = { x: e.clientX, y: e.clientY };
        if (!comecou) {
          if (Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) < LIMIAR) return;
          comecou = true;
          window.getSelection()?.removeAllRanges();
          document.body.classList.add("arrastando-trabalho");
          setArrastando(vao);
          setEtiqueta(vao.length === 1 ? nomeDe(vao[0]) : `${vao.length} trabalhos`);
          quadro = requestAnimationFrame(rolar);
        }
        por();
        acharDestino(e.target);
      };

      const terminar = (soltou: boolean) => {
        document.removeEventListener("mousemove", aoMover);
        document.removeEventListener("mouseup", aoLargar);
        document.removeEventListener("keydown", aoApertar, true);
        window.removeEventListener("blur", aoPerder);
        cancelAnimationFrame(quadro);
        encerrar.current = null;
        if (!comecou) return;
        document.body.classList.remove("arrastando-trabalho");
        setArrastando(null);
        setAlvo(undefined);
        // O clique que vem depois de arrastar não abre o trabalho.
        const engolir = (e: Event) => {
          e.stopPropagation();
          e.preventDefault();
        };
        window.addEventListener("click", engolir, true);
        const tirar = () => setTimeout(() => window.removeEventListener("click", engolir, true));
        if (soltou) tirar();
        else document.addEventListener("mouseup", tirar, { once: true });

        if (soltou && destino !== undefined && receptor) {
          const icone = receptor.querySelector<HTMLElement>(".tt-pasta__icone");
          const r = (icone ?? receptor).getBoundingClientRect();
          despedir({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, 0.1);
          if (icone) animar(icone, [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: TEMPO_DO_PULSO });
          aoSoltar(vao, destino);
        } else {
          const r = cartao.getBoundingClientRect();
          despedir({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, 0.6);
        }
      };
      const aoLargar = (e: MouseEvent) => {
        if (comecou) acharDestino(e.target);
        terminar(true);
      };
      const aoApertar = (e: KeyboardEvent) => {
        if (e.key !== "Escape" || !comecou) return;
        e.preventDefault();
        e.stopPropagation();
        terminar(false);
      };
      const aoPerder = () => terminar(false);

      document.addEventListener("mousemove", aoMover);
      document.addEventListener("mouseup", aoLargar);
      document.addEventListener("keydown", aoApertar, true);
      window.addEventListener("blur", aoPerder);
      encerrar.current = () => terminar(false);
    },
    [nomeDe, aoSoltar],
  );

  const etiquetaNaTela = etiqueta ? (
    <div ref={caixa} className="tt-etiqueta-do-arrasto" aria-hidden="true">
      <Icone nome="trabalho" tamanho={18} />
      <span className="tt-etiqueta-do-arrasto__nome">{etiqueta}</span>
    </div>
  ) : null;

  return { arrastando, alvo, apertar, etiquetaNaTela };
}
