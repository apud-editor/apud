// A janela "as obras mudaram" (5e-2), no jeito de "o modelo mudou": uma obra
// deste trabalho foi corrigida em outro trabalho (a biblioteca guardou a
// correção) e a pessoa escolhe, obra por obra, o que quer neste trabalho. Tudo
// vem marcado; o que ela desmarca continua como está, e o Apud só pergunta de
// novo se a obra mudar outra vez.

import { useState } from "react";
import Janela from "./Janela";
import { CAMPOS_POR_OBRA, type LinhaDaObraQueMudou } from "./obras-mudaram";

interface Props {
  linhas: readonly LinhaDaObraQueMudou[];
  /** Atualiza as marcadas (os códigos delas no trabalho). Lista vazia: nenhuma, e todas continuam como estão. */
  aoAtualizar: (marcadas: string[]) => void;
  /** "Agora não": fecha sem decidir; o Apud pergunta de novo da próxima vez. */
  aoAdiar: () => void;
}

export default function JanelaAsObrasMudaram({ linhas, aoAtualizar, aoAdiar }: Props) {
  const [marcadas, setMarcadas] = useState<Set<string>>(() => new Set(linhas.map((l) => l.obra)));
  const alternar = (obra: string) =>
    setMarcadas((atual) => {
      const novo = new Set(atual);
      if (!novo.delete(obra)) novo.add(obra);
      return novo;
    });

  return (
    <Janela idDoTitulo="titulo-das-obras-mudaram" titulo={linhas.length === 1 ? "Uma obra mudou na biblioteca" : "As obras mudaram na biblioteca"} aoFechar={aoAdiar} classe="janela-do-modelo-mudou" focoInicial="button.primario">
      <p className="dica-form">Marque o que você quer atualizar neste trabalho. O que ficar sem marca continua como está.</p>
      <ul className="mm-linhas">
        {linhas.map((l) => {
          const mostradas = l.mudancas.slice(0, CAMPOS_POR_OBRA);
          const resto = l.mudancas.length - mostradas.length;
          return (
            <li key={l.obra} className={`mm-linha ${marcadas.has(l.obra) ? "on" : ""}`}>
              <label>
                <input type="checkbox" checked={marcadas.has(l.obra)} onChange={() => alternar(l.obra)} />
                <span className="mm-corpo">
                  <span className="mm-titulo">
                    <b>{l.titulo}</b>
                    <span className="mm-quem">{l.nome}</span>
                  </span>
                  {mostradas.map((m) => (
                    <span key={m.campo} className="mm-valor">
                      <span className="mm-rotulo">{m.rotulo}:</span>
                      <span className="mm-antes">{m.antes}</span>
                      <span className="mm-seta" aria-label="passa a ser">
                        →
                      </span>
                      <span className="mm-depois">{m.depois}</span>
                    </span>
                  ))}
                  {resto > 0 && <span className="mm-escolha">e mais {resto === 1 ? "1 campo" : `${resto} campos`}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="troca-botoes mm-botoes">
        <button type="button" className="btn" onClick={aoAdiar}>
          Agora não
        </button>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn" onClick={() => aoAtualizar([])}>
          Manter as deste trabalho
        </button>
        <button type="button" className="btn primario" onClick={() => aoAtualizar([...marcadas])}>
          Atualizar as marcadas
        </button>
      </div>
    </Janela>
  );
}
