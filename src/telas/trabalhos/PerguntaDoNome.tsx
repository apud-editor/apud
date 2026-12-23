// "Já existe um trabalho com este nome" (R14d; decisão do Francisco, 22/12/2026): a pergunta de quando se renomeia um trabalho
// com o nome de outro da mesma pasta. Serve à tela Trabalhos e ao nome do alto do trabalho aberto.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Botao } from "../../pecas/Botao";
import { Janela } from "../../pecas/Janela";
import { nomeEntreAspas } from "../../percurso/aspas";

export type RespostaDoNome = "cancelar" | "substituir" | "manter";

/** O nome que fica, sem o número cair sozinho na linha de baixo. */
const comONumeroJunto = (livre: string) => nomeEntreAspas(livre).replace(/ (\(\d+\)”)$/, "\u00a0$1");

interface Pergunta {
  nome: string;
  /** O nome com o número, se a pessoa mantiver os dois. */
  livre: string;
  /** Quantos já têm o nome. Com mais de um, não há como dizer qual seria substituído: só dá para manter todos. */
  quantos: number;
}

export function JanelaDoNomeRepetido({ nome, livre, quantos, aoResponder }: Pergunta & { aoResponder: (r: RespostaDoNome) => void }) {
  const varios = quantos > 1;
  // O Enter que confirmou o nome, ainda apertado, não responde à pergunta: só uma tecla nova.
  useEffect(() => {
    const segurada = (e: KeyboardEvent) => {
      if (e.repeat && e.key === "Enter") e.preventDefault();
    };
    document.addEventListener("keydown", segurada, true);
    return () => document.removeEventListener("keydown", segurada, true);
  }, []);
  return (
    <Janela
      titulo={varios ? "Já existem trabalhos com este nome" : "Já existe um trabalho com este nome"}
      largura={480}
      aoFechar={() => aoResponder("cancelar")}
      acoes={
        <>
          <Botao altura={36} onClick={() => aoResponder("cancelar")}>
            Cancelar
          </Botao>
          {varios ? null : (
            <Botao altura={36} onClick={() => aoResponder("substituir")}>
              Substituir
            </Botao>
          )}
          <Botao altura={36} variante="principal" data-foco-inicial onClick={() => aoResponder("manter")}>
            {varios ? "Manter todos" : "Manter os dois"}
          </Botao>
        </>
      }
    >
      <p className="em-frase-da-janela">
        {varios
          ? `Mais de um trabalho desta pasta se chama ${nomeEntreAspas(nome)}. Se mantiver todos, este fica ${comONumeroJunto(livre)}.`
          : `${nomeEntreAspas(nome)} já está nesta pasta. Se mantiver os dois, este fica ${comONumeroJunto(livre)}.`}
      </p>
    </Janela>
  );
}

/** A pergunta e a janela dela: `perguntar` espera a resposta (a tela que sai no meio responde "cancelar"). */
export function usePerguntaDoNome(): { perguntar: (p: Pergunta) => Promise<RespostaDoNome>; janela: ReactNode } {
  const [pergunta, setPergunta] = useState<Pergunta | null>(null);
  const responder = useRef<((r: RespostaDoNome) => void) | null>(null);
  const aoResponder = useCallback((r: RespostaDoNome) => {
    const f = responder.current;
    responder.current = null;
    setPergunta(null);
    f?.(r);
  }, []);
  const perguntar = useCallback(
    (p: Pergunta) =>
      new Promise<RespostaDoNome>((resolver) => {
        responder.current?.("cancelar");
        responder.current = resolver;
        setPergunta(p);
      }),
    [],
  );
  useEffect(() => () => aoResponder("cancelar"), [aoResponder]);
  return { perguntar, janela: pergunta ? <JanelaDoNomeRepetido {...pergunta} aoResponder={aoResponder} /> : null };
}
