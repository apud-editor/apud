import { useEffect, useMemo, useRef, useState } from "react";
import type { Bloco, Referencia } from "../documento/modelo";
import { MarcasDaObra } from "./MarcasDaObra";
import { NOME_DA_MARCA, situacaoDaObra, type MarcasDasObras } from "../referencias/marcas";
import type { ObraSemCitacao } from "../documento/modelo";
import { avisoDeApagar, buscarReferencias, contarBlocosDaObra, contarCitacoes, NOME_DA_ORDEM_DA_GAVETA, ORDENS_DA_GAVETA, ordenarParaGaveta, resumoDaReferencia, type OrdemDaGaveta } from "../referencias/lista";
import { capituloDoLivro, type Formulario } from "../referencias/formulario";
import { gravarOrdemDaGaveta, lerOrdemDaGaveta } from "./ordem-da-gaveta";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import type { Consultador } from "../referencias/buscaDoi";
import BuscaPorDoi from "./BuscaPorDoi";
import FormularioDeReferencia from "./FormularioDeReferencia";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import BibliotecaNaGaveta from "./BibliotecaNaGaveta";
import { useBibliotecaDaPessoa } from "./use-biblioteca-da-pessoa";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { TrabalhoDaPasta } from "../biblioteca/dos-trabalhos";
import { FavoApagado } from "../marca/Marca";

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

/** A gaveta lateral "Referências": as fontes do trabalho e as escolhas do autor. */
export default function Gaveta({ referencias, escolhas, nomeDaNorma, lerBlocos, lerAnosComLetra, mudancas, aoSalvar, aoApagar, marcas = {}, aoMarcar, aoAbrirEscolhas, aoFechar, consultar, estilo, biblioteca: daBiblioteca }: Props) {
  const [aba, setAba] = useState<AbaDaGaveta>("trabalho");
  const naBiblioteca = useBibliotecaDaPessoa(daBiblioteca?.loja);
  const [busca, setBusca] = useState("");
  const [formulario, setFormulario] = useState<{ base?: Referencia; origemDoi?: { avisos: string[] }; rascunho?: { formulario: Formulario; titulo: string } } | null>(null);
  const [ordem, setOrdem] = useState<OrdemDaGaveta>(() => lerOrdemDaGaveta());
  const [apagando, setApagando] = useState<string | null>(null);
  const [citacoes, setCitacoes] = useState(() => contarCitacoes(lerBlocos()));
  const [nosBlocos, setNosBlocos] = useState(() => contarBlocosDaObra(lerBlocos()));
  const [anos, setAnos] = useState<Record<string, string>>(() => lerAnosComLetra?.() ?? {});

  // A contagem de citações (e as letras do ano, que dependem delas) acompanha o texto, depois de uma pausa.
  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => {
      clearTimeout(relogio);
      relogio = setTimeout(() => {
        setCitacoes(contarCitacoes(lerBlocos()));
        setNosBlocos(contarBlocosDaObra(lerBlocos()));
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

  // O formulário (novo, editar, "+ Capítulo") abre do começo, e não na altura em que a lista estava rolada.
  const gaveta = useRef<HTMLElement>(null);
  const comFormulario = !!formulario;
  useEffect(() => {
    if (gaveta.current) gaveta.current.scrollTop = 0;
  }, [comFormulario]);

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
          outras={referencias}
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
          <BuscaPorDoi
            referencias={referencias}
            consultar={consultar}
            aoAchar={(referencia, avisos) => setFormulario({ base: referencia, origemDoi: { avisos } })}
            aoEditarRepetida={(existente) => setFormulario({ base: existente })}
          />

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
                        <p>{avisoDeApagar(vezes, nosBlocos.get(r.id) ?? 0) ?? (marcas[r.id] ? `Esta fonte está marcada como ${NOME_DA_MARCA[marcas[r.id]]}. Apagar tira a obra da lista. Isso não pode ser desfeito.` : "Apagar esta fonte? Isso não pode ser desfeito.")}</p>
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
