// A troca de tela (R14e): com `startViewTransition`, a tela antiga some e a nova aparece subindo. O estilo está em
// src/estilo/movimentos.css e lê o tipo da troca no atributo `data-transicao` do <html>. Onde o navegador não tem a
// transição, ou com o movimento reduzido, a troca é a de sempre.

import { flushSync } from "react-dom";
import { semMovimento } from "./movimento";

/** "aba": entre Trabalhos, Modelos e Biblioteca (a barra fica parada). "tela": abrir um trabalho e voltar. */
export type TipoDeTroca = "aba" | "tela";

type ComTransicao = Document & { startViewTransition?: (troca: () => void) => { ready: Promise<void>; finished: Promise<void> } };

// Uma troca pedida com outra ainda no meio passa na frente: só a última tira o atributo.
let atual = 0;

export function trocarComTransicao(tipo: TipoDeTroca, troca: () => void): void {
  const doc = document as ComTransicao;
  if (!doc.startViewTransition || semMovimento()) return troca();
  const esta = ++atual;
  doc.documentElement.setAttribute("data-transicao", tipo);
  const fim = () => {
    if (esta === atual) doc.documentElement.removeAttribute("data-transicao");
  };
  const transicao = doc.startViewTransition(() => flushSync(troca));
  transicao.ready.catch(() => {});
  void transicao.finished.then(fim, fim);
}
