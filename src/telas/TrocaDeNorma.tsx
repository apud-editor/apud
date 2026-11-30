import { useEffect, useRef, useState } from "react";
import type { TipoDaAbertura } from "../documento/modelo";
import { prenderTab } from "../editor/foco";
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
 * (marcado para pôr). Nada muda sem a pessoa escolher.
 */
export default function TrocaDeNorma({ pergunta, aoAplicar, aoManter }: Props) {
  const janela = useRef<HTMLDivElement>(null);
  // O que perderia algo além do texto (a arrumação de uma folha, a ficha posta) começa desmarcado.
  const [tirar, setTirar] = useState(() => new Set(pergunta.naoPede.filter((i) => !i.perde).map((i) => i.tipo)));
  const [por, setPor] = useState(() => new Set(pergunta.comecaCom.map((i) => i.tipo)));
  const quem = quemPede(pergunta.norma);

  useEffect(() => {
    janela.current?.querySelector<HTMLElement>("button.primario")?.focus();
    const aoApertar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        aoManter();
      }
      if (ev.key === "Tab" && !ev.altKey && !ev.ctrlKey && !ev.metaKey && janela.current && prenderTab(janela.current, ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };
    document.addEventListener("keydown", aoApertar, true);
    return () => document.removeEventListener("keydown", aoApertar, true);
  }, [aoManter]);

  const alternar = (conjunto: Set<TipoDaAbertura>, mudar: (s: Set<TipoDaAbertura>) => void, t: TipoDaAbertura) => {
    const novo = new Set(conjunto);
    if (novo.has(t)) novo.delete(t);
    else novo.add(t);
    mudar(novo);
  };

  return (
    <div className="janela-fundo">
      <div ref={janela} className="janela-citacao troca-de-norma" role="dialog" aria-modal="true" aria-labelledby="titulo-da-troca" aria-describedby="explica-a-troca">
        <h2 id="titulo-da-troca">O trabalho agora segue a {pergunta.norma}</h2>
        <p id="explica-a-troca" className="dica-form">
          A norma é um ponto de partida: o que estiver na Abertura sai no PDF em qualquer norma. Escolha o que mudar.
        </p>
        {pergunta.naoPede.length > 0 && (
          <fieldset className="grupo-form">
            <legend>{quem} não pede estes elementos. Tirar da abertura? O texto escrito fica guardado e volta com “Adicionar à abertura”.</legend>
            {pergunta.naoPede.map((i) => (
              <label key={i.tipo} className="troca-item">
                <input type="checkbox" checked={tirar.has(i.tipo)} onChange={() => alternar(tirar, setTirar, i.tipo)} />
                <span>
                  {i.rotulo}
                  {i.perde && <span className="troca-perde"> · {i.perde}</span>}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {pergunta.comecaCom.length > 0 && (
          <fieldset className="grupo-form">
            <legend>Num trabalho novo deste tipo, {quem.replace(/^A /, "a ").replace(/^O /, "o ")} já vem com estes. Pôr na abertura?</legend>
            {pergunta.comecaCom.map((i) => (
              <label key={i.tipo} className="troca-item">
                <input type="checkbox" checked={por.has(i.tipo)} onChange={() => alternar(por, setPor, i.tipo)} />
                {i.rotulo}
              </label>
            ))}
          </fieldset>
        )}
        <div className="troca-botoes">
          <button type="button" className="btn" onClick={aoManter}>
            Deixar como está
          </button>
          <button type="button" className="btn primario" onClick={() => aoAplicar([...tirar], [...por])}>
            Aplicar
          </button>
        </div>
      </div>
    </div>
  );
}
