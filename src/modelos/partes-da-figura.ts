// A letra das partes de uma figura (R26b): "(a)", "a)", "a" ou "A", como o modelo pede. A letra é a ordem da parte na
// figura, e não se guarda em lugar nenhum: a tela, o PDF, o Word, o Markdown e a referência cruzada a contam por aqui.

import type { LETRAS_DAS_PARTES } from "./elementos";
import { numeroEmLetra } from "./algarismos";
import { valorEfetivo } from "./herdar";
import type { ModeloResolvido } from "./tipos";

export type FormaDaLetra = (typeof LETRAS_DAS_PARTES)[number];

const ELEMENTO = "ilustracoes.figura";

/** O que o modelo diz das partes de uma figura. */
export interface FormaDasPartes {
  letra: FormaDaLetra;
  /** A letra e a legenda de cada parte em cima da imagem dela, e não embaixo. */
  emCima: boolean;
}

export const formaDasPartes = (modelo: ModeloResolvido): FormaDasPartes => ({
  letra: (valorEfetivo(modelo, ELEMENTO, "letra das partes")?.texto as FormaDaLetra | undefined) ?? "(a)",
  emCima: valorEfetivo(modelo, ELEMENTO, "lugar da letra e da legenda")?.texto === "em cima",
});

/** A letra sozinha da parte `i` (a partir de 0), como a referência cruzada a escreve depois do número: "b". */
export const letraDaParte = (forma: Pick<FormaDasPartes, "letra">, i: number): string => (forma.letra === "A maiúscula" ? numeroEmLetra(i + 1) : numeroEmLetra(i + 1).toLowerCase());

/** A letra como sai na figura: "(b)", "b)", "b" ou "B". */
export function letraNaFigura(forma: Pick<FormaDasPartes, "letra">, i: number): string {
  const letra = letraDaParte(forma, i);
  return forma.letra === "(a)" ? `(${letra})` : forma.letra === "a)" ? `${letra})` : letra;
}
