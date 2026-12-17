import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { armazenamento, arquivosDeFora, partesDoArquivo, rodandoNoPrograma } from "../arquivos/armazenamento";
import { escreverConferido, lerArquivoSemDerrubar, VERSAO_DO_ARQUIVO, type Trabalho } from "../arquivos/formato";
import Assistente from "./Assistente";
import ConferenciaDoArquivo from "./ConferenciaDoArquivo";
import { separarAEscolha, type ArquivoAberto } from "../trazer/texto/abrir";
import SeletorDeTema from "../tema/SeletorDeTema";
import { FavoApagado, Logo, AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { CreditoDoCiteproc, JanelaSobre } from "./Sobre";
import type { EscolhaDeTema } from "../tema/tema";
import type { ModeloResolvido } from "../modelos/tipos";
import Galeria from "./Galeria";
import type { ModeloParaEditar } from "./EditorDeModelo";
import { lojaDeModelos, useModelos } from "./modelos-disponiveis";
import { modeloAoAbrir, trabalhosComModeloNovo, type TrabalhoAoAbrir } from "./modelo-ao-abrir";
import { bibliotecaDaPessoa, ligarOTrabalhoAoAbrir, ligarOTrabalhoNovo, trazerOsTrabalhosUmaVez } from "../biblioteca/guardada";
import { lerOsTrabalhosDaPasta } from "../biblioteca/dos-trabalhos";
import { listaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import BibliotecaDaPessoa from "./BibliotecaDaPessoa";
import { modeloEmbutidoSeHouver } from "../modelos/embutidos";
import MenuSuspenso from "./MenuSuspenso";
import type { ItemDeMenu } from "./menus";
import { Icone } from "../editor/icones";
import { JanelaDoNome } from "./JanelasDosModelos";
import { JanelaDeApagarTrabalho, JanelaDeApagarPasta, JanelaDeMover } from "./JanelasDasPastas";
import { registrarAvisoAoSair } from "./sair";
import {
  contagemDasPastas,
  destinosDoTrabalho,
  type LinhaDoPainel,
  lembrarPasta,
  nomeLimpoDaPasta,
  pastaLembrada,
  problemaDoNomeDaPasta,
  quantosTrabalhos,
  trabalhosDaPasta,
} from "./pastas";

type Linha = LinhaDoPainel;

interface Props {
  /**
   * Abre o trabalho; `atualizado`: o modelo de agora entrou sozinho e o trabalho precisa ser salvo;
   * `aPerguntar`: o modelo mudou no que mexe no PDF, e o trabalho mostra a faixa "o modelo mudou" (4b-3).
   */
  aoAbrir: (arquivo: string, trabalho: Trabalho, novo: boolean, atualizado?: boolean, aPerguntar?: TrabalhoAoAbrir["aPerguntar"], convertidoDaVersao?: number) => void;
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  /** "Editar o modelo" da galeria (4b-6a): abre o Editor de modelo. */
  aoEditarModelo?: (alvo: ModeloParaEditar) => void;
  /** A aba que abre (ao voltar do Editor de modelo, a dos modelos). */
  abaInicial?: "trabalhos" | "modelos" | "biblioteca";
  /** O arquivo que a pessoa escolheu em Arquivo › Importar…, na tela de escrita (R6a): a conferência abre com ele. */
  arquivoDeForaInicial?: { principal: File; apoio: File[] };
}

/** As janelinhas das pastas (4b-2). `depois`: o trabalho que vai para a pasta nova assim que ela existir. */
type JanelaDaPasta =
  | { tipo: "nova"; depois?: string }
  | { tipo: "renomear"; pasta: string }
  | { tipo: "apagarPasta"; pasta: string }
  | { tipo: "mover"; linha: Linha }
  | { tipo: "apagar"; linha: Linha };

export default function Painel({ aoAbrir, temaEscolhido, aoEscolherTema, aoEditarModelo, abaInicial, arquivoDeForaInicial }: Props) {
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const esperaDosTrabalhos = useEspera(linhas === null);
  const [pastas, setPastas] = useState<string[]>([]);
  // A pasta aberta (null: a lista geral). Lembrada ao abrir um trabalho e voltar.
  const [pastaAberta, setPastaAberta] = useState<string | null>(pastaLembrada());
  const [janela, setJanela] = useState<JanelaDaPasta | null>(null);
  // Arrastar um trabalho para uma pasta: qual trabalho vai, e qual alvo está aceso.
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<string | null | undefined>(undefined);
  const vivo = useRef(true);
  const [pasta, setPasta] = useState("");
  const [problema, setProblema] = useState<string | null>(null);
  // O assistente aberto, com o modelo já escolhido quando veio do "Usar este modelo" da galeria.
  const [assistente, setAssistente] = useState<{ modelo?: ModeloResolvido; doArquivo?: ArquivoAberto } | null>(null);
  // "Novo trabalho a partir de um arquivo" (16a): o arquivo escolhido, enquanto a conferência está aberta.
  // O que a pessoa escolheu em "A partir de um arquivo…": o texto e, se escolheu, as imagens e o .bib que vão com ele.
  const [arquivoDeFora, setArquivoDeFora] = useState<{ principal: File; apoio: File[] } | null>(arquivoDeForaInicial ?? null);
  const [sobre, setSobre] = useState(false);
  // As abas do alto (4b-1, do protótipo): os trabalhos e a galeria dos modelos.
  const [aba, setAba] = useState<"trabalhos" | "modelos" | "biblioteca">(abaInicial ?? "trabalhos");
  // Os trabalhos cujo modelo mudou desde que foram feitos ganham o selo "Modelo novo" (4b-3).
  const modelosDeAgora = useModelos();
  const comModeloNovo = useMemo(
    () => (linhas && modelosDeAgora ? trabalhosComModeloNovo(linhas, modeloEmbutidoSeHouver, modelosDeAgora.daPessoa) : new Set<string>()),
    [linhas, modelosDeAgora],
  );

  const irParaPasta = useCallback((pasta: string | null) => {
    lembrarPasta(pasta);
    setPastaAberta(pasta);
  }, []);

  /** Uma leitura da pasta dos trabalhos e das pastas dentro dela. */
  const lerUmaVez = useCallback(async () => {
    try {
      // Só os arquivos novos ou que mudaram são abertos (R0c-12, B-M2); cada um à parte: um que não abre não
      // derruba a lista (R0c-4, B-D20).
      const [lidas, dasPastas] = await Promise.all([listaDosTrabalhos.linhas(), armazenamento.pastas()]);
      if (!vivo.current) return;
      setPastas(dasPastas);
      // Uma pasta que sumiu (apagada fora do Apud) não deixa a tela presa nela.
      setPastaAberta((atual) => {
        const ficou = atual === null || dasPastas.includes(atual) ? atual : null;
        lembrarPasta(ficou);
        return ficou;
      });
      setLinhas(lidas);
      // A primeira abertura do Apud com a biblioteca (5e): as obras dos trabalhos que já existem entram nela, uma vez só, sem mexer neles.
      void trazerOsTrabalhosUmaVez(
        bibliotecaDaPessoa,
        lidas.flatMap((l) => (l.trabalho ? [l.trabalho] : [])),
      );
    } catch (e) {
      if (!vivo.current) return;
      setProblema(`Não consegui ler a pasta dos trabalhos: ${(e as Error).message}.`);
      setLinhas((atual) => atual ?? []);
    }
  }, []);

  // Uma leitura por vez: um pedido que chega com outra em andamento faz uma leitura nova quando ela acaba (a lista
  // não fica com o que valia antes de uma mudança), e várias voltas ao foco seguidas viram uma só.
  const lendo = useRef<Promise<void> | null>(null);
  const denovo = useRef(false);
  /** Lê de novo a pasta dos trabalhos e as pastas dentro dela. */
  const carregar = useCallback((): Promise<void> => {
    if (lendo.current) {
      denovo.current = true;
      return lendo.current;
    }
    const leitura = (async () => {
      try {
        do {
          denovo.current = false;
          await lerUmaVez();
        } while (denovo.current && vivo.current);
      } finally {
        lendo.current = null;
      }
    })();
    lendo.current = leitura;
    return leitura;
  }, [lerUmaVez]);

  // Um trabalho posto na pasta por fora (o Explorador, o OneDrive) com o Apud aberto: a lista é lida de novo quando
  // a janela do Apud volta ao foco (R0d-4). É a leitura leve da R0c-12: o Rust lista nome, data e tamanho, e a tela
  // abre só o que mudou. Sem vigia de pasta.
  useEffect(() => {
    const voltou = () => {
      if (document.visibilityState !== "hidden") void carregar();
    };
    window.addEventListener("focus", voltou);
    document.addEventListener("visibilitychange", voltou);
    return () => {
      window.removeEventListener("focus", voltou);
      document.removeEventListener("visibilitychange", voltou);
    };
  }, [carregar]);

  /** Entrar numa pasta lê a lista de novo: o que foi posto nela por fora aparece. */
  const entrarNaPasta = (pasta: string) => {
    irParaPasta(pasta);
    void carregar();
  };

  // O aviso de fechar sem perder (a biblioteca que não gravou; R0c-4) aparece na faixa de avisos do Painel.
  useEffect(() => registrarAvisoAoSair(setProblema), []);

  useEffect(() => {
    vivo.current = true;
    (async () => {
      try {
        setPasta(await armazenamento.pasta());
      } catch {
        // o endereço só aparece no pé da tela; a lista abaixo conta o problema, se houver
      }
      await carregar();
    })();
    return () => {
      vivo.current = false;
    };
  }, [carregar]);

  /** Faz uma mudança nas pastas e lê tudo de novo; o erro vai para a faixa de avisos. */
  const fazer = async (f: () => Promise<unknown>, quandoFalha: string) => {
    try {
      await f();
    } catch (e) {
      setProblema(`${quandoFalha}: ${(e as Error).message}.`);
    }
    await carregar();
  };

  const criarPasta = async (nome: string, depois?: string) => {
    const criada = await armazenamento.criarPasta(nomeLimpoDaPasta(nome));
    if (depois !== undefined) {
      try {
        await armazenamento.mover(depois, criada);
      } catch (e) {
        setProblema(`Criei a pasta “${criada}”, mas não consegui mover o trabalho: ${(e as Error).message}.`);
      }
    }
    await carregar();
    setJanela(null);
  };

  const renomearPasta = async (pasta: string, nome: string) => {
    const nova = await armazenamento.renomearPasta(pasta, nomeLimpoDaPasta(nome));
    if (pastaAberta === pasta) irParaPasta(nova);
    await carregar();
    setJanela(null);
  };

  /** Apagar a pasta (era "desfazer", R2d-2, M-60): os trabalhos voltam para a lista geral e só a pasta sai. Nenhum trabalho é apagado. */
  const apagarAPasta = async (pasta: string) => {
    try {
      const dela = (await armazenamento.listar()).filter((a) => partesDoArquivo(a.arquivo).pasta === pasta);
      for (const a of dela) await armazenamento.mover(a.arquivo, null);
      await armazenamento.apagarPasta(pasta);
    } finally {
      await carregar();
    }
    if (pastaAberta === pasta) irParaPasta(null);
    setJanela(null);
  };

  const moverPara = async (arquivo: string, pasta: string | null) => {
    await armazenamento.mover(arquivo, pasta);
    await carregar();
    setJanela(null);
  };

  /** Apagar um trabalho (R0c-12): no programa, para a Lixeira do Windows. Um erro fica escrito na janela. */
  const apagarTrabalho = async (arquivo: string) => {
    await armazenamento.apagar(arquivo);
    await carregar();
    setJanela(null);
  };

  const soltarEm = (pasta: string | null) => {
    const arquivo = arrastando;
    setArrastando(null);
    setAlvo(undefined);
    if (arquivo === null || partesDoArquivo(arquivo).pasta === pasta) return;
    void fazer(() => armazenamento.mover(arquivo, pasta), "Não consegui mover o trabalho");
  };

  /** O alvo de um arrastar: acende quando um trabalho passa por cima e solta quando solta. */
  const comoAlvo = (pasta: string | null) => ({
    onDragOver: (ev: React.DragEvent) => {
      if (arrastando === null) return;
      ev.preventDefault();
      setAlvo(pasta);
    },
    onDragLeave: (ev: React.DragEvent) => {
      if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) setAlvo(undefined);
    },
    onDrop: (ev: React.DragEvent) => {
      ev.preventDefault();
      soltarEm(pasta);
    },
  });

  /** O assistente terminou: grava o trabalho e abre. */
  const criarTrabalho = async (trabalho: Trabalho) => {
    try {
      // As obras que as citações do arquivo trouxeram (16c) entram na biblioteca, sem repetir as que já estão lá.
      const ligado = await ligarOTrabalhoNovo(bibliotecaDaPessoa, trabalho);
      // Lido de volta antes de gravar (R0c-1): um trabalho que não abriria não chega ao disco.
      const arquivo = await armazenamento.criar(ligado.nome, escreverConferido(ligado), pastaAberta ?? undefined);
      aoAbrir(arquivo, ligado, false);
    } catch (e) {
      setAssistente(null);
      setProblema(`Não consegui criar o trabalho: ${(e as Error).message}.`);
    }
  };

  const abrir = async (l: Linha) => {
    if (l.erro) {
      setProblema(`Não consegui abrir ${l.arquivo}: ${l.erro}. O arquivo não foi alterado.`);
      return;
    }
    // Lê de novo na hora de abrir: o arquivo pode ter mudado desde a lista.
    try {
      const r = lerArquivoSemDerrubar(await armazenamento.ler(l.arquivo));
      if (!r.ok) {
        setProblema(`Não consegui abrir ${l.arquivo}: ${r.erro}. O arquivo não foi alterado.`);
        return;
      }
      // O modelo de agora (4b-1): o que não muda o PDF entra sozinho. Sem a pasta dos modelos, abre como está.
      const disponiveis = await lojaDeModelos().carregar().catch(() => null);
      const ao = disponiveis ? modeloAoAbrir(r.trabalho, modeloEmbutidoSeHouver, disponiveis.daPessoa) : { trabalho: r.trabalho, atualizado: false };
      // As obras se ligam à biblioteca da pessoa (5e), só na memória, e as correções dela chegam sem pergunta, menos nas
      // obras travadas (R3g-2). Com a biblioteca indisponível, o trabalho abre como está.
      const trabalho = await ligarOTrabalhoAoAbrir(bibliotecaDaPessoa, ao.trabalho);
      // Um arquivo de versão antiga foi convertido agora: a primeira gravação guarda antes uma cópia dele (R0c-4, B-M4).
      const convertido = r.versaoDoArquivo < VERSAO_DO_ARQUIVO ? r.versaoDoArquivo : undefined;
      aoAbrir(l.arquivo, trabalho, false, ao.atualizado, "aPerguntar" in ao ? ao.aPerguntar : undefined, convertido);
    } catch (e) {
      setProblema(`Não consegui abrir ${l.arquivo}: ${(e as Error).message}.`);
    }
  };

  // O que a tela mostra: os trabalhos da pasta aberta, ou os que não estão em nenhuma.
  const daVista = trabalhosDaPasta(linhas ?? [], pastaAberta);

  const itensDoTrabalho = (l: Linha): ItemDeMenu[] => [
    { tipo: "acao", id: "mover", rotulo: "Mover para…", aoEscolher: () => setJanela({ tipo: "mover", linha: l }) },
    { tipo: "acao", id: "apagar", rotulo: "Apagar…", aoEscolher: () => setJanela({ tipo: "apagar", linha: l }) },
  ];
  const itensDaPasta = (p: string): ItemDeMenu[] => [
    { tipo: "acao", id: "renomear", rotulo: "Renomear", aoEscolher: () => setJanela({ tipo: "renomear", pasta: p }) },
    { tipo: "acao", id: "apagar-pasta", rotulo: "Apagar a pasta…", aoEscolher: () => setJanela({ tipo: "apagarPasta", pasta: p }) },
  ];

  if (assistente) return <Assistente modeloInicial={assistente.modelo} doArquivo={assistente.doArquivo} aoCriar={criarTrabalho} aoCancelar={() => setAssistente(null)} />;

  const escolherArquivoDeFora = () => {
    // A janela do sistema, com o título e o filtro que dizem o que ela faz (R2d-2, M-6).
    arquivosDeFora.escolher().then(
      (escolha) => {
        if (!escolha) return;
        const separada = separarAEscolha(escolha);
        if ("erro" in separada) setProblema(separada.erro);
        else setArquivoDeFora(separada);
      },
      (e: unknown) => setProblema(e instanceof Error ? e.message : "Não consegui abrir o arquivo."),
    );
  };

  return (
    <div className="tela">
      <header className="topo" data-tauri-drag-region>
        <button
          type="button"
          className="topo-logo mk-gatilho"
          aria-label="Ir para o início"
          title="Ir para o início"
          onClick={() => {
            setAba("trabalhos");
            irParaPasta(null);
          }}
        >
          <Logo altura={32} />
        </button>
        <nav className="topo-abas" aria-label="Partes do Apud">
          {(
            [
              ["trabalhos", "Trabalhos"],
              ["modelos", "Modelos"],
              ["biblioteca", "Biblioteca"],
            ] as const
          ).map(([id, rotulo]) => (
            <button key={id} type="button" className={`topo-aba ${aba === id ? "on" : ""}`} aria-current={aba === id ? "page" : undefined} onClick={() => setAba(id)}>
              {rotulo}
            </button>
          ))}
        </nav>
        <span style={{ flex: 1 }} data-tauri-drag-region />
        <SeletorDeTema escolha={temaEscolhido} aoEscolher={aoEscolherTema} />
      </header>
      <main className="painel">
        <div className="painel-conteudo">
          {aba === "modelos" ? (
            <Galeria aoUsar={(modelo) => setAssistente({ modelo })} {...(aoEditarModelo ? { aoEditar: aoEditarModelo } : {})} />
          ) : aba === "biblioteca" ? (
            <BibliotecaDaPessoa loja={bibliotecaDaPessoa} lerTrabalhos={() => lerOsTrabalhosDaPasta(listaDosTrabalhos)} />
          ) : (
          <>
          <div className="painel-cabecalho">
            <div style={{ flex: 1, minWidth: 240 }}>
              {pastaAberta !== null && (
                <button type="button" className={`btn pa-voltar ${alvo === null ? "alvo" : ""}`} onClick={() => irParaPasta(null)} {...comoAlvo(null)}>
                  <Icone nome="chevronEsquerda" />
                  Todos os trabalhos
                </button>
              )}
              <div className="pa-titulo">
                <h1>{pastaAberta ?? "Seus trabalhos"}</h1>
                {pastaAberta !== null && (
                  <MenuSuspenso rotulo={<Icone nome="pontos" />} rotuloAcessivel={`Mais opções da pasta ${pastaAberta}`} classeDoBotao="btn quadrado" itens={() => itensDaPasta(pastaAberta)} />
                )}
              </div>
              <p className="dica-grande">
                {pastaAberta !== null ? `${quantosTrabalhos(trabalhosDaPasta(linhas ?? [], pastaAberta).length)} nesta pasta.` : "Você escreve o conteúdo, e o Apud aplica a norma."}
              </p>
            </div>
            {rodandoNoPrograma && (
              <button type="button" className="btn grande" onClick={() => armazenamento.mostrarPasta().catch(() => {})}>
                Abrir a pasta
              </button>
            )}
            <button type="button" className="btn grande" onClick={escolherArquivoDeFora}>
              A partir de um arquivo…
            </button>
            <button type="button" className="btn grande primario" onClick={() => setAssistente({})}>
              Novo trabalho
            </button>
          </div>
          {arquivoDeFora && (
            <ConferenciaDoArquivo
              arquivo={arquivoDeFora.principal}
              apoio={arquivoDeFora.apoio}
              aoCancelar={() => setArquivoDeFora(null)}
              aoContinuar={(doArquivo) => {
                setArquivoDeFora(null);
                setAssistente({ doArquivo });
              }}
            />
          )}

          {problema && (
            <div className="faixa-erro caixa" role="alert">
              <span>{problema}</span>
              <span style={{ flex: 1 }} />
              <button type="button" className="btn" onClick={() => setProblema(null)}>
                Fechar aviso
              </button>
            </div>
          )}

          {pastaAberta === null && linhas !== null && (
            <ul className="pa-pastas" aria-label="Pastas">
              {contagemDasPastas(linhas, pastas).map(({ pasta: p, quantos }) => (
                <li key={p} className={`pa-pasta ${alvo === p ? "alvo" : ""}`} {...comoAlvo(p)}>
                  <button type="button" className="pa-abrir" onClick={() => entrarNaPasta(p)} aria-label={`Abrir a pasta ${p}, ${quantosTrabalhos(quantos).toLowerCase()}`}>
                    <Icone nome="pasta" tamanho={22} />
                    <span className="pa-nome">{p}</span>
                    <span className="pa-quantos">{quantosTrabalhos(quantos)}</span>
                  </button>
                  <div className="pa-mais">
                    <MenuSuspenso rotulo={<Icone nome="pontos" />} rotuloAcessivel={`Mais opções da pasta ${p}`} classeDoBotao="btn quadrado" lado="direita" itens={() => itensDaPasta(p)} />
                  </div>
                </li>
              ))}
              <li className="pa-nova">
                <button type="button" className="pa-abrir" onClick={() => setJanela({ tipo: "nova" })}>
                  <Icone nome="pastaMais" tamanho={22} />
                  <span className="pa-nome">Nova pasta</span>
                </button>
              </li>
            </ul>
          )}

          <div className="tabela">
            <div className="linha cabecalho">
              <span>Nome</span>
              <span>Modelo</span>
              <span>Última edição</span>
            </div>
            {linhas === null || esperaDosTrabalhos.visivel ? (
              <p className="vazio">
                {esperaDosTrabalhos.visivel && <AbelhaDaEspera pronto={esperaDosTrabalhos.pronto} aoTerminar={esperaDosTrabalhos.terminou} />}
                Procurando os trabalhos{esperaDosTrabalhos.visivel ? "" : "…"}
              </p>
            ) : daVista.length === 0 ? (
              pastaAberta !== null ? (
                <div className="vazio vazio-com-favo">
                  <FavoApagado altura={72} />
                  <p>Esta pasta está vazia. Na lista geral, use “Mover para…” no ⋯ de um trabalho, ou arraste o trabalho até a pasta.</p>
                </div>
              ) : linhas.length === 0 ? (
                <div className="vazio vazio-com-favo">
                  <FavoApagado altura={72} />
                  <p>Nenhum trabalho ainda. Clique em “Novo trabalho” para começar.</p>
                </div>
              ) : (
                <p className="vazio">Todos os seus trabalhos estão dentro das pastas acima.</p>
              )
            ) : (
              daVista.map((l, _i, todas) => (
                <div
                  key={l.arquivo}
                  className={`linha-trabalho ${arrastando === l.arquivo ? "arrastando" : ""}`}
                  draggable
                  onDragStart={(ev) => {
                    ev.dataTransfer.setData("text/plain", l.arquivo);
                    ev.dataTransfer.effectAllowed = "move";
                    setArrastando(l.arquivo);
                  }}
                  onDragEnd={() => {
                    setArrastando(null);
                    setAlvo(undefined);
                  }}
                >
                  <button type="button" className="linha" onClick={() => abrir(l)}>
                    {l.trabalho ? (
                      <>
                        <span className="nome">
                          {l.trabalho.nome}
                          {/* Dois trabalhos com o mesmo nome: mostra o arquivo para diferenciar. */}
                          {todas.some((o) => o !== l && o.trabalho?.nome === l.trabalho!.nome) && (
                            <span className="arquivo-linha">{partesDoArquivo(l.arquivo).nome}</span>
                          )}
                        </span>
                        <span>
                          <span className="selo-norma">{l.trabalho.modelo.identificacao.nome}</span>
                          {comModeloNovo.has(l.arquivo) && (
                            <span className="selo-novo" title="O modelo deste trabalho mudou. Abra o trabalho para ver o que mudou e escolher.">
                              Modelo novo
                            </span>
                          )}
                        </span>
                        <span className="data">{quando(l.trabalho.modificadoEm, l.modificado)}</span>
                      </>
                    ) : (
                      <>
                        <span className="nome">
                          {partesDoArquivo(l.arquivo).nome}
                          <span className="erro-linha">Não consegui ler este arquivo</span>
                        </span>
                        <span />
                        <span className="data">{quando("", l.modificado)}</span>
                      </>
                    )}
                  </button>
                  <div className="linha-acoes">
                    <MenuSuspenso
                      rotulo={<Icone nome="pontos" />}
                      rotuloAcessivel={`Mais opções de ${l.trabalho?.nome ?? partesDoArquivo(l.arquivo).nome}`}
                      classeDoBotao="btn quadrado"
                      lado="direita"
                      itens={() => itensDoTrabalho(l)}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <p className="dica-grande rodape-painel">
            Os trabalhos ficam {rodandoNoPrograma ? <>na pasta <b>{pasta}</b></> : <>na {pasta}</>}, como arquivos .apud, e
            funcionam sem internet. Salvar é automático.
          </p>
          </>
          )}
          {/* A licença do citeproc-js (CPAL) pede o crédito toda vez que o Apud abre (parte 5a, decisão 9). */}
          <CreditoDoCiteproc aoAbrirSobre={() => setSobre(true)} />
        </div>
      </main>
      {sobre && <JanelaSobre aoFechar={() => setSobre(false)} />}
      {janela?.tipo === "nova" && (
        <JanelaDoNome
          titulo="Nova pasta"
          rotuloDoCampo="Nome da pasta"
          explicacao={
            rodandoNoPrograma
              ? "A pasta aparece de verdade no seu computador, dentro da pasta dos trabalhos. Você pode mover trabalhos para ela."
              : "Uma pasta guarda trabalhos juntos. Você pode mover trabalhos para ela."
          }
          inicial=""
          problema={(nome) => problemaDoNomeDaPasta(nome, pastas)}
          botao="Criar a pasta"
          aoConfirmar={(nome) => criarPasta(nome, janela.depois)}
          aoCancelar={() => setJanela(null)}
        />
      )}
      {janela?.tipo === "renomear" && (
        <JanelaDoNome
          titulo={`Renomear a pasta “${janela.pasta}”`}
          rotuloDoCampo="Nome da pasta"
          inicial={janela.pasta}
          problema={(nome) => problemaDoNomeDaPasta(nome, pastas, janela.pasta)}
          botao="Renomear"
          aoConfirmar={(nome) => renomearPasta(janela.pasta, nome)}
          aoCancelar={() => setJanela(null)}
        />
      )}
      {janela?.tipo === "apagarPasta" && (
        <JanelaDeApagarPasta
          pasta={janela.pasta}
          quantos={trabalhosDaPasta(linhas ?? [], janela.pasta).length}
          aoConfirmar={() => apagarAPasta(janela.pasta)}
          aoCancelar={() => setJanela(null)}
        />
      )}
      {janela?.tipo === "mover" && (
        <JanelaDeMover
          nome={janela.linha.trabalho?.nome ?? partesDoArquivo(janela.linha.arquivo).nome}
          destinos={destinosDoTrabalho(janela.linha.arquivo, pastas)}
          aoEscolher={(pasta) => moverPara(janela.linha.arquivo, pasta)}
          aoNovaPasta={() => setJanela({ tipo: "nova", depois: janela.linha.arquivo })}
          aoCancelar={() => setJanela(null)}
        />
      )}
      {janela?.tipo === "apagar" && (
        <JanelaDeApagarTrabalho
          nome={janela.linha.trabalho?.nome ?? partesDoArquivo(janela.linha.arquivo).nome}
          naLixeira={rodandoNoPrograma}
          aoConfirmar={() => apagarTrabalho(janela.linha.arquivo)}
          aoCancelar={() => setJanela(null)}
        />
      )}
    </div>
  );
}

function quando(iso: string, ms: number): string {
  const d = iso ? new Date(iso) : new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  const hoje = new Date();
  const mesmoDia = d.toDateString() === hoje.toDateString();
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return mesmoDia ? `hoje, ${hora}` : d.toLocaleDateString("pt-BR");
}
