import { cloneElement, useEffect, useId, useRef, useState, type ReactElement } from "react";
import { CartaoFlutuante } from "./CartaoFlutuante";

/** O tempo entre o mouse chegar e a dica aparecer. (A ficha não diz: valor da sessão; ver estado/R5e-2.md.) */
export const ATRASO_DA_DICA_MS = 500;

type Props = {
  /** A frase curta da dica. */
  texto: string;
  /** O que ganha a dica: um só elemento (um botão, um ícone). */
  children: ReactElement<{ "aria-describedby"?: string }>;
  /** Só para a galeria e os testes: a dica já aparece (parada, no palco). */
  parada?: boolean;
};

/** A dica do mouse: um cartão `superficie` com a frase em `texto-2`, embaixo do que o mouse tocou. Aparece depois de
 * um instante com o mouse, e já com o foco do teclado; some ao sair, ao apertar e com o Esc. Uma peça leve por vez. */
export function DicaDoMouse({ texto, children, parada }: Props) {
  const id = useId();
  const alvo = useRef<HTMLSpanElement>(null);
  const [aberta, setAberta] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parar = () => {
    if (relogio.current) clearTimeout(relogio.current);
    relogio.current = null;
  };
  useEffect(() => parar, []);

  const fechar = () => {
    parar();
    setAberta(false);
  };
  const comAtraso = () => {
    parar();
    relogio.current = setTimeout(() => setAberta(true), ATRASO_DA_DICA_MS);
  };
  const doTeclado = (el: EventTarget) => {
    try {
      return (el as Element).matches(":focus-visible");
    } catch {
      return true;
    }
  };
  const mostrar = aberta || !!parada;

  return (
    <>
      <span
        ref={alvo}
        className="ap-dica-alvo"
        onMouseEnter={comAtraso}
        onMouseLeave={fechar}
        onMouseDown={fechar}
        onFocus={(e) => doTeclado(e.target) && setAberta(true)}
        onBlur={fechar}
      >
        {mostrar ? cloneElement(children, { "aria-describedby": id }) : children}
      </span>
      {mostrar ? (
        <CartaoFlutuante id={id} papel="tooltip" classe="ap-dica" ancora={alvo} aoFechar={fechar} emPalco={parada}>
          {texto}
        </CartaoFlutuante>
      ) : null}
    </>
  );
}
