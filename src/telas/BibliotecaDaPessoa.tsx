// A aba "Biblioteca" da tela inicial (5e-5): as obras de todos os trabalhos, num lugar só, com a
// busca e a ordem da gaveta, e o que a pessoa pode fazer sem abrir um trabalho: cadastrar uma obra
// (à mão ou pelo DOI), editar e apagar a que nenhum trabalho usa. Escolhas do Francisco (02/12/2026).
//
// As contas estão em src/biblioteca (cadastrarNaBiblioteca, mudarNaBiblioteca, apagarDaBiblioteca,
// usadaEm); esta tela só as liga. Editar sobe a revisão da obra, e os trabalhos que a usam recebem a
// correção ao abrir, menos os que a travaram (R3g-2; até ela, perguntavam "as obras mudaram"). Apagar
// só vale para a obra que nenhum trabalho usa; desde a R3g-2, a biblioteca lembra o código, e um
// trabalho que ainda a tenha (fora da pasta, por exemplo) fica com a cópia, só nele.

import { useEffect, useMemo, useState } from "react";
import type { Referencia } from "../documento/modelo";
import { apagarDaBiblioteca, cadastrarNaBiblioteca, mudarNaBiblioteca, usadaEm } from "../biblioteca/biblioteca";
import type { TrabalhoDaPasta } from "../biblioteca/dos-trabalhos";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { Consultador } from "../referencias/buscaDoi";
import { buscarReferencias, NOME_DA_ORDEM_DA_GAVETA, ORDENS_DA_GAVETA, ordenarParaGaveta, resumoDaReferencia, type OrdemDaGaveta } from "../referencias/lista";
import { FavoApagado, AbelhaDaEspera } from "../marca/Marca";
import { arquivosDeObras, type ArquivoEscolhido } from "../arquivos/armazenamento";
import { escolhaDeArquivos, type EscolhaDeObras } from "../trazer/arquivos-soltos";
import type { PdfParaLer } from "../pdf/obra-do-pdf";
import TrazerPdfs from "./TrazerPdfs";
import { useBuscaInicial } from "./busca-inicial";
import { trazerParaALoja } from "../trazer/biblioteca";
import TrazerObras from "./TrazerObras";
import LevarObras from "./LevarObras";
import { useEspera } from "../marca/espera";
import BibliotecaIndisponivel from "./BibliotecaIndisponivel";
import { fraseDeUsadaEm, motivoDeNaoApagar } from "./biblioteca-da-gaveta";
import type { PedidoDeEndereco } from "../referencias/rede";
import BuscaDeObra, { type OrigemDaBuscaNaTela } from "./BuscaDeObra";
import FormularioDeReferencia from "./FormularioDeReferencia";
import { gravarOrdemDaGaveta, lerOrdemDaGaveta } from "./ordem-da-gaveta";
import { useBibliotecaDaPessoa } from "./use-biblioteca-da-pessoa";
import { Icone } from "../editor/icones";
import MenuSuspenso from "./MenuSuspenso";
import { itensDoMenuDaObra } from "./menu-da-obra";

interface Props {
  loja: LojaDaBiblioteca;
  /** Lê os trabalhos da pasta (os testes trocam; no programa, a pasta de verdade). */
  lerTrabalhos: () => Promise<TrabalhoDaPasta[]>;
  /** Quem consulta o Crossref. Só os testes trocam; no programa vale o padrão (a internet). */
  consultar?: Consultador;
  /** Quem pede o ISBN e o título. Só os testes trocam. */
  pedir?: PedidoDeEndereco;
}

/** Os trabalhos da pasta: ainda lendo, lidos, ou a pasta não abriu (aí não se sabe o que cada um usa). */
type Leitura = { tipo: "lendo" } | { tipo: "lidos"; trabalhos: TrabalhoDaPasta[] } | { tipo: "falhou" };

/** O formulário aberto: o `codigo` é o da obra que está sendo editada; sem ele, é uma obra nova (à mão ou vinda do DOI). */
interface FormularioAberto {
  base?: Referencia;
  codigo?: string;
  origemDaBusca?: OrigemDaBuscaNaTela;
}

export default function BibliotecaDaPessoa({ loja, lerTrabalhos, consultar, pedir }: Props) {
  const { estado, biblioteca, erroAoGravar } = useBibliotecaDaPessoa(loja);
  const [busca, setBusca] = useState("");
  /** A lista de obras da busca por título está aberta: ela ocupa o lugar das obras da biblioteca (5f-4c). */
  const [listaAberta, setListaAberta] = useState(false);
  const [ordem, setOrdem] = useState<OrdemDaGaveta>(() => lerOrdemDaGaveta());
  const [formulario, setFormulario] = useState<FormularioAberto | null>(null);
  const [apagando, setApagando] = useState<string | null>(null);
  const [leitura, setLeitura] = useState<Leitura>({ tipo: "lendo" });
  const esperaDosTrabalhos = useEspera(leitura.tipo === "lendo");
  const [feito, setFeito] = useState<{ obras: number; copia: string } | null>(null);
  /** O arquivo de obras escolhido para trazer (5f-4b), e a última frase de "levei" ou do que deu errado. */
  const [trazendo, setTrazendo] = useState<ArquivoEscolhido | null>(null);
  /** Os PDFs escolhidos ou soltos para o Apud achar a obra de cada um (5f-5a), ou nada. */
  const [pdfs, setPdfs] = useState<PdfParaLer[] | null>(null);
  /** A busca que um PDF deixou pronta no campo de buscar (5f-5a). */
  const { deixarPronta, paraABusca } = useBuscaInicial();
  const [avisoDeObras, setAvisoDeObras] = useState<{ tipo: "feito" | "erro"; texto: string } | null>(null);

  // Os trabalhos, lidos uma vez ao abrir a aba: é deles que vem o "usada em".
  useEffect(() => {
    let vivo = true;
    lerTrabalhos().then(
      (trabalhos) => vivo && setLeitura({ tipo: "lidos", trabalhos }),
      () => vivo && setLeitura({ tipo: "falhou" }),
    );
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const usadas = useMemo(() => (biblioteca && leitura.tipo === "lidos" ? usadaEm(biblioteca, leitura.trabalhos) : new Map<string, string[]>()), [biblioteca, leitura]);
  const obras = useMemo(() => biblioteca?.obras.map((o) => o.obra) ?? [], [biblioteca]);
  const vistas = useMemo(() => ordenarParaGaveta(buscarReferencias(obras, busca), ordem), [obras, busca, ordem]);

  const salvar = (r: Referencia) => {
    const agora = new Date().toISOString();
    const codigo = formulario?.codigo;
    loja.mudar((b) => ({ biblioteca: codigo ? mudarNaBiblioteca(b, codigo, r, agora) : cadastrarNaBiblioteca(b, r, agora).biblioteca, valor: null }));
    setFormulario(null);
  };
  /** O que a pessoa trouxe (a janela "Abrir" ou o arrastar): um arquivo de obras ou PDFs (5f-5a). */
  const abrirEscolha = (escolha: EscolhaDeObras) => {
    if (escolha.tipo === "arquivo") setTrazendo(escolha.arquivo);
    else setPdfs(escolha.pdfs);
  };
  const escolherObras = async () => {
    setAvisoDeObras(null);
    try {
      const escolha = await arquivosDeObras.escolher();
      if (escolha) abrirEscolha(escolha);
    } catch (e) {
      setAvisoDeObras({ tipo: "erro", texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo." });
    }
  };
  /** Soltar um arquivo de obras ou PDFs na Biblioteca vale o mesmo que escolhê-los (5f-4b, 5f-5a). */
  const soltarObras = async (arquivos: File[]) => {
    if (formulario || trazendo || pdfs || estado?.tipo !== "pronta") return;
    setAvisoDeObras(null);
    try {
      const escolha = await escolhaDeArquivos(arquivos);
      if (escolha) abrirEscolha(escolha);
    } catch (e) {
      setAvisoDeObras({ tipo: "erro", texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo." });
    }
  };
  const apagar = (codigo: string) => {
    setApagando(null);
    loja.mudar((b) => ({ biblioteca: apagarDaBiblioteca(b, codigo), valor: null }));
  };

  return (
    <div
      className="biblioteca-da-pessoa"
      onDragOver={(ev) => ev.dataTransfer.types.includes("Files") && ev.preventDefault()}
      onDrop={(ev) => {
        const arquivos = Array.from(ev.dataTransfer.files);
        if (arquivos.length === 0) return;
        ev.preventDefault();
        void soltarObras(arquivos);
      }}
    >
      <div className="painel-cabecalho">
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1>Biblioteca</h1>
          <p className="dica-grande">As obras de todos os seus trabalhos, num lugar só. Cada trabalho guarda a cópia das que usa.</p>
        </div>
        {estado?.tipo === "pronta" && !formulario && !trazendo && !pdfs && (
          <>
            <button type="button" className="btn grande" onClick={() => void escolherObras()} title="Trazer obras do Zotero, do Mendeley ou de outro programa">
              Trazer…
            </button>
            <LevarObras grande obras={obras} nomeDoArquivo="Biblioteca do Apud" aoAvisar={setAvisoDeObras} />
            <button type="button" className="btn grande" onClick={() => setFormulario({})}>
              Adicionar à mão
            </button>
          </>
        )}
      </div>

      {estado === null ? (
        <p className="dica-form" role="status">
          Abrindo a biblioteca…
        </p>
      ) : estado.tipo === "indisponivel" ? (
        <BibliotecaIndisponivel erro={estado.erro} esperaAMudanca={estado.esperaAMudanca} loja={loja} lerTrabalhos={lerTrabalhos} aoRefazer={setFeito} />
      ) : pdfs ? (
        <TrazerPdfs
          pdfs={pdfs}
          existentes={obras.map((o) => o.id)}
          outras={obras}
          biblioteca={biblioteca}
          tambemNoTrabalho={false}
          aoTrazer={(trazidas, tambem) => {
            const r = trazerParaALoja(loja, trazidas, tambem);
            return r ? { entraram: r.entraram, jaEstavam: r.jaEstavam } : null;
          }}
          aoBuscar={(busca) => {
            setPdfs(null);
            deixarPronta(busca);
          }}
          aoFechar={() => setPdfs(null)}
          consultar={consultar}
          pedir={pedir}
        />
      ) : trazendo ? (
        <TrazerObras
          arquivo={trazendo}
          existentes={obras.map((o) => o.id)}
          outras={obras}
          biblioteca={biblioteca}
          tambemNoTrabalho={false}
          aoTrazer={(trazidas, tambem) => {
            const r = trazerParaALoja(loja, trazidas, tambem);
            return r ? { entraram: r.entraram, jaEstavam: r.jaEstavam } : null;
          }}
          aoFechar={() => setTrazendo(null)}
        />
      ) : formulario ? (
        <FormularioDeReferencia
          base={formulario.base}
          origemDaBusca={formulario.origemDaBusca}
          existentes={obras.map((o) => o.id)}
          outras={obras}
          aoSalvar={salvar}
          aoCancelar={() => setFormulario(null)}
        />
      ) : (
        <>
          {feito && (
            <p className="dica-form" role="status">
              A biblioteca foi refeita com {feito.obras === 1 ? "1 obra" : `${feito.obras} obras`}. O arquivo de antes ficou como “{feito.copia}”, na pasta dos trabalhos.
            </p>
          )}
          {erroAoGravar && (
            <p className="erro-doi" role="status">
              {erroAoGravar.charAt(0).toUpperCase() + erroAoGravar.slice(1)}. O Apud tenta de novo na próxima mudança.
            </p>
          )}
          {avisoDeObras && (
            <p className={avisoDeObras.tipo === "erro" ? "erro-doi" : "dica-form"} role="status">
              {avisoDeObras.texto}
            </p>
          )}
          <BuscaDeObra
            {...paraABusca}
            referencias={obras}
            consultar={consultar}
            pedir={pedir}
            lugar="biblioteca"
            aoAchar={(referencia, origemDaBusca) => setFormulario({ base: referencia, origemDaBusca })}
            aoEditarRepetida={(existente) => setFormulario({ base: existente, codigo: existente.id })}
            aoMostrarLista={setListaAberta}
          />

          {!listaAberta && (
          <>
          <div className="busca-e-ordem">
            <label className="oculto" htmlFor="busca-da-biblioteca">
              Buscar na biblioteca por autor ou título
            </label>
            <input id="busca-da-biblioteca" type="search" className="busca-de-fontes" placeholder="Buscar por autor ou título" value={busca} onChange={(ev) => setBusca(ev.target.value)} />
            {obras.length > 1 && (
              <select
                className="seletor ordem-da-gaveta"
                aria-label="Ordem das obras"
                value={ordem}
                onChange={(ev) => {
                  const nova = ev.target.value as OrdemDaGaveta;
                  setOrdem(nova);
                  gravarOrdemDaGaveta(nova);
                }}
              >
                {ORDENS_DA_GAVETA.map((o) => (
                  <option key={o} value={o}>
                    {NOME_DA_ORDEM_DA_GAVETA[o]}
                  </option>
                ))}
              </select>
            )}
          </div>

          {leitura.tipo === "lendo" && esperaDosTrabalhos.visivel && (
            <p className="dica-form" role="status">
              <AbelhaDaEspera pronto={esperaDosTrabalhos.pronto} aoTerminar={esperaDosTrabalhos.terminou} />
              Lendo os trabalhos
            </p>
          )}
          {leitura.tipo === "falhou" && <p className="dica-form">Não consegui ler os trabalhos. Dá para editar as obras, mas não para apagar.</p>}

          {obras.length === 0 ? (
            <div className="vazio-com-favo vazio-da-gaveta">
              <FavoApagado altura={56} />
              <p className="dica-form">A biblioteca ainda está vazia. As obras que você cadastrar em qualquer trabalho entram nela sozinhas.</p>
            </div>
          ) : vistas.length === 0 ? (
            <p className="dica-form">Nenhuma obra com essa busca.</p>
          ) : (
            <ul className="fontes">
              {vistas.map((r) => {
                const resumo = resumoDaReferencia(r);
                const usada = fraseDeUsadaEm(usadas.get(r.id));
                const motivo = motivoDeNaoApagar(leitura, usadas.get(r.id));
                return (
                  <li key={r.id} className="fonte">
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
                      <button type="button" className="mini" onClick={() => setFormulario({ base: r, codigo: r.id })}>
                        Editar
                      </button>
                      <MenuSuspenso
                        rotulo={<Icone nome="pontos" tamanho={16} />}
                        rotuloAcessivel={`Mais opções de ${resumo.titulo}`}
                        classeDoBotao="mini"
                        lado="direita"
                        itens={() => itensDoMenuDaObra({ aoApagar: () => setApagando(r.id), motivoDeNaoApagar: motivo })}
                      />
                    </div>
                    {apagando === r.id && (
                      <div className="confirmar-apagar" role="alertdialog" aria-label="Confirmar que vai apagar a obra">
                        <p>Apagar esta obra da biblioteca? Nenhum trabalho a usa. Isso não pode ser desfeito.</p>
                        <div className="acoes-form">
                          <button type="button" className="btn" onClick={() => setApagando(null)}>
                            Cancelar
                          </button>
                          <button type="button" className="btn perigo" onClick={() => apagar(r.id)}>
                            Apagar a obra
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          </>
          )}
        </>
      )}
    </div>
  );
}
