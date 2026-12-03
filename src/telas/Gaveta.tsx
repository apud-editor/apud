import { useEffect, useMemo, useRef, useState } from "react";
import type { Bloco, Referencia } from "../documento/modelo";
import { MarcasDaObra } from "./MarcasDaObra";
import { NOME_DA_MARCA, situacaoDaObra, type MarcasDasObras } from "../referencias/marcas";
import type { ObraSemCitacao } from "../documento/modelo";
import { avisoDeApagar, buscarReferencias, contarCitacoes, NOME_DA_ORDEM_DA_GAVETA, ORDENS_DA_GAVETA, ordenarParaGaveta, resumoDaReferencia, type OrdemDaGaveta } from "../referencias/lista";
import { capituloDoLivro, type Formulario } from "../referencias/formulario";
import { gravarOrdemDaGaveta, lerOrdemDaGaveta } from "./ordem-da-gaveta";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import { gravarEmailDeContato, lerEmailDeContato } from "../referencias/contato";
import { buscarPorDoi, type Consultador } from "../referencias/buscaDoi";
import FormularioDeReferencia from "./FormularioDeReferencia";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import BibliotecaNaGaveta from "./BibliotecaNaGaveta";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { TrabalhoDaPasta } from "../biblioteca/dos-trabalhos";
import { FavoApagado, AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";

interface Props {
  referencias: Referencia[];
  /** As regras de escolha da norma atual (a gaveta só diz se há; quem mostra é a Configuração). */
  escolhas: EscolhaDoAutor[];
  nomeDaNorma: string;
  /** Lê o texto de agora, para contar quantas vezes cada fonte é citada. */
  lerBlocos: () => Bloco[];
  /**
   * O ano com a letra das obras que a têm ("2020a"; 5e-4), lido de novo com a contagem das citações.
   * Sem isto, a gaveta mostra só o ano.
   */
  lerAnosComLetra?: () => Record<string, string>;
  /** Avisa quando o texto muda (a contagem espera uma pausa). */
  mudancas: EventTarget;
  /** Fonte nova, ou a editada (o código é o mesmo). */
  aoSalvar: (r: Referencia) => void;
  aoApagar: (id: string) => void;
  /** As obras que entram na lista sem citação no texto (5d-2): "nas referências" e "consultada". */
  marcas?: MarcasDasObras;
  /** Marca a obra (ou tira a marca, com `null`). Sem isto, a gaveta não mostra as marcas. */
  aoMarcar?: (id: string, marca: ObraSemCitacao | null) => void;
  /** As escolhas do autor ficam nas Configurações: o botão leva até lá. */
  aoAbrirEscolhas: () => void;
  aoFechar: () => void;
  /** Quem consulta o Crossref. Só os testes trocam; no programa vale o padrão (a internet). */
  consultar?: Consultador;
  /** O estilo do trabalho para o formulário de fonte (5e-3): a referência pronta no pé e a faixa nos campos vazios. */
  estilo?: EstiloDoFormulario;
  /**
   * A biblioteca da pessoa (5e-2): a aba "Biblioteca", ao lado de "Neste trabalho". Sem isto
   * (o documento de exemplo do Editor de modelo), a gaveta não tem a aba.
   */
  biblioteca?: {
    loja: LojaDaBiblioteca;
    /** O arquivo do trabalho aberto, o nome dele e a data de criação (para o "usada em" e para saber quais obras ele já tem). */
    arquivo: string;
    nome: string;
    criadoEm: string;
    lerTrabalhos: () => Promise<TrabalhoDaPasta[]>;
    /** A obra da biblioteca entra neste trabalho. */
    aoTrazer: (obra: Referencia) => void;
  };
}

type AbaDaGaveta = "trabalho" | "biblioteca";

/** A biblioteca na tela: carrega uma vez e acompanha as mudanças e as gravações que falham. */
function useBibliotecaDaPessoa(loja: LojaDaBiblioteca | undefined) {
  const [, atualizar] = useState(0);
  useEffect(() => {
    if (!loja) return;
    let vivo = true;
    void loja.carregar().then(() => vivo && atualizar((v) => v + 1));
    const parar = loja.ouvir(() => atualizar((v) => v + 1));
    return () => {
      vivo = false;
      parar();
    };
  }, [loja]);
  return { estado: loja?.estado() ?? null, biblioteca: loja?.atual() ?? null, erroAoGravar: loja?.erroAoGravar() ?? null };
}

/** O que a busca pelo DOI mostra abaixo do campo. */
type EstadoDoDoi =
  | { tipo: "parado" }
  | { tipo: "buscando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "repetida"; existente: Referencia };

/** A gaveta lateral "Referências": as fontes do trabalho e as escolhas do autor. */
export default function Gaveta({ referencias, escolhas, nomeDaNorma, lerBlocos, lerAnosComLetra, mudancas, aoSalvar, aoApagar, marcas = {}, aoMarcar, aoAbrirEscolhas, aoFechar, consultar, estilo, biblioteca: daBiblioteca }: Props) {
  const [aba, setAba] = useState<AbaDaGaveta>("trabalho");
  const naBiblioteca = useBibliotecaDaPessoa(daBiblioteca?.loja);
  const [busca, setBusca] = useState("");
  const [formulario, setFormulario] = useState<{ base?: Referencia; origemDoi?: { avisos: string[] }; rascunho?: { formulario: Formulario; titulo: string } } | null>(null);
  const [ordem, setOrdem] = useState<OrdemDaGaveta>(() => lerOrdemDaGaveta());
  const [textoDoi, setTextoDoi] = useState("");
  const [estadoDoi, setEstadoDoi] = useState<EstadoDoDoi>({ tipo: "parado" });
  // A busca em andamento. Fechar a gaveta (ou cancelar) a interrompe.
  const buscaEmCurso = useRef<AbortController | null>(null);
  const [apagando, setApagando] = useState<string | null>(null);
  const [citacoes, setCitacoes] = useState(() => contarCitacoes(lerBlocos()));
  const [anos, setAnos] = useState<Record<string, string>>(() => lerAnosComLetra?.() ?? {});

  // A contagem de citações (e as letras do ano, que dependem delas) acompanha o texto, depois de uma pausa.
  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => {
      clearTimeout(relogio);
      relogio = setTimeout(() => {
        setCitacoes(contarCitacoes(lerBlocos()));
        if (lerAnosComLetra) setAnos(lerAnosComLetra());
      }, 400);
    };
    mudancas.addEventListener("mudou", atualizar);
    return () => {
      clearTimeout(relogio);
      mudancas.removeEventListener("mudou", atualizar);
    };
  }, [lerBlocos, lerAnosComLetra, mudancas]);

  // Uma obra salva, apagada ou trazida da biblioteca pode mudar as letras (uma segunda obra de Silva, 2020).
  useEffect(() => {
    if (lerAnosComLetra) setAnos(lerAnosComLetra());
  }, [referencias, lerAnosComLetra]);

  useEffect(() => () => buscaEmCurso.current?.abort(), []);

  // O formulário (novo, editar, "+ Capítulo") abre do começo, e não na altura em que a lista estava rolada.
  const gaveta = useRef<HTMLElement>(null);
  const comFormulario = !!formulario;
  useEffect(() => {
    if (gaveta.current) gaveta.current.scrollTop = 0;
  }, [comFormulario]);

  const buscarDoi = async () => {
    buscaEmCurso.current?.abort();
    const controle = new AbortController();
    buscaEmCurso.current = controle;
    setEstadoDoi({ tipo: "buscando" });
    const desfecho = await buscarPorDoi(textoDoi, referencias, controle.signal, consultar);
    // Cancelada, ou já começou outra busca: esta resposta não vale mais.
    if (buscaEmCurso.current !== controle) return;
    buscaEmCurso.current = null;
    switch (desfecho.tipo) {
      case "achou":
        // Abre o formulário já preenchido. Nada é salvo: a pessoa confere e salva.
        setEstadoDoi({ tipo: "parado" });
        setTextoDoi("");
        setFormulario({ base: desfecho.referencia, origemDoi: { avisos: desfecho.avisos } });
        break;
      case "repetida":
        setEstadoDoi({ tipo: "repetida", existente: desfecho.existente });
        break;
      case "erro":
        setEstadoDoi({ tipo: "erro", mensagem: desfecho.mensagem });
        break;
      case "cancelada":
        setEstadoDoi({ tipo: "parado" });
        break;
    }
  };

  const cancelarBusca = () => {
    buscaEmCurso.current?.abort();
    buscaEmCurso.current = null;
    setEstadoDoi({ tipo: "parado" });
  };

  const buscando = estadoDoi.tipo === "buscando";
  const esperaDoCrossref = useEspera(buscando);

  const vistas = useMemo(() => ordenarParaGaveta(buscarReferencias(referencias, busca), ordem), [referencias, busca, ordem]);

  return (
    <aside className="gaveta" aria-label="Referências do trabalho" ref={gaveta}>
      <div className="gaveta-topo">
        <span className="gaveta-titulo">Referências</span>
        <span className="dica-form">{referencias.length === 1 ? "1 fonte" : `${referencias.length} fontes`}</span>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn" style={{ minHeight: 32 }} onClick={aoFechar}>
          Fechar
        </button>
      </div>

      {daBiblioteca && !formulario && (
        <div className="abas gaveta-abas" role="tablist" aria-label="Onde procurar as obras">
          {(
            [
              ["trabalho", "Neste trabalho"],
              ["biblioteca", "Biblioteca"],
            ] as const
          ).map(([id, rotulo], i, todas) => (
            <button
              key={id}
              id={`aba-da-gaveta-${id}`}
              type="button"
              role="tab"
              aria-selected={aba === id}
              aria-controls="painel-da-gaveta"
              tabIndex={aba === id ? 0 : -1}
              className={`aba ${aba === id ? "on" : ""}`}
              onClick={() => setAba(id)}
              onKeyDown={(ev) => {
                // As setas passam de uma aba para a outra, como nas Configurações.
                if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
                ev.preventDefault();
                const [proxima] = todas[(i + (ev.key === "ArrowRight" ? 1 : todas.length - 1)) % todas.length];
                setAba(proxima);
                document.getElementById(`aba-da-gaveta-${proxima}`)?.focus();
              }}
            >
              {rotulo}
            </button>
          ))}
        </div>
      )}
      {naBiblioteca.erroAoGravar && !formulario && (
        <p className="erro-doi" role="status">
          {naBiblioteca.erroAoGravar.charAt(0).toUpperCase() + naBiblioteca.erroAoGravar.slice(1)}. O Apud tenta de novo na próxima mudança.
        </p>
      )}

      {daBiblioteca && aba === "biblioteca" && !formulario ? (
        <div id="painel-da-gaveta" role="tabpanel" aria-labelledby="aba-da-gaveta-biblioteca">
          <BibliotecaNaGaveta
            loja={daBiblioteca.loja}
            estado={naBiblioteca.estado}
            biblioteca={naBiblioteca.biblioteca}
            aberto={{ arquivo: daBiblioteca.arquivo, nome: daBiblioteca.nome, criadoEm: daBiblioteca.criadoEm, referencias }}
            lerTrabalhos={daBiblioteca.lerTrabalhos}
            aoTrazer={daBiblioteca.aoTrazer}
          />
        </div>
      ) : formulario ? (
        <FormularioDeReferencia
          base={formulario.base}
          origemDoi={formulario.origemDoi}
          rascunho={formulario.rascunho}
          existentes={referencias.map((r) => r.id)}
          estilo={estilo}
          {...(aoMarcar && formulario.base && (citacoes.get(formulario.base.id) ?? 0) === 0 ? { marca: marcas[formulario.base.id] ?? null, aoMarcar: (m: ObraSemCitacao | null) => aoMarcar(formulario.base!.id, m) } : {})}
          aoSalvar={(r) => {
            aoSalvar(r);
            setFormulario(null);
          }}
          aoCancelar={() => setFormulario(null)}
        />
      ) : (
        <>
          <form
            className="doi-busca"
            noValidate
            onSubmit={(ev) => {
              ev.preventDefault();
              if (!buscando) void buscarDoi();
            }}
          >
            <label className="gaveta-rotulo" htmlFor="doi-da-fonte">
              Buscar pelo DOI
            </label>
            <div className="doi-linha">
              <input
                id="doi-da-fonte"
                value={textoDoi}
                placeholder="Cole o DOI aqui"
                autoComplete="off"
                spellCheck={false}
                readOnly={buscando}
                aria-invalid={estadoDoi.tipo === "erro" ? true : undefined}
                aria-describedby={estadoDoi.tipo === "erro" ? "doi-erro" : undefined}
                onChange={(ev) => {
                  setTextoDoi(ev.target.value);
                  if (estadoDoi.tipo === "erro" || estadoDoi.tipo === "repetida") setEstadoDoi({ tipo: "parado" });
                }}
              />
              {buscando ? (
                <button type="button" className="btn" onClick={cancelarBusca}>
                  Cancelar
                </button>
              ) : (
                <button type="submit" className="btn primario">
                  Buscar
                </button>
              )}
            </div>
            {estadoDoi.tipo === "parado" && (
              <p className="dica-form">Cole o DOI, ou o endereço https://doi.org/…. O Apud busca os dados no Crossref e abre a fonte para você conferir antes de salvar.</p>
            )}
            {(buscando || esperaDoCrossref.visivel) && (
              <p className="dica-form" role="status">
                {esperaDoCrossref.visivel && <AbelhaDaEspera pronto={esperaDoCrossref.pronto} aoTerminar={esperaDoCrossref.terminou} />}
                Buscando no Crossref{esperaDoCrossref.visivel ? "" : "…"}
              </p>
            )}
            {estadoDoi.tipo === "erro" && (
              <p className="erro-doi" id="doi-erro" role="alert">
                {estadoDoi.mensagem}
              </p>
            )}
            {estadoDoi.tipo === "repetida" && (
              <div className="doi-repetida" role="status">
                <p>Este DOI já está nas suas fontes. Não criei outra igual:</p>
                <p className="fonte-texto">
                  <b>{resumoDaReferencia(estadoDoi.existente).autores}</b> ({resumoDaReferencia(estadoDoi.existente).ano})
                  <br />
                  {resumoDaReferencia(estadoDoi.existente).titulo}
                </p>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setFormulario({ base: estadoDoi.existente });
                    setEstadoDoi({ tipo: "parado" });
                    setTextoDoi("");
                  }}
                >
                  Editar essa fonte
                </button>
              </div>
            )}
          </form>

          <EmailDoCrossref />

          <div className="gaveta-secao-topo">
            <span className="gaveta-rotulo">Fontes cadastradas</span>
            <span style={{ flex: 1 }} />
            <button type="button" className="btn" style={{ minHeight: 32 }} onClick={() => setFormulario({})}>
              Adicionar à mão
            </button>
          </div>

          <div className="busca-e-ordem">
            <label className="oculto" htmlFor="busca-de-fontes">
              Buscar por autor ou título
            </label>
            <input
              id="busca-de-fontes"
              type="search"
              className="busca-de-fontes"
              placeholder="Buscar por autor ou título"
              value={busca}
              onChange={(ev) => setBusca(ev.target.value)}
            />
            {referencias.length > 1 && (
              <select
                className="seletor ordem-da-gaveta"
                aria-label="Ordem das fontes"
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

          {referencias.length === 0 ? (
            <div className="vazio-com-favo vazio-da-gaveta">
              <FavoApagado altura={56} />
              <p className="dica-form">Nenhuma fonte ainda. Use “Adicionar à mão” para cadastrar a primeira. Você cadastra cada fonte uma vez, e ela serve nas duas normas.</p>
            </div>
          ) : vistas.length === 0 ? (
            <p className="dica-form">Nenhuma fonte com essa busca.</p>
          ) : (
            <ul className="fontes">
              {vistas.map((r) => {
                const resumo = resumoDaReferencia(r);
                const vezes = citacoes.get(r.id) ?? 0;
                return (
                  <li key={r.id} className="fonte">
                    <div className="fonte-linha">
                      <span className="fonte-texto">
                        <b>{resumo.autores}</b> ({anos[r.id] ?? resumo.ano})
                        <br />
                        {resumo.titulo}
                        <br />
                        <span className="dica-form">
                          {resumo.tipo} · {situacaoDaObra(vezes, marcas[r.id])}
                        </span>
                      </span>
                      <button type="button" className="mini" onClick={() => setFormulario({ base: r })}>
                        Editar
                      </button>
                      {r.tipo === "livro" && (
                        <button
                          type="button"
                          className="mini"
                          title="Novo capítulo deste livro"
                          aria-label={`Novo capítulo de ${resumo.titulo}`}
                          onClick={() => setFormulario({ rascunho: { formulario: capituloDoLivro(r), titulo: "Novo capítulo deste livro" } })}
                        >
                          + Capítulo
                        </button>
                      )}
                      <button type="button" className="mini" onClick={() => setApagando(apagando === r.id ? null : r.id)}>
                        Apagar
                      </button>
                    </div>
                    {aoMarcar && vezes === 0 && <MarcasDaObra marca={marcas[r.id]} aoMarcar={(m) => aoMarcar(r.id, m)} />}
                    {apagando === r.id && (
                      <div className="confirmar-apagar" role="alertdialog" aria-label="Confirmar que vai apagar a fonte">
                        <p>{avisoDeApagar(vezes) ?? (marcas[r.id] ? `Esta fonte está marcada como ${NOME_DA_MARCA[marcas[r.id]]}. Apagar tira a obra da lista. Isso não pode ser desfeito.` : "Apagar esta fonte? Isso não pode ser desfeito.")}</p>
                        <div className="acoes-form">
                          <button type="button" className="btn" onClick={() => setApagando(null)}>
                            Cancelar
                          </button>
                          <button
                            type="button"
                            className="btn perigo"
                            onClick={() => {
                              setApagando(null);
                              aoApagar(r.id);
                            }}
                          >
                            Apagar a fonte
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <section className="escolhas-atalho" aria-label="Escolhas do autor">
            <p className="dica-form">
              {escolhas.length > 0
                ? `A ${nomeDaNorma} aceita mais de uma forma em alguns pontos das citações e da lista (prenomes, grifo, et al.).`
                : `A ${nomeDaNorma} não tem escolhas para o autor.`}
            </p>
            {escolhas.length > 0 && (
              <button type="button" className="btn" onClick={aoAbrirEscolhas}>
                Escolhas do autor…
              </button>
            )}
          </section>

          <p className="dica-form rodape-gaveta">A lista muda de forma sozinha quando você troca de norma. A forma exata de cada referência aparece na prévia e no PDF.</p>
        </>
      )}
    </aside>
  );
}

/**
 * O e-mail da pessoa para o Crossref (opcional). Fica só neste computador e só
 * vai junto com a busca pelo DOI: o Crossref responde melhor a quem se identifica.
 */
function EmailDoCrossref() {
  const [guardado, setGuardado] = useState(() => lerEmailDeContato());
  const [texto, setTexto] = useState(guardado);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const mudou = texto.trim() !== guardado;

  const guardar = () => {
    const r = gravarEmailDeContato(texto);
    if (!r.ok) {
      setAviso({ tipo: "erro", texto: r.erro });
      return;
    }
    setGuardado(r.email);
    setTexto(r.email);
    setAviso({ tipo: "ok", texto: r.email ? "E-mail guardado. As próximas buscas vão com ele." : "E-mail apagado. As buscas continuam funcionando, sem ele." });
  };

  return (
    <details className="email-crossref">
      <summary className="dica-form">{guardado ? `E-mail para o Crossref: ${guardado}` : "E-mail para o Crossref (opcional)"}</summary>
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          guardar();
        }}
      >
        <p className="dica-form">
          O Crossref responde mais rápido e com mais estabilidade a quem se identifica. O e-mail fica só neste computador e só vai junto com a
          busca pelo DOI, para o Crossref. Sem ele, a busca funciona do mesmo jeito.
        </p>
        <div className="doi-linha">
          <input
            id="email-do-crossref"
            type="email"
            aria-label="Seu e-mail para o Crossref"
            placeholder="nome@exemplo.com"
            autoComplete="email"
            spellCheck={false}
            value={texto}
            aria-invalid={aviso?.tipo === "erro" ? true : undefined}
            onChange={(ev) => {
              setTexto(ev.target.value);
              setAviso(null);
            }}
          />
          <button type="submit" className="btn" disabled={!mudou}>
            {texto.trim() || !guardado ? "Guardar" : "Apagar"}
          </button>
        </div>
        {aviso && (
          <p className={aviso.tipo === "erro" ? "erro-doi" : "dica-form"} role={aviso.tipo === "erro" ? "alert" : "status"}>
            {aviso.texto}
          </p>
        )}
      </form>
    </details>
  );
}
