// A aba "Biblioteca" da gaveta (5e-2; refeita na R6j): as obras da biblioteca da pessoa que
// este trabalho ainda não tem, com a busca, o "usada em" e o botão "Usar". Em "Selecionar",
// várias entram de uma vez (M-48), pelo cartão do pé, como na aba "Neste trabalho". Quando o arquivo da biblioteca não abre (estragado, ou de um Apud
// mais novo), a aba diz isso e oferece refazê-la a partir dos trabalhos.
//
// As contas estão em src/biblioteca (buscarNaBiblioteca, usadaEm,
// trazerParaOTrabalho); esta tela só as liga. Um pedido de escolha do Francisco
// (02/12/2026): a biblioteca é uma aba da gaveta, e o "@" continua só com as
// obras do trabalho.

import { CampoDeBusca } from "../pecas/CampoDeBusca";
import { useEffect, useMemo, useState } from "react";
import { novoIdDeReferencia, type Referencia } from "../documento/modelo";
import { buscarNaBiblioteca, trazerParaOTrabalho, usadaEm, type Biblioteca, type ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { comOTrabalhoAberto, type TrabalhoAberto, type TrabalhoDaPasta } from "../biblioteca/dos-trabalhos";
import type { EstadoDaBiblioteca, LojaDaBiblioteca } from "../biblioteca/guardada";
import { buscarReferencias, nomeNaLista, ordenarParaGaveta, resumoDaReferencia } from "../referencias/lista";
import { AbelhaDaEspera } from "../marca/Marca";
import BibliotecaIndisponivel from "./BibliotecaIndisponivel";
import { useEspera } from "../marca/espera";
import { fraseDeUsadaEm } from "./biblioteca-da-gaveta";
import { Botao } from "../pecas/Botao";
import { Etiqueta } from "../pecas/Etiqueta";
import { Selecionar } from "../pecas/Selecionar";
import { Vazio } from "../pecas/Vazio";

interface Props {
  loja: LojaDaBiblioteca;
  estado: EstadoDaBiblioteca | null;
  biblioteca: Biblioteca | null;
  /** O trabalho aberto, como a tela o tem agora. */
  aberto: TrabalhoAberto;
  /** Lê os trabalhos da pasta (os testes trocam; no programa, a pasta de verdade). */
  lerTrabalhos: () => Promise<TrabalhoDaPasta[]>;
  /** As obras da biblioteca entram neste trabalho (já com o código do trabalho e a ligação). */
  aoTrazer: (obras: Referencia[]) => void;
}

const plural = (n: number) => (n === 1 ? "1 obra" : `${n} obras`);

export default function BibliotecaNaGaveta({ loja, estado, biblioteca, aberto, lerTrabalhos, aoTrazer }: Props) {
  const [busca, setBusca] = useState("");
  // Os trabalhos da pasta, lidos uma vez ao abrir a aba (o aberto entra com o que está na tela).
  const [lidos, setLidos] = useState<TrabalhoDaPasta[] | null>(null);
  const esperaDosTrabalhos = useEspera(lidos === null);
  const [trouxe, setTrouxe] = useState<string | null>(null);
  const [feito, setFeito] = useState<{ obras: number; copia: string } | null>(null);
  const [selecionando, setSelecionando] = useState(false);
  const [escolhidas, setEscolhidas] = useState<ReadonlySet<string>>(new Set());

  // Lê uma vez, ao abrir a aba. Sem conseguir ler a pasta, a aba segue só com o trabalho aberto.
  useEffect(() => {
    let vivo = true;
    lerTrabalhos().then(
      (l) => vivo && setLidos(l),
      () => vivo && setLidos([]),
    );
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doTrabalho = useMemo(() => ({ criadoEm: aberto.criadoEm, referencias: aberto.referencias }), [aberto.criadoEm, aberto.referencias]);
  const { arquivo, nome, criadoEm, referencias } = aberto;
  const usadas = useMemo(
    () => (biblioteca && lidos ? usadaEm(biblioteca, comOTrabalhoAberto(lidos, { arquivo, nome, criadoEm, referencias })) : new Map<string, string[]>()),
    [biblioteca, lidos, arquivo, nome, criadoEm, referencias],
  );
  const vistas = useMemo(() => (biblioteca ? buscarNaBiblioteca(biblioteca, doTrabalho, busca) : []), [biblioteca, doTrabalho, busca]);
  // As obras do trabalho que a busca acha (R9b, W17): a aba lista só as que faltam, e a pessoa fica sabendo que a buscada já está aqui.
  const jaNoTrabalho = useMemo(() => (busca.trim() ? ordenarParaGaveta(buscarReferencias([...aberto.referencias], busca)) : []), [aberto.referencias, busca]);
  const todasForaDoTrabalho = useMemo(() => (biblioteca ? buscarNaBiblioteca(biblioteca, doTrabalho, "").length : 0), [biblioteca, doTrabalho]);

  /** As obras entram juntas: cada uma ganha um código que não colide com o das que entraram antes dela. */
  const usar = (obras: readonly ObraDaBiblioteca[]) => {
    const entraram: Referencia[] = [];
    for (const o of obras) entraram.push(trazerParaOTrabalho(o, [...aberto.referencias, ...entraram], (existentes) => novoIdDeReferencia(existentes)).obra);
    if (!entraram.length) return;
    aoTrazer(entraram);
    const r = resumoDaReferencia(entraram[0]);
    setTrouxe(entraram.length === 1 ? `${r.autores} (${r.ano}) entrou neste trabalho.` : `${plural(entraram.length)} entraram neste trabalho.`);
  };
  const sairDaEscolha = () => {
    setSelecionando(false);
    setEscolhidas(new Set());
  };
  const alternar = (codigo: string, marcado: boolean) =>
    setEscolhidas((atual) => {
      const n = new Set(atual);
      if (marcado) n.add(codigo);
      else n.delete(codigo);
      return n;
    });

  if (estado === null) {
    return (
      <p className="bib-gaveta__estado" role="status">
        Abrindo a biblioteca…
      </p>
    );
  }

  return (
    <div className="bib-gaveta">
      {estado.tipo === "indisponivel" ? (
        <BibliotecaIndisponivel
          erro={estado.erro}
          esperaAMudanca={estado.esperaAMudanca}
          loja={loja}
          lerTrabalhos={async () => comOTrabalhoAberto(await lerTrabalhos(), aberto)}
          aoRefazer={setFeito}
        />
      ) : (
        <>
          {feito && (
            <p className="bib-gaveta__estado" role="status">
              A biblioteca foi refeita com {plural(feito.obras)}. O arquivo de antes ficou como “{feito.copia}”, na pasta dos trabalhos.
            </p>
          )}
          {biblioteca && biblioteca.obras.length === 0 ? (
            <Vazio titulo="A Biblioteca ainda está vazia" tamanho={64} nivel={3}>
              As obras que você cadastrar em qualquer trabalho entram nela sozinhas.
            </Vazio>
          ) : (
            <>
              <div className="bib-gaveta__busca">
                <CampoDeBusca
                  rotulo="Buscar na biblioteca por autor ou título"
                  placeholder="Buscar por autor ou título"
                  id="busca-na-biblioteca"
                  value={busca}
                  autoComplete="off"
                  onChange={(v) => {
                    setBusca(v);
                    setTrouxe(null);
                  }}
                />
                {vistas.length > 0 && (
                  <Botao
                    variante="quieto"
                    altura={28}
                    icone="selecionar"
                    aria-pressed={selecionando}
                    aria-label="Selecionar obras da biblioteca"
                    onClick={() => (selecionando ? sairDaEscolha() : setSelecionando(true))}
                  >
                    Selecionar
                  </Botao>
                )}
              </div>
              {trouxe && (
                <p className="bib-gaveta__estado" role="status">
                  {trouxe}
                </p>
              )}
              {lidos === null && esperaDosTrabalhos.visivel && (
                <p className="bib-gaveta__estado" role="status">
                  <AbelhaDaEspera pronto={esperaDosTrabalhos.pronto} aoTerminar={esperaDosTrabalhos.terminou} />
                  Lendo os trabalhos
                </p>
              )}
              <div className="bib-gaveta__rolagem">
              {todasForaDoTrabalho === 0 && !jaNoTrabalho.length ? (
                <p className="bib-gaveta__estado">Todas as obras da biblioteca já estão neste trabalho.</p>
              ) : vistas.length === 0 && !jaNoTrabalho.length ? (
                <p className="bib-gaveta__estado">Nenhuma obra com essa busca.</p>
              ) : (
                <ul className="bib-gaveta__lista">
                  {vistas.map((o) => {
                    const resumo = resumoDaReferencia(o.obra);
                    const nome = nomeNaLista(o.obra, resumo);
                    const usada = fraseDeUsadaEm(usadas.get(o.codigo));
                    const escolhida = escolhidas.has(o.codigo);
                    return (
                      <li key={o.codigo} className="bib-gaveta__obra" data-escolhida={escolhida ? "" : undefined}>
                        {selecionando && <Selecionar nome={`Escolher ${nome.nome} (${resumo.ano})`} marcado={escolhida} aoMudar={(m) => alternar(o.codigo, m)} />}
                        <div className="bib-gaveta__textos" onClick={selecionando ? () => alternar(o.codigo, !escolhida) : undefined}>
                          {/* A obra sem autor aparece pelo título, com "sem autor" embaixo, como na aba "Neste trabalho" (R9b, W15). */}
                          <span className="bib-gaveta__nome">
                            <b>{nome.nome}</b> ({resumo.ano})
                          </span>
                          <span className={nome.semAutor ? "bib-gaveta__apoio" : "bib-gaveta__titulo"}>{nome.embaixo}</span>
                          <span className="bib-gaveta__apoio">
                            {resumo.tipo}
                            {usada ? ` · ${usada}` : ""}
                          </span>
                        </div>
                        {!selecionando && (
                          <Botao altura={28} aria-label={`Usar ${nome.nome} (${resumo.ano}) neste trabalho`} data-dica="Usar neste trabalho" onClick={() => usar([o])}>
                            Usar
                          </Botao>
                        )}
                      </li>
                    );
                  })}
                  {/* As que já estão no trabalho vêm por último, com a marca e sem o "Usar". */}
                  {jaNoTrabalho.map((r) => {
                    const resumo = resumoDaReferencia(r);
                    const nome = nomeNaLista(r, resumo);
                    return (
                      <li key={`t-${r.id}`} className="bib-gaveta__obra" data-no-trabalho="">
                        <div className="bib-gaveta__textos">
                          <span className="bib-gaveta__nome">
                            <b>{nome.nome}</b> ({resumo.ano})
                          </span>
                          <span className={nome.semAutor ? "bib-gaveta__apoio" : "bib-gaveta__titulo"}>{nome.embaixo}</span>
                          <span className="bib-gaveta__marcas">
                            <Etiqueta>já neste trabalho</Etiqueta>
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              </div>
            </>
          )}
        </>
      )}
      {selecionando && (
        <div className="obras-da-gaveta__cartao" role="group" aria-label="O que fazer com as obras escolhidas">
          <span className="obras-da-gaveta__quantas">{escolhidas.size === 0 ? "Escolha as obras" : escolhidas.size === 1 ? "1 obra escolhida" : `${escolhidas.size} obras escolhidas`}</span>
          <Botao variante="quieto" altura={28} onClick={sairDaEscolha}>
            Cancelar
          </Botao>
          <Botao
            variante="principal"
            altura={28}
            disabled={escolhidas.size === 0}
            onClick={() => {
              usar(vistas.filter((o) => escolhidas.has(o.codigo)));
              sairDaEscolha();
            }}
          >
            Usar neste trabalho
          </Botao>
        </div>
      )}
    </div>
  );
}
