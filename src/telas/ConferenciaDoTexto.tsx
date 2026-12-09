// A conferência do que veio de fora (16a): o que ficou como texto simples e o que não veio, com o lugar
// de cada coisa. Serve ao colar ("Ver o que não veio") e à janela de "Novo trabalho a partir de um arquivo".

import type { Conferencia, LinhaDaConferencia } from "../trazer/texto/tradutor";
import { sugestaoNaTela, textoDaOcorrencia } from "../trazer/texto/conferencia";
import type { SugestaoDaConferencia } from "../trazer/texto/reconhecer";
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

/** A escolha das sugestões (16f): as marcadas e o ponto até onde o começo do arquivo é ignorado. */
export interface EscolhaDasSugestoes {
  marcadas: ReadonlySet<string>;
  /** O último bloco do começo ignorado, quando a pessoa escolheu outro ponto. */
  ate?: number;
  aoMudar: (marcadas: ReadonlySet<string>, ate?: number) => void;
}

/** As sugestões escolhidas, prontas para aplicar (o começo ignorado até o ponto escolhido). */
export function sugestoesEscolhidas(sugestoes: readonly SugestaoDaConferencia[], e: Pick<EscolhaDasSugestoes, "marcadas" | "ate">): SugestaoDaConferencia[] {
  return sugestoes.filter((s) => e.marcadas.has(s.id)).map((s) => (s.tipo === "ignorar" && e.ate !== undefined ? { ...s, ate: e.ate } : s));
}

/** As sugestões a confirmar (16f): uma linha por sugestão, com a caixinha, e "Marcar todas", como na tela de conferir as obras. */
function Sugestoes({ sugestoes, escolha }: { sugestoes: readonly SugestaoDaConferencia[]; escolha?: EscolhaDasSugestoes }) {
  if (!sugestoes.length) return null;
  const todas = !!escolha && sugestoes.every((s) => escolha.marcadas.has(s.id));
  const marcar = (id: string, sim: boolean) => {
    if (!escolha) return;
    const novas = new Set(escolha.marcadas);
    if (sim) novas.add(id);
    else novas.delete(id);
    escolha.aoMudar(novas, escolha.ate);
  };
  return (
    <section className="conferencia-grupo">
      <div className="conferencia-topo">
        <h3 className="gaveta-rotulo">{`Sugestões (${sugestoes.length})`}</h3>
        {escolha && (
          <button type="button" className="mini" onClick={() => escolha.aoMudar(todas ? new Set() : new Set(sugestoes.map((s) => s.id)), escolha.ate)}>
            {todas ? "Desmarcar todas" : "Marcar todas"}
          </button>
        )}
      </div>
      <ul className="conferencia-linhas">
        {sugestoes.map((s) => {
          const tela = sugestaoNaTela(s);
          const idDaCaixa = `sugestao-${s.id}`;
          return (
            <li key={s.id} className="conferencia-sugestao">
              {escolha && <input id={idDaCaixa} type="checkbox" className="trazer-caixa" checked={escolha.marcadas.has(s.id)} onChange={(ev) => marcar(s.id, ev.target.checked)} />}
              <span className="conferencia-sugestao-texto">
                <label htmlFor={escolha ? idDaCaixa : undefined} className="conferencia-rotulo">
                  {tela.rotulo}
                </label>
                {s.tipo === "ignorar" && escolha ? (
                  <select
                    className="conferencia-ate"
                    aria-label="Ignorar até"
                    value={escolha.ate ?? s.ate}
                    onChange={(ev) => escolha.aoMudar(new Set([...escolha.marcadas, s.id]), Number(ev.target.value))}
                  >
                    {s.pontos.map((p) => (
                      <option key={p.ate} value={p.ate}>
                        {`“${p.texto}”`}
                      </option>
                    ))}
                  </select>
                ) : (
                  tela.texto && <span className="conferencia-texto-sugerido">{`“${tela.texto}”`}</span>
                )}
                {(tela.detalhes?.length || s.perto) && (
                  <ul className="conferencia-ocorrencias">
                    {tela.detalhes?.slice(0, MOSTRAR).map((d) => <li key={d}>{d}</li>)}
                    {(tela.detalhes?.length ?? 0) > MOSTRAR && <li>{`e mais ${tela.detalhes!.length - MOSTRAR}`}</li>}
                    {!tela.detalhes && s.perto && <li>{`antes de “${s.perto}”`}</li>}
                  </ul>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** As listas da conferência: o que ficou como texto simples, o que não veio e (16f) as sugestões. */
export function ListasDaConferencia({ conferencia, escolha }: { conferencia: Conferencia; escolha?: EscolhaDasSugestoes }) {
  return (
    <>
      <Sugestoes sugestoes={conferencia.sugestoes} escolha={escolha} />
      <Linhas titulo="Não veio" linhas={conferencia.naoVeio} />
      <Linhas titulo="Ficou como texto simples" linhas={conferencia.simples} />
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
