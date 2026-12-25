import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { quadroDasPecas } from "./posicao";
import { useCamadaLeve } from "./useCamadaLeve";
import { useFlutuar, type Ancora } from "./useFlutuar";

type Props = {
  id: string;
  /** "tooltip" para a dica do mouse e o "?". */
  papel: "tooltip" | "status";
  ancora: Ancora;
  aoFechar: () => void;
  /** Quem recebe o foco ao fechar com Esc (o "?" mantém o foco o tempo todo: volta para ele). */
  devolverFoco?: React.RefObject<HTMLElement | null>;
  /** Só a dica do mouse: o clique fora e o Esc a fecham, mas ela não pega o foco de ninguém. */
  classe: "ap-dica" | "ap-ajuda-cartao";
  emPalco?: boolean;
  /** Falso para a dica de uma linha de menu ou de janelinha: ela não é uma peça leve (abrir a fecharia o menu) nem registra o Esc. */
  leve?: boolean;
  /** A peça que a dica não pode cobrir (o menu ou a janelinha aberta): a dica fica ao lado dela, na altura do âncora. */
  aoLado?: Element;
  /** À esquerda do âncora, na altura dele, a 8 px (a tira de ícones da direita, R19a): embaixo, cobriria o ícone seguinte. */
  aEsquerda?: boolean;
  children: ReactNode;
};

/** O cartão pequeno e leve da dica do mouse e da ajuda (o "?"): `superficie`, borda `linha`, `canto-8`, `sombra-flutua`.
 * Abre embaixo do âncora, não sai da janela, e é uma peça leve (abrir outra a fecha). */
export function CartaoFlutuante({ id, papel, ancora, aoFechar, devolverFoco, classe, emPalco, leve = true, aoLado, aEsquerda, children }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  useFlutuar({ aberta: true, ancora, caixa, folga: 6, parada: emPalco || !!aoLado || aEsquerda });
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!aoLado || !el) return;
    const colocar = () => {
      const peca = aoLado.getBoundingClientRect();
      const ref = "current" in ancora ? ancora.current?.getBoundingClientRect() : ancora;
      const dica = el.getBoundingClientRect();
      const MARGEM = 8;
      const quadro = quadroDasPecas();
      const cabeADireita = peca.right + MARGEM + dica.width <= quadro.right - MARGEM;
      const left = cabeADireita ? peca.right + MARGEM : Math.max(quadro.left + MARGEM, peca.left - MARGEM - dica.width);
      const top = Math.max(quadro.top + MARGEM, Math.min(ref?.top ?? peca.top, quadro.bottom - MARGEM - dica.height));
      el.style.setProperty("left", `${left}px`);
      el.style.setProperty("top", `${top}px`);
    };
    colocar();
    window.addEventListener("resize", colocar);
    return () => window.removeEventListener("resize", colocar);
  }, [aoLado, ancora]);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!aEsquerda || aoLado || !el) return;
    const colocar = () => {
      const ref = "current" in ancora ? ancora.current?.getBoundingClientRect() : ancora;
      if (!ref) return;
      const dica = el.getBoundingClientRect();
      const quadro = quadroDasPecas();
      const MARGEM = 8;
      el.style.setProperty("left", `${Math.max(quadro.left + MARGEM, ref.left - MARGEM - dica.width)}px`);
      el.style.setProperty("top", `${Math.max(quadro.top + MARGEM, Math.min((ref.top + ref.bottom - dica.height) / 2, quadro.bottom - MARGEM - dica.height))}px`);
    };
    colocar();
    window.addEventListener("resize", colocar);
    return () => window.removeEventListener("resize", colocar);
  }, [aEsquerda, aoLado, ancora]);
  useCamadaLeve({ ativa: !emPalco && leve, caixa, ancora, aoFechar, devolverFoco });
  const cartao = (
    <div ref={caixa} id={id} role={papel} className={classe} data-em-palco={emPalco ? "" : undefined}>
      {children}
    </div>
  );
  return emPalco || typeof document === "undefined" ? cartao : createPortal(cartao, document.body);
}
