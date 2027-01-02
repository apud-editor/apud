// O Editor de modelo (4b-6a) usa as mesmas telas do trabalho (a janelinha do ⚙,
// o painel completo, o ⚙ das peças), com o documento de exemplo. Quando elas
// estão dentro dele, este contexto diz isso: tudo muda o modelo (não há "só
// este"), o que o modelo escreve aparece como "Alterado", e "Voltar" volta ao
// modelo de cima.

import { createContext, useContext } from "react";
import type { Imagem } from "../documento/modelo";

export interface EdicaoDoModelo {
  /** O nome do modelo que está sendo editado: os valores dele dizem que vêm dele (ValorNoModelo.de). */
  nome: string;
  /** O nome do modelo de cima ("APA"), para "Voltar ao da APA". */
  nomeDeCima: string;
  /** A logo nova do modelo (4b-6c): "+ Logo" e "Trocar a imagem" na capa do exemplo mudam a logo do modelo (ou a segunda, R27o-4). Null tira. */
  aoTrocarLogo?: (imagem: Imagem | null, qual?: "logo" | "segundaLogo") => void;
}

export const EdicaoDoModeloContexto = createContext<EdicaoDoModelo | null>(null);

/** Null fora do Editor de modelo. */
export const useEdicaoDoModelo = () => useContext(EdicaoDoModeloContexto);

/** "o trabalho sai da norma neste ponto" dito para um modelo. */
export const avisoParaOModelo = (aviso: string) => aviso.replace("o trabalho sai da norma", "o modelo sai da norma");
