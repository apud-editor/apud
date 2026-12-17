import { useEffect, useMemo, useRef, useState } from "react";
import { novoIdDeReferencia, type Bloco, type Referencia } from "../documento/modelo";
import { trazerParaOTrabalho } from "../biblioteca/biblioteca";
import { Icone } from "../editor/icones";
import { SelosDaObra } from "./MarcasDaObra";
import MenuSuspenso from "./MenuSuspenso";
import { BotaoDeIcone } from "../pecas/Botao";
import { itensDoMenuDaObra } from "./menu-da-obra";
import { NOME_DA_MARCA, situacaoDaObra, type MarcasDasObras } from "../referencias/marcas";
import type { ObraSemCitacao } from "../documento/modelo";
import { avisoDeApagar, buscarReferencias, contarBlocosDaObra, contarCitacoes, NOME_DA_ORDEM_DA_GAVETA, ORDENS_DA_GAVETA, ordenarParaGaveta, resumoDaReferencia, type OrdemDaGaveta } from "../referencias/lista";
import { capituloDoLivro, type Formulario } from "../referencias/formulario";
import { gravarOrdemDaGaveta, lerOrdemDaGaveta } from "./ordem-da-gaveta";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import type { Consultador } from "../referencias/buscaDoi";
import type { PedidoDeEndereco } from "../referencias/rede";
import BuscaDeObra, { type OrigemDaBuscaNaTela } from "./BuscaDeObra";
import FormularioDeReferencia from "./FormularioDeReferencia";
import type { EstiloDoFormulario } from "./estilo-do-formulario";
import BibliotecaNaGaveta from "./BibliotecaNaGaveta";
import { useBibliotecaDaPessoa } from "./use-biblioteca-da-pessoa";
import type { LojaDaBiblioteca } from "../biblioteca/guardada";
import type { TrabalhoDaPasta } from "../biblioteca/dos-trabalhos";
import { FavoApagado } from "../marca/Marca";
import type { ArquivoEscolhido } from "../arquivos/armazenamento";
import { arquivosDeObras } from "../arquivos/armazenamento";
import { trazerParaALoja } from "../trazer/biblioteca";
import { escolhaDeArquivos, type EscolhaDeObras } from "../trazer/arquivos-soltos";
import type { PdfParaLer } from "../pdf/obra-do-pdf";
import TrazerObras from "./TrazerObras";
import TrazerPdfs from "./TrazerPdfs";
import { useBuscaInicial } from "./busca-inicial";
import LevarObras from "./LevarObras";
import { MARCA_DO_ESC } from "./foco-dos-paineis";
import { MARCA_DO_FECHAR } from "./foco-na-peca";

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
  /** As obras citadas que ficam fora da lista de referências (5f-1a, tela na 5f-4b). */
  foraDaLista?: string[];
  /** Põe a obra citada fora da lista, ou de volta nela. Sem isto, a gaveta não mostra a marca. */
  aoForaDaLista?: (id: string, fora: boolean) => void;
  /** As escolhas do autor ficam nas Configurações: o botão leva até lá. */
  aoAbrirEscolhas: () => void;
  aoFechar: () => void;
  /** Quem consulta o Crossref. Só os testes trocam; no programa vale o padrão (a internet). */
  consultar?: Consultador;
  /** Quem pede o ISBN e o título. Só os testes trocam. */
  pedir?: PedidoDeEndereco;
  /**
   * O formulário que o "@" pede (5f-4c, "Conferir no formulário" de um DOI ou ISBN colado): abre preenchido, e
   * `aoSalvar` roda se a pessoa salvar (a citação entra no texto). Cancelar não faz nada.
   */
  pedidoDeFormulario?: PedidoDeFormulario | null;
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
    /** As obras trazidas de um arquivo (5f-4b) entram neste trabalho, todas de uma vez. */
    aoTrazerVarias: (obras: Referencia[]) => void;
  };
}

/**
 * O que o "@" pede à gaveta: o formulário de uma obra de fora preenchida (`base`, 5f-4c), ou de uma obra nova (`novo`,
 * 17e-B), com a busca pelo DOI no alto e o que foi digitado depois do "@" no campo do sobrenome. `aoSalvar` roda se a
 * pessoa salvar (a citação entra no texto); `aoCancelar`, se cancelar (o cursor volta ao texto).
 */
export type PedidoDeFormulario = { chave: number; aoSalvar: (obra: Referencia) => void; aoCancelar?: () => void } & (
  | { base: Referencia; origem: OrigemDaBuscaNaTela; novo?: undefined }
  | { novo: { sobrenome: string; titulo?: string; ano?: string }; base?: undefined; origem?: undefined }
);

type AbaDaGaveta = "trabalho" | "biblioteca";

/** A gaveta lateral "Referências": as fontes do trabalho e as escolhas do autor. */
/** A lista deste trabalho é o painel da aba "Neste trabalho" quando a gaveta tem abas (M-77); sem abas, não há painel. */
function PainelDaAba({ comAbas, children }: { comAbas: boolean; children: React.ReactNode }) {
  if (!comAbas) return <>{children}</>;
  return (
    <div id="painel-da-gaveta-trabalho" role="tabpanel" aria-labelledby="aba-da-gaveta-trabalho">
      {children}
    </div>
  );
}

export default function Gaveta({ referencias, escolhas, nomeDaNorma, lerBlocos, lerAnosComLetra, mudancas, aoSalvar, aoApagar, marcas = {}, aoMarcar, foraDaLista = [], aoForaDaLista, aoAbrirEscolhas, aoFechar, consultar, pedir, estilo, pedidoDeFormulario, biblioteca: daBiblioteca }: Props) {
  const [aba, setAba] = useState<AbaDaGaveta>("trabalho");
  const naBiblioteca = useBibliotecaDaPessoa(daBiblioteca?.loja);
  const [busca, setBusca] = useState("");
  /** A lista de obras da busca por título está aberta: ela ocupa o lugar das fontes cadastradas (5f-4c). */
  const [listaAberta, setListaAberta] = useState(false);
  /** `novo`: o formulário de obra nova que o "@" pediu (17e-B): com a busca pelo DOI no alto e o sobrenome escrito. */
  const [formulario, setFormulario] = useState<{ base?: Referencia; origemDaBusca?: OrigemDaBuscaNaTela; rascunho?: { formulario: Formulario; titulo: string }; novo?: { sobrenome: string; titulo?: string; ano?: string } } | null>(null);
  const [ordem, setOrdem] = useState<OrdemDaGaveta>(() => lerOrdemDaGaveta());
  const [apagando, setApagando] = useState<string | null>(null);
  const [citacoes, setCitacoes] = useState(() => contarCitacoes(lerBlocos()));
  const [nosBlocos, setNosBlocos] = useState(() => contarBlocosDaObra(lerBlocos()));
  /** O arquivo de obras escolhido para trazer (5f-4b), ou nada. */
  const [trazendo, setTrazendo] = useState<ArquivoEscolhido | null>(null);
  /** Os PDFs escolhidos ou soltos para o Apud achar a obra de cada um (5f-5a), ou nada. */
  const [pdfs, setPdfs] = useState<PdfParaLer[] | null>(null);
  /** A busca que um PDF deixou pronta no campo de buscar (5f-5a). */
  const { deixarPronta, paraABusca } = useBuscaInicial();
  /** A última frase de "levei" ou do que deu errado ao escolher o arquivo (5f-4b). */
  const [avisoDeObras, setAvisoDeObras] = useState<{ tipo: "feito" | "erro"; texto: string } | null>(null);
  const [anos, setAnos] = useState<Record<string, string>>(() => lerAnosComLetra?.() ?? {});

  // O "@" pediu o formulário de uma obra de fora: abre na aba do trabalho, preenchido (5f-4c).
  const aoSalvarDoPedido = useRef<((obra: Referencia) => void) | null>(null);
  const aoCancelarDoPedido = useRef<(() => void) | null>(null);
  const ultimoPedido = useRef<number | null>(null);
  useEffect(() => {
    if (!pedidoDeFormulario || ultimoPedido.current === pedidoDeFormulario.chave) return;
    ultimoPedido.current = pedidoDeFormulario.chave;
    aoSalvarDoPedido.current = pedidoDeFormulario.aoSalvar;
    aoCancelarDoPedido.current = pedidoDeFormulario.aoCancelar ?? null;
    setAba("trabalho");
    setTrazendo(null);
    setPdfs(null);
    setFormulario(pedidoDeFormulario.novo ? { novo: pedidoDeFormulario.novo } : { base: pedidoDeFormulario.base, origemDaBusca: pedidoDeFormulario.origem });
  }, [pedidoDeFormulario]);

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

  /** O que a pessoa trouxe (a janela "Abrir" ou o arrastar): um arquivo de obras ou PDFs (5f-5a). */
  const abrirEscolha = (escolha: EscolhaDeObras) => {
    if (escolha.tipo === "arquivo") setTrazendo(escolha.arquivo);
    else setPdfs(escolha.pdfs);
  };

  /** "Trazer…": a janela "Abrir" e, escolhido o arquivo (ou os PDFs), a lista para conferir. */
  const escolherObras = async () => {
    setAvisoDeObras(null);
    try {
      const escolha = await arquivosDeObras.escolher();
      if (escolha) abrirEscolha(escolha);
    } catch (e) {
      setAvisoDeObras({ tipo: "erro", texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo." });
    }
  };

  /** Soltar um arquivo de obras ou PDFs na gaveta (5f-4b, 5f-5a): vale o mesmo que escolhê-los. */
  const soltarObras = async (arquivos: File[]) => {
    if (formulario || trazendo || pdfs) return; // com o formulário ou a lista aberta, o arquivo não vale
    setAvisoDeObras(null);
    try {
      const escolha = await escolhaDeArquivos(arquivos);
      if (escolha) abrirEscolha(escolha);
    } catch (e) {
      setAvisoDeObras({ tipo: "erro", texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo." });
    }
  };

  const vistas = useMemo(() => ordenarParaGaveta(buscarReferencias(referencias, busca), ordem), [referencias, busca, ordem]);

  const buscaDeObra = (
    <BuscaDeObra
      {...paraABusca}
      referencias={referencias}
      consultar={consultar}
      pedir={pedir}
      biblioteca={
        daBiblioteca
          ? {
              biblioteca: naBiblioteca.biblioteca ?? null,
              aoUsar: (o) => daBiblioteca.aoTrazer(trazerParaOTrabalho(o, referencias, (existentes) => novoIdDeReferencia(existentes)).obra),
            }
          : undefined
      }
      aoAchar={(referencia, origemDaBusca) => setFormulario({ base: referencia, origemDaBusca })}
      aoEditarRepetida={(existente) => setFormulario({ base: existente })}
      aoMostrarLista={setListaAberta}
    />
  );

  return (
    <aside
      className="gaveta"
      aria-label="Referências do trabalho"
      ref={gaveta}
      // O Esc fecha a gaveta enquanto ela mostra a lista; com um formulário ou uma importação aberta, o Esc não perde o que se escreveu (M-39).
      {...(!formulario && !trazendo && !pdfs ? { [MARCA_DO_ESC]: "" } : {})}
      {...(daBiblioteca
        ? {
            onDragOver: (ev: React.DragEvent) => ev.dataTransfer.types.includes("Files") && ev.preventDefault(),
            onDrop: (ev: React.DragEvent) => {
              const arquivos = Array.from(ev.dataTransfer.files);
              if (arquivos.length === 0) return;
              ev.preventDefault();
              void soltarObras(arquivos);
            },
          }
        : {})}
    >
      <div className="gaveta-topo">
        <span className="gaveta-titulo">Referências</span>
        <span className="dica-form">{referencias.length === 1 ? "1 obra" : `${referencias.length} obras`}</span>
        <span style={{ flex: 1 }} />
        <BotaoDeIcone nome="Fechar as Referências" icone="fechar" altura={28} {...{ [MARCA_DO_FECHAR]: "" }} onClick={aoFechar} />
      </div>

      {daBiblioteca && !formulario && !trazendo && !pdfs && (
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
              // Só a aba escolhida aponta para o painel: o da outra não existe na página (M-77, R6a).
              aria-controls={aba === id ? `painel-da-gaveta-${id}` : undefined}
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
      {naBiblioteca.erroAoGravar && !formulario && !trazendo && !pdfs && (
        <p className="erro-doi" role="status">
          {naBiblioteca.erroAoGravar.charAt(0).toUpperCase() + naBiblioteca.erroAoGravar.slice(1)}. O Apud tenta de novo na próxima mudança.
        </p>
      )}

      {daBiblioteca && pdfs ? (
        <TrazerPdfs
          pdfs={pdfs}
          existentes={[...referencias.map((r) => r.id), ...(naBiblioteca.biblioteca?.obras.map((o) => o.codigo) ?? [])]}
          outras={referencias}
          biblioteca={naBiblioteca.biblioteca}
          estilo={estilo}
          tambemNoTrabalho
          doTrabalho={referencias}
          aoTrazer={(obras, tambem) => {
            const r = trazerParaALoja(daBiblioteca.loja, obras, tambem, referencias);
            if (!r) return null;
            if (r.noTrabalho.length) daBiblioteca.aoTrazerVarias(r.noTrabalho);
            return { entraram: r.entraram, ligadas: r.ligadas, jaEstavam: r.jaEstavam };
          }}
          aoBuscar={(busca) => {
            // A busca (pelo título, ou pelo DOI achado) é do trabalho: a gaveta volta para essa aba.
            setAba("trabalho");
            setPdfs(null);
            deixarPronta(busca);
          }}
          aoFechar={() => setPdfs(null)}
          consultar={consultar}
          pedir={pedir}
        />
      ) : daBiblioteca && trazendo ? (
        <TrazerObras
          arquivo={trazendo}
          existentes={[...referencias.map((r) => r.id), ...(naBiblioteca.biblioteca?.obras.map((o) => o.codigo) ?? [])]}
          outras={referencias}
          biblioteca={naBiblioteca.biblioteca}
          estilo={estilo}
          tambemNoTrabalho
          doTrabalho={referencias}
          aoTrazer={(obras, tambem) => {
            const r = trazerParaALoja(daBiblioteca.loja, obras, tambem, referencias);
            if (!r) return null;
            if (r.noTrabalho.length) daBiblioteca.aoTrazerVarias(r.noTrabalho);
            return { entraram: r.entraram, ligadas: r.ligadas, jaEstavam: r.jaEstavam };
          }}
          aoFechar={() => setTrazendo(null)}
        />
      ) : daBiblioteca && aba === "biblioteca" && !formulario ? (
        <div id="painel-da-gaveta-biblioteca" role="tabpanel" aria-labelledby="aba-da-gaveta-biblioteca">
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
        <>
        {/* O formulário que o "@" pediu (17e-B): a busca pelo DOI no alto, e o formulário de obra nova embaixo. */}
        {formulario.novo && buscaDeObra}
        {!(formulario.novo && listaAberta) && (
        <FormularioDeReferencia
          key={formulario.base ? `base-${formulario.base.id}` : formulario.novo ? "novo-do-arroba" : "novo"}
          comecarCom={formulario.novo}
          base={formulario.base}
          origemDaBusca={formulario.origemDaBusca}
          rascunho={formulario.rascunho}
          existentes={referencias.map((r) => r.id)}
          outras={referencias}
          estilo={estilo}
          {...(aoMarcar && formulario.base && (citacoes.get(formulario.base.id) ?? 0) === 0 ? { marca: marcas[formulario.base.id] ?? null, aoMarcar: (m: ObraSemCitacao | null) => aoMarcar(formulario.base!.id, m) } : {})}
          {...(aoForaDaLista && formulario.base && (citacoes.get(formulario.base.id) ?? 0) > 0 ? { foraDaLista: foraDaLista.includes(formulario.base.id), aoForaDaLista: (f: boolean) => aoForaDaLista(formulario.base!.id, f) } : {})}
          aoSalvar={(r) => {
            aoSalvar(r);
            // A obra do "@" foi salva: a citação entra no texto (5f-4c).
            const depois = aoSalvarDoPedido.current;
            aoSalvarDoPedido.current = null;
            aoCancelarDoPedido.current = null;
            setFormulario(null);
            depois?.(r);
          }}
          aoCancelar={() => {
            aoSalvarDoPedido.current = null;
            const aoCancelar = aoCancelarDoPedido.current;
            aoCancelarDoPedido.current = null;
            setFormulario(null);
            aoCancelar?.();
          }}
        />
        )}
        </>
      ) : (
        // Com as abas, a lista deste trabalho é o painel da aba "Neste trabalho" (M-77).
        <PainelDaAba comAbas={!!daBiblioteca}>
          {buscaDeObra}

          {!listaAberta && (
          <>
          <div className={`gaveta-secao-topo ${daBiblioteca ? "quebra" : ""}`}>
            <span className="gaveta-rotulo">Obras cadastradas</span>
            <span style={{ flex: 1 }} />
            {daBiblioteca && (
              <>
                <button type="button" className="btn" style={{ minHeight: 32 }} onClick={() => void escolherObras()} title="Trazer obras do Zotero, do Mendeley ou de outro programa">
                  Trazer…
                </button>
                <LevarObras obras={referencias} nomeDoArquivo={daBiblioteca.nome || "Obras do trabalho"} aoAvisar={setAvisoDeObras} />
              </>
            )}
            <button type="button" className="btn" style={{ minHeight: 32 }} onClick={() => setFormulario({})}>
              Adicionar à mão
            </button>
          </div>
          {avisoDeObras && (
            <p className={avisoDeObras.tipo === "erro" ? "erro-doi" : "dica-form"} role="status">
              {avisoDeObras.texto}
            </p>
          )}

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

          {referencias.length === 0 ? (
            <div className="vazio-com-favo vazio-da-gaveta">
              <FavoApagado altura={56} />
              <p className="dica-form">Nenhuma obra ainda. Use “Adicionar à mão” para cadastrar a primeira. Você cadastra cada obra uma vez, e ela serve nas duas normas.</p>
            </div>
          ) : vistas.length === 0 ? (
            <p className="dica-form">Nenhuma obra com essa busca.</p>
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
                          {resumo.tipo} · {situacaoDaObra(vezes, marcas[r.id], nosBlocos.get(r.id) ?? 0)}
                        </span>
                      </span>
                      <button type="button" className="mini" onClick={() => setFormulario({ base: r })}>
                        Editar
                      </button>
                      <MenuSuspenso
                        rotulo={<Icone nome="pontos" tamanho={16} />}
                        rotuloAcessivel={`Mais opções de ${resumo.titulo}`}
                        classeDoBotao="mini"
                        lado="direita"
                        itens={() =>
                          itensDoMenuDaObra({
                            ...(r.tipo === "livro" ? { aoNovoCapitulo: () => setFormulario({ rascunho: { formulario: capituloDoLivro(r), titulo: "Novo capítulo deste livro" } }) } : {}),
                            ...(aoMarcar && vezes === 0 ? { marca: { atual: marcas[r.id], aoMarcar: (m: ObraSemCitacao | null) => aoMarcar(r.id, m) } } : {}),
                            ...(aoForaDaLista && vezes > 0 ? { foraDaLista: { fora: foraDaLista.includes(r.id), aoMudar: (f: boolean) => aoForaDaLista(r.id, f) } } : {}),
                            aoApagar: () => setApagando(r.id),
                          })
                        }
                      />
                    </div>
                    <SelosDaObra marca={vezes === 0 ? marcas[r.id] : null} fora={vezes > 0 && foraDaLista.includes(r.id)} />
                    {apagando === r.id && (
                      <div className="confirmar-apagar" role="alertdialog" aria-label="Confirmar que vai apagar a obra">
                        <p>{avisoDeApagar(vezes, nosBlocos.get(r.id) ?? 0) ?? (marcas[r.id] ? `Esta obra está marcada como ${NOME_DA_MARCA[marcas[r.id]]}. Apagar tira a obra da lista. Isso não pode ser desfeito.` : "Apagar esta obra? Isso não pode ser desfeito.")}</p>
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

          <section className="escolhas-atalho" aria-label="Escolhas do autor">
            {escolhas.length > 0 ? (
              <button type="button" className="btn" onClick={aoAbrirEscolhas} title={`A ${nomeDaNorma} aceita mais de uma forma em alguns pontos das citações e da lista (prenomes, grifo, et al.).`}>
                Escolhas do autor…
              </button>
            ) : (
              <p className="dica-form">A {nomeDaNorma} não tem escolhas para o autor.</p>
            )}
          </section>

          <p className="dica-form rodape-gaveta">A lista muda de forma sozinha quando você troca de norma.</p>
          </>
          )}
        </PainelDaAba>
      )}
    </aside>
  );
}
