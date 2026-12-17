import type { InputHTMLAttributes, ReactNode } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "style" | "type" | "role" | "checked" | "onChange" | "children"> & {
  /** O nome da linha: o texto que diz o que liga e desliga. A linha inteira é o botão. */
  children: ReactNode;
  ligado: boolean;
  aoMudar: (ligado: boolean) => void;
  /** Só para a galeria das peças: força um estado parado ("hover", "foco" ou "apertado"). */
  "data-forcar"?: string;
};

/** O interruptor: 34 × 20 px, ligado em `destaque`. É a linha inteira que liga e desliga (a área de clique nunca tem
 * menos de 24 px de altura). Para o leitor de tela é um interruptor (role="switch"), ligado ou desligado. */
export function Interruptor({ children, ligado, aoMudar, "data-forcar": forcar, ...resto }: Props) {
  return (
    <label className="ap-interruptor" data-desabilitado={resto.disabled ? "" : undefined} data-forcar={forcar}>
      <span className="ap-interruptor__nome">{children}</span>
      <input {...resto} className="ap-interruptor__entrada" type="checkbox" role="switch" checked={ligado} onChange={(e) => aoMudar(e.target.checked)} />
      <span className="ap-interruptor__trilho" aria-hidden="true">
        <span className="ap-interruptor__bolinha" />
      </span>
    </label>
  );
}
