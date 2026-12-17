// "Ampliar" na Prévia (R6e). A Prévia sempre abre nos 560 px (ou como camada, abaixo de 1360 px), mesmo que tenha sido
// ampliada antes (pendência 7): o Apud não lembra a ampliação. Fechar a Prévia, ou abrir outro painel no lugar dela, desfaz o
// "Ampliar".

import { useCallback, useEffect, useState } from "react";
import { ampliacaoDaPrevia, type Ampliacao } from "./lugar-do-texto";

export interface AmpliacaoDaPrevia {
  /** Como a página está ampliada agora ("real", "no-lugar"), ou null. */
  ampliacao: Ampliacao | null;
  /** O botão "Ampliar" / "Reduzir". */
  alternar: () => void;
  reduzir: () => void;
}

/** `previaAberta`: a Prévia é o painel aberto agora. `janela`: a largura da janela. */
export function useAmpliacaoDaPrevia(previaAberta: boolean, janela: number): AmpliacaoDaPrevia {
  const [ampliada, setAmpliada] = useState(false);
  useEffect(() => {
    if (!previaAberta) setAmpliada(false);
  }, [previaAberta]);
  const alternar = useCallback(() => setAmpliada((a) => !a), []);
  const reduzir = useCallback(() => setAmpliada(false), []);
  return { ampliacao: ampliacaoDaPrevia(janela, previaAberta && ampliada), alternar, reduzir };
}
