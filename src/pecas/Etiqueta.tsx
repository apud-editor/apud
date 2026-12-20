import type { ReactNode, Ref } from "react";

/** Cinza ("só neste trabalho"), a do que falta, em lavanda ("faltam dados") e a da pasta, nas seis cores (a cor da pasta do cartão do trabalho). */
export type TomDaEtiqueta = "cinza" | "falta" | "pasta-mel" | "pasta-azul" | "pasta-verde" | "pasta-rosa" | "pasta-violeta" | "pasta-terra";

export const TONS_DA_ETIQUETA: TomDaEtiqueta[] = ["cinza", "falta", "pasta-mel", "pasta-azul", "pasta-verde", "pasta-rosa", "pasta-violeta", "pasta-terra"];

/** A etiqueta: 20 px de altura, canto de 6 px, letra de 11,5 px, peso 500 (600 na da pasta). Só diz; não se clica. */
export function Etiqueta({ tom = "cinza", children }: { tom?: TomDaEtiqueta; children: ReactNode }) {
  return (
    <span className="ap-etiqueta" data-tom={tom}>
      {children}
    </span>
  );
}

type PropsDaMarca = {
  children: ReactNode;
  /** Sem isto a marca só informa; com isto ela é um botão que abre a janelinha dela (que é da R5e-2). */
  aoClicar?: () => void;
  /** A janelinha dela está aberta: fundo `marcado` e letra em `destaque`. */
  aberta?: boolean;
  /** O nome de quem a marca descreve, se o texto sozinho não bastar para o leitor de tela. */
  nome?: string;
  /** Só para a galeria das peças: força um estado parado ("hover", "foco" ou "apertado"). */
  forcar?: string;
  /** O botão em mãos: a janelinha dela abre embaixo dele e devolve o foco a ele. */
  ref?: Ref<HTMLButtonElement>;
};

/** A marca de estado ("Modelo mudou", "Obras travadas"): etiqueta redonda de 22 px, cinza; aberta, `marcado` e `destaque`. */
export function MarcaDeEstado({ children, aoClicar, aberta, nome, forcar, ref }: PropsDaMarca) {
  if (!aoClicar) {
    return (
      <span className="ap-marca-de-estado" aria-label={nome}>
        {children}
      </span>
    );
  }
  return (
    <button ref={ref} type="button" className="ap-marca-de-estado" aria-haspopup="dialog" aria-expanded={!!aberta} aria-label={nome} data-forcar={forcar} onClick={aoClicar}>
      {children}
    </button>
  );
}
