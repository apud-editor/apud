// A pergunta "Qual página entra na figura?" (R27e-2), de um arquivo em um: dois PDFs soltos um atrás do outro esperam a vez, e
// nenhum se perde.

import { useCallback, useEffect, useRef, useState } from "react";
import type { PdfParaEscolher } from "./figura-em-pdf";

interface Pedido {
  pdf: PdfParaEscolher;
  /** Muda a cada pergunta: a janela do arquivo seguinte recomeça na primeira página. */
  vez: number;
}

export interface PerguntaDaPagina {
  /** O arquivo que está perguntando agora. */
  pedido: Pedido | null;
  /** Entra na fila. A página escolhida, ou nulo se a pessoa desistiu ou saiu do texto. */
  perguntar: (pdf: PdfParaEscolher) => Promise<number | null>;
  responder: (pagina: number | null) => void;
  /** Se há um arquivo perguntando, ou esperando a vez: o cursor fica na janela, e não volta para o texto. */
  haPergunta: () => boolean;
}

/** `aoPerguntar`: chegou a vez de um arquivo, e a janela vai abrir. */
export function usePerguntaDaPagina(aoPerguntar?: () => void): PerguntaDaPagina {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const vez = useRef(0);
  const esperando = useRef(0);
  const saiu = useRef(false);
  const aberta = useRef<((pagina: number | null) => void) | null>(null);
  const avisar = useRef(aoPerguntar);
  avisar.current = aoPerguntar;
  const responder = useCallback((pagina: number | null) => {
    const responderAEsta = aberta.current;
    aberta.current = null;
    setPedido(null);
    responderAEsta?.(pagina);
  }, []);
  const perguntar = useCallback((pdf: PdfParaEscolher) => {
    esperando.current++;
    const resposta = fila.current.then(() => {
      if (saiu.current) return null;
      avisar.current?.();
      return new Promise<number | null>((certo) => {
        aberta.current = certo;
        setPedido({ pdf, vez: ++vez.current });
      });
    });
    fila.current = resposta;
    void resposta.then(() => esperando.current--);
    return resposta;
  }, []);
  useEffect(() => {
    saiu.current = false;
    return () => {
      saiu.current = true;
      aberta.current?.(null);
      aberta.current = null;
    };
  }, []);
  const haPergunta = useCallback(() => esperando.current > 0, []);
  return { pedido, perguntar, responder, haPergunta };
}
