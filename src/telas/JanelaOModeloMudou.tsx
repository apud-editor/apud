// A janela "o modelo mudou" (parte 4b-3, decisão 4): o modelo de onde o
// trabalho veio ganhou mudanças que mexem no PDF, e a pessoa escolhe o que
// quer neste trabalho. Uma linha por mudança, com a caixa de marcar (marcada:
// aceitar), o antes e o depois, de qual modelo veio e a escolha do trabalho
// que continua valendo por cima. O que ela desmarca fica como está, e o
// Apud não pergunta de novo, a não ser que o modelo mude aquilo outra vez.

import { useState } from "react";
import type { ModeloMudou } from "../modelos/mudou";
import Janela from "./Janela";
import { nomeEntreAspas } from "../percurso/aspas";
import { linhasDoModeloMudou, revisoesParaMostrar } from "./o-modelo-mudou";

interface Props {
  /** O nome do modelo de agora. */
  nomeDoModelo: string;
  mudou: ModeloMudou;
  /** Aplica as mudanças marcadas (as chaves de `aceitas`). Lista vazia: nenhuma, e todas ficam recusadas. */
  aoAplicar: (aceitas: string[]) => void;
  /** "Agora não": fecha a janela sem decidir; o Apud pergunta de novo da próxima vez. */
  aoAdiar: () => void;
}

export default function JanelaOModeloMudou({ nomeDoModelo, mudou, aoAplicar, aoAdiar }: Props) {
  const linhas = linhasDoModeloMudou(mudou);
  const revisoes = revisoesParaMostrar(mudou);
  // Tudo marcado de início: o modelo é de quem o fez, e a pessoa tira o que não quer.
  const [marcadas, setMarcadas] = useState<Set<number>>(() => new Set(linhas.map((_, i) => i)));
  const alternar = (i: number) =>
    setMarcadas((atual) => {
      const novo = new Set(atual);
      if (!novo.delete(i)) novo.add(i);
      return novo;
    });
  const aceitas = () => linhas.flatMap((l, i) => (marcadas.has(i) ? l.chaves : []));

  return (
    <Janela idDoTitulo="titulo-do-modelo-mudou" titulo={`O modelo ${nomeEntreAspas(nomeDoModelo)} mudou`} aoFechar={aoAdiar} classe="janela-do-modelo-mudou" focoInicial="button.primario">
      {revisoes.length > 0 ? (
        <ul className="mm-revisoes">
          {revisoes.map((r) => (
            <li key={r.texto}>
              {r.texto}
              {r.nota && <span className="mm-nota">{r.nota}</span>}
              {r.anteriores && (
                <details className="mm-anteriores">
                  <summary>Ver as anteriores ({r.anteriores.length})</summary>
                  <ul>
                    {r.anteriores.map((a) => (
                      <li key={a.revisao}>
                        <b>Revisão {a.revisao}:</b> {a.nota}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="dica-form">O modelo mudou desde que este trabalho foi feito.</p>
      )}
      <p className="dica-form">
        Marque o que você quer neste trabalho. O que ficar sem marca continua como está, e o Apud não pergunta de novo, a não ser que o modelo mude isso outra vez.
        {mudou.sozinhas > 0 && ` ${mudou.sozinhas === 1 ? "Mais 1 mudança pequena, que não muda o PDF, entra junto." : `Mais ${mudou.sozinhas} mudanças pequenas, que não mudam o PDF, entram junto.`}`}
      </p>
      <ul className="mm-linhas">
        {linhas.map((l, i) => (
          <li key={l.chaves.join("|")} className={`mm-linha ${marcadas.has(i) ? "on" : ""}`}>
            <label>
              <input type="checkbox" checked={marcadas.has(i)} onChange={() => alternar(i)} />
              <span className="mm-corpo">
                <span className="mm-titulo">
                  <b>{l.titulo}</b>
                  <span className="mm-quem">de {nomeEntreAspas(l.quem)}</span>
                </span>
                {l.valores.map((v, k) => (
                  <span key={k} className="mm-valor">
                    {v.rotulo && <span className="mm-rotulo">{v.rotulo}:</span>}
                    <span className="mm-antes">{v.antes}</span>
                    <span className="mm-seta" aria-label="passa a ser">
                      →
                    </span>
                    <span className="mm-depois">{v.depois}</span>
                  </span>
                ))}
                {l.escolhas.map((e) => (
                  <span key={e} className="mm-escolha">
                    {e}
                  </span>
                ))}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="troca-botoes mm-botoes">
        <button type="button" className="btn" onClick={aoAdiar}>
          Agora não
        </button>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn" onClick={() => aoAplicar([])}>
          Recusar todas
        </button>
        <button type="button" className="btn primario" onClick={() => aoAplicar(aceitas())}>
          Aplicar as marcadas
        </button>
      </div>
    </Janela>
  );
}
