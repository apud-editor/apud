import type { ButtonHTMLAttributes } from "react";
import Icone from "./Icone";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "style" | "children" | "onChange" | "role" | "aria-checked"> & {
  /** O nome de quem se escolhe ("Estudo de caso"): sem ele o leitor de tela só diria "caixa de seleção". */
  nome: string;
  marcado: boolean;
  aoMudar: (marcado: boolean) => void;
};

/** O círculo de Selecionar, um só em todo lugar: 20 px; vazio, borda `borda` de 1,5 px e fundo `superficie`; escolhido,
 * `destaque` cheio com o ✓. A área de clique tem 24 × 24 px. */
export function Selecionar({ nome, marcado, aoMudar, type = "button", ...resto }: Props) {
  if (import.meta.env.DEV && !nome.trim()) throw new Error("Selecionar sem nome: o leitor de tela não diz o que está sendo escolhido.");
  return (
    <button {...resto} type={type} role="checkbox" aria-checked={marcado} aria-label={nome} className="ap-selecionar" onClick={() => aoMudar(!marcado)}>
      <span className="ap-selecionar__circulo" aria-hidden="true">
        {marcado ? <Icone nome="marcado" tamanho={15} /> : null}
      </span>
    </button>
  );
}
