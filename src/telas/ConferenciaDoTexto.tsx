// A conferência do que veio de fora (16a): o que ficou como texto simples e o que não veio, com o lugar
// de cada coisa. Serve ao colar ("Ver o que não veio") e à janela de "Novo trabalho a partir de um arquivo".
// Refeita na R6m-2 com as peças (Janela, Selecionar, Botao, menu): a lógica (as sugestões, o ponto do "ignorar até") é a de
// antes; mudou só o desenho. A nota (R6m-1) usa `ListasDaConferencia` dentro do `.conferencia-corpo`, que continua.

import { useState } from "react";
import type { Conferencia, LinhaDaConferencia } from "../trazer/texto/tradutor";
import { sugestaoNaTela, textoDaOcorrencia } from "../trazer/texto/conferencia";
import type { SugestaoDaConferencia } from "../trazer/texto/reconhecer";
import { Botao } from "../pecas/Botao";
import { BotaoDeMenu } from "../pecas/Menu";
import { Janela } from "../pecas/Janela";
import { Selecionar } from "../pecas/Selecionar";
import { Etiqueta } from "../pecas/Etiqueta";
import Icone from "../pecas/Icone";

/** Quantas ocorrências de uma mesma coisa a lista mostra; o resto vira "e mais N". */
const MOSTRAR = 12;

/**
 * "Não veio" e "Ficou como texto simples" (polimento da R6m-2): é informação, não ação, então cada coisa é uma linha recolhida,
 * com a seta e quantas vezes aconteceu; clicar abre os lugares. A primeira do primeiro grupo vem aberta, de exemplo.
 */
function Linhas({ titulo, linhas, abrirAPrimeira = false }: { titulo: string; linhas: LinhaDaConferencia[]; abrirAPrimeira?: boolean }) {
  if (!linhas.length) return null;
  return (
    <section className="cf-grupo">
      <h3 className="cf-secao">{titulo}</h3>
      <ul className="cf-linhas">
        {linhas.map((l, indice) => {
          const textos = l.ocorrencias.map(textoDaOcorrencia).filter(Boolean);
          const n = l.ocorrencias.length;
          const cabeca = (
            <>
              {textos.length > 0 ? <Icone nome="seta-direita" tamanho={15} className="cf-seta" /> : <span className="cf-seta" />}
              <span className="cf-nome">{l.rotulo}</span>
              <Etiqueta>{String(n)}</Etiqueta>
            </>
          );
          return (
            <li key={l.rotulo} className="cf-linha">
              {textos.length > 0 ? (
                <details className="cf-detalhes" open={abrirAPrimeira && indice === 0}>
                  <summary className="cf-cabeca">{cabeca}</summary>
                  <ul className="cf-ocorrencias">
                    {textos.slice(0, MOSTRAR).map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                    {textos.length > MOSTRAR && <li>{`e mais ${textos.length - MOSTRAR}`}</li>}
                  </ul>
                </details>
              ) : (
                <div className="cf-cabeca">{cabeca}</div>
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
    // As sugestões são o que se faz: ficam num quadro próprio, no alto (polimento da R6m-2).
    <section className="cf-grupo cf-sugestoes">
      <div className="cf-topo">
        <h3 className="cf-rotulo">{sugestoes.length === 1 ? "1 sugestão" : `${sugestoes.length} sugestões`}</h3>
        {escolha && (
          <Botao variante="quieto" altura={24} onClick={() => escolha.aoMudar(todas ? new Set() : new Set(sugestoes.map((s) => s.id)), escolha.ate)}>
            {todas ? "Desmarcar todas" : "Marcar todas"}
          </Botao>
        )}
      </div>
      <ul className="cf-linhas">
        {sugestoes.map((s) => {
          const tela = sugestaoNaTela(s);
          return (
            <li key={s.id} className="cf-sugestao">
              {escolha && <Selecionar nome={tela.rotulo} marcado={escolha.marcadas.has(s.id)} aoMudar={(m) => marcar(s.id, m)} />}
              <span className="cf-sugestao__texto">
                <span className="cf-nome">{tela.rotulo}</span>
                {s.tipo === "ignorar" && escolha ? (
                  <PontoDoIgnorar sugestao={s} ate={escolha.ate ?? s.ate} aoEscolher={(p) => escolha.aoMudar(new Set([...escolha.marcadas, s.id]), p)} />
                ) : (
                  tela.texto && <span className="cf-sugerido">{`“${tela.texto}”`}</span>
                )}
                {(tela.detalhes?.length || s.perto) && (
                  <ul className="cf-ocorrencias">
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

/** O ponto do "ignorar até" (o nome da sugestão já termina em "até"): o botão mostra o ponto de agora e abre a lista dos pontos (o marcado leva o ✓). */
function PontoDoIgnorar({ sugestao, ate, aoEscolher }: { sugestao: Extract<SugestaoDaConferencia, { tipo: "ignorar" }>; ate: number; aoEscolher: (ate: number) => void }) {
  const agora = sugestao.pontos.find((p) => p.ate === ate) ?? sugestao.pontos[0];
  return (
    <span className="cf-ate">
      <BotaoDeMenu
        texto={agora ? `“${agora.texto}”` : "Escolher"}
        nome="Ignorar até"
        itens={() => sugestao.pontos.map((p) => ({ tipo: "item" as const, id: String(p.ate), rotulo: `“${p.texto}”`, marcado: p.ate === ate, aoEscolher: () => aoEscolher(p.ate) }))}
      />
    </span>
  );
}

/** As listas da conferência: o que ficou como texto simples, o que não veio e (16f) as sugestões. */
export function ListasDaConferencia({ conferencia, escolha }: { conferencia: Conferencia; escolha?: EscolhaDasSugestoes }) {
  return (
    <>
      <Sugestoes sugestoes={conferencia.sugestoes} escolha={escolha} />
      <Linhas titulo="Não veio" linhas={conferencia.naoVeio} abrirAPrimeira />
      <Linhas titulo="Ficou como texto simples" linhas={conferencia.simples} abrirAPrimeira={!conferencia.naoVeio.length} />
    </>
  );
}

/**
 * A janela do "Ver o que não veio", depois de colar. Com as sugestões do trecho colado (16f-2), a mesma lista de
 * caixinhas da conferência ao abrir um arquivo (nenhuma marcada, "Marcar todas"), e "Aplicar N sugestões".
 * `aoAplicar` devolve falso quando o trecho colado mudou e as sugestões não valem mais.
 */
export function JanelaDoQueNaoVeio({ conferencia, aoFechar, aoAplicar }: { conferencia: Conferencia; aoFechar: () => void; aoAplicar?: (escolhidas: SugestaoDaConferencia[]) => boolean }) {
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(() => new Set());
  const [ate, setAte] = useState<number | undefined>(undefined);
  const [mudou, setMudou] = useState(false);
  const comSugestoes = !!aoAplicar && conferencia.sugestoes.length > 0;
  const escolha: EscolhaDasSugestoes | undefined = comSugestoes
    ? {
        marcadas,
        ate,
        aoMudar: (m, a) => {
          setMarcadas(m);
          setAte(a);
        },
      }
    : undefined;
  const aplicar = () => {
    if (!aoAplicar) return;
    if (!aoAplicar(sugestoesEscolhidas(conferencia.sugestoes, { marcadas, ate }))) setMudou(true);
  };
  return (
    <Janela
      titulo="O que foi colado"
      aoFechar={aoFechar}
      largura={560}
      // O pé diz quantas estão marcadas (polimento da R6m-2); sem nenhuma, o que fazer para aplicar.
      frase={comSugestoes ? (marcadas.size === 0 ? "Marque o que quer aplicar" : marcadas.size === 1 ? "1 marcada" : `${marcadas.size} marcadas`) : undefined}
      acoes={
        comSugestoes ? (
          <>
            <Botao altura={36} onClick={aoFechar}>
              Fechar
            </Botao>
            <Botao altura={36} variante="principal" disabled={!marcadas.size || mudou} onClick={aplicar}>
              {marcadas.size === 0 ? "Aplicar" : marcadas.size === 1 ? "Aplicar 1 sugestão" : `Aplicar ${marcadas.size} sugestões`}
            </Botao>
          </>
        ) : (
          <Botao altura={36} variante="principal" onClick={aoFechar}>
            Fechar
          </Botao>
        )
      }
    >
      <div className="conferencia-corpo cf-corpo">
        <ListasDaConferencia conferencia={comSugestoes ? conferencia : { ...conferencia, sugestoes: [] }} escolha={escolha} />
        {mudou && (
          <p className="cf-erro" role="alert">
            O trecho colado mudou depois do colar: as sugestões não valem mais.
          </p>
        )}
      </div>
    </Janela>
  );
}
