// A conferência do que veio de fora (16a): o que ficou como texto simples e o que não veio, com o lugar
// de cada coisa. Serve ao colar ("Ver o que não veio") e à janela de "Novo trabalho a partir de um arquivo".

import type { Conferencia, LinhaDaConferencia } from "../trazer/texto/tradutor";
import { ondeEstava, textoDaOcorrencia } from "../trazer/texto/conferencia";
import Janela from "./Janela";

/** Quantas ocorrências de uma mesma coisa a lista mostra; o resto vira "e mais N". */
const MOSTRAR = 12;

function Linhas({ titulo, linhas }: { titulo: string; linhas: LinhaDaConferencia[] }) {
  if (!linhas.length) return null;
  return (
    <section className="conferencia-grupo">
      <h3 className="gaveta-rotulo">{titulo}</h3>
      <ul className="conferencia-linhas">
        {linhas.map((l) => {
          const textos = l.ocorrencias.map(textoDaOcorrencia).filter(Boolean);
          const n = l.ocorrencias.length;
          return (
            <li key={l.rotulo}>
              <span className="conferencia-rotulo">
                {l.rotulo}
                {n > 1 && <span className="conferencia-quantas">{` · ${n}`}</span>}
              </span>
              {textos.length > 0 && (
                <ul className="conferencia-ocorrencias">
                  {textos.slice(0, MOSTRAR).map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                  {textos.length > MOSTRAR && <li>{`e mais ${textos.length - MOSTRAR}`}</li>}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** As listas da conferência: o que ficou como texto simples, o que não veio e (16f) as sugestões. */
export function ListasDaConferencia({ conferencia }: { conferencia: Conferencia }) {
  return (
    <>
      <Linhas titulo="Não veio" linhas={conferencia.naoVeio} />
      <Linhas titulo="Ficou como texto simples" linhas={conferencia.simples} />
      {/* 16f: as sugestões (a citação escrita à mão que vira citação do Apud, o sumário que sai). */}
      {conferencia.sugestoes.length > 0 && (
        <section className="conferencia-grupo">
          <h3 className="gaveta-rotulo">Sugestões</h3>
          <ul className="conferencia-linhas">
            {conferencia.sugestoes.map((s, i) => (
              <li key={i}>
                <span className="conferencia-rotulo">{s.rotulo}</span>
                {s.perto && (
                  <ul className="conferencia-ocorrencias">
                    <li>{ondeEstava(s.perto)}</li>
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** A janela do "Ver o que não veio", depois de colar. */
export function JanelaDoQueNaoVeio({ conferencia, aoFechar }: { conferencia: Conferencia; aoFechar: () => void }) {
  return (
    <Janela idDoTitulo="titulo-do-que-nao-veio" titulo="O que foi colado" aoFechar={aoFechar} classe="janela-conferencia">
      <div className="conferencia-corpo">
        <ListasDaConferencia conferencia={conferencia} />
      </div>
      <div className="acoes-form">
        <button type="button" className="btn primario" onClick={aoFechar}>
          Fechar
        </button>
      </div>
    </Janela>
  );
}
