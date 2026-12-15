// A aba "Biblioteca" da gaveta (5e-2): as obras da biblioteca da pessoa que
// este trabalho ainda não tem, com a busca, o "usada em" e o botão "Usar neste
// trabalho". Quando o arquivo da biblioteca não abre (estragado, ou de um Apud
// mais novo), a aba diz isso e oferece refazê-la a partir dos trabalhos.
//
// As contas estão em src/biblioteca (buscarNaBiblioteca, usadaEm,
// trazerParaOTrabalho); esta tela só as liga. Um pedido de escolha do Francisco
// (02/12/2026): a biblioteca é uma aba da gaveta, e o "@" continua só com as
// obras do trabalho.

import { useEffect, useMemo, useState } from "react";
import { novoIdDeReferencia, type Referencia } from "../documento/modelo";
import { buscarNaBiblioteca, trazerParaOTrabalho, usadaEm, type Biblioteca, type ObraDaBiblioteca } from "../biblioteca/biblioteca";
import { comOTrabalhoAberto, type TrabalhoAberto, type TrabalhoDaPasta } from "../biblioteca/dos-trabalhos";
import type { EstadoDaBiblioteca, LojaDaBiblioteca } from "../biblioteca/guardada";
import { resumoDaReferencia } from "../referencias/lista";
import { FavoApagado, AbelhaDaEspera } from "../marca/Marca";
import BibliotecaIndisponivel from "./BibliotecaIndisponivel";
import { useEspera } from "../marca/espera";
import { fraseDeUsadaEm } from "./biblioteca-da-gaveta";

interface Props {
  loja: LojaDaBiblioteca;
  estado: EstadoDaBiblioteca | null;
  biblioteca: Biblioteca | null;
  /** O trabalho aberto, como a tela o tem agora. */
  aberto: TrabalhoAberto;
  /** Lê os trabalhos da pasta (os testes trocam; no programa, a pasta de verdade). */
  lerTrabalhos: () => Promise<TrabalhoDaPasta[]>;
  /** A obra da biblioteca entra neste trabalho (já com o código do trabalho e a ligação). */
  aoTrazer: (obra: Referencia) => void;
}

export default function BibliotecaNaGaveta({ loja, estado, biblioteca, aberto, lerTrabalhos, aoTrazer }: Props) {
  const [busca, setBusca] = useState("");
  // Os trabalhos da pasta, lidos uma vez ao abrir a aba (o aberto entra com o que está na tela).
  const [lidos, setLidos] = useState<TrabalhoDaPasta[] | null>(null);
  const esperaDosTrabalhos = useEspera(lidos === null);
  const [trouxe, setTrouxe] = useState<string | null>(null);
  const [feito, setFeito] = useState<{ obras: number; copia: string } | null>(null);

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
  const todasForaDoTrabalho = useMemo(() => (biblioteca ? buscarNaBiblioteca(biblioteca, doTrabalho, "").length : 0), [biblioteca, doTrabalho]);

  const usar = (o: ObraDaBiblioteca) => {
    const { obra } = trazerParaOTrabalho(o, aberto.referencias, (existentes) => novoIdDeReferencia(existentes));
    aoTrazer(obra);
    const r = resumoDaReferencia(obra);
    setTrouxe(`${r.autores} (${r.ano}) entrou neste trabalho.`);
  };

  if (estado === null) {
    return (
      <p className="dica-form" role="status">
        Abrindo a biblioteca…
      </p>
    );
  }

  return (
    <div className="biblioteca-da-gaveta">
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
            <p className="dica-form" role="status">
              A biblioteca foi refeita com {feito.obras === 1 ? "1 obra" : `${feito.obras} obras`}. O arquivo de antes ficou como “{feito.copia}”, na pasta dos trabalhos.
            </p>
          )}
          <label className="oculto" htmlFor="busca-na-biblioteca">
            Buscar na biblioteca por autor ou título
          </label>
          <input
            id="busca-na-biblioteca"
            type="search"
            className="busca-de-fontes"
            placeholder="Buscar por autor ou título"
            value={busca}
            onChange={(ev) => {
              setBusca(ev.target.value);
              setTrouxe(null);
            }}
          />
          {trouxe && (
            <p className="dica-form" role="status">
              {trouxe}
            </p>
          )}
          {(lidos === null && esperaDosTrabalhos.visivel) && (
            <p className="dica-form" role="status">
              <AbelhaDaEspera pronto={esperaDosTrabalhos.pronto} aoTerminar={esperaDosTrabalhos.terminou} />
              Lendo os trabalhos
            </p>
          )}
          {biblioteca && biblioteca.obras.length === 0 ? (
            <div className="vazio-com-favo vazio-da-gaveta">
              <FavoApagado altura={56} />
              <p className="dica-form">A biblioteca ainda está vazia. As obras que você cadastrar em qualquer trabalho entram nela sozinhas.</p>
            </div>
          ) : todasForaDoTrabalho === 0 ? (
            <p className="dica-form">Todas as obras da biblioteca já estão neste trabalho.</p>
          ) : vistas.length === 0 ? (
            <p className="dica-form">Nenhuma obra com essa busca.</p>
          ) : (
            <ul className="fontes">
              {vistas.map((o) => {
                const resumo = resumoDaReferencia(o.obra);
                const usada = fraseDeUsadaEm(usadas.get(o.codigo));
                return (
                  <li key={o.codigo} className="fonte">
                    <div className="fonte-linha">
                      <span className="fonte-texto">
                        <b>{resumo.autores}</b> ({resumo.ano})
                        <br />
                        {resumo.titulo}
                        <br />
                        <span className="dica-form">
                          {resumo.tipo}
                          {usada ? ` · ${usada}` : ""}
                        </span>
                      </span>
                      <button type="button" className="mini" onClick={() => usar(o)}>
                        Usar neste trabalho
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
