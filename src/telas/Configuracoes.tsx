import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { Abertura, DadosDoTrabalho, Documento, Referencia, TipoDeTrabalho } from "../documento/modelo";
import type { MudarTodos } from "../editor/Ajustes";
import { explicacaoDaLinha } from "../editor/exemplos-do-painel";
import { prenderTab } from "../editor/foco";
import { Linha } from "../editor/LinhaNaTela";
import { completarValor, escritaDaLinha, linhasNaTela, valorDoModeloNaLinha, valorNaTela } from "../editor/painel-controles";
import { ELEMENTO_DA_ABERTURA, pedidoNoModelo } from "../forma/abertura";
import type { ForaDaNormaNoTrabalho, LugarDoBloco } from "../modelos/fora-da-norma";
import type { LinhaDoPainel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import type { SituacaoDaPaginaDeTitulo } from "./abertura";
import { resumoDaAbertura } from "./abertura";
import CamposDosDados from "./CamposDosDados";
import {
  ASSUNTOS,
  ASSUNTOS_COM_LINHAS,
  assuntosComMudanca,
  buscar,
  caminhoAteOGrupo,
  contarLinhas,
  ehFolha,
  entradasDaBusca,
  escolhasComuns,
  escolhasDoResto,
  ligadasNoTrabalho,
  linhasDoResto,
  linhasDosAssuntos,
  nomeDoAssunto,
  type AssuntoComLinhas,
  type AssuntoDasConfiguracoes,
  type FolhaLida,
  type GrupoLido,
} from "./configuracoes-assuntos";
import EscolhasDoAutor, { Escolha } from "./EscolhasDoAutor";
import ForaDaNormaDoTrabalho from "./ForaDaNormaDoTrabalho";
import type { FormaNaTela } from "./ListaDeAfiliacoes";
import SeletorDoIdioma from "./SeletorDoIdioma";
import { TIPOS } from "./trabalho";

export type { AssuntoDasConfiguracoes } from "./configuracoes-assuntos";

/** Uma linha da lista da esquerda: um assunto, ou uma folha da Abertura (recuada). */
interface ItemDaLista {
  id: AssuntoDasConfiguracoes;
  nome: string;
  embaixo?: true;
  folha?: true;
}

interface Props {
  /** O assunto aberto, na lista da esquerda. */
  assunto: AssuntoDasConfiguracoes;
  /** O cursor começa na busca (Ctrl+, e Arquivo › Configurações do trabalho…); nos outros caminhos, no assunto. */
  focarNaBusca?: boolean;
  aoTrocarAssunto: (a: AssuntoDasConfiguracoes) => void;
  dados: DadosDoTrabalho;
  abertura: Abertura;
  /** O nome da norma do trabalho. */
  nomeDaNorma: string;
  /** O modelo do trabalho como ele vem (a cópia que o arquivo leva), sem as escolhas do trabalho. */
  modelo: ModeloResolvido;
  /** O modelo do trabalho com as escolhas de agora (o do PDF): lido a cada desenho, porque muda a cada escolha. */
  lerModelo: () => ModeloResolvido;
  /** Os modelos que o trabalho pode usar (os do Apud e os da pessoa, 4b-1). */
  modelos: Array<{ id: string; nome: string; grupo: "apud" | "pessoa" }>;
  escolhas: EscolhaDoAutor[];
  /** As obras do trabalho, para os avisos das Escolhas do autor (5c-2). */
  referencias?: readonly Referencia[];
  aoMudarDados: (d: DadosDoTrabalho) => void;
  aoMudarAbertura: (fazer: (a: Abertura) => Abertura) => void;
  /** Troca o modelo do trabalho, pelo código. */
  aoTrocarNorma: (id: string) => void;
  aoEscolher: (e: EscolhaDoAutor, valor: string) => void;
  /**
   * Cada linha da janela grava como o "Todos os iguais" do painel: nas escolhas do trabalho, no elemento que a linha diz.
   * Nunca "só este": o "só este" é de um bloco, e a janela não sabe qual.
   */
  aoMudarTodos: MudarTodos;
  /** O que a página de título do modelo faz neste trabalho: os campos Título curto e Nota do autor aparecem em Dados quando o modelo tem página de título. */
  paginaDeTitulo?: SituacaoDaPaginaDeTitulo;
  /** A função que o modelo dá ao orientador na banca (em cinza no campo Função dele). */
  funcaoDoOrientador?: string;
  /** A forma das afiliações no modelo, para a prévia em Dados (etapa 3k-2). */
  formaDasAfiliacoes?: FormaNaTela;
  /** O que o trabalho tem fora da norma (e o documento, para dar nome aos blocos). */
  lerForaDaNorma?: () => { fora: ForaDaNormaNoTrabalho; documento: Documento };
  /** Fecha as Configurações e leva ao bloco. */
  aoIrAoBloco?: (lugar: LugarDoBloco) => void;
  /** Os tipos de bloco que o texto tem (a lista do que vem depois do texto: apêndice, anexo, glossário, índice). */
  tiposNoTexto?: readonly string[];
  /** Fecha as Configurações e abre a Abertura no texto (no bloco pedido; sem ele, no primeiro). */
  aoEditarNaAbertura?: (bloco?: number) => void;
  aoFechar: () => void;
}

/**
 * As Configurações do trabalho (17d-1): uma lista de assuntos à esquerda (o comum primeiro, e a busca em tudo), e à
 * direita o assunto aberto. Cada linha é a linha do painel completo (o mesmo componente, lida pela mesma função) e
 * grava como o "Todos os iguais". Os elementos antes do texto (capa, resumos...) ficam na Abertura, no alto do texto.
 */
export default function Configuracoes(p: Props) {
  const janela = useRef<HTMLDivElement>(null);
  const busca = useRef<HTMLInputElement>(null);
  const conteudo = useRef<HTMLDivElement>(null);
  const [consulta, setConsulta] = useState("");
  const [mensagem, setMensagem] = useState<{ chave: string; erro?: string; avisos: string[] } | null>(null);
  const fechar = useRef(p.aoFechar);
  fechar.current = p.aoFechar;

  // O modelo com as escolhas de agora: muda de objeto a cada escolha, e as linhas são lidas de novo.
  const modeloAgora = p.lerModelo();
  const usaPaginaDeTitulo = !!pedidoNoModelo(modeloAgora)("paginaDeTitulo") || p.abertura.blocos.some((b) => b.tipo === "paginaDeTitulo");
  const lido = useMemo(
    () => linhasDosAssuntos(p.modelo, modeloAgora, { paginaDeTitulo: usaPaginaDeTitulo }),
    [p.modelo, modeloAgora, usaPaginaDeTitulo],
  );
  // As folhas que o trabalho liga (a Abertura) e o resto de cada assunto, o que "Mostrar todas" abre.
  const chaveDoTexto = (p.tiposNoTexto ?? []).join(",");
  const ligadas = useMemo(() => ligadasNoTrabalho(p.abertura.blocos, p.tiposNoTexto), [p.abertura.blocos, chaveDoTexto]); // eslint-disable-line react-hooks/exhaustive-deps
  const doResto = useMemo(() => linhasDoResto(p.modelo, modeloAgora, ligadas), [p.modelo, modeloAgora, ligadas]);
  // Uma folha que já não está ligada (a pessoa a tirou) volta para a Abertura.
  const folhaAberta = ehFolha(p.assunto) ? doResto.folhas.find((f) => f.id === p.assunto) : undefined;
  const assunto: AssuntoDasConfiguracoes = ehFolha(p.assunto) && !folhaAberta ? "abertura" : p.assunto;
  const [abertas, setAbertas] = useState<ReadonlySet<string>>(new Set());
  const foraLido = useMemo(() => p.lerForaDaNorma?.(), [modeloAgora]); // eslint-disable-line react-hooks/exhaustive-deps
  const totalFora = foraLido ? foraLido.fora.escolhas.length + foraLido.fora.blocos.length : 0;
  const comMudanca = useMemo(() => assuntosComMudanca(lido, p.escolhas, doResto), [lido, p.escolhas, doResto]);
  const entradas = useMemo(() => entradasDaBusca(lido, p.escolhas, !!p.lerForaDaNorma, doResto), [lido, p.escolhas, p.lerForaDaNorma, doResto]);
  const procurando = consulta.trim().length > 0;
  const resultados = useMemo(() => buscar(consulta, entradas), [consulta, entradas]);

  useEffect(() => {
    if (p.focarNaBusca) busca.current?.focus();
    else (document.getElementById(`cfg-aba-${p.assunto}`) ?? janela.current?.querySelector<HTMLElement>("select"))?.focus();
    // Só ao abrir: depois, quem escolhe o assunto é a pessoa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        // Na busca com texto, o Esc limpa a busca; com ela vazia (ou fora dela), fecha a janela.
        if (document.activeElement === busca.current && busca.current?.value) setConsulta("");
        else fechar.current();
      }
      if (ev.key === "Tab" && !ev.altKey && !ev.ctrlKey && !ev.metaKey && janela.current && prenderTab(janela.current, ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };
    document.addEventListener("keydown", aoApertar, true);
    return () => document.removeEventListener("keydown", aoApertar, true);
  }, []);

  // Outro assunto: o conteúdo volta ao alto.
  useEffect(() => {
    conteudo.current?.scrollTo?.({ top: 0 });
  }, [assunto, procurando]);

  // A lista da esquerda: com a Abertura aberta (ou uma folha dela), as folhas ligadas aparecem recuadas embaixo dela.
  const itens: ItemDaLista[] = ASSUNTOS.flatMap((a): ItemDaLista[] =>
    a.id === "abertura" && (assunto === "abertura" || ehFolha(assunto)) ? [a, ...doResto.folhas.map((f) => ({ id: f.id, nome: f.nome, folha: true as const }))] : [a],
  );

  /** Abre o assunto; `comTodas` abre também o "Mostrar todas" dele (a busca achou uma linha que só está lá). */
  const abrirAssunto = (a: AssuntoDasConfiguracoes, comTodas = false) => {
    setConsulta("");
    if (comTodas) setAbertas((antes) => new Set(antes).add(a));
    p.aoTrocarAssunto(a);
  };
  const alternarTodas = (a: AssuntoComLinhas) =>
    setAbertas((antes) => {
      const novo = new Set(antes);
      if (!novo.delete(a)) novo.add(a);
      return novo;
    });

  const moverAssunto = (ev: React.KeyboardEvent, i: number) => {
    const novo = ev.key === "ArrowDown" ? i + 1 : ev.key === "ArrowUp" ? i - 1 : ev.key === "Home" ? 0 : ev.key === "End" ? itens.length - 1 : null;
    if (novo === null) return;
    ev.preventDefault();
    const alvo = itens[(novo + itens.length) % itens.length];
    abrirAssunto(alvo.id);
    requestAnimationFrame(() => document.getElementById(`cfg-aba-${alvo.id}`)?.focus());
  };

  // --- Uma linha do painel, na janela: grava como o "Todos os iguais".
  const chaveDaLinha = (l: LinhaDoPainel) => `${l.todosEm}/${l.propriedade}`;
  const resultadoDaEscrita = (l: LinhaDoPainel, r: ReturnType<MudarTodos>, comAvisos: boolean) =>
    setMensagem(r.ok ? (comAvisos && r.avisos.length ? { chave: chaveDaLinha(l), avisos: r.avisos } : null) : { chave: chaveDaLinha(l), erro: r.erro, avisos: [] });
  const voltarAoDoModelo = (l: LinhaDoPainel) => {
    const texto = valorDoModeloNaLinha(p.modelo, l);
    if (texto === undefined) return;
    resultadoDaEscrita(l, p.aoMudarTodos(l.todosEm, escritaDaLinha(l, texto)), false);
  };
  const desenharLinha = (grupo: GrupoLido, t: ReturnType<typeof linhasNaTela>[number]) => {
    const valor = valorNaTela(grupo.linhas, t.linha);
    const minha = mensagem?.chave === chaveDaLinha(t.linha) ? mensagem : null;
    return (
      <Fragment key={`${grupo.secao.elemento}/${t.linha.propriedade}`}>
        <Linha
          l={t.linha}
          rotulo={t.rotulo}
          controle={t.controle}
          valor={valor}
          exemplo={explicacaoDaLinha(modeloAgora, grupo.secao.elemento, t.linha.propriedade, valor)}
          modo="todos"
          frase=""
          edicao={null}
          aoEscrever={(texto) => resultadoDaEscrita(t.linha, p.aoMudarTodos(t.linha.todosEm, escritaDaLinha(t.linha, completarValor(t.linha, texto))), true)}
          aoVoltar={() => voltarAoDoModelo(t.linha)}
        />
        {minha?.erro && (
          <p className="janelinha-erro" role="alert">
            {minha.erro}
          </p>
        )}
        {/* O aviso de fora da norma a própria linha já mostra: aqui só o que a linha não diz. */}
        {minha?.avisos.filter((a) => a !== t.linha.foraDaNorma?.aviso).map((a) => (
          <p key={a} className="pc-aviso" role="status">
            {a}
          </p>
        ))}
      </Fragment>
    );
  };
  const desenharGrupo = (grupo: GrupoLido, semTitulo = false) => (
    <section key={grupo.chave} className="cfg-grupo" aria-label={grupo.titulo}>
      {grupo.titulo && !semTitulo && <h4 className="pc-secao-nome">{grupo.titulo}</h4>}
      {linhasNaTela(grupo.linhas).map((t) => desenharLinha(grupo, t))}
    </section>
  );

  /**
   * "Mostrar todas (N)": no fim do assunto, abre ali mesmo o resto das linhas, cada elemento com o nome como título pequeno.
   * Sem nada a mais (Referências na ABNT tem muito; o que o modelo não usa não conta), o botão não aparece.
   */
  const desenharResto = (a: AssuntoComLinhas) => {
    const grupos = doResto.resto[a];
    const dasEscolhas = a === "citacoes" ? escolhasDoResto(p.escolhas) : [];
    const n = contarLinhas(grupos) + dasEscolhas.length;
    if (n === 0) return null;
    const aberto = abertas.has(a);
    const id = `cfg-resto-${a}`;
    return (
      <div className="cfg-resto">
        <button type="button" className="cfg-mostrar-todas" aria-expanded={aberto} aria-controls={aberto ? id : undefined} onClick={() => alternarTodas(a)}>
          {aberto ? "Mostrar só as mais usadas" : `Mostrar todas (${n})`}
        </button>
        {aberto && (
          <div id={id} className="cfg-resto-linhas">
            {dasEscolhas.length > 0 && (
              <section className="cfg-grupo" aria-label="Escolhas do autor">
                <h4 className="pc-secao-nome">Escolhas do autor</h4>
                {dasEscolhas.map((e) => (
                  <Escolha key={e.chave} e={e} aoEscolher={p.aoEscolher} referencias={p.referencias ?? []} />
                ))}
              </section>
            )}
            {grupos.map((g) => desenharGrupo(g))}
          </div>
        )}
      </div>
    );
  };

  /** O que um assunto com linhas mostra: as comuns dele (as Escolhas do autor, em Citações, e a Abertura, com o que está ligado) e, nele, o "Mostrar todas". */
  const desenharAssunto = (a: AssuntoComLinhas, comTodas = true) => {
    const comuns = escolhasComuns(p.escolhas);
    const grupos = lido[a].map((g) => desenharGrupo(g));
    return (
      <>
        {a === "citacoes" && comuns.length > 0 && <EscolhasDoAutor escolhas={comuns} nomeDaNorma={p.nomeDaNorma} aoEscolher={p.aoEscolher} referencias={p.referencias} />}
        {a === "abertura" && (
          <div className="cfg-abertura">
            <p className="cfg-abertura-texto">
              <span className="pc-rotulo">Ligadas no trabalho</span>
              <span className="dica-form">{p.abertura.blocos.length ? resumoDaAbertura(p.abertura.blocos, 8) : "nada antes do texto"}</span>
            </p>
            {p.aoEditarNaAbertura && (
              <button type="button" className="btn" onClick={() => p.aoEditarNaAbertura?.()}>
                Editar na Abertura
              </button>
            )}
          </div>
        )}
        {grupos}
        {comTodas && desenharResto(a)}
      </>
    );
  };

  /** Uma folha ligada na Abertura: todas as escolhas dela (as mais usadas primeiro), e o caminho para escrevê-la no texto. */
  const desenharFolha = (f: FolhaLida) => {
    const primeiro = p.abertura.blocos.findIndex((b) => ELEMENTO_DA_ABERTURA[b.tipo] === f.elemento);
    return (
      <>
        <div className="cfg-assunto-cabeca">
          <h3 className="cfg-assunto-titulo">{f.nome}</h3>
          {p.aoEditarNaAbertura && (
            <button type="button" className="btn" onClick={() => p.aoEditarNaAbertura?.(Math.max(primeiro, 0))}>
              Editar na Abertura
            </button>
          )}
        </div>
        {f.grupos.map((g) => desenharGrupo(g, f.grupos.length === 1))}
      </>
    );
  };

  /** A linha achada só aparece com "Mostrar todas" aberto: o caminho abre o assunto já com ele aberto. */
  const soEstaNoResto = (r: ReturnType<typeof buscar>[number]) =>
    r.tipo === "linha" && !ehFolha(r.assunto) ? doResto.resto[r.assunto].includes(r.grupo) : r.tipo === "escolha" ? escolhasDoResto(p.escolhas).includes(r.escolha) : false;
  const desenharResultados = () => (
    <>
      <p className="dica-form cfg-contagem" role="status">
        {resultados.length === 0 ? `Nada encontrado para “${consulta.trim()}”.` : resultados.length === 1 ? "1 resultado" : `${resultados.length} resultados`}
      </p>
      {resultados.map((r, i) => (
        <div key={`${r.caminho.join("/")}-${i}`} className="cfg-resultado">
          {/* Os resultados seguidos do mesmo lugar (as quatro linhas do Nível 2) dividem um caminho só. */}
          {(i === 0 || caminhoAteOGrupo(resultados[i - 1]) !== caminhoAteOGrupo(r)) && (
            <button type="button" className="cfg-caminho" onClick={() => abrirAssunto(r.assunto, soEstaNoResto(r))} title={`Abrir ${nomeDoAssunto(r.assunto)}`}>
              {caminhoAteOGrupo(r)}
            </button>
          )}
          {r.tipo === "linha" && linhasNaTela(r.grupo.linhas).filter((t) => t.linha === r.linha).map((t) => desenharLinha(r.grupo, t))}
          {r.tipo === "escolha" && <Escolha e={r.escolha} aoEscolher={p.aoEscolher} referencias={p.referencias ?? []} />}
        </div>
      ))}
    </>
  );

  const desenharTrabalho = () => (
    <>
      <fieldset className="grupo-form">
        <legend>Tipo de trabalho</legend>
        {TIPOS.map((t) => (
          <label key={t.tipo} className="opcao-escolha">
            <input type="radio" name="config-tipo" checked={p.dados.tipo === t.tipo} onChange={() => p.aoMudarDados({ ...p.dados, tipo: t.tipo as TipoDeTrabalho })} />
            <span>
              {t.nome}
              <span className="dica-form"> — {t.explicacao}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className="grupo-form">
        <legend>Modelo</legend>
        <div className="seletor-norma" role="group" aria-label="Modelo do trabalho">
          {p.modelos
            .filter((m) => m.grupo === "apud")
            .map((m) => {
              const on = m.id === p.modelo.identificacao.id;
              return (
                <button key={m.id} type="button" className={`seg ${on ? "on" : ""}`} aria-pressed={on} onClick={() => p.aoTrocarNorma(m.id)}>
                  {m.nome}
                </button>
              );
            })}
        </div>
        {p.modelos.some((m) => m.grupo === "pessoa") && (
          <div className="modelos-da-pessoa" role="group" aria-label="Seus modelos">
            <span className="dica-form">Seus modelos:</span>
            {p.modelos
              .filter((m) => m.grupo === "pessoa")
              .map((m) => (
                <label key={m.id} className="opcao-escolha">
                  <input type="radio" name="modelo-da-pessoa" checked={m.id === p.modelo.identificacao.id} onChange={() => p.aoTrocarNorma(m.id)} />
                  <span>{m.nome}</span>
                </label>
              ))}
          </div>
        )}
        <p className="dica-form">Trocar de modelo não apaga nada: o texto, os dados e as referências continuam, e o PDF muda de forma.</p>
      </fieldset>
      {/* 3n-3a: o idioma do trabalho, que vale para o texto todo (a hifenização, as aspas e as palavras do modelo). */}
      <fieldset className="grupo-form">
        <legend>Idioma do trabalho</legend>
        <SeletorDoIdioma codigo={p.dados.idioma} aoMudar={(idioma) => p.aoMudarDados({ ...p.dados, idioma })} />
      </fieldset>
      <fieldset className="grupo-form">
        <legend>Avaliação cega</legend>
        <label className="marcar-form">
          <input type="checkbox" checked={p.abertura.semIdentificacao} onChange={(e) => p.aoMudarAbertura((a) => ({ ...a, semIdentificacao: e.target.checked }))} />
          <span>Versão sem identificação</span>
        </label>
        <p className="dica-form">Os nomes dos autores e do orientador e as afiliações ficam guardados, mas não saem no PDF.</p>
      </fieldset>
    </>
  );

  const desenharMaisUsadas = () => (
    <>
      {ASSUNTOS_COM_LINHAS.map((a) => {
        const temEscolhas = a === "citacoes" && escolhasComuns(p.escolhas).length > 0;
        if (lido[a].length === 0 && !temEscolhas && a !== "abertura") return null;
        return (
          <section key={a} className="cfg-assunto-secao" aria-label={nomeDoAssunto(a)}>
            <h3 className="cfg-assunto-titulo">{nomeDoAssunto(a)}</h3>
            {desenharAssunto(a, false)}
          </section>
        );
      })}
    </>
  );

  const desenharConteudo = () => {
    if (folhaAberta) return desenharFolha(folhaAberta);
    switch (assunto) {
      case "trabalho":
        return desenharTrabalho();
      case "mais-usadas":
        return desenharMaisUsadas();
      case "fora-da-norma":
        return foraLido && p.aoIrAoBloco ? (
          <ForaDaNormaDoTrabalho fora={foraLido.fora} documento={foraLido.documento} nomeDaNorma={p.nomeDaNorma} aoIrAoBloco={p.aoIrAoBloco} />
        ) : null;
      case "dados":
        return <CamposDosDados dados={p.dados} aoMudar={p.aoMudarDados} nomeDaNorma={p.nomeDaNorma} paginaDeTitulo={p.paginaDeTitulo} funcaoDoOrientador={p.funcaoDoOrientador} formaDasAfiliacoes={p.formaDasAfiliacoes} />;
      default:
        return desenharAssunto(assunto as AssuntoComLinhas);
    }
  };

  const rotuloNoMenu = (id: AssuntoDasConfiguracoes) => `${ehFolha(id) ? "\u00A0\u00A0\u00A0" : ""}${nomeDoAssunto(id)}${id === "fora-da-norma" && totalFora > 0 ? ` (${totalFora})` : ""}${comMudanca.has(id) ? " •" : ""}`;
  const primeiroDeBaixo = itens.findIndex((a) => a.embaixo);

  return (
    <div className="janela-fundo">
      <div ref={janela} className="janela-citacao janela-configuracoes" role="dialog" aria-modal="true" aria-labelledby="titulo-das-configuracoes">
        <div className="gaveta-topo cfg-topo">
          <h2 id="titulo-das-configuracoes">Configurações do trabalho</h2>
          <span style={{ flex: 1 }} />
          <input
            ref={busca}
            type="search"
            className="cfg-busca"
            placeholder="Procurar configuração (ex.: margem)"
            aria-label="Procurar configuração"
            value={consulta}
            onChange={(ev) => setConsulta(ev.target.value)}
          />
          <button type="button" className="btn" onClick={p.aoFechar}>
            Fechar
          </button>
        </div>

        <div className="cfg-corpo">
          {/* A 1000 px ou menos, a lista vira este menu suspenso no alto. */}
          <select className="cfg-menu pc-select" aria-label="Assunto" value={assunto} onChange={(ev) => abrirAssunto(ev.target.value as AssuntoDasConfiguracoes)}>
            {itens.map((a) => (
              <option key={a.id} value={a.id}>
                {rotuloNoMenu(a.id)}
              </option>
            ))}
          </select>
          <div className="cfg-lista" role="tablist" aria-orientation="vertical" aria-label="Assuntos">
            {itens.map((a, i) => {
              const aberto = !procurando && assunto === a.id;
              return (
                <button
                  key={a.id}
                  id={`cfg-aba-${a.id}`}
                  type="button"
                  role="tab"
                  aria-selected={aberto}
                  aria-controls="cfg-painel"
                  aria-expanded={a.id === "abertura" && doResto.folhas.length > 0 ? assunto === "abertura" || ehFolha(assunto) : undefined}
                  tabIndex={assunto === a.id ? 0 : -1}
                  className={`cfg-assunto ${aberto ? "on" : ""} ${a.folha ? "cfg-folha" : ""} ${i === primeiroDeBaixo ? "primeiro-de-baixo" : ""}`}
                  onClick={() => abrirAssunto(a.id)}
                  onKeyDown={(ev) => moverAssunto(ev, i)}
                >
                  <span>{a.nome}</span>
                  {a.id === "fora-da-norma" && totalFora > 0 && (
                    <span className="cfg-numero" role="img" aria-label={`${totalFora} fora da norma`}>
                      {totalFora}
                    </span>
                  )}
                  {comMudanca.has(a.id) && <span className="cfg-ponto" role="img" aria-label="tem linhas diferentes do modelo" title="Tem linhas diferentes do modelo" />}
                </button>
              );
            })}
          </div>

          <div ref={conteudo} id="cfg-painel" role="tabpanel" aria-label={procurando ? "Resultados da busca" : nomeDoAssunto(assunto)} className="cfg-conteudo">
            {!procurando && !folhaAberta && assunto !== "mais-usadas" && assunto !== "trabalho" && assunto !== "dados" && assunto !== "fora-da-norma" && <h3 className="cfg-assunto-titulo">{nomeDoAssunto(assunto)}</h3>}
            {procurando ? desenharResultados() : desenharConteudo()}
          </div>
        </div>
      </div>
    </div>
  );
}
