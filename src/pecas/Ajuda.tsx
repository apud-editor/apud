import { useId, useRef, useState } from "react";
import { CartaoFlutuante } from "./CartaoFlutuante";

type Props = {
  /** O nome do "?" para o leitor de tela ("O que é PDF/A"): obrigatório, como em todo botão sem texto. */
  nome: string;
  /** A frase curta, sem botões. */
  frase: string;
  /** Só para a galeria e os testes: o "?" já está aceso, com o cartão aberto. */
  abertaDeInicio?: boolean;
  /** Só para a galeria: o cartão fica parado no palco. */
  emPalco?: boolean;
};

/** A ajuda, o "?": colado ao nome da coisa que pede explicação. Aceso (aberto), fica em `destaque` com um fundo redondo
 * `marcado`. Abre um cartão como o da dica do mouse, com uma frase curta; o foco fica no "?". */
export function Ajuda({ nome, frase, abertaDeInicio, emPalco }: Props) {
  if (import.meta.env.DEV && !nome.trim()) throw new Error("Ajuda sem nome: o leitor de tela não diz o que o ? explica.");
  const id = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const [aberta, setAberta] = useState(!!abertaDeInicio);
  return (
    <>
      <button
        ref={botao}
        type="button"
        className="ap-ajuda"
        aria-label={nome}
        aria-expanded={aberta}
        aria-describedby={aberta ? id : undefined}
        data-aceso={aberta ? "" : undefined}
        onClick={() => setAberta((a) => !a)}
        onKeyDown={(e) => {
          // O foco fica no "?": com o cartão aberto, o Esc é dele e não sobe para a janela que o contém (R6g).
          if (e.key === "Escape" && aberta) {
            e.preventDefault();
            e.stopPropagation();
            setAberta(false);
          }
        }}
      >
        <span aria-hidden="true">?</span>
      </button>
      {aberta ? (
        <CartaoFlutuante id={id} papel="tooltip" classe="ap-ajuda-cartao" ancora={botao} devolverFoco={botao} aoFechar={() => setAberta(false)} emPalco={emPalco}>
          {frase}
        </CartaoFlutuante>
      ) : null}
    </>
  );
}
