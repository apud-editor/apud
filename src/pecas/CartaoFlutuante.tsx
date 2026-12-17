import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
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
  children: ReactNode;
};

/** O cartão pequeno e leve da dica do mouse e da ajuda (o "?"): `superficie`, borda `linha`, `canto-8`, `sombra-flutua`.
 * Abre embaixo do âncora, não sai da janela, e é uma peça leve (abrir outra a fecha). */
export function CartaoFlutuante({ id, papel, ancora, aoFechar, devolverFoco, classe, emPalco, children }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  useFlutuar({ aberta: true, ancora, caixa, folga: 6, parada: emPalco });
  useCamadaLeve({ ativa: !emPalco, caixa, ancora, aoFechar, devolverFoco });
  const cartao = (
    <div ref={caixa} id={id} role={papel} className={classe} data-em-palco={emPalco ? "" : undefined}>
      {children}
    </div>
  );
  return emPalco || typeof document === "undefined" ? cartao : createPortal(cartao, document.body);
}
