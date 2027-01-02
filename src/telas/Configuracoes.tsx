import { CampoDeBusca } from "../pecas/CampoDeBusca";
import { erroNaTela } from "../editor/erro-na-tela";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import type { Abertura, DadosDoTrabalho, Documento, Referencia, TipoDeTrabalho } from "../documento/modelo";
import type { AjustesDoTrabalho } from "../arquivos/formato";
import type { MudarTodos } from "../editor/Ajustes";
import { avisoDaLinha, explicacaoDaLinha } from "../editor/exemplos-do-painel";
import { Linha } from "../editor/LinhaNaTela";
import VoltarTudoAoEstilo from "../editor/VoltarTudoAoEstilo";
import { LinhaQueAbre } from "../pecas/LinhaQueAbre";
import { Botao } from "../pecas/Botao";
import { CampoComLista } from "../pecas/Campo";
import type { NomeDeIcone } from "../pecas/funcoes";
import Icone from "../pecas/Icone";
import { Interruptor } from "../pecas/Interruptor";
import { Janela } from "../pecas/Janela";
import { Vazio } from "../pecas/Vazio";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { completarValor, escritaDaLinha, linhasNaTela, valorDoModeloNaLinha, type ModoDoPainel } from "../editor/painel-controles";
import type { OpcoesDoBloco } from "../editor/opcoes-do-bloco";
import type { Atalho } from "../equacoes/atalhos";
import type { MudancaDosAtalhos } from "../equacoes/lista-de-atalhos";
import { ehDaForma } from "../citacoes/forma-na-tela";
import AtalhosDasFormulas from "./AtalhosDasFormulas";
import CartaoDeLinhas from "./CartaoDeLinhas";
import PaginaDoBloco from "./PaginaDoBloco";
import { ELEMENTO_DA_ABERTURA, pedidoNoModelo } from "../forma/abertura";
import type { ForaDaNormaNoTrabalho, LugarDoBloco } from "../modelos/fora-da-norma";
import type { LinhaDoPainel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import type { SituacaoDaPaginaDeTitulo } from "./abertura";
import { resumoDaAbertura } from "./abertura";
import { pecasDoTrabalho } from "./alvo-da-abertura";
import CamposDosDados from "./CamposDosDados";
import {
  ASSUNTOS,
  ASSUNTOS_COM_LINHAS,
  buscar,
  caminhoAteOGrupo,
  contarLinhas,
  ehFolha,
  entradasDaBusca,
  entradasDasPecas,
  entradasDaTabela,
  escolhasComuns,
  escolhasDeReferencias,
  escolhasDoResto,
  ligadasNoTrabalho,
  linhasDoResto,
  linhaMudou,
  linhasDosAssuntos,
  nomeDoAssunto,
  type AssuntoComLinhas,
  type AssuntoDasConfiguracoes,
  type FolhaLida,
  type GrupoLido,
  type ResultadoDaBusca,
} from "./configuracoes-assuntos";
import EscolhasDoAutor, { Escolha } from "./EscolhasDoAutor";
import ListaDaJanela from "./ListaDaJanela";
import ForaDaNormaDoTrabalho from "./ForaDaNormaDoTrabalho";
import type { EscolhasSemValer } from "./escolhas-sem-valer";
import { chaveDaLinha, mudancasDoTrabalho, mudancasPorAssunto, type Mudanca } from "./o-que-mudou";
import type { FormaNaTela } from "./ListaDeAfiliacoes";
import { IDIOMAS_DO_APUD, idiomaDoApud } from "../modelos/idiomas";
import { TIPOS } from "./trabalho";

export type { AssuntoDasConfiguracoes } from "./configuracoes-assuntos";

/** Os atalhos das fórmulas não são uma linha do painel: a busca leva à lista deles. */
const ATALHOS_NA_BUSCA: ResultadoDaBusca = { tipo: "assunto", assunto: "equacoes", caminho: ["Equações", "Atalhos das fórmulas"] };

/** Uma linha da lista da esquerda: um assunto, ou uma folha da Abertura (recuada). */
interface ItemDaLista {
  id: AssuntoDasConfiguracoes;
  nome: string;
  naLista?: string;
  embaixo?: true;
  folha?: true;
}

/** O ícone de cada assunto, na lista da esquerda (a tabela de ícones aprovada: funcoes.ts). As folhas da Abertura não levam. */
export const ICONE_DO_ASSUNTO: Record<string, NomeDeIcone> = {
  "mais-usadas": "geral",
  trabalho: "trabalho",
  "pagina-e-texto": "pagina-e-texto",
  titulos: "titulos",
  abertura: "abertura",
  citacoes: "citacoes",
  ilustracoes: "ilustracoes",
  equacoes: "equacao",
  enunciados: "enunciado",
  notas: "notas",
  referencias: "referencias-assunto",
  "fora-da-norma": "diferente-da-norma",
  dados: "dados-do-trabalho",
};

interface Props {
  /** O assunto aberto, na lista da esquerda. */
  assunto: AssuntoDasConfiguracoes;
  /**
   * A página de um bloco (R6k): o "Opções avançadas…" do ⚙ abre a janela aqui, com o assunto do bloco aceso na lista. Trocar
   * de assunto sai da página do bloco.
   */
  bloco?: { alvo: OpcoesDoBloco; modo: ModoDoPainel };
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
  funcaoDoCoorientador?: string;
  /** A forma das afiliações no modelo, para a prévia em Dados (etapa 3k-2). */
  formaDasAfiliacoes?: FormaNaTela;
  /** As escolhas que o trabalho guarda para este modelo ("O que mudou" conta também as que a janela não mostra). */
  ajustes?: Readonly<Record<string, string>>;
  /** O que o trabalho tem fora da norma (e o documento, para dar nome aos blocos). */
  lerForaDaNorma?: () => { fora: ForaDaNormaNoTrabalho; documento: Documento };
  /** Fecha as Configurações e leva ao bloco. */
  aoIrAoBloco?: (lugar: LugarDoBloco) => void;
  /** "Voltar ao modelo" numa linha de Fora da norma que é de um bloco: tira dele a exceção ("só este") dessa propriedade. */
  aoTirarExcecaoDoBloco?: (lugar: LugarDoBloco, propriedade: string) => void;
  /** As escolhas do trabalho que não valem, e o que a pessoa decide delas (R27o-4). Num modelo aberto para mudar, não há. */
  semValer?: { escolhas: EscolhasSemValer; aoDecidir: (f: (ajustes: AjustesDoTrabalho, modelo: string) => AjustesDoTrabalho) => void };
  /** Os tipos de bloco que o texto tem (a lista do que vem depois do texto: apêndice, anexo, glossário, índice). */
  tiposNoTexto?: readonly string[];
  /** Fecha as Configurações e abre a Abertura no texto (no bloco pedido; sem ele, no primeiro). */
  aoEditarNaAbertura?: (bloco?: number) => void;
  /** Os atalhos da pessoa nas fórmulas (R27e-1), em Equações. São do trabalho: num modelo aberto para mudar, não há. */
  atalhos?: { lista: readonly Atalho[]; contarUsos: (nome: string) => number; aoMudar: (m: MudancaDosAtalhos) => void };
  aoFechar: () => void;
}

/**
 * As Configurações do trabalho (17d-1): uma lista de assuntos à esquerda (o comum primeiro, e a busca em tudo), e à
 * direita o assunto aberto. Cada linha é a linha do painel completo (o mesmo componente, lida pela mesma função) e
 * grava como o "Todos os iguais". Os elementos antes do texto (capa, resumos...) ficam na Abertura, no alto do texto.
 */
export default function Configuracoes(p: Props) {
  const buscaRef = useRef<HTMLDivElement>(null);
  const campoDaBusca = () => buscaRef.current?.querySelector<HTMLInputElement>("input") ?? null;
  const conteudo = useRef<HTMLDivElement>(null);
  const [consulta, setConsulta] = useState("");
  const [mensagem, setMensagem] = useState<{ chave: string; erro?: string; avisos: string[] } | null>(null);
  const fechar = useRef(p.aoFechar);
  fechar.current = p.aoFechar;

  // O modelo com as escolhas de agora: muda de objeto a cada escolha, e as linhas são lidas de novo.
  const modeloAgora = p.lerModelo();
  const usaPaginaDeTitulo = !!pedidoNoModelo(modeloAgora, p.dados.tipo)("paginaDeTitulo") || p.abertura.blocos.some((b) => b.tipo === "paginaDeTitulo");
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
  // O "só este" de um bloco não muda o modelo: depois de "Voltar ao modelo" numa linha de Fora da norma, a lista é lida de novo.
  const [leituraDoFora, setLeituraDoFora] = useState(0);
  const foraLido = useMemo(() => p.lerForaDaNorma?.(), [modeloAgora, leituraDoFora]); // eslint-disable-line react-hooks/exhaustive-deps
  // "O que mudou" e os números dos assuntos saem da mesma conta (R18c): cada mudança uma vez.
  const mudancas = useMemo(() => mudancasDoTrabalho(p.modelo, modeloAgora, p.ajustes ?? {}, lido, p.escolhas, doResto), [p.modelo, modeloAgora, p.ajustes, lido, p.escolhas, doResto]);
  const comMudanca = useMemo(() => mudancasPorAssunto(mudancas), [mudancas]);
  const semValer = p.semValer?.escolhas;
  const totalQueMudou = mudancas.length + (foraLido?.fora.blocos.length ?? 0) + (semValer ? semValer.recusadas.length + semValer.paradas.length : 0);
  /** "Ir à configuração": a linha que a página deve mostrar, com o foco nela (pela chave da mudança ou pelo lugar dela). */
  const [destino, setDestino] = useState<{ chave: string } | { lugar: string } | { primeira: true } | null>(null);
  const temAtalhos = !!p.atalhos;
  const podeIrAoTexto = !!p.aoIrAoBloco;
  const podeIrAAbertura = !!p.aoEditarNaAbertura;
  const entradas = useMemo(
    () => [
      ...entradasDaBusca(lido, p.escolhas, !!p.lerForaDaNorma, doResto),
      ...(temAtalhos ? [ATALHOS_NA_BUSCA] : []),
      ...(podeIrAoTexto ? entradasDaTabela((p.tiposNoTexto ?? []).indexOf("tabela")) : []),
      // Por último: são muitas, e as configurações do trabalho todo vêm antes.
      ...(podeIrAAbertura ? entradasDasPecas(p.modelo, modeloAgora, pecasDoTrabalho(p.abertura, modeloAgora, p.dados)) : []),
    ],
    [lido, p.escolhas, p.lerForaDaNorma, doResto, temAtalhos, podeIrAoTexto, podeIrAAbertura, chaveDoTexto, p.modelo, modeloAgora, p.abertura, p.dados], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const procurando = consulta.trim().length > 0;
  const resultados = useMemo(() => buscar(consulta, entradas), [consulta, entradas]);

  useEffect(() => {
    if (p.focarNaBusca) campoDaBusca()?.focus();
    else document.getElementById(`cfg-aba-${p.assunto}`)?.focus();
    // Só ao abrir: depois, quem escolhe o assunto é a pessoa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Outro assunto: o conteúdo volta ao alto.
  useEffect(() => {
    conteudo.current?.scrollTo?.({ top: 0 });
  }, [assunto, procurando]);

  // Depois do alto da página (acima): a primeira linha mudada, no meio do que se vê, com o foco no controle dela.
  useEffect(() => {
    if (!destino) return;
    // Comparada à mão: a chave tem pontos e espaços, que num seletor teriam de ser escapados.
    const linha =
      "primeira" in destino
        ? conteudo.current?.querySelector<HTMLElement>(".pc-linha")
        : Array.from(conteudo.current?.querySelectorAll<HTMLElement>("[data-chave], [data-lugar]") ?? []).find((l) => ("chave" in destino ? l.dataset.chave === destino.chave : l.dataset.lugar === destino.lugar));
    setDestino(null);
    if (!linha) return;
    linha.scrollIntoView?.({ block: "center" });
    // Numa escolha entre poucas, o foco vai para a marcada; nos outros, para o campo.
    const controle = linha.querySelector<HTMLElement>(".pc-controle [aria-checked=true]") ?? linha.querySelector<HTMLElement>(".pc-controle :is(input, button, [tabindex]):not([disabled]), .cfg-atalho button, [data-novo-atalho]");
    controle?.focus({ preventScroll: true });
  }, [destino, assunto, abertas]);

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

  const irAConfiguracao = (m: Mudanca) => {
    abrirAssunto(m.pagina, m.noResto);
    setDestino({ chave: m.chave });
  };

  /**
   * "Mais usadas", na busca sem resultado (R19b): limpa a busca e leva à linha, com o foco nela. O que o trabalho não tem
   * (a capa e o sumário de quem não os liga) não aparece.
   */
  const limparEFocar = () => {
    setConsulta("");
    campoDaBusca()?.focus();
  };
  const folhaDaCapa = doResto.folhas.find((f) => f.elemento === "abertura.capa");
  const temLinha = (a: AssuntoComLinhas, elemento: string, propriedade: string) => lido[a].some((g) => g.secao.elemento === elemento && g.linhas.some((l) => l.propriedade === propriedade));
  const irA = (a: AssuntoDasConfiguracoes, lugar: { lugar: string } | { primeira: true }) => () => {
    abrirAssunto(a);
    setDestino(lugar);
  };
  const atalhos = [
    temLinha("pagina-e-texto", "pagina", "margem superior") && { nome: "Margens", ir: irA("pagina-e-texto", { lugar: "pagina/margem superior" }) },
    temLinha("pagina-e-texto", "texto", "fonte") && { nome: "Fonte", ir: irA("pagina-e-texto", { lugar: "texto/fonte" }) },
    temLinha("pagina-e-texto", "texto", "entrelinha") && { nome: "Entrelinha", ir: irA("pagina-e-texto", { lugar: "texto/entrelinha" }) },
    folhaDaCapa && { nome: "Capa", ir: irA(folhaDaCapa.id, { primeira: true }) },
    ligadas.folhas.includes("abertura.sumario") && temLinha("abertura", "abertura.sumario", "níveis") && { nome: "Sumário", ir: irA("abertura", { lugar: "abertura.sumario/níveis" }) },
  ].filter((a): a is { nome: string; ir: () => void } => !!a);

  const moverAssunto = (ev: React.KeyboardEvent, i: number) => {
    const novo = ev.key === "ArrowDown" ? i + 1 : ev.key === "ArrowUp" ? i - 1 : ev.key === "Home" ? 0 : ev.key === "End" ? itens.length - 1 : null;
    if (novo === null) return;
    ev.preventDefault();
    const alvo = itens[(novo + itens.length) % itens.length];
    abrirAssunto(alvo.id);
    requestAnimationFrame(() => document.getElementById(`cfg-aba-${alvo.id}`)?.focus());
  };

  // --- Uma linha do painel, na janela: grava como o "Todos os iguais".
  const chaveDaMensagem = (l: LinhaDoPainel) => `${l.todosEm}/${l.propriedade}`;
  const resultadoDaEscrita = (l: LinhaDoPainel, r: ReturnType<MudarTodos>, comAvisos: boolean) =>
    setMensagem(r.ok ? (comAvisos && r.avisos.length ? { chave: chaveDaMensagem(l), avisos: r.avisos } : null) : { chave: chaveDaMensagem(l), erro: r.erro, avisos: [] });
  const voltarAoDoModelo = (l: LinhaDoPainel) => {
    const texto = valorDoModeloNaLinha(p.modelo, l);
    if (texto === undefined) return;
    resultadoDaEscrita(l, p.aoMudarTodos(l.todosEm, escritaDaLinha(l, texto)), false);
  };
  const desenharLinha = (grupo: GrupoLido, t: ReturnType<typeof linhasNaTela>[number]) => {
    const valor = t.linha.valor;
    const minha = mensagem?.chave === chaveDaMensagem(t.linha) ? mensagem : null;
    return (
      <Fragment key={`${grupo.secao.elemento}/${t.linha.propriedade}`}>
        <Linha
          chave={linhaMudou(t.linha) ? chaveDaLinha(t.linha, grupo.secao.elemento) : undefined}
          lugar={`${grupo.secao.elemento}/${t.linha.propriedade}`}
          l={t.linha}
          rotulo={t.rotulo}
          controle={t.controle}
          valor={valor}
          exemplo={explicacaoDaLinha(modeloAgora, grupo.secao.elemento, t.linha.propriedade, valor)}
          aviso={avisoDaLinha(modeloAgora, grupo.secao.elemento, t.linha.propriedade)}
          modo="todos"
          frase=""
          edicao={null}
          naJanela
          aoEscrever={(texto) => resultadoDaEscrita(t.linha, p.aoMudarTodos(t.linha.todosEm, escritaDaLinha(t.linha, completarValor(t.linha, texto))), true)}
          aoVoltar={() => voltarAoDoModelo(t.linha)}
        />
        {minha?.erro && (
          <p className="pc-erro" role="alert">
            {erroNaTela(minha.erro)}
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
    <CartaoDeLinhas key={grupo.chave} titulo={semTitulo ? undefined : grupo.titulo}>
      {linhasNaTela(grupo.linhas).map((t) => desenharLinha(grupo, t))}
    </CartaoDeLinhas>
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
        <div className="cfg-cartao">
          <LinhaQueAbre titulo={tituloDoResto(a, n)} aberta={aberto} aoAlternar={() => alternarTodas(a)}>
            {aberto && (
              <div id={id} className="cfg-resto-linhas">
                {dasEscolhas.length > 0 && (
                  <CartaoDeLinhas titulo="Escolhas do autor">
                    {dasEscolhas.map((e) => (
                      <Escolha key={e.chave} e={e} aoEscolher={p.aoEscolher} referencias={p.referencias ?? []} />
                    ))}
                  </CartaoDeLinhas>
                )}
                {grupos.map((g) => desenharGrupo(g))}
              </div>
            )}
          </LinhaQueAbre>
        </div>
      </div>
    );
  };

  /** "Todas as configurações de… (37)" e, se há mudança só lá dentro, "· 2 mudadas" (R18c). */
  const tituloDoResto = (a: AssuntoComLinhas, n: number) => {
    const mudadas = mudancas.filter((m) => m.assunto === a && m.noResto).length;
    return (
      <>
        {`Todas as configurações de ${nomeDoAssunto(a).toLowerCase()} (${n})`}
        {mudadas > 0 && (
          <>
            {" · "}
            <span className="cfg-mudadas">{mudadas === 1 ? "1 mudada" : `${mudadas} mudadas`}</span>
          </>
        )}
      </>
    );
  };

  /** O que um assunto com linhas mostra: as comuns dele (as Escolhas do autor, em Citações, e a Abertura, com o que está ligado) e, nele, o "Mostrar todas". */
  const desenharAssunto = (a: AssuntoComLinhas, comTodas = true) => {
    const comuns = escolhasComuns(p.escolhas);
    const daLista = escolhasDeReferencias(p.escolhas);
    const grupos = lido[a].map((g) => desenharGrupo(g));
    // A forma das referências (R27o-5): as três à vista e as de "Todas as configurações de referências" voltam juntas ao estilo.
    const daForma = [...lido[a], ...doResto.resto[a]].filter((g) => g.secao.elemento === "citacoes").flatMap((g) => g.linhas.filter((l) => ehDaForma(l.propriedade)));
    const voltarAForma = (mudadas: readonly LinhaDoPainel[]) => {
      const r = p.aoMudarTodos("citacoes", mudadas.flatMap((l) => escritaDaLinha(l, valorDoModeloNaLinha(p.modelo, l) ?? l.valor)));
      setMensagem(r.ok ? null : { chave: chaveDaMensagem(mudadas[0]), erro: r.erro, avisos: [] });
    };
    return (
      <>
        {a === "citacoes" && comuns.length > 0 && <EscolhasDoAutor escolhas={comuns} nomeDaNorma={p.nomeDaNorma} aoEscolher={p.aoEscolher} referencias={p.referencias} tituloDoPrimeiro="Citação no texto" />}
        {a === "referencias" && daLista.length > 0 && <EscolhasDoAutor escolhas={daLista} nomeDaNorma={p.nomeDaNorma} aoEscolher={p.aoEscolher} referencias={p.referencias} tituloDoPrimeiro="Lista de referências" />}
        {a === "abertura" && (
          <div className="cfg-abertura">
            <p className="cfg-abertura-texto">
              <span className="pc-rotulo">Ligadas no trabalho</span>
              <span className="cfg-abertura-resumo">{p.abertura.blocos.length ? resumoDaAbertura(p.abertura.blocos, 8) : "nada antes do texto"}</span>
            </p>
            {p.aoEditarNaAbertura && (
              <Botao altura={28} onClick={() => p.aoEditarNaAbertura?.()}>
                Editar na Abertura
              </Botao>
            )}
          </div>
        )}
        {grupos}
        {a === "referencias" && <VoltarTudoAoEstilo linhas={daForma} aoVoltar={voltarAForma} />}
        {a === "equacoes" && comTodas && p.atalhos && <AtalhosDasFormulas atalhos={p.atalhos.lista} contarUsos={p.atalhos.contarUsos} aoMudar={p.atalhos.aoMudar} />}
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
            <Botao altura={28} onClick={() => p.aoEditarNaAbertura?.(Math.max(primeiro, 0))}>
              Editar na Abertura
            </Botao>
          )}
        </div>
        {f.grupos.map((g) => desenharGrupo(g, f.grupos.length === 1))}
      </>
    );
  };

  /** A linha achada só aparece com "Mostrar todas" aberto: o caminho abre o assunto já com ele aberto. */
  const soEstaNoResto = (r: ReturnType<typeof buscar>[number]) =>
    r.tipo === "linha" && !ehFolha(r.assunto) ? doResto.resto[r.assunto].includes(r.grupo) : r.tipo === "escolha" ? escolhasDoResto(p.escolhas).includes(r.escolha) : false;
  /** O caminho de um resultado leva aonde a opção mora: quase sempre um assunto daqui; a de uma peça, à Abertura; a de uma tabela, ao texto. */
  const destinoDoResultado = (r: ResultadoDaBusca): { dica: string; ir: () => void } => {
    if (r.tipo === "linha" && r.naAbertura !== undefined) return { dica: "Editar na Abertura", ir: () => p.aoEditarNaAbertura?.(r.naAbertura) };
    if (r.tipo === "assunto" && r.noTexto !== undefined) return { dica: "Ir à primeira tabela", ir: () => p.aoIrAoBloco?.({ parte: "texto", bloco: r.noTexto! }) };
    return { dica: `Abrir ${nomeDoAssunto(r.assunto)}`, ir: () => (r === ATALHOS_NA_BUSCA ? irA("equacoes", { lugar: "atalhos" })() : abrirAssunto(r.assunto, soEstaNoResto(r))) };
  };
  const desenharResultados = () => (
    <>
      <p className={resultados.length === 0 ? "cfg-contagem ap-so-leitor" : "cfg-contagem"} role="status">
        {resultados.length === 0 ? `Nada encontrado para “${consulta.trim()}”.` : resultados.length === 1 ? "1 resultado" : `${resultados.length} resultados`}
      </p>
      {resultados.length === 0 && (
        <div className="cfg-nada">
          <Vazio titulo={`Nada encontrado para “${consulta.trim()}”`} tamanho={64} nivel={3}>
            <Botao altura={32} onClick={limparEFocar}>
              Limpar a busca
            </Botao>
          </Vazio>
          {atalhos.length > 0 && (
            <div className="cfg-nada__usadas" role="group" aria-label="Mais usadas">
              <span className="cfg-nada__titulo" aria-hidden="true">
                Mais usadas
              </span>
              <div className="cfg-nada__botoes">
                {atalhos.map((a) => (
                  <Botao key={a.nome} variante="quieto" altura={28} onClick={a.ir}>
                    {a.nome}
                  </Botao>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {resultados.map((r, i) => (
        <div key={`${r.caminho.join("/")}-${i}`} className="cfg-resultado">
          {/* Os resultados seguidos do mesmo lugar (as quatro linhas do Nível 2) dividem um caminho só. */}
          {(i === 0 || caminhoAteOGrupo(resultados[i - 1]) !== caminhoAteOGrupo(r)) && (
            <button type="button" className="cfg-caminho" onClick={() => destinoDoResultado(r).ir()} data-dica={destinoDoResultado(r).dica}>
              {caminhoAteOGrupo(r)}
            </button>
          )}
          {r.tipo === "linha" && <div className="cfg-cartao">{linhasNaTela(r.grupo.linhas).filter((t) => t.linha === r.linha).map((t) => desenharLinha(r.grupo, t))}</div>}
          {r.tipo === "escolha" && <Escolha e={r.escolha} aoEscolher={p.aoEscolher} referencias={p.referencias ?? []} />}
        </div>
      ))}
    </>
  );

  const desenharTrabalho = () => (
    <section className="cfg-assunto-secao" aria-label="Trabalho">
      <h3 className="cfg-assunto-titulo">Trabalho</h3>
      <CartaoDeLinhas>
      <LinhaDaJanela id="cfg-tipo" rotulo="Tipo de trabalho">
        <ListaDaJanela
          semCaixa
          id="cfg-tipo"
          rotulo="Tipo de trabalho"
          valor={TIPOS.find((t) => t.tipo === p.dados.tipo)?.nome ?? ""}
          itens={TIPOS.map((t) => ({ tipo: "item" as const, id: t.tipo, rotulo: t.nome, detalhe: t.explicacao, marcado: p.dados.tipo === t.tipo, aoEscolher: () => p.aoMudarDados({ ...p.dados, tipo: t.tipo as TipoDeTrabalho }) }))}
        />
      </LinhaDaJanela>
      {/* M-40: todos os modelos que o trabalho pode usar, os do Apud e os da pessoa, numa lista só. */}
      <LinhaDaJanela id="cfg-modelo" rotulo="Modelo">
        <ListaDaJanela
          semCaixa
          id="cfg-modelo"
          rotulo="Modelo do trabalho"
          valor={p.modelo.identificacao.nome}
          itens={modelosParaLista(p.modelos, p.modelo.identificacao.id, p.aoTrocarNorma)}
        />
      </LinhaDaJanela>
      {/* 3n-3a: o idioma do trabalho, que vale para o texto todo (a hifenização, as aspas e as palavras do modelo). */}
      <LinhaDaJanela id="cfg-idioma" rotulo="Idioma do trabalho">
        <ListaDaJanela
          semCaixa
          id="cfg-idioma"
          rotulo="Idioma do trabalho"
          valor={idiomaDoApud(p.dados.idioma).nome}
          itens={IDIOMAS_DO_APUD.map((i) => ({ tipo: "item" as const, id: i.codigo, rotulo: i.nome, marcado: i.codigo === idiomaDoApud(p.dados.idioma).codigo, aoEscolher: () => p.aoMudarDados({ ...p.dados, idioma: i.codigo }) }))}
        />
      </LinhaDaJanela>
      <LinhaDaJanela id="cfg-cega" rotulo="Avaliação cega">
        <Interruptor id="cfg-cega" ligado={p.abertura.semIdentificacao} aoMudar={(ligado) => p.aoMudarAbertura((a) => ({ ...a, semIdentificacao: ligado }))} data-dica="Os nomes dos autores e do orientador e as afiliações ficam guardados, mas não saem no arquivo exportado, em nenhum formato.">
          Versão sem identificação
        </Interruptor>
      </LinhaDaJanela>
      </CartaoDeLinhas>
    </section>
  );

  const desenharMaisUsadas = () => (
    <>
      {ASSUNTOS_COM_LINHAS.map((a) => {
        const temEscolhas = (a === "citacoes" && escolhasComuns(p.escolhas).length > 0) || (a === "referencias" && escolhasDeReferencias(p.escolhas).length > 0);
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
          <ForaDaNormaDoTrabalho
            fora={foraLido.fora}
            documento={foraLido.documento}
            nomeDaNorma={p.nomeDaNorma}
            mudancas={mudancas}
            {...(p.semValer ? { semValer: p.semValer.escolhas, aoDecidirSemValer: p.semValer.aoDecidir } : {})}
            aoIrAoBloco={p.aoIrAoBloco}
            aoIrAConfiguracao={irAConfiguracao}
            aoVoltarAoModelo={(v) => {
              // As do trabalho todo voltam pelo mesmo caminho da linha das outras páginas (o valor igual ao do modelo apaga a escolha).
              if (v.tipo === "linha") p.aoMudarTodos(v.elemento, [[v.propriedade, v.valorDoModelo]]);
              else if (v.tipo === "escolha") p.aoEscolher(v.escolha, v.escolha.padrao);
              else p.aoTirarExcecaoDoBloco?.(v.lugar, v.propriedade);
              setLeituraDoFora((n) => n + 1);
            }}
          />
        ) : null;
      case "dados":
        return <CamposDosDados dados={p.dados} aoMudar={p.aoMudarDados} paginaDeTitulo={p.paginaDeTitulo} funcaoDoOrientador={p.funcaoDoOrientador} funcaoDoCoorientador={p.funcaoDoCoorientador} formaDasAfiliacoes={p.formaDasAfiliacoes} />;
      default:
        return desenharAssunto(assunto as AssuntoComLinhas);
    }
  };

  const primeiroDeBaixo = itens.findIndex((a) => a.embaixo);
  const marcaDoAssunto = (id: AssuntoDasConfiguracoes) => `${id === "fora-da-norma" && totalQueMudou > 0 ? ` (${totalQueMudou})` : ""}${comMudanca.has(id) ? ` (${comMudanca.get(id)})` : ""}`;
  const [menuDeAssuntos, setMenuDeAssuntos] = useState(false);

  // Esc: na busca com texto, limpa a busca; com ela vazia (ou fora dela), a Janela fecha tudo.
  const fecharOuLimpar = () => {
    if (document.activeElement === campoDaBusca() && campoDaBusca()?.value) setConsulta("");
    else fechar.current();
  };

  return (
    <Janela titulo="Configurações do trabalho" aoFechar={fecharOuLimpar} largura={960} semFolga>
      <div className="cfg-janela">
        <div className="cfg-corpo">
          {/* A busca (R19b): no alto da coluna dos assuntos, parada; a 1000 px ou menos, no alto da janela. */}
          <div ref={buscaRef} className="cfg-busca">
            <CampoDeBusca rotulo="Buscar configuração" placeholder="Buscar" value={consulta} onChange={setConsulta} />
          </div>
          {/* A 1000 px ou menos, a lista vira esta lista suspensa no alto. */}
          <div className="cfg-menu">
            <CampoComLista
              rotulo="Assunto"
              value={`${nomeDoAssunto(assunto)}${marcaDoAssunto(assunto)}`}
              readOnly
              onChange={() => {}}
              aberta={menuDeAssuntos}
              aoAlternar={setMenuDeAssuntos}
              onMouseDown={(ev) => {
                ev.preventDefault();
                ev.currentTarget.focus();
                setMenuDeAssuntos(!menuDeAssuntos);
              }}
              lista={(idDaLista, ancora) => (
                <Menu
                  papel="lista"
                  id={idDaLista}
                  rotulo="Assunto"
                  ancora={ancora}
                  aoFechar={() => setMenuDeAssuntos(false)}
                  itens={itens.map<ItemDoMenu>((a) => ({ tipo: "item", id: a.id, rotulo: `${a.folha ? "\u00A0\u00A0\u00A0" : ""}${nomeDoAssunto(a.id)}${marcaDoAssunto(a.id)}`, marcado: a.id === assunto, aoEscolher: () => abrirAssunto(a.id) }))}
                />
              )}
            />
          </div>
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
                  className={`cfg-assunto ${a.folha ? "cfg-folha" : ""} ${i === primeiroDeBaixo ? "primeiro-de-baixo" : ""}`}
                  data-aberto={aberto ? "" : undefined}
                  onClick={() => abrirAssunto(a.id)}
                  onKeyDown={(ev) => moverAssunto(ev, i)}
                >
                  {!a.folha && ICONE_DO_ASSUNTO[a.id] && <Icone nome={ICONE_DO_ASSUNTO[a.id]} tamanho={18} />}
                  <span>{a.naLista ?? a.nome}</span>
                  {a.id === "fora-da-norma" && totalQueMudou > 0 && (
                    <span className="cfg-numero" role="img" aria-label={`${totalQueMudou} ${totalQueMudou === 1 ? "mudança" : "mudanças"}`}>
                      {totalQueMudou}
                    </span>
                  )}
                  {/* O número de linhas diferentes do modelo, em cinza (R8g, linha 42). O ponto azul é só do "Salvo". */}
                  {comMudanca.has(a.id) && (
                    <span className="cfg-numero" role="img" aria-label={`${comMudanca.get(a.id)} ${comMudanca.get(a.id) === 1 ? "mudança" : "mudanças"} neste assunto`} data-dica="Mudanças neste assunto">
                      {comMudanca.get(a.id)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div ref={conteudo} id="cfg-painel" role="tabpanel" aria-label={procurando ? "Resultados da busca" : nomeDoAssunto(assunto)} className="cfg-conteudo">
            {!procurando && !folhaAberta && assunto !== "mais-usadas" && assunto !== "trabalho" && <h3 className="cfg-assunto-titulo">{nomeDoAssunto(assunto)}</h3>}
            {procurando ? (
              desenharResultados()
            ) : p.bloco ? (
              <PaginaDoBloco key={p.bloco.alvo.chave} alvo={p.bloco.alvo} modoInicial={p.bloco.modo} base={p.modelo} modelo={modeloAgora} aoMudarTodos={p.aoMudarTodos} icone={ICONE_DO_ASSUNTO[assunto]} />
            ) : (
              desenharConteudo()
            )}
          </div>
        </div>
      </div>
    </Janela>
  );
}

/** Uma linha da janela fora do painel (o tipo, o modelo, o idioma): o nome à esquerda e o controle à direita, como as outras. */
function LinhaDaJanela({ id, rotulo, children }: { id: string; rotulo: string; children: React.ReactNode }) {
  return (
    <div className="pc-linha cfg-linha">
      <div className="pc-rotulo-linha">
        <label htmlFor={id} className="pc-rotulo">
          {rotulo}
        </label>
      </div>
      <div className="pc-controle">{children}</div>
    </div>
  );
}

/** Todos os modelos que o trabalho pode usar numa lista só: os do Apud e, depois de uma linha fina, os da pessoa. Entram modelos novos sem mudar a tela. */
function modelosParaLista(modelos: { id: string; nome: string; grupo: string }[], atual: string, aoTrocar: (id: string) => void): ItemDoMenu[] {
  const item = (m: { id: string; nome: string; grupo: string }): ItemDoMenu => ({ tipo: "item", id: m.id, rotulo: m.nome, marcado: m.id === atual, aoEscolher: () => aoTrocar(m.id) });
  const doApud = modelos.filter((m) => m.grupo === "apud").map(item);
  const daPessoa = modelos.filter((m) => m.grupo === "pessoa").map(item);
  return daPessoa.length ? [...doApud, { tipo: "grupo", id: "seus-modelos", rotulo: "Seus modelos" }, ...daPessoa] : doApud;
}
