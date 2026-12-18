import { useState } from "react";
import type { TipoDaAbertura } from "../documento/modelo";
import { Botao } from "../pecas/Botao";
import { Janela } from "../pecas/Janela";
import { Selecionar } from "../pecas/Selecionar";
import { quemPede } from "./abertura";
import type { PerguntaDaTroca } from "./troca-de-norma";

interface Props {
  pergunta: PerguntaDaTroca;
  /** A resposta: o que tirar da abertura (o texto fica guardado) e o que pôr. */
  aoAplicar: (tirar: TipoDaAbertura[], por: TipoDaAbertura[]) => void;
  /** "Deixar como está" (e Esc): nada muda; tudo continua saindo no PDF. */
  aoManter: () => void;
}

/**
 * A pergunta depois de trocar a norma (paridade entre as normas): o que a nova
 * norma não pede (marcado para tirar) e o que ela põe num trabalho novo
 * (marcado para pôr). Nada muda sem a pessoa escolher. (R6m-1: na peça `Janela`; os círculos são os de "Selecionar".)
 */
export default function TrocaDeNorma({ pergunta, aoAplicar, aoManter }: Props) {
  // O que perderia algo além do texto (a arrumação de uma folha, a ficha posta) começa desmarcado.
  const [tirar, setTirar] = useState(() => new Set(pergunta.naoPede.filter((i) => !i.perde).map((i) => i.tipo)));
  const [por, setPor] = useState(() => new Set(pergunta.comecaCom.map((i) => i.tipo)));
  const quem = quemPede(pergunta.norma);

  const alternar = (conjunto: Set<TipoDaAbertura>, mudar: (s: Set<TipoDaAbertura>) => void, t: TipoDaAbertura) => {
    const novo = new Set(conjunto);
    if (novo.has(t)) novo.delete(t);
    else novo.add(t);
    mudar(novo);
  };

  return (
    <Janela
      titulo={`O trabalho agora segue a ${pergunta.norma}`}
      aoFechar={aoManter}
      largura={560}
      acoes={
        <>
          <Botao altura={36} onClick={aoManter}>
            Deixar como está
          </Botao>
          <Botao altura={36} variante="principal" data-foco-inicial onClick={() => aoAplicar([...tirar], [...por])}>
            Aplicar
          </Botao>
        </>
      }
    >
      <div className="je-form">
        <p className="je-explica" id="explica-a-troca">
          A norma é um ponto de partida: o que estiver na Abertura sai no PDF em qualquer norma. Escolha o que mudar.
        </p>
        {pergunta.naoPede.length > 0 && (
          <fieldset className="je-grupo">
            <legend className="je-pergunta">{quem} não pede estes elementos. Tirar da abertura? O texto escrito fica guardado e volta com “Adicionar à abertura”.</legend>
            {pergunta.naoPede.map((i) => (
              <label key={i.tipo} className="je-item">
                <Selecionar nome={i.rotulo} marcado={tirar.has(i.tipo)} aoMudar={() => alternar(tirar, setTirar, i.tipo)} />
                <span>
                  {i.rotulo}
                  {i.perde && <span className="je-item__perde"> · {i.perde}</span>}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {pergunta.comecaCom.length > 0 && (
          <fieldset className="je-grupo">
            <legend className="je-pergunta">Num trabalho novo deste tipo, {quem.replace(/^A /, "a ").replace(/^O /, "o ")} já vem com estes. Pôr na abertura?</legend>
            {pergunta.comecaCom.map((i) => (
              <label key={i.tipo} className="je-item">
                <Selecionar nome={i.rotulo} marcado={por.has(i.tipo)} aoMudar={() => alternar(por, setPor, i.tipo)} />
                <span>{i.rotulo}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
    </Janela>
  );
}
