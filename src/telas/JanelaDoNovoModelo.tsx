// A janela "Novo modelo…" (partes 4b-1 e 4b-4): o nome, o modelo de onde ele
// vem (a base) e o estilo das referências, que é o da base ou o de uma revista.
// O estilo da revista se procura no catálogo do Zotero que vai dentro do Apud
// (busca como a do Zotero: pelo nome, pela sigla ou pelo ISSN, sem internet) ou
// vem de um arquivo .csl que a revista mandou.

import { useEffect, useMemo, useRef, useState } from "react";
import { AbelhaDaEspera } from "../marca/Marca";
import { useEspera } from "../marca/espera";
import { catalogoDoApud } from "../citacoes/catalogo-no-programa";
import type { CatalogoDoZotero, EstiloAchado } from "../citacoes/catalogo";
import { nomeComVersao } from "../modelos/galeria";
import { comoCitar } from "../referencias/como-citar";
import type { ModeloResolvido } from "../modelos/tipos";
import { AVISO_DO_ESTILO_DA_REVISTA, descricaoDoAchado, estiloDeArquivo, resumoDoEstilo, type EstiloEscolhido } from "./estilo-da-revista";
import { JanelaDoNome } from "./JanelasDosModelos";
import { AVISO_DO_ESTILO_DE_NOTAS } from "../citacoes/estilo-importado";

/** O modelo Em branco não tem estilo das referências: quem parte dele escolhe o de uma revista. */
export const NOME_DO_EM_BRANCO = "Em branco";

interface Props {
  bases: ModeloResolvido[];
  baseInicial: ModeloResolvido;
  problema: (nome: string) => string | undefined;
  /**
   * Cria o modelo; com `editar`, o Editor de modelo abre logo depois (pedido do Francisco, 03/12/2026).
   * `comoCitar` é a forma de citar escolhida (14b-2), quando difere da base: o sistema ou o estilo pronto.
   */
  aoCriar: (nome: string, base: ModeloResolvido, estilo: EstiloEscolhido | null, editar: boolean, comoCitar?: string) => Promise<void>;
  /** Há o Editor de modelo: o botão principal é "Criar e editar", com "Só criar" ao lado. */
  comEditar?: boolean;
  aoCancelar: () => void;
  /** De onde vem o catálogo (os testes põem o deles). */
  abrirCatalogo?: () => Promise<CatalogoDoZotero>;
}

export function JanelaDoNovoModelo({ bases, baseInicial, problema, aoCriar, aoCancelar, comEditar = false, abrirCatalogo = catalogoDoApud }: Props) {
  const [base, setBase] = useState(baseInicial);
  const [doEstilo, setDoEstilo] = useState<"base" | "revista">(baseInicial.identificacao.nome === NOME_DO_EM_BRANCO ? "revista" : "base");
  const [escolhido, setEscolhido] = useState<EstiloEscolhido | null>(null);
  const emBranco = base.identificacao.nome === NOME_DO_EM_BRANCO;
  const daRevista = emBranco || doEstilo === "revista";
  // "Como citar" (14b-2): as formas da base (o sistema dela e os estilos prontos), antes do estilo de uma revista.
  const como = emBranco ? undefined : comoCitar(base);
  const [forma, setForma] = useState<string | undefined>(undefined);
  const formaAtual = como?.opcoes.some((o) => o.id === forma) ? forma! : como?.padrao;

  const criar = async (nome: string, editar: boolean) => {
    if (daRevista && !escolhido) {
      throw new Error("Escolha o estilo da revista: procure pelo nome dela ou importe o arquivo .csl que ela mandou.");
    }
    await aoCriar(nome, base, daRevista ? escolhido : null, editar, !daRevista && como && formaAtual !== como.padrao ? formaAtual : undefined);
  };

  const trocarBase = (b: ModeloResolvido) => {
    setBase(b);
    if (b.identificacao.nome === NOME_DO_EM_BRANCO) setDoEstilo("revista");
  };

  return (
    <JanelaDoNome
      titulo="Novo modelo"
      classeExtra="janela-do-novo-modelo"
      explicacao="O modelo novo começa igual ao modelo de onde vem e guarda só o que você mudar nele. Quando a base ganhar uma revisão, os seus trabalhos perguntam se querem a mudança."
      inicial=""
      problema={problema}
      botao={comEditar ? "Criar e editar" : "Criar o modelo"}
      {...(comEditar ? { outroBotao: { rotulo: "Só criar", aoConfirmar: (nome: string) => criar(nome, false) } } : {})}
      aoCancelar={aoCancelar}
      aoConfirmar={(nome) => criar(nome, comEditar)}
    >
      <fieldset className="grupo-form gl-bases">
        <legend>Vem de</legend>
        {bases.map((b) => (
          <label key={b.identificacao.id} className="opcao-escolha">
            <input type="radio" name="base-do-modelo" checked={b.identificacao.id === base.identificacao.id} onChange={() => trocarBase(b)} />
            <span>{b.identificacao.nome === NOME_DO_EM_BRANCO ? "Em branco (sem estilo das referências)" : nomeComVersao(b.identificacao)}</span>
          </label>
        ))}
      </fieldset>
      {como ? (
        <fieldset className="grupo-form gl-estilo">
          <legend>Como citar</legend>
          {como.opcoes.map((o) => (
            <label key={o.id} className="opcao-escolha">
              <input
                type="radio"
                name="como-citar-do-modelo"
                checked={!daRevista && formaAtual === o.id}
                onChange={() => {
                  setForma(o.id);
                  setDoEstilo("base");
                }}
              />
              <span>{o.rotulo}</span>
            </label>
          ))}
          <label className="opcao-escolha">
            <input type="radio" name="como-citar-do-modelo" checked={daRevista} onChange={() => setDoEstilo("revista")} />
            <span>O de uma revista</span>
          </label>
          {daRevista && <EscolhaDoEstilo escolhido={escolhido} aoEscolher={setEscolhido} abrirCatalogo={abrirCatalogo} />}
        </fieldset>
      ) : (
        <fieldset className="grupo-form gl-estilo">
          <legend>Estilo das referências</legend>
          <label className="opcao-escolha">
            <input type="radio" name="estilo-do-modelo" checked={!daRevista} disabled={emBranco} onChange={() => setDoEstilo("base")} />
            <span>O da base{emBranco ? " (o Em branco não tem)" : ""}</span>
          </label>
          <label className="opcao-escolha">
            <input type="radio" name="estilo-do-modelo" checked={daRevista} onChange={() => setDoEstilo("revista")} />
            <span>O da revista</span>
          </label>
          {daRevista && <EscolhaDoEstilo escolhido={escolhido} aoEscolher={setEscolhido} abrirCatalogo={abrirCatalogo} />}
        </fieldset>
      )}
    </JanelaDoNome>
  );
}

type Catalogo = { estado: "abrindo" } | { estado: "pronto"; catalogo: CatalogoDoZotero } | { estado: "erro"; erro: string };

/** A busca no catálogo, o botão de importar um .csl e o estilo escolhido. */
export function EscolhaDoEstilo({
  escolhido,
  aoEscolher,
  abrirCatalogo,
}: {
  escolhido: EstiloEscolhido | null;
  aoEscolher: (e: EstiloEscolhido | null) => void;
  abrirCatalogo: () => Promise<CatalogoDoZotero>;
}) {
  const [catalogo, setCatalogo] = useState<Catalogo>({ estado: "abrindo" });
  const [busca, setBusca] = useState("");
  const [soPortugues, setSoPortugues] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  const [trabalhando, setTrabalhando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const aguardando = useRef(0);
  // Espera pequena (0d-6): a abelha das palavrinhas, só se passar de 0,3 s.
  const esperaDoCatalogo = useEspera(catalogo.estado === "abrindo");

  useEffect(() => {
    let vivo = true;
    abrirCatalogo().then(
      (c) => vivo && setCatalogo({ estado: "pronto", catalogo: c }),
      (e: Error) => vivo && setCatalogo({ estado: "erro", erro: e.message }),
    );
    return () => {
      vivo = false;
    };
  }, [abrirCatalogo]);

  const achados = useMemo(
    () => (catalogo.estado === "pronto" ? catalogo.catalogo.buscar(busca, { soPortugues }) : { achados: [], total: 0 }),
    [catalogo, busca, soPortugues],
  );

  const escolher = async (a: EstiloAchado) => {
    if (catalogo.estado !== "pronto") return;
    const vez = ++aguardando.current;
    setProblema(null);
    setTrabalhando(true);
    try {
      const r = await catalogo.catalogo.paraImportar(a.estilo);
      if (vez !== aguardando.current) return;
      if (r.ok) aoEscolher({ estilo: r.estilo, origem: "catálogo do Zotero" });
      else setProblema(r.erro);
    } catch (e) {
      if (vez === aguardando.current) setProblema((e as Error).message);
    } finally {
      if (vez === aguardando.current) setTrabalhando(false);
    }
  };

  const doArquivo = async (f: File) => {
    const vez = ++aguardando.current;
    setProblema(null);
    setTrabalhando(true);
    try {
      const r = await estiloDeArquivo(f.name, await f.text(), catalogo.estado === "pronto" ? catalogo.catalogo : null);
      if (vez !== aguardando.current) return;
      if (r.ok) aoEscolher(r.escolhido);
      else setProblema(r.erro);
    } catch (e) {
      if (vez === aguardando.current) setProblema((e as Error).message);
    } finally {
      if (vez === aguardando.current) setTrabalhando(false);
    }
  };

  return (
    <div className="gl-estilo-revista">
      {escolhido && (
        <div className="gl-estilo-escolhido" role="status">
          <b>{resumoDoEstilo(escolhido.estilo)}</b>
          <span className="gl-estilo-origem">de {escolhido.origem}</span>
          <span className="aviso-form">{AVISO_DO_ESTILO_DA_REVISTA}</span>
          <button type="button" className="btn" onClick={() => aoEscolher(null)}>
            Tirar
          </button>
        </div>
      )}
      <label className="campo-form">
        <span>Procurar a revista ou o estilo</span>
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Nome da revista, sigla ou ISSN"
          autoComplete="off"
          spellCheck={false}
          disabled={catalogo.estado !== "pronto"}
        />
      </label>
      <label className="opcao-escolha">
        <input type="checkbox" checked={soPortugues} onChange={(e) => setSoPortugues(e.target.checked)} />
        <span>Só estilos em português</span>
      </label>
      {(catalogo.estado === "abrindo" || esperaDoCatalogo.visivel) && (
        <p className="dica-form">
          {esperaDoCatalogo.visivel && <AbelhaDaEspera pronto={esperaDoCatalogo.pronto} aoTerminar={esperaDoCatalogo.terminou} />}
          Abrindo o catálogo de estilos{esperaDoCatalogo.visivel ? "" : "…"}
        </p>
      )}
      {catalogo.estado === "erro" && (
        <p className="erro-form" role="alert">
          {catalogo.erro}. Você ainda pode importar o arquivo .csl da revista.
        </p>
      )}
      {catalogo.estado === "pronto" && busca.trim() !== "" && (
        <>
          <ul className="gl-achados" aria-label="Estilos encontrados">
            {achados.achados.map((a) => (
              <li key={a.estilo.a}>
                <button
                  type="button"
                  className={`gl-achado ${a.deNotas ? "de-notas" : ""} ${escolhido?.estilo.ficha.titulo === a.estilo.t && escolhido.origem === "catálogo do Zotero" ? "on" : ""}`}
                  disabled={a.deNotas || trabalhando}
                  onClick={() => void escolher(a)}
                  title={a.deNotas ? AVISO_DO_ESTILO_DE_NOTAS : undefined}
                >
                  <span className="gl-achado-nome">{a.estilo.t}</span>
                  <span className="gl-achado-info">{a.deNotas ? "em nota de rodapé: chega na parte Sistemas" : descricaoDoAchado(a.estilo)}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="dica-form" aria-live="polite">
            {achados.total === 0
              ? "Nenhum estilo com esse nome. Tente só uma parte do nome, a sigla ou o ISSN."
              : achados.total > achados.achados.length
                ? `Mostrando ${achados.achados.length} de ${achados.total}: escreva mais para achar o seu.`
                : `${achados.total} ${achados.total === 1 ? "estilo" : "estilos"}.`}
          </p>
        </>
      )}
      {problema && (
        <p className="erro-form" role="alert">
          {problema}
        </p>
      )}
      <div className="gl-importar-csl">
        <button type="button" className="btn" onClick={() => arquivo.current?.click()} disabled={trabalhando}>
          Importar um arquivo .csl…
        </button>
        <input
          ref={arquivo}
          type="file"
          accept=".csl,.xml,text/xml,application/xml"
          hidden
          aria-label="Arquivo .csl da revista"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void doArquivo(f);
          }}
        />
      </div>
    </div>
  );
}
