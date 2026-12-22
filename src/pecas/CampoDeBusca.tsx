import { useRef, type InputHTMLAttributes } from "react";
import { BotaoDeIcone } from "./Botao";
import Icone from "./Icone";

type EntradaBase = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "style" | "size" | "value" | "onChange" | "defaultValue">;

export type PropsDoCampoDeBusca = EntradaBase & {
  /** O nome para o leitor de tela. Começa sempre por "Buscar". */
  rotulo: string;
  value: string;
  onChange: (valor: string) => void;
  /** Só para a galeria das peças: força um estado parado ("foco"). */
  "data-forcar"?: string;
};

/**
 * A busca do programa inteiro (R14c): o campo com a lupa e, com texto escrito, o ✕ cinza que limpa e devolve o cursor.
 * O tipo é "search" (o Esc do navegador limpa); quem tem outro Esc passa `type="text"`.
 */
export function CampoDeBusca({ rotulo, value, onChange, "data-forcar": forcar, type = "search", ...resto }: PropsDoCampoDeBusca) {
  const entrada = useRef<HTMLInputElement>(null);
  const limpar = !!value && !resto.disabled && !resto.readOnly;
  return (
    <span className="ap-campo ap-busca" data-desabilitado={resto.disabled ? "" : undefined} data-forcar={forcar}>
      <Icone nome="buscar" tamanho={18} />
      <input
        {...resto}
        ref={entrada}
        className="ap-campo__entrada"
        type={type}
        aria-label={rotulo}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {limpar ? (
        <BotaoDeIcone
          nome="Limpar a busca"
          icone="fechar"
          altura={24}
          onClick={() => {
            onChange("");
            entrada.current?.focus();
          }}
        />
      ) : null}
    </span>
  );
}
