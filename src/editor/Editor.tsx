import { PedacosDaCitacao, usePrevia, type PreviaDaCitacao } from "./previa-da-citacao";
import { idiomaDoTexto, seguirIdiomaDoTexto } from "./idioma-do-texto";
import { Teclas } from "./Teclas";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ChainedCommands } from "@tiptap/core";
import { impressaoSoDeFrente, numeracaoPorCapitulo, textoEmDuasColunas } from "../modelos/ponte";
import { especiesDoModelo, mesmaEspecie } from "../modelos/ilustracoes";
import BarraDaPaginaEmBranco from "./BarraDaPaginaEmBranco";
import { EditorContent, useEditor, useEditorState, type Editor as EditorTipTap } from "@tiptap/react";
import { blocosDoEditor, editorDosBlocos, NO_DA_CITACAO, NO_DA_LISTA_DE_REFERENCIAS, NO_DA_NOTA, NO_DA_PAGINA_EM_BRANCO, NO_DA_TABELA, NO_DO_INDICE } from "../documento/tiptap";
import { inserirEpigrafe } from "./epigrafe";
import { NodeSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { avisosDosTitulos, estrutura } from "../documento/estrutura";
import type { Bloco, Citacao, Referencia, Remissiva } from "../documento/modelo";
import { blocoAtual, TIPOS_DE_BLOCO } from "./blocos";
import { MenuDoTipoNaBarra } from "./MenuDoTipo";
import { ehTransformavel, META_DO_TRANSFORMAR, type MarcaDoTransformar } from "./transformar";
import { fraseDoQueSaiu } from "./atalhos-do-tipo";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud, inserirQuebra } from "./extensoes";
import { CitacoesNoTexto, ControleDaJanela } from "./citacoes";
import { posicoesDasListasQueFaltam } from "./listas-que-faltam";
import { ControleDaObraNoBloco, ControleDaReferenciaNaLista, ListasNoTexto } from "./listas-no-texto";
import JanelinhaDaObraNoBloco from "./JanelinhaDaObraNoBloco";
import { BlocosDaObra } from "../telas/ReferenciaDaObraNoTexto";
import { posicaoDoRetangulo } from "./seguir";
import JanelinhaDaReferenciaNaLista from "./JanelinhaDaReferencia";
import { ListasDosBlocos } from "../telas/ListaDeReferenciasNoTexto";
import { escreverArroba, inserirCitacao, lugarDaPrevia, trocarCitacao, type OndeEntraACitacao } from "./citar";
import { citacaoRapida } from "../citacoes/rapida";
import JanelaDeCitacao from "./JanelaDeCitacao";
import { FonteDaObra } from "./FonteDaObra";
import JanelinhaDaCitacao from "./JanelinhaDaCitacao";
import { ControleDaEdicaoDaCitacao } from "./edicao-da-citacao";
import { ControleDaMarcaDoIndice } from "./edicao-do-termo";
import JanelinhaDoTermo from "./JanelinhaDoTermo";
import BarraDoIndice from "./BarraDoIndice";
import JanelaDasRemissivas from "./JanelaDasRemissivas";
import { marcarTermo, termosDoTexto, tirarTermo, trechoDoTermo } from "./termo-do-indice";
import { ehAtalhoDoIdioma, ehAtalhoDoTermo } from "../telas/atalhos";
import { useMarcaDoIdioma } from "./MarcaDoIdioma";
import { acrescentarObra } from "../citacoes/leve";
import JanelaDaNota, { type CampoDaNota } from "./JanelaDaNota";
import { AvisoDasExcecoes, posDoBlocoDaSelecao, type AvisoDoTipo } from "./AvisoDasExcecoes";
import { AvisoDoColarNoCampo } from "./CampoDeParagrafos";
import JanelaDoCronograma from "./JanelaDoCronograma";
import { ControleDaNota, inserirNota, trocarNota } from "./notas";
import { ImagensNoEditor, ImagemRecusada, TIPOS_ACEITOS, lerImagemDoArquivo } from "./imagens";
import { apagarIlustracao, ilustracaoDoCursor, inserirCronograma, inserirFigura, inserirQuadro, inserirTabela, mudarIlustracao } from "./ilustracoes";
import { alinhamentoDaSelecao, alinharCelulas, colunaDoCursor, fioDaSelecao, gradeDoBloco, juntarCelulas, largurasDaGrade, ligarFio, podeJuntar, podeSeparar, separarCelula } from "./tabela";
import { LarguraDaTabela } from "./LarguraDaTabela";
import type { AlinhamentoDaCelula } from "../documento/modelo";
import type { ControlesDosNos } from "./nos";
import type { ComandosDoEditor } from "./comandos";
import { inserirEsqueleto, temListaDeReferencias, textoSemNada } from "./dica-da-secao";
import { blocosDoEsqueleto } from "../esqueletos/esqueleto";
import { ATALHO_DA_ESTRUTURA, ehAtalhoDaEstrutura } from "./estrutura-recolhida";
import { alternarEstrutura, alternarVerElementos, useExibicao } from "../telas/exibicao";
import { contarTexto } from "../documento/contagem";
import { textoDaCitacao } from "../citacoes/todas";
import { ATALHO_DE_VER_ELEMENTOS } from "../telas/atalhos";
import { Icone, type NomeDoIcone } from "./icones";
import { citacaoDoCadastro, ControleDoArroba, formaDoNomeDigitado, trechoDoColado, type CadastroNaGaveta, type EstadoDoArroba, type ItemDoArroba, type PedidoDeCadastro, type PedidoDeColar } from "./arroba";
import JanelinhaDoColado, { type CadastroPeloArroba } from "../telas/JanelinhaDoColado";
import { JanelaDoQueNaoVeio } from "../telas/ConferenciaDoTexto";
import { botaoDoColar, fraseDoColar } from "../trazer/texto/conferencia";
import type { SugestaoDaConferencia } from "../trazer/texto/reconhecer";
import { aplicarNoColado, colarNoEditor, lerAreaDeTransferencia, type ColagemComSugestoes } from "./colar";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import type { Conferencia } from "../trazer/texto/tradutor";
import { resumoDaReferencia } from "../referencias/lista";
import { abrirReferenciaNoCursor, alvoComIdentificador, ControleDaReferenciaCruzada, SINAL_DA_REFERENCIA, type AlvosDeFora, type ItemDaReferencia } from "./referencia-cruzada";
import { ReferenciasCruzadasNoTexto } from "./partes";
import { inserirParteDoTrabalho } from "./partes-na-tela";
import { ondeFica, type Posicao } from "./posicao";
import { topoLivre } from "./seguir";
import { ControleDoReconhecimento, transformarEmCitacao } from "./reconhecer";
import { TitulosDoTrabalho, tirarNumerosEscritos } from "./titulos";
import { destacar } from "./destaque";
import { numeraSozinho } from "../modelos/titulos";
import { textoNoModelo } from "../modelos/embutidos";
import { TITULOS_DO_INDICE } from "../modelos/elementos";
import { rotuloDaParte } from "./partes-na-tela";
import { AjustesDoBloco, ControleDosAjustes, QuadroNaBarra, type MudarTodos } from "./Ajustes";
import { chamadaComANota, type ReferenciasDasNotas } from "../citacoes/notas";

interface Props {
  /** Os blocos do texto. As referências não passam pelo editor: a tela do trabalho as guarda. */
  inicial: Bloco[];
  /** Chamado na hora, a cada mudança no texto. */
  aoMudar?: () => void;
  /** Recebe a função que lê o texto atual, para quem precisa dele (o salvamento e a prévia). */
  lerTexto?: React.MutableRefObject<(() => Bloco[]) | null>;
  /** O cursor mudou de bloco (a posição do bloco no texto), para a prévia acompanhar. */
  aoMoverCursor?: (indice: number) => void;
  /** As palavras do trecho selecionado no texto (a barra de status, 17c), ou null quando nada está selecionado. */
  aoMudarSelecao?: (palavras: number | null) => void;
  /** Coluna estreita de ícones, à direita de tudo (Prévia e Referências). */
  colunaDeIcones?: React.ReactNode;
  /** Um painel ao lado do texto (como a prévia do PDF). Pode ser uma função, para o painel que precisa do editor (as opções do bloco). */
  lateral?: React.ReactNode | ((editor: EditorTipTap | null) => React.ReactNode);
  /** A janelinha do ⚙ pede o painel completo ("Mais opções…"), no modo que estava aberto. */
  aoAbrirPainel?: (modo: "todos" | "este") => void;
  /** O que vem acima do texto, dentro da folha (a Abertura, em blocos). */
  antes?: React.ReactNode;
  /** O que depende da norma do trabalho (o título da lista de referências). */
  aparencia?: AparenciaDaNorma;
  /** O modelo e o tipo do trabalho, para os títulos automáticos (número em cinza e página nova). */
  titulos?: TitulosDoTrabalho;
  /** "Todos os iguais" da janelinha do ⚙: muda o elemento inteiro nas escolhas do trabalho (quem guarda as escolhas é a tela do trabalho). */
  aoMudarTodos?: MudarTodos;
  /** Quem sabe escrever as citações na norma (o texto mostrado em cada citação e os avisos do texto). */
  citacoes?: CitacoesNoTexto;
  /** As referências montadas dentro do bloco "Lista de referências" (5d-2). Sem isto, o bloco mostra só o aviso. */
  listas?: ListasNoTexto;
  /** As referências do trabalho, para a janela da citação. Sem isto, não há "@" nem "Citar @". */
  lerReferencias?: () => Referencia[];
  /** As obras da biblioteca da pessoa, para as citações escritas à mão num trecho colado (16f-2). */
  lerBiblioteca?: () => readonly ObraDaBiblioteca[];
  /** As obras da biblioteca que as citações confirmadas no colar usam entram no trabalho (16f-2). */
  aoTrazerObras?: (obras: Referencia[]) => void;
  /** Como uma citação ficaria na norma, para a janela. */
  previaDaCitacao?: PreviaDaCitacao;
  /** A citação vai em nota (sistema de notas ou estilo de notas): a janela mostra passim, Cf. e et seq. (14e). */
  citacaoEmNotas?: boolean;
  /** A janela da citação pede para cadastrar uma referência: abre a gaveta. O "@" manda também o que fazer ao salvar (17e-B). */
  aoCadastrarReferencia?: (pedido?: CadastroNaGaveta) => void;
  /** As obras citadas fora da lista de referências e como mudar isso: a marca na janelinha da citação (5f-4c). */
  foraDaLista?: string[];
  aoForaDaLista?: (id: string, fora: boolean) => void;
  /** Colar um DOI ou ISBN no "@" cadastra a obra e a cita (5f-4c). Sem isto, a linha não faz nada além de abrir a janelinha de erro. */
  cadastro?: CadastroPeloArroba;
  /** As imagens do trabalho (as figuras buscam e guardam aqui). Sem isto, o editor não aceita figuras novas. */
  imagens?: ImagensNoEditor;
  /** Recebe o "controle remoto" do editor (desfazer, inserir...), para os menus do cabeçalho. */
  comandos?: React.MutableRefObject<ComandosDoEditor | null>;
  /** O que vai na coluna da esquerda no lugar da Estrutura (o índice do Editor de modelo, 4b-6a). */
  esquerda?: React.ReactNode;
}

export default function Editor({
  inicial,
  aoMudar,
  lerTexto,
  aoMoverCursor,
  aoMudarSelecao,
  colunaDeIcones,
  lateral,
  aoAbrirPainel,
  antes,
  aparencia: aparenciaDada,
  titulos: titulosDados,
  aoMudarTodos,
  citacoes: citacoesDadas,
  listas: listasDadas,
  lerReferencias,
  lerBiblioteca,
  aoTrazerObras,
  previaDaCitacao,
  citacaoEmNotas,
  aoCadastrarReferencia,
  cadastro,
  foraDaLista,
  aoForaDaLista,
  imagens: imagensDadas,
  comandos,
  esquerda,
}: Props) {
  const controle = useMemo(() => new ControleDaBarra(), []);
  const janela = useMemo(() => new ControleDaJanela(), []);
  const arroba = useMemo(() => new ControleDoArroba(), []);
  // O ";" logo depois de uma citação: acrescentar outra obra a ela (parte 3i).
  const outraObra = useMemo(() => new ControleDoArroba("outra-obra"), []);
  // A janelinha de editar a citação, embaixo dela (parte 3i).
  const edicao = useMemo(() => new ControleDaEdicaoDaCitacao(), []);
  const listaDaReferencia = useMemo(() => new ControleDaReferenciaCruzada(), []);
  // Os textos das referências cruzadas ("Tabela 2"): os mesmos no texto e na janela da nota (14c).
  const referenciasCruzadas = useMemo(() => new ReferenciasCruzadasNoTexto(), []);
  const reconhecimento = useMemo(() => new ControleDoReconhecimento(), []);
  const ajustesCtl = useMemo(() => new ControleDosAjustes(), []);
  const folha = useRef<HTMLElement>(null);
  // A Estrutura (barra da esquerda) se esconde, com o botão dela, com Alt+E ou pelo menu Exibir; a escolha fica neste
  // computador. O "Ver elementos" e o modo foco (17c) moram no mesmo lugar (telas/exibicao.ts), para o menu os alcançar.
  const { estruturaRecolhida, verElementos, modoFoco } = useExibicao();
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      // Com uma janela aberta na frente (como a do "@"), o atalho espera.
      if (!ehAtalhoDaEstrutura(ev) || document.querySelector('[aria-modal="true"]')) return;
      ev.preventDefault();
      alternarEstrutura();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, []);
  const aparencia = useMemo(() => aparenciaDada ?? new AparenciaDaNorma(), [aparenciaDada]);
  const titulos = useMemo(() => titulosDados ?? new TitulosDoTrabalho(), [titulosDados]);
  // As notas que recomeçam a cada capítulo (14d-2): o contador do texto recomeça no título de nível 1, como no PDF.
  const notasPorCapitulo = useSyncExternalStore(titulos.ouvir, () => !!titulos.modelo && numeracaoPorCapitulo(titulos.modelo));
  // O modelo tem duas colunas (3n-4b): só então a figura e a tabela oferecem "Ocupar as duas colunas".
  const emDuasColunas = useSyncExternalStore(titulos.ouvir, () => !!titulos.modelo && textoEmDuasColunas(titulos.modelo));
  // A impressão é só de frente (3n-4b): só então a página em branco oferece "Não contar na numeração".
  const soDeFrente = useSyncExternalStore(titulos.ouvir, () => !titulos.modelo || impressaoSoDeFrente(titulos.modelo));
  const citacoes = useMemo(() => citacoesDadas ?? new CitacoesNoTexto(() => []), [citacoesDadas]);
  const listas = useMemo(() => listasDadas ?? new ListasNoTexto(() => Promise.resolve(null)), [listasDadas]);
  // A janelinha de uma referência da lista (5d-2).
  const referenciaNaLista = useMemo(() => new ControleDaReferenciaNaLista(), []);
  // A janelinha do bloco "Referência da obra" (5f-3b).
  const obraNoBloco = useMemo(() => new ControleDaObraNoBloco(), []);
  const podeCitar = !!lerReferencias;
  /** O DOI ou ISBN colado no "@" que a janelinha está buscando, e onde ela aparece (5f-4c). */
  const [colar, setColar] = useState<{ pedido: PedidoDeColar; posicao: Posicao } | null>(null);
  const notaCtl = useMemo(() => new ControleDaNota(), []);
  /** A janela do cronograma (3n-4a): a chave da abertura de agora (ela nasce do zero a cada vez), ou null se fechada. */
  const [cronograma, setCronograma] = useState<number | null>(null);
  const cronogramas = useRef(0);
  const imagens = useMemo(() => imagensDadas ?? new ImagensNoEditor(() => [], () => {}), [imagensDadas]);
  const controlesDosNos = useMemo<ControlesDosNos>(() => ({ imagens, nota: notaCtl }), [imagens, notaCtl]);
  const [problemaDaImagem, setProblemaDaImagem] = useState<string | null>(null);
  // O que não veio ao colar (16a): o aviso curto e, se a pessoa pedir, a lista.
  const [colado, setColado] = useState<Conferencia | null>(null);
  /** O trecho colado com sugestões (16f-2): a janela do que foi colado aplica nele as que a pessoa marcar. */
  const colagem = useRef<ColagemComSugestoes | null>(null);
  const [vendoColado, setVendoColado] = useState(false);
  /** Foto grande leva alguns segundos para ser preparada: a tela avisa. */
  const [preparandoImagem, setPreparandoImagem] = useState(false);
  const [blocos, setBlocos] = useState(inicial);
  const espera = useRef<number>(0);
  const aoMudarRef = useRef(aoMudar);
  aoMudarRef.current = aoMudar;
  const aoMoverCursorRef = useRef(aoMoverCursor);
  aoMoverCursorRef.current = aoMoverCursor;
  const aoMudarSelecaoRef = useRef(aoMudarSelecao);
  aoMudarSelecaoRef.current = aoMudarSelecao;

  // Antes do editor existir: o primeiro olhar do reconhecimento (ao abrir o trabalho) já precisa disto.
  arroba.ativo = podeCitar;
  outraObra.ativo = podeCitar;
  reconhecimento.ativo = podeCitar;
  arroba.lerReferencias = lerReferencias ?? (() => []);
  outraObra.lerReferencias = lerReferencias ?? (() => []);
  reconhecimento.lerReferencias = lerReferencias ?? (() => []);

  const editor = useEditor({
    extensions: extensoesDoApud(controle, undefined, aparencia, citacoes, janela, controlesDosNos, { arroba, reconhecimento, outraObra, edicao }, titulos, referenciasCruzadas, listaDaReferencia, listas),
    content: editorDosBlocos(inicial),
    editorProps: { attributes: () => ({ class: "texto", "aria-label": "Texto do trabalho", lang: idiomaDoTexto() }) },
    // O bloco do cursor é o filho do editor em que ele está (o mesmo número do bloco no texto).
    onSelectionUpdate: ({ editor }) => {
      aoMoverCursorRef.current?.(editor.state.selection.$head.index(0));
      aoMudarSelecaoRef.current?.(palavrasDaSelecao(editor.state, citacoes));
    },
    onUpdate: ({ editor }) => {
      aoMudarRef.current?.();
      // As citações na norma dependem do texto todo: refeitas depois de uma pausa.
      citacoes.agendar();
      // A estrutura da esquerda só é refeita depois de uma pausa, para não pesar em textos longos.
      window.clearTimeout(espera.current);
      espera.current = window.setTimeout(() => setBlocos(blocosDoEditor(editor.getJSON())), 300);
    },
  });

  // A janela da nota aberta liga aqui o campo dela (14c): enquanto isso, a janela da citação, a janelinha de editar,
  // o aviso do Tab e a colagem do DOI agem no campo da nota. Fechada a nota, voltam para o texto.
  const campoDaNota = useRef<CampoDaNota | null>(null);
  const alvo = (): CampoDaNota | null => campoDaNota.current ?? (editor ? { editor, citacoes } : null);
  // As obras mais citadas do "@" contam o trabalho todo, também de dentro da nota.
  // A prévia da citação no lugar dela no texto (14e); dentro do campo de uma nota, no fim, como antes.
  const previaNoLugar = (aonde: (() => OndeEntraACitacao) | null): PreviaDaCitacao | undefined =>
    previaDaCitacao &&
    ((c) => {
      const lugar = aonde && editor && !campoDaNota.current ? lugarDaPrevia(editor.state, aonde(), c) : null;
      return previaDaCitacao(c, lugar ?? undefined);
    });
  arroba.docDoTrabalho = editor ? () => editor.state.doc : null;
  outraObra.docDoTrabalho = arroba.docDoTrabalho;
  // O "#" de dentro da nota escolhe as figuras e tabelas do texto; a antiga, sem identificador, ganha um no texto.
  const alvosDoTexto = useMemo<AlvosDeFora | null>(
    () =>
      editor && {
        doc: () => editor.state.doc,
        identificar: (a) => {
          const r = alvoComIdentificador(editor.state, a);
          if (r?.tr) editor.view.dispatch(r.tr);
          return r?.alvo ?? null;
        },
      },
    [editor],
  );

  // Escolher "Cadastrar e citar o DOI…" no "@": o trecho digitado fica no texto, e a janelinha busca a obra embaixo dele.
  arroba.aoColar = cadastro
    ? (pedido) => {
        const e = alvo()?.editor;
        if (!e) return;
        const c = e.view.coordsAtPos(pedido.ate);
        setColar({ pedido, posicao: posicaoDoRetangulo(c) });
      }
    : null;
  // "Cadastrar uma obra…" no "@": a gaveta abre no formulário de obra nova; salvar cita onde o "@" estava (17e-B).
  arroba.aoCadastrar = aoCadastrarReferencia
    ? (pedido: PedidoDeCadastro) =>
        aoCadastrarReferencia({
          sobrenome: pedido.sobrenome,
          aoSalvar: (obra) => {
            const a = alvo();
            if (!a) return;
            const e = a.editor;
            const trecho = trechoDoColado(e.state.doc, pedido);
            const { from, to } = e.state.selection;
            e.view.dispatch(inserirCitacao(e.state, trecho?.de ?? from, trecho?.ate ?? to, citacaoDoCadastro(obra, pedido)));
            e.commands.focus();
            a.citacoes.agendar(0);
          },
          aoCancelar: () => alvo()?.editor.commands.focus(),
        })
    : null;
  /** A citação entra no lugar do trecho "@…" (ou onde está o cursor, se o texto mudou). */
  const citarColado = (pedido: PedidoDeColar, obra: Referencia) => {
    const a = alvo();
    if (!a) return;
    const e = a.editor;
    const trecho = trechoDoColado(e.state.doc, pedido);
    const { from, to } = e.state.selection;
    e.view.dispatch(inserirCitacao(e.state, trecho?.de ?? from, trecho?.ate ?? to, citacaoRapida(obra.id, undefined, pedido.autorNoTexto)));
    e.commands.focus();
    a.citacoes.agendar(0);
  };

  useEffect(() => {
    if (!lerTexto || !editor) return;
    lerTexto.current = () => blocosDoEditor(editor.getJSON());
    return () => {
      lerTexto.current = null;
    };
  }, [editor, lerTexto]);

  useEffect(() => () => window.clearTimeout(espera.current), []);

  // 3n-3a: o lang do texto segue o idioma do trabalho (a revisão ortográfica do programa acompanha).
  useEffect(() => (editor ? seguirIdiomaDoTexto(editor.view.dom) : undefined), [editor]);

  // Etapa 3m-2: ao mudar o tipo do bloco, as exceções "só este" que não valem no tipo novo saem. Uma frase curta, junto
  // do bloco que mudou (17e-B), diz o que saiu, com "Desfazer (Ctrl+Z)" ao lado. Ela some ao fechar ou quando a pessoa
  // volta a escrever (inclusive ao desfazer), e não por tempo.
  const [avisoDoTipo, setAvisoDoTipo] = useState<AvisoDoTipo | null>(null);
  useEffect(() => {
    if (!editor) return;
    const aoMudar = ({ transaction }: { transaction: Transaction }) => {
      const marca = transaction.getMeta(META_DO_TRANSFORMAR) as MarcaDoTransformar | undefined;
      if (!marca && !transaction.docChanged) return;
      const frase = marca ? fraseDoQueSaiu(marca.saiu, marca.para) : "";
      setAvisoDoTipo(frase ? { frase, pos: posDoBlocoDaSelecao({ selection: transaction.selection }) } : null);
    };
    editor.on("transaction", aoMudar);
    return () => {
      editor.off("transaction", aoMudar);
    };
  }, [editor]);

  useEffect(() => {
    if (editor && !editor.isDestroyed) destacar(editor.view, { verTudo: verElementos });
  }, [editor, verElementos]);
  // Entrando no modo foco, o cursor vai para o texto: o que tinha o foco (a gaveta, a Estrutura) acabou de sumir.
  useEffect(() => {
    if (modoFoco && editor && !editor.isDestroyed && !folha.current?.contains(document.activeElement)) editor.commands.focus();
  }, [editor, modoFoco]);

  // Com a numeração automática, o número escrito à mão nos títulos sai do texto:
  // ao abrir o trabalho e quando o modelo muda (Ctrl+Z desfaz). A Estrutura se refaz.
  useEffect(() => {
    if (!editor) return;
    const acertar = () => {
      const tr = titulos.modelo && tirarNumerosEscritos(editor.state, titulos.modelo);
      if (tr) editor.view.dispatch(tr);
      setBlocos(blocosDoEditor(editor.getJSON()));
    };
    acertar();
    return titulos.ouvir(acertar);
  }, [editor, titulos]);

  // Depois de colar (16a): o número escrito nos títulos colados sai, como ao abrir, e o aviso mostra o que não veio.
  useEffect(() => {
    if (!editor) return;
    controle.aoColar = (c, comSugestoes) => {
      const tr = titulos.modelo && tirarNumerosEscritos(editor.state, titulos.modelo);
      if (tr) editor.view.dispatch(tr);
      colagem.current = comSugestoes ?? null;
      setVendoColado(false);
      setColado(fraseDoColar(c) ? c : null);
    };
    return () => {
      controle.aoColar = null;
    };
  }, [editor, controle, titulos]);

  // O colar nos textos da Abertura (16f-2): o mesmo aviso do texto, sem sugestões.
  const avisoDoColarNoCampo = useCallback((c: Conferencia) => {
    colagem.current = null;
    setVendoColado(false);
    setColado(fraseDoColar(c) ? c : null);
  }, []);
  // O reconhecimento do colar (16f-2): as citações escritas à mão acham as obras do trabalho e as da biblioteca.
  controle.contextoDoColar = () => ({ obras: lerReferencias?.() ?? [], biblioteca: lerBiblioteca?.() ?? [] });
  /** As sugestões marcadas na janela do que foi colado refazem o trecho; falso se ele mudou desde o colar. */
  const aplicarSugestoesDoColado = (escolhidas: SugestaoDaConferencia[]): boolean => {
    const c = colagem.current;
    if (!editor || !c) return false;
    // As obras da biblioteca entram no trabalho antes, para as citações já saírem montadas.
    const doTrabalho = new Set((lerReferencias?.() ?? []).map((r) => r.id));
    const r = aplicarNoColado(editor, c, escolhidas, (refs) => {
      const novas = refs.filter((x) => !doTrabalho.has(x.id));
      if (novas.length) aoTrazerObras?.(novas);
    });
    if (!r) return false;
    const tr = titulos.modelo && tirarNumerosEscritos(editor.state, titulos.modelo);
    if (tr) editor.view.dispatch(tr);
    citacoes.agendar(0);
    colagem.current = null;
    setVendoColado(false);
    setColado(null);
    return true;
  };

  // O texto das citações na norma: monta a primeira vez ao abrir e depois a cada pausa.
  useEffect(() => {
    if (!editor) return;
    citacoes.ligar(editor);
    citacoes.agendar(0);
    return () => citacoes.ligar(null);
  }, [editor, citacoes]);

  // As listas de referências do texto (5d-2): refeitas depois das citações, que mudam com o texto, as obras e a norma.
  useEffect(() => {
    if (!editor) return;
    listas.ligar(editor);
    listas.agendar(0);
    const desligar = citacoes.ouvir(() => listas.agendar());
    return () => {
      desligar();
      listas.ligar(null);
    };
  }, [editor, citacoes, listas]);

  reconhecimento.aoTransformar = (t) => {
    const a = alvo();
    if (!a) return;
    a.editor.view.dispatch(transformarEmCitacao(a.editor.state, t));
    a.editor.commands.focus();
    a.citacoes.agendar(0);
  };

  const fecharJanela = () => {
    janela.fechar();
    alvo()?.editor.commands.focus();
  };
  const estadoDaJanela = useSyncExternalStore(janela.ouvir, janela.ler);
  const estadoDaEdicao = useSyncExternalStore(edicao.ouvir, edicao.ler);
  const fecharEdicao = () => {
    edicao.fechar();
    alvo()?.editor.commands.focus();
  };

  // Marcar um termo do índice remissivo (3n-4c-2): Alt+I ou Inserir › Marcar no índice…, a janelinha embaixo do trecho.
  const marcaDoIndice = useMemo(() => new ControleDaMarcaDoIndice(), []);
  /** Por que o trecho não pode ser marcado: uma frase curta no pé da tela, que some sozinha. */
  const [avisoDaMarca, setAvisoDaMarca] = useState<string | null>(null);
  const estadoDaMarca = useSyncExternalStore(marcaDoIndice.ouvir, marcaDoIndice.ler);
  const marcarNoIndice = () => {
    const a = alvo();
    if (!a) return;
    const r = trechoDoTermo(a.editor.state);
    if (!r.ok) {
      setAvisoDaMarca(r.motivo);
      window.setTimeout(() => setAvisoDaMarca((atual) => (atual === r.motivo ? null : atual)), 6000);
      return;
    }
    const v = a.editor.view;
    const ini = v.coordsAtPos(r.trecho.from);
    const fim = v.coordsAtPos(r.trecho.to);
    marcaDoIndice.abrir(r.trecho, { x: ini.left, y: Math.max(ini.bottom, fim.bottom) + 6, acima: ini.top - 6 });
  };
  // O idioma de um trecho (3n-4d): Alt+L ou Inserir › Idioma do trecho…, a janelinha embaixo do trecho.
  const marcaDoIdioma = useMarcaDoIdioma(() => alvo()?.editor ?? null);
  const marcarIdiomaRef = useRef(marcaDoIdioma.abrir);
  marcarIdiomaRef.current = marcaDoIdioma.abrir;
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDoIdioma(ev) || document.querySelector('[aria-modal="true"]')) return;
      if (!alvo()?.editor.isFocused) return;
      ev.preventDefault();
      marcarIdiomaRef.current();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // As remissivas de um bloco do índice: a posição do bloco enquanto a janela está aberta.
  const [remissivasDoBloco, setRemissivasDoBloco] = useState<number | null>(null);
  const marcarNoIndiceRef = useRef(marcarNoIndice);
  marcarNoIndiceRef.current = marcarNoIndice;
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDoTermo(ev) || document.querySelector('[aria-modal="true"]')) return;
      if (!alvo()?.editor.isFocused) return;
      ev.preventDefault();
      marcarNoIndiceRef.current();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const estadoDaNota = useSyncExternalStore(notaCtl.ouvir, notaCtl.ler);

  /**
   * Abre o seletor de arquivo e coloca a imagem: numa figura nova (sem `pos`) ou
   * no lugar da imagem da figura que está em `pos`. O seletor só abre por um
   * clique ou tecla da pessoa (regra do navegador), e é o caso aqui.
   */
  const escolherImagem = (pos?: number) => {
    if (!editor) return;
    const campo = document.createElement("input");
    campo.type = "file";
    campo.accept = TIPOS_ACEITOS;
    campo.onchange = async () => {
      const arquivo = campo.files?.[0];
      if (!arquivo) return;
      setProblemaDaImagem(null);
      setPreparandoImagem(true);
      try {
        const imagem = await lerImagemDoArquivo(arquivo);
        imagens.adicionar(imagem);
        const tr = pos === undefined ? inserirFigura(editor.state, imagem.id) : mudarIlustracao(editor.state, pos, { imagem: imagem.id });
        if (tr) editor.view.dispatch(tr);
        editor.commands.focus();
        setProblemaDaImagem(null);
      } catch (e) {
        setProblemaDaImagem(e instanceof ImagemRecusada ? e.message : "Não consegui colocar essa imagem. Tente outro arquivo.");
      } finally {
        setPreparandoImagem(false);
      }
    };
    campo.click();
  };

  /** Abre a janelinha com a busca da obra, embaixo do cursor; escolhida a obra, o bloco entra ali. */
  const pedirReferenciaDaObra = () => {
    if (!editor) return;
    // Em cima de uma linha vazia, o bloco a substitui; senão entra depois do bloco do cursor.
    const { $from } = editor.state.selection;
    const pos = $from.parent.type.name === "paragraph" && $from.parent.content.size === 0 ? $from.before() : $from.after($from.depth > 0 ? 1 : 0);
    const c = editor.view.coordsAtPos(editor.state.selection.from);
    obraNoBloco.abrir("inserir", pos, posicaoDoRetangulo(c));
  };

  // Blocos da barra "/" e do botão que precisam de mais que mudar o tipo do bloco.
  useEffect(() => {
    if (!editor) return;
    controle.aoPedir = (o) => {
      if (o === "nota") notaCtl.abrirParaInserir(editor.state.selection.from, editor.state.selection.to);
      else if (o === "cronograma") setCronograma(++cronogramas.current);
      else if (o === "tabela" || o === "quadro") {
        editor.view.dispatch(o === "quadro" ? inserirQuadro(editor.state) : inserirTabela(editor.state));
        editor.commands.focus();
      } else if (o === "referencia") abrirReferenciaNoCursor(editor.view, listaDaReferencia, titulos.modelo);
      else if (o === "referencia-da-obra") pedirReferenciaDaObra();
      else escolherImagem();
    };
    return () => {
      controle.aoPedir = null;
    };
    // escolherImagem só depende do editor e das imagens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, controle, notaCtl, imagens, listaDaReferencia, titulos]);

  // O controle remoto para os menus do cabeçalho: faz o mesmo que os botões da barra.
  useEffect(() => {
    if (!comandos || !editor) return;
    comandos.current = {
      desfazer: () => void editor.chain().focus().undo().run(),
      refazer: () => void editor.chain().focus().redo().run(),
      colar: (soTexto) => {
        void lerAreaDeTransferencia().then((dados) => {
          if (editor.isDestroyed) return;
          if (!dados) return setProblemaDaImagem("O Windows não deixou o Apud ler o que foi copiado. Use Ctrl+V (ou Ctrl+Shift+V, só o texto).");
          editor.commands.focus();
          // O que veio do Apud o próprio editor cola, como no Ctrl+V.
          if (!colarNoEditor(editor, { ...dados, soTexto }, { imagens: () => imagens, aoColar: () => controle.aoColar, contexto: () => controle.contextoDoColar?.() }).tratado) editor.view.pasteHTML(dados.html);
        });
      },
      inserir: (o) => {
        if (o === "quebra") inserirQuebra(editor);
        else if (o === "espaco") editor.chain().focus().inserirEspaco().run();
        else if (o === "apendice" || o === "anexo" || o === "glossario") {
          const tr = inserirParteDoTrabalho(editor.state, o);
          if (tr) editor.view.dispatch(tr);
          editor.commands.focus();
        } else if (o === "lista-de-referencias") {
          // Um trabalho tem uma lista só: se já existe, o menu leva até ela em vez de pôr outra.
          let onde = -1;
          editor.state.doc.forEach((no, pos) => {
            if (onde < 0 && no.type.name === NO_DA_LISTA_DE_REFERENCIAS) onde = pos;
          });
          if (onde >= 0) {
            editor.chain().focus().setNodeSelection(onde).run();
            (editor.view.nodeDOM(onde) as HTMLElement | null)?.scrollIntoView?.({ block: "center" });
          } else editor.chain().focus().insertContent({ type: NO_DA_LISTA_DE_REFERENCIAS }).run();
        } else if (o === "epigrafe") inserirEpigrafe(editor.chain().focus()).run();
        else if (o === "pagina-em-branco") editor.chain().focus().insertContent({ type: NO_DA_PAGINA_EM_BRANCO }).run();
        else if (o === "indice-remissivo") editor.chain().focus().insertContent({ type: NO_DO_INDICE, attrs: { lista: "todos", remissivas: [] } }).run();
        else if (o === "marcar-no-indice") marcarNoIndiceRef.current();
        else if (o === "marcar-idioma") marcarIdiomaRef.current();
        else if (o === "referencia") controle.aoPedir?.("referencia");
        else if (o === "referencia-da-obra") pedirReferenciaDaObra();
        else if (o === "citacao") janela.abrirParaInserir("botao", editor.state.selection.to);
        else controle.aoPedir?.(o);
      },
      podeCitar,
      inserirEsqueleto: (esqueleto, modo) => {
        // Um trabalho tem uma lista de referências só: se o texto já tem uma, a do esqueleto não entra.
        const semReferencias = modo === "aqui" && temListaDeReferencias(editor.state.doc);
        editor.view.dispatch(inserirEsqueleto(editor.state, blocosDoEsqueleto(esqueleto, { semReferencias }), modo).scrollIntoView());
        editor.commands.focus();
      },
      textoSemNada: () => textoSemNada(editor.state.doc),
      irParaBloco: (indice) => {
        const doc = editor.state.doc;
        if (indice < 0 || indice >= doc.childCount) return;
        let pos = 0;
        for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
        // Primeiro o cursor (o foco rola o texto só até o bloco aparecer), depois o centro da tela.
        editor.chain().focus().setTextSelection(pos + 1).run();
        (editor.view.nodeDOM(pos) as HTMLElement | null)?.scrollIntoView?.({ block: "center" });
      },
      devolverOCursor: () => {
        if (!editor.isDestroyed) editor.commands.focus();
      },
    };
    return () => {
      comandos.current = null;
    };
  }, [editor, comandos, controle, janela, podeCitar]);

  /** Aplica o que a janela decidiu e refaz as citações já. */
  const aplicar = (fazer: (e: EditorTipTap) => void) => {
    const a = alvo();
    if (!a) return;
    fazer(a.editor);
    janela.fechar();
    a.editor.commands.focus();
    a.citacoes.agendar(0);
  };

  return (
    <div className="area">
      <BarraDeFerramentas
        editor={editor}
        janela={podeCitar ? janela : undefined}
        aoInserir={(o) => controle.aoPedir?.(o)}
        titulos={titulos}
        ajustes={ajustesCtl}
        aoAbrirPainel={aoAbrirPainel}
        verElementos={verElementos}
        aoAlternarVerElementos={alternarVerElementos}
      />
      <BarraDaIlustracao editor={editor} titulos={titulos} aoEscolherImagem={escolherImagem} emDuasColunas={emDuasColunas} {...(lerReferencias ? { lerReferencias, aoCitar: () => citacoes.agendar(0) } : {})} />
      <BarraDaPaginaEmBranco editor={editor} soDeFrente={soDeFrente} />
      <BarraDoIndice editor={editor} aoAbrirRemissivas={setRemissivasDoBloco} />
      {preparandoImagem && (
        <div className="faixa-aviso faixa-info" role="status">
          <span>Preparando a imagem… Fotos grandes são reduzidas ao tamanho de impressão, o que leva alguns segundos.</span>
        </div>
      )}
      {problemaDaImagem && (
        <div className="faixa-aviso" role="alert">
          <span>{problemaDaImagem}</span>
          <button type="button" className="btn" onClick={() => setProblemaDaImagem(null)}>
            Fechar
          </button>
        </div>
      )}
      {colado && (
        <div className="faixa-aviso faixa-info faixa-do-colar" role="status">
          <span>{fraseDoColar(colado)}</span>
          <button type="button" className="btn" onClick={() => setVendoColado(true)}>
            {botaoDoColar(colado)}
          </button>
          <button type="button" className="btn" onClick={() => setColado(null)}>
            Fechar
          </button>
        </div>
      )}
      {colado && vendoColado && (
        <JanelaDoQueNaoVeio
          conferencia={colado}
          aoAplicar={colagem.current && editor ? (escolhidas) => aplicarSugestoesDoColado(escolhidas) : undefined}
          aoFechar={() => {
            setVendoColado(false);
            setColado(null);
            editor?.commands.focus();
          }}
        />
      )}
      <AvisosDoTexto citacoes={citacoes} editor={editor} />
      <div className={`colunas${modoFoco ? " modo-foco" : ""}`}>
        {esquerda ?? (estruturaRecolhida ? (
          <div className="estrutura-tira">
            <button type="button" className="fb" aria-label={`Mostrar a estrutura (${ATALHO_DA_ESTRUTURA.texto})`} title={`Mostrar a estrutura (${ATALHO_DA_ESTRUTURA.texto})`} onClick={alternarEstrutura}>
              <Icone nome="barraMostrar" />
            </button>
          </div>
        ) : (
          <Estrutura blocos={blocos} editor={editor} aparencia={aparencia} titulos={titulos} aoEsconder={alternarEstrutura} />
        ))}
        {/* "ver-elementos" vale também para os blocos da Abertura, que ficam acima do texto. */}
        <main className={`folha ${verElementos ? "ver-elementos" : ""}${modoFoco ? " modo-foco" : ""}${notasPorCapitulo ? " notas-por-capitulo" : ""}`} ref={folha}>
          <AvisoDoColarNoCampo.Provider value={avisoDoColarNoCampo}>{antes}</AvisoDoColarNoCampo.Provider>
          <EditorContent editor={editor} />
          {editor && (
            <AjustesDoBloco
              editor={editor}
              folha={folha}
              titulos={titulos}
              controle={ajustesCtl}
              aoMudarTodos={aoMudarTodos ?? (() => ({ ok: false, erro: "Aqui não dá para mudar “todos os iguais”." }))}
              aoAbrirPainel={aoAbrirPainel}
            />
          )}
        </main>
        {typeof lateral === "function" ? lateral(editor) : lateral}
        {colunaDeIcones}
      </div>
      <MenuDeBlocos controle={controle} />
      {avisoDaMarca && (
        <div className="aviso-do-tipo" role="status">
          <span>{avisoDaMarca}</span>
          <button type="button" className="fb" aria-label="Fechar o aviso" title="Fechar o aviso" onClick={() => setAvisoDaMarca(null)}>
            <Icone nome="fechar" tamanho={14} />
          </button>
        </div>
      )}
      {avisoDoTipo && editor && <AvisoDasExcecoes key={`${avisoDoTipo.pos}-${avisoDoTipo.frase}`} editor={editor} aviso={avisoDoTipo} aoFechar={() => setAvisoDoTipo(null)} />}
      <MenuDoArroba controle={arroba} previa={previaNoLugar(editor ? () => ({ modo: "inserir", de: editor.state.selection.from, ate: editor.state.selection.from }) : null)} referenciaDaNota={listas.referenciaDaNota} />
      <MenuDoArroba controle={outraObra} previa={previaDaCitacao} referenciaDaNota={listas.referenciaDaNota} />
      <MenuDaReferenciaCruzada controle={listaDaReferencia} />
      <ListasDosBlocos listas={listas} editor={editor} controle={referenciaNaLista} tituloDasConsultadas={listas.pronta?.tituloDasConsultadas ?? "Obras consultadas"} />
      <BlocosDaObra listas={listas} editor={editor} controle={obraNoBloco} />
      <JanelinhaDaObraNoBloco controle={obraNoBloco} listas={listas} editor={editor} {...(lerReferencias ? { lerReferencias } : {})} aoFechar={() => editor?.commands.focus()} />
      <JanelinhaDaReferenciaNaLista controle={referenciaNaLista} listas={listas} editor={editor} aoFechar={() => editor?.commands.focus()} />
      <AvisoDeCitacao controle={reconhecimento} />
      {cronograma !== null && (
        <JanelaDoCronograma
          key={`cronograma-${cronograma}`}
          aoCancelar={() => {
            setCronograma(null);
            editor?.commands.focus();
          }}
          aoConfirmar={(etapas, meses) => {
            if (editor) editor.view.dispatch(inserirCronograma(editor.state, etapas, meses));
            setCronograma(null);
            editor?.commands.focus();
          }}
        />
      )}
      {estadoDaNota.aberta && (
        <JanelaDaNota
          key={`nota-${estadoDaNota.chave}`}
          estado={estadoDaNota}
          titulos={titulos}
          aoMudarTodos={aoMudarTodos}
          citar={
            alvosDoTexto && {
              principal: () => editor?.state ?? null,
              citacoes,
              janela,
              rapido: { arroba, reconhecimento, outraObra, edicao },
              listaDaReferencia,
              referencias: referenciasCruzadas,
              alvos: alvosDoTexto,
              podeCitar,
              aoLigarCampo: (c) => {
                campoDaNota.current = c;
                // A janelinha de editar uma citação da nota não fica para trás quando a nota fecha.
                if (!c) edicao.fechar();
              },
            }
          }
          aoFechar={() => {
            notaCtl.fechar();
            editor?.commands.focus();
          }}
          aoConfirmar={(nota, opcoes) => {
            if (!editor) return;
            const tr =
              estadoDaNota.modo === "editar" ? trocarNota(editor.state, estadoDaNota.de, nota) : inserirNota(editor.state, estadoDaNota.de, estadoDaNota.ate, nota);
            if (tr) editor.view.dispatch(tr);
            notaCtl.fechar();
            editor.commands.focus();
            // "Mais opções…": a nota já está salva; o painel segue o cursor, então ele abre sobre ela.
            if (opcoes?.painel && aoAbrirPainel) {
              const no = editor.state.doc.nodeAt(estadoDaNota.de);
              if (no?.type.name === NO_DA_NOTA) editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, estadoDaNota.de)));
              aoAbrirPainel(opcoes.painel);
            }
          }}
          aoRemover={() => {
            if (!editor) return;
            const tr = trocarNota(editor.state, estadoDaNota.de, null);
            if (tr) editor.view.dispatch(tr);
            notaCtl.fechar();
            editor.commands.focus();
          }}
        />
      )}
      {podeCitar && cadastro && colar && (
        <JanelinhaDoColado
          colado={colar.pedido.colado}
          cadastro={cadastro}
          posicao={colar.posicao}
          aoCitar={(obra) => {
            citarColado(colar.pedido, obra);
            setColar(null);
          }}
          aoConferir={(referencia, origem) => {
            const pedido = colar.pedido;
            setColar(null);
            cadastro.conferir(referencia, origem, (obra) => citarColado(pedido, obra));
          }}
          aoFechar={() => {
            setColar(null);
            editor?.commands.focus();
          }}
        />
      )}
      {remissivasDoBloco !== null && editor && editor.state.doc.nodeAt(remissivasDoBloco)?.type.name === NO_DO_INDICE && (
        <JanelaDasRemissivas
          key={`remissivas-${remissivasDoBloco}`}
          remissivas={(editor.state.doc.nodeAt(remissivasDoBloco)!.attrs.remissivas as Remissiva[] | undefined) ?? []}
          sugestoes={termosDoTexto(editor.state)}
          aoCancelar={() => {
            setRemissivasDoBloco(null);
            editor.commands.focus();
          }}
          aoConfirmar={(r) => {
            const no = editor.state.doc.nodeAt(remissivasDoBloco);
            if (no) editor.view.dispatch(editor.state.tr.setNodeMarkup(remissivasDoBloco, undefined, { ...no.attrs, remissivas: r }));
            setRemissivasDoBloco(null);
            editor.commands.focus();
          }}
        />
      )}
      {marcaDoIdioma.janelinha}
      {estadoDaMarca.aberta && estadoDaMarca.trecho && (
        <JanelinhaDoTermo
          key={`termo-${estadoDaMarca.chave}`}
          estado={estadoDaMarca}
          ancora={() => {
            const a = alvo();
            const t = estadoDaMarca.trecho;
            if (!a || !t) return null;
            try {
              const ini = a.editor.view.coordsAtPos(t.from);
              const fim = a.editor.view.coordsAtPos(t.to);
              return { isConnected: true, getBoundingClientRect: () => ({ left: ini.left, top: ini.top, bottom: fim.bottom }) } as unknown as Element;
            } catch {
              return null;
            }
          }}
          aoFechar={() => {
            marcaDoIndice.fechar();
            alvo()?.editor.commands.focus();
          }}
          aoAplicar={(d) => {
            const a = alvo();
            const t = estadoDaMarca.trecho;
            const tr = a && t ? marcarTermo(a.editor.state, t, d) : null;
            if (a && tr) a.editor.view.dispatch(tr);
            marcaDoIndice.fechar();
            a?.editor.commands.focus();
          }}
          aoTirar={() => {
            const a = alvo();
            const t = estadoDaMarca.trecho;
            const tr = a && t ? tirarTermo(a.editor.state, t) : null;
            if (a && tr) a.editor.view.dispatch(tr);
            marcaDoIndice.fechar();
            a?.editor.commands.focus();
          }}
        />
      )}
      {podeCitar && estadoDaEdicao.aberta && estadoDaEdicao.citacao && (
        <JanelinhaDaCitacao
          key={`edicao-${estadoDaEdicao.chave}`}
          estado={estadoDaEdicao}
          ancora={() => (alvo()?.editor.view.nodeDOM(estadoDaEdicao.pos) as Element | null) ?? null}
          referencias={lerReferencias!()}
          previa={previaNoLugar(() => ({ modo: "editar", pos: estadoDaEdicao.pos })) ?? (() => null)}
          referenciaDaNota={listas.referenciaDaNota}
          foraDaLista={foraDaLista}
          aoForaDaLista={aoForaDaLista}
          aoFechar={fecharEdicao}
          aoCadastrar={
            aoCadastrarReferencia &&
            (() => {
              edicao.fechar();
              aoCadastrarReferencia();
            })
          }
          aoAplicar={(c) => {
            const a = alvo();
            if (!a) return;
            const tr = trocarCitacao(a.editor.state, estadoDaEdicao.pos, c);
            if (tr) a.editor.view.dispatch(tr);
            edicao.fechar();
            a.editor.commands.focus();
            a.citacoes.agendar(0);
          }}
          aoAbrirJanela={(c, secao) => {
            edicao.fechar();
            janela.abrirParaEditar(estadoDaEdicao.pos, c, secao);
          }}
          aoRemover={() => {
            const a = alvo();
            if (!a) return;
            const tr = trocarCitacao(a.editor.state, estadoDaEdicao.pos, null);
            if (tr) a.editor.view.dispatch(tr);
            edicao.fechar();
            a.editor.commands.focus();
            a.citacoes.agendar(0);
          }}
        />
      )}
      {podeCitar && estadoDaJanela.aberta && (
        <JanelaDeCitacao
          key={`citacao-${estadoDaJanela.chave}`}
          estado={estadoDaJanela}
          referencias={lerReferencias!()}
          previa={previaNoLugar(() => (estadoDaJanela.modo === "editar" ? { modo: "editar", pos: estadoDaJanela.de } : { modo: "inserir", de: estadoDaJanela.de, ate: estadoDaJanela.ate })) ?? (() => null)}
          referenciaDaNota={listas.referenciaDaNota}
          citacaoEmNotas={!!citacaoEmNotas}
          aoFechar={fecharJanela}
          aoCadastrar={
            aoCadastrarReferencia &&
            (() => {
              fecharJanela();
              aoCadastrarReferencia();
            })
          }
          aoConfirmar={(c) =>
            aplicar((e) => {
              const tr =
                estadoDaJanela.modo === "editar"
                  ? trocarCitacao(e.state, estadoDaJanela.de, c)
                  : inserirCitacao(e.state, estadoDaJanela.de, estadoDaJanela.ate, c);
              if (tr) e.view.dispatch(tr);
            })
          }
          aoRemover={() =>
            aplicar((e) => {
              const tr = trocarCitacao(e.state, estadoDaJanela.de, null);
              if (tr) e.view.dispatch(tr);
            })
          }
          aoEscreverArroba={() => aplicar((e) => e.view.dispatch(escreverArroba(e.state, estadoDaJanela.de, estadoDaJanela.ate)))}
        />
      )}
    </div>
  );
}

/** Avisos sobre o texto todo (falta a lista de referências, ou ela aparece mais de uma vez). Não impedem o PDF. */
function AvisosDoTexto({ citacoes, editor }: { citacoes: CitacoesNoTexto; editor: EditorTipTap | null }) {
  useSyncExternalStore(citacoes.ouvir, citacoes.ler);
  if (citacoes.avisosDoTexto.length === 0) return null;
  const faltam = citacoes.avisosDoTexto.some((a) => a.tipo === "capitulo-sem-lista");
  // Com a lista ao fim de cada capítulo (5d-2): põe o bloco da lista no fim de cada capítulo que cita e não tem.
  const inserirAsQueFaltam = () => {
    if (!editor) return;
    const tipo = editor.schema.nodes[NO_DA_LISTA_DE_REFERENCIAS];
    const tr = editor.state.tr;
    for (const pos of posicoesDasListasQueFaltam(editor.state.doc)) tr.insert(pos, tipo.create());
    if (!tr.docChanged) return;
    editor.view.dispatch(tr);
    citacoes.agendar(0);
  };
  return (
    <div className="faixa-aviso" role="status">
      <div className="faixa-aviso-textos">
        {citacoes.avisosDoTexto.map((a, i) => (
          <span key={`${a.tipo}-${i}`}>{a.mensagem}</span>
        ))}
      </div>
      {faltam && (
        <button type="button" className="mini" onClick={inserirAsQueFaltam}>
          Inserir as listas que faltam
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

/** O nome que o menu de estilo mostra com o cursor numa tabela: "Célula da tabela" ou, no quadro, "Quadro". Fora de tabela, nada. */
export function rotuloDaTabela(no: { type: { name: string }; attrs: Record<string, unknown> } | null | undefined): string | null {
  if (!no || no.type.name !== NO_DA_TABELA) return null;
  return no.attrs.especie === "quadro" ? "Quadro" : "Célula da tabela";
}

function BarraDeFerramentas({
  editor,
  janela,
  aoInserir,
  titulos,
  ajustes,
  aoAbrirPainel,
  verElementos,
  aoAlternarVerElementos,
}: {
  editor: EditorTipTap | null;
  janela?: ControleDaJanela;
  aoInserir: (o: "imagem" | "tabela" | "nota") => void;
  titulos: TitulosDoTrabalho;
  ajustes: ControleDosAjustes;
  aoAbrirPainel?: (modo: "todos" | "este") => void;
  verElementos: boolean;
  aoAlternarVerElementos: () => void;
}) {
  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bloco: blocoAtual(e).id,
            // Figura, tabela e Espaço não mudam de tipo: o menu de estilo fica apagado.
            podeMudarDeTipo: ehTransformavel(e.state.doc.maybeChild(e.state.selection.$from.index(0))),
            // Numa célula, o estilo do parágrafo não vale (a tabela tem o dela): o menu, apagado, diz onde o cursor está (17e-A, 7c).
            naTabela: rotuloDaTabela(e.state.doc.maybeChild(e.state.selection.$from.index(0))),
            negrito: e.isActive("bold"),
            italico: e.isActive("italic"),
            sobrescrito: e.isActive("superscript"),
            lista: e.isActive("bulletList"),
            listaEmSequencia: e.isActive("orderedList"),
            podeDesfazer: e.can().undo(),
            podeRefazer: e.can().redo(),
          }
        : null,
  });
  if (!editor || !estado) return <div className="ferramentas" />;

  return (
    <div className="ferramentas" role="toolbar" aria-label="Formatação do texto">
      <Ferramenta nome="desfazer" rotulo="Desfazer (Ctrl+Z)" desligada={!estado.podeDesfazer} aoClicar={() => editor.chain().focus().undo().run()} />
      <Ferramenta nome="refazer" rotulo="Refazer (Ctrl+Y)" desligada={!estado.podeRefazer} aoClicar={() => editor.chain().focus().redo().run()} />
      <span className="fb-sep" aria-hidden="true" />
      <MenuDoTipoNaBarra
        editor={editor}
        rotulo={estado.naTabela ?? (TIPOS_DE_BLOCO.find((t) => t.id === estado.bloco) ?? TIPOS_DE_BLOCO[0]).rotulo}
        tipoAtual={TIPOS_DE_BLOCO.find((t) => t.id === estado.bloco)?.para ?? null}
        podeMudar={estado.podeMudarDeTipo}
      />
      <QuadroNaBarra editor={editor} titulos={titulos} controle={ajustes} aoAbrirPainel={aoAbrirPainel} />

      <span className="fb-sep" aria-hidden="true" />
      <Ferramenta nome="negrito" rotulo="Negrito (Ctrl+B)" ligada={estado.negrito} aoClicar={() => editor.chain().focus().toggleBold().run()} />
      <Ferramenta nome="italico" rotulo="Itálico (Ctrl+I)" ligada={estado.italico} aoClicar={() => editor.chain().focus().toggleItalic().run()} />
      <Ferramenta
        nome="sobrescrito"
        rotulo="Sobrescrito (Ctrl+.)"
        ligada={estado.sobrescrito}
        aoClicar={() => editor.chain().focus().toggleSuperscript().run()}
      />
      <Ferramenta
        nome="lista"
        rotulo="Lista"
        ligada={estado.lista}
        aoClicar={() => (editor.chain().focus().toggleBulletList as () => ChainedCommands)().run()}
      />
      <Ferramenta
        nome="listaEmSequencia"
        rotulo="Lista em sequência"
        ligada={estado.listaEmSequencia}
        aoClicar={() => (editor.chain().focus().toggleOrderedList as () => ChainedCommands)().run()}
      />
      <span className="fb-sep" aria-hidden="true" />
      {janela && (
        <Ferramenta
          nome="citar"
          rotulo="Citar @"
          dica="Citar uma obra, uma fala ou uma citação de citação (ou digite @ no texto)"
          aoClicar={() => janela.abrirParaInserir("botao", editor.state.selection.to)}
        />
      )}
      <Ferramenta nome="tabela" rotulo="Tabela" dica="Inserir uma tabela (dá para colar da planilha)" aoClicar={() => aoInserir("tabela")} />
      <Ferramenta nome="figura" rotulo="Figura" dica="Inserir uma figura: escolha a imagem no computador" aoClicar={() => aoInserir("imagem")} />
      <Ferramenta nome="nota" rotulo="Nota de rodapé" dica="Inserir uma nota de rodapé no ponto do cursor" aoClicar={() => aoInserir("nota")} />
      <Ferramenta
        nome="quebraDePagina"
        rotulo="Quebra de página (Ctrl+Enter)"
        dica="O que vem depois começa numa página nova (Ctrl+Enter)"
        aoClicar={() => inserirQuebra(editor)}
      />
      {/* À direita da barra. Em janelas estreitas, só o ícone. */}
      <span className="fb-resto" aria-hidden="true" />
      <button
        type="button"
        className={`fb fb-texto ${verElementos ? "on" : ""}`}
        aria-label="Ver elementos"
        aria-pressed={verElementos}
        aria-keyshortcuts={ATALHO_DE_VER_ELEMENTOS.texto}
        title={`Mostra o tipo de cada elemento (Título 1, Parágrafo, Lista…) na margem esquerda (${ATALHO_DE_VER_ELEMENTOS.texto})`}
        // mousedown, e não click: assim o editor não perde a seleção.
        onMouseDown={(ev) => {
          ev.preventDefault();
          aoAlternarVerElementos();
        }}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            aoAlternarVerElementos();
          }
        }}
      >
        <Icone nome="etiquetas" />
        <span className="fb-rotulo">Ver elementos</span>
      </button>
    </div>
  );
}

/** Um botão de ícone da barra. Sem `ligada`, é uma ação; com `ligada` (verdadeiro ou falso), liga e desliga. */
function Ferramenta(p: {
  nome: NomeDoIcone;
  rotulo: string;
  dica?: string;
  ligada?: boolean;
  desligada?: boolean;
  aoClicar: () => void;
}) {
  const alterna = p.ligada !== undefined;
  return (
    <button
      type="button"
      className={`fb ${p.ligada ? "on" : ""}`}
      aria-label={p.rotulo}
      title={p.dica ?? p.rotulo}
      aria-pressed={alterna ? p.ligada : undefined}
      disabled={p.desligada}
      // mousedown, e não click: assim o editor não perde a seleção.
      onMouseDown={(ev) => {
        ev.preventDefault();
        if (!p.desligada) p.aoClicar();
      }}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          if (!p.desligada) p.aoClicar();
        }
      }}
    >
      <Icone nome={p.nome} />
    </button>
  );
}

// ---------------------------------------------------------------------------
// As opções da figura ou da tabela onde o cursor está

const LARGURAS_DA_FIGURA = [100, 80, 60, 50, 40, 30];

/** As espécies quando não há modelo (o documento de exemplo): as da ABNT de antes da 3n-2a. */
const ESPECIES_SEM_MODELO = ["Figura", "Gráfico", "Quadro"];

function BarraDaIlustracao({
  editor,
  titulos,
  aoEscolherImagem,
  emDuasColunas,
  lerReferencias,
  aoCitar,
}: {
  editor: EditorTipTap | null;
  /** O modelo do trabalho: as espécies que ele lista vão no "Chamar de" (3n-2a). */
  titulos: TitulosDoTrabalho;
  aoEscolherImagem: (pos: number) => void;
  /** O modelo põe o texto em duas colunas (regra "colunas" da Página): só então a caixa "Ocupar as duas colunas" aparece. */
  emDuasColunas: boolean;
  /** Sem isto (o documento de exemplo do Editor de modelo), não há citações: a barra não tem "Fonte da obra…". */
  lerReferencias?: () => Referencia[];
  aoCitar?: () => void;
}) {
  const estado = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const il = e ? ilustracaoDoCursor(e.state) : null;
      if (!il) return null;
      const primeiraLinha = il.no.firstChild && il.tipo === "tabela" ? il.no.child(1)?.firstChild : null;
      const grade = il.tipo === "tabela" ? gradeDoBloco(e!.state, il.pos) : null;
      return {
        tipo: il.tipo,
        pos: il.pos,
        especie: (il.no.attrs.especie as string | null) ?? "figura",
        largura: il.no.attrs.largura ? Number(il.no.attrs.largura) : 0,
        fontePropria: !!il.no.attrs.fontePropria,
        duasColunas: !!il.no.attrs.duasColunas,
        cabecalho: primeiraLinha?.firstChild?.type.name === "tableHeader",
        // Os botões da tabela (3f-2): o que pode e o que está marcado na seleção de agora.
        juntar: il.tipo === "tabela" ? podeJuntar(e!.state) : null,
        separar: il.tipo === "tabela" ? podeSeparar(e!.state) : null,
        alinhamento: il.tipo === "tabela" ? alinhamentoDaSelecao(e!.state) : null,
        fio: il.tipo === "tabela" ? fioDaSelecao(e!.state) : false,
        // A largura das colunas (3l-2): a de cada coluna e a coluna do cursor. Em texto, para o seletor comparar.
        larguras: grade ? JSON.stringify(largurasDaGrade(grade.no)) : "[]",
        coluna: grade ? colunaDoCursor(e!.state, grade.pos) : null,
      };
    },
  });
  // 3n-2a (decisão 38, item 5): o "Chamar de" oferece as espécies que o modelo lista. Uma espécie
  // que o modelo não tem (o trabalho trocou de norma) continua na lista, para não sumir.
  const modelo = useSyncExternalStore(titulos.ouvir, () => titulos.modelo);
  const doModelo = (modelo && especiesDoModelo(modelo).length ? especiesDoModelo(modelo) : ESPECIES_SEM_MODELO).filter((e) => !mesmaEspecie(e, "figura"));
  if (!editor || !estado) return null;
  const atual = estado.especie === "figura" ? undefined : estado.especie;
  const escolhida = atual === undefined ? "figura" : (doModelo.find((e) => mesmaEspecie(e, atual)) ?? atual);
  const especies = atual === undefined || doModelo.some((e) => mesmaEspecie(e, atual)) ? doModelo : [...doModelo, atual];
  const primeira = (modelo && especiesDoModelo(modelo)[0]) || "Figura";

  const mudar = (parcial: Record<string, unknown>) => {
    const tr = mudarIlustracao(editor.state, estado.pos, parcial);
    if (tr) editor.view.dispatch(tr);
  };
  const apagar = () => {
    const tr = apagarIlustracao(editor.state, estado.pos);
    if (tr) editor.view.dispatch(tr);
    editor.commands.focus();
  };
  const botao = (rotulo: string, titulo: string, fazer: () => void, classe = "") => (
    <button
      key={rotulo}
      type="button"
      className={`btn ${classe}`}
      title={titulo}
      onMouseDown={(ev) => {
        ev.preventDefault();
        fazer();
      }}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          fazer();
        }
      }}
    >
      {rotulo}
    </button>
  );
  const fonteDaObra = lerReferencias ? <FonteDaObra editor={editor} posDoBloco={estado.pos} lerReferencias={lerReferencias} aoAcrescentar={aoCitar} /> : null;
  const fontePropria = (
    <label className="marcar-simples" title="Marque quando a figura ou tabela é sua. A norma escolhe como mostrar (na ABNT, “Fonte: Elaborado pelo próprio autor”).">
      <input type="checkbox" checked={estado.fontePropria} onChange={(ev) => mudar({ fontePropria: ev.target.checked })} />
      Elaborado pelo próprio autor
    </label>
  );

  // 3n-4b: a figura ou a tabela em largura cheia, no alto ou no pé da página. Só com duas colunas no modelo; se o bloco já a
  // tem ligada e o modelo voltou a uma coluna, a caixa fica, para a pessoa poder desligar.
  const duasColunas =
    emDuasColunas || estado.duasColunas ? (
      <label className="marcar-simples" title="Em largura cheia, no alto ou no pé da página, por cima das duas colunas do texto.">
        <input type="checkbox" checked={estado.duasColunas} onChange={(ev) => mudar({ duasColunas: ev.target.checked })} />
        Ocupar as duas colunas
      </label>
    ) : null;

  if (estado.tipo === "figura") {
    const larguras = estado.largura && !LARGURAS_DA_FIGURA.includes(estado.largura) ? [...LARGURAS_DA_FIGURA, estado.largura].sort((a, b) => b - a) : LARGURAS_DA_FIGURA;
    return (
      <div className="ferramentas contexto" role="toolbar" aria-label="Opções da figura">
        <strong className="contexto-rotulo">Figura</strong>
        {botao("Trocar imagem", "Escolher outra imagem do computador", () => aoEscolherImagem(estado.pos))}
        <label className="campo-simples" title="As espécies que o modelo lista, cada uma com a sua contagem. Na APA, tudo é Figura.">
          Chamar de
          <select className="seletor" value={escolhida} onChange={(ev) => mudar({ especie: ev.target.value === "figura" ? null : ev.target.value })}>
            <option value="figura">Figura</option>
            {especies.map((e) => (
              <option key={e} value={e}>
                {/* A espécie que o modelo não tem conta com a primeira dele, como no PDF. */}
                {doModelo.some((x) => mesmaEspecie(x, e)) ? e : `${e} (sai como ${primeira})`}
              </option>
            ))}
          </select>
        </label>
        <label className="campo-simples">
          Largura
          <select className="seletor" value={estado.largura || ""} onChange={(ev) => mudar({ largura: ev.target.value ? Number(ev.target.value) : null })}>
            <option value="">Tamanho da imagem</option>
            {larguras.map((l) => (
              <option key={l} value={l}>
                {l}% do texto
              </option>
            ))}
          </select>
        </label>
        {fonteDaObra}
        {fontePropria}
        {duasColunas}
        <span style={{ flex: 1 }} />
        {botao("Apagar figura", "Apaga a figura inteira, com o título e a fonte", apagar, "perigo")}
      </div>
    );
  }

  const comando = (fazer: (c: ReturnType<EditorTipTap["chain"]>) => ReturnType<EditorTipTap["chain"]>) => () => fazer(editor.chain().focus()).run();
  const despachar = (fazer: (e: EditorState) => ReturnType<typeof juntarCelulas>) => () => {
    const tr = fazer(editor.state);
    if (tr) editor.view.dispatch(tr);
    editor.view.focus();
  };
  // Um botão da tabela com ícone. Apagado (aria-disabled) ele continua no lugar e explica o motivo ao passar o mouse.
  const botaoDaTabela = (p: {
    id: string;
    icone: NomeDoIcone;
    rotulo?: string;
    nome: string;
    dica: string;
    ligado?: boolean;
    motivo?: string;
    fazer: () => void;
  }) => (
    <button
      key={p.id}
      type="button"
      className={`btn ${p.rotulo ? "" : "quadrado"} ${p.ligado ? "on" : ""} ${p.motivo ? "apagado" : ""}`}
      aria-label={p.nome}
      aria-pressed={p.ligado === undefined ? undefined : p.ligado}
      aria-disabled={p.motivo ? true : undefined}
      title={p.motivo ?? p.dica}
      onMouseDown={(ev) => {
        ev.preventDefault();
        if (!p.motivo) p.fazer();
      }}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          if (!p.motivo) p.fazer();
        }
      }}
    >
      <Icone nome={p.icone} />
      {/* "Do modelo" tem o ícone do "Alinhar à esquerda": o nome fica sempre à vista. */}
      {p.rotulo && <span className={p.id === "modelo" ? undefined : "rotulo-que-encolhe"}>{p.rotulo}</span>}
    </button>
  );
  const motivoDe = (p: { pode: boolean; motivo?: string } | null) => (p && !p.pode ? p.motivo : undefined);
  const alinhar = (a: AlinhamentoDaCelula | null) => despachar((e) => alinharCelulas(e, a));
  // O Quadro feito como tabela (3l-2): a barra diz "Quadro", e o "Chamar de" vira tabela em quadro e volta.
  const quadro = estado.especie === "quadro";
  const nome = quadro ? "quadro" : "tabela";
  return (
    <div className="ferramentas contexto" role="toolbar" aria-label={quadro ? "Opções do quadro" : "Opções da tabela"}>
      <strong className="contexto-rotulo">{quadro ? "Quadro" : "Tabela"}</strong>
      <label className="campo-simples" title="Quadro é a tabela de texto (palavras, e não números), com todos os fios. Na ABNT, conta como Quadro; numa norma sem quadro (a APA), sai como Tabela.">
        Chamar de
        <select className="seletor" value={nome} onChange={(ev) => mudar({ especie: ev.target.value === "quadro" ? "quadro" : null })}>
          <option value="tabela">Tabela</option>
          <option value="quadro">Quadro</option>
        </select>
      </label>
      <span className="contexto-sep" aria-hidden="true" />
      {botao("+ Linha", "Acrescenta uma linha abaixo da linha do cursor (cada célula nova copia o alinhamento da de cima)", comando((c) => c.addRowAfter()))}
      {botao("− Linha", "Apaga a linha do cursor", comando((c) => c.deleteRow()))}
      {botao("+ Coluna", "Acrescenta uma coluna à direita da coluna do cursor", comando((c) => c.addColumnAfter()))}
      {botao("− Coluna", "Apaga a coluna do cursor", comando((c) => c.deleteColumn()))}
      <LarguraDaTabela editor={editor} posDoBloco={estado.pos} larguras={JSON.parse(estado.larguras)} coluna={estado.coluna} nome={nome} />
      <span className="contexto-sep" aria-hidden="true" />
      {botaoDaTabela({
        id: "juntar",
        icone: "tabelaJuntar",
        rotulo: "Juntar células",
        nome: "Juntar células",
        dica: "Junta as células selecionadas numa só (o texto delas fica junto)",
        motivo: motivoDe(estado.juntar),
        fazer: despachar(juntarCelulas),
      })}
      {botaoDaTabela({
        id: "separar",
        icone: "tabelaSeparar",
        rotulo: "Separar",
        nome: "Separar célula juntada",
        dica: "Desfaz a junção: a célula volta a ser as células de antes",
        motivo: motivoDe(estado.separar),
        fazer: despachar(separarCelula),
      })}
      <span className="contexto-sep" aria-hidden="true" />
      {botaoDaTabela({ id: "esq", icone: "alinharEsquerda", nome: "Alinhar à esquerda", dica: "Alinha o texto das células selecionadas à esquerda", ligado: estado.alinhamento === "à esquerda", fazer: alinhar("à esquerda") })}
      {botaoDaTabela({ id: "cen", icone: "alinharCentro", nome: "Centralizar", dica: "Centraliza o texto das células selecionadas", ligado: estado.alinhamento === "centralizado", fazer: alinhar("centralizado") })}
      {botaoDaTabela({ id: "dir", icone: "alinharDireita", nome: "Alinhar à direita", dica: "Alinha o texto das células selecionadas à direita", ligado: estado.alinhamento === "à direita", fazer: alinhar("à direita") })}
      {botaoDaTabela({
        id: "modelo",
        icone: "alinharEsquerda",
        rotulo: "Do modelo",
        nome: "Alinhamento do modelo",
        dica: "Tira o alinhamento escolhido: as células voltam a seguir o modelo. O alinhamento só aparece na Prévia e no PDF.",
        ligado: estado.alinhamento === null,
        fazer: alinhar(null),
      })}
      <span className="contexto-sep" aria-hidden="true" />
      {botaoDaTabela({
        id: "fio",
        icone: "fioEmbaixo",
        rotulo: "Fio embaixo",
        nome: "Fio embaixo",
        dica: "Liga ou desliga um fio (uma linha) embaixo da linha selecionada",
        ligado: estado.fio,
        fazer: despachar(ligarFio),
      })}
      <label className="marcar-simples" title="A primeira linha vira o cabeçalho da tabela (os nomes das colunas).">
        <input type="checkbox" checked={estado.cabecalho} onChange={() => comando((c) => c.toggleHeaderRow())()} />
        Primeira linha é o cabeçalho
      </label>
      {fonteDaObra}
      {fontePropria}
      {duasColunas}
      <span style={{ flex: 1 }} />
      {quadro ? botao("Apagar quadro", "Apaga o quadro inteiro, com o título e a fonte", apagar, "perigo") : botao("Apagar tabela", "Apaga a tabela inteira, com o título e a fonte", apagar, "perigo")}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Estrutura({ blocos, editor, aparencia, titulos: doTrabalho, aoEsconder }: { blocos: Bloco[]; editor: EditorTipTap | null; aparencia: AparenciaDaNorma; titulos: TitulosDoTrabalho; aoEsconder: () => void }) {
  useSyncExternalStore(doTrabalho.ouvir, () => doTrabalho.modelo);
  const titulos = estrutura(blocos);
  const formas = doTrabalho.formasDosBlocos(blocos);
  const avisos = avisosDosTitulos(titulos, formas, (t) => {
    const b = blocos[t.indice];
    return b?.tipo === "titulo" && !!doTrabalho.modelo && numeraSozinho(doTrabalho.modelo, b.nivel, b.excecoes);
  });
  const rotulo = useSyncExternalStore(
    (f) => {
      aparencia.addEventListener("mudou", f);
      return () => aparencia.removeEventListener("mudou", f);
    },
    () => aparencia.rotuloDasReferencias,
  );

  const irPara = (indice: number) => {
    if (!editor) return;
    // O bloco número "indice" do documento é o filho número "indice" do editor
    // (pela posição no texto: as marcas de página nova também são filhas no desenho).
    const doc = editor.state.doc;
    if (indice >= doc.childCount) return;
    let pos = 0;
    for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
    const dom = editor.view.nodeDOM(pos) as HTMLElement | null;
    dom?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    editor.chain().focus().setTextSelection(pos + 1).run();
  };

  return (
    <nav className="estrutura" aria-label="Estrutura do trabalho">
      <div className="estrutura-cabeca">
        <p className="rotulo-secao">Estrutura</p>
        <button type="button" className="fb" aria-label={`Esconder a estrutura (${ATALHO_DA_ESTRUTURA.texto})`} title={`Esconder a estrutura (${ATALHO_DA_ESTRUTURA.texto})`} onClick={aoEsconder}>
          <Icone nome="barraRecolher" tamanho={16} />
        </button>
      </div>
      {titulos.length === 0 ? (
        <p className="dica">
          {doTrabalho.numera(1)
            ? "Os títulos que você escrever aparecem aqui, já com o número que o modelo põe."
            : "Os títulos que você escrever aparecem aqui. Para numerar, escreva o número antes do título: 1.1 Contexto."}
        </p>
      ) : (
        titulos.map((t) => {
          const modelo = doTrabalho.modelo;
          // Os títulos de dentro de um apêndice ou anexo ficam um degrau abaixo dele, sem número.
          const recuo = 8 + (t.nivel - 1 + (t.dentroDeParte ? 1 : 0)) * 14;
          const parte = t.parte && modelo ? rotuloDaParte(modelo, t.parte.tipo, t.parte.letra, t.parte.quantas, !!t.texto) : null;
          return (
            <button key={t.indice} type="button" className="nav" style={{ paddingLeft: recuo }} onClick={() => irPara(t.indice)}>
              {t.referencias ? (
                <>
                  {rotulo}
                  <span className="dica" style={{ display: "block" }}>
                    obras citadas, na forma da norma
                  </span>
                </>
              ) : t.glossario ? (
                (modelo && textoNoModelo(modelo, "depois.glossario", "título")) || "Glossário"
              ) : t.indiceRemissivo ? (
                (modelo && textoNoModelo(modelo, "depois.indice", TITULOS_DO_INDICE[t.indiceRemissivo])) || "Índice"
              ) : t.parte ? (
                <>
                  {parte?.texto ?? (t.parte.tipo === "anexo" ? `Anexo ${t.parte.letra}` : `Apêndice ${t.parte.letra}`)}
                  {t.texto && (parte?.linhaDeBaixo ? <span style={{ display: "block" }}>{t.texto}</span> : <> {t.texto}</>)}
                </>
              ) : (
                <>
                  {formas.get(t.indice)?.numero && <span className="estrutura-numero">{formas.get(t.indice)!.numero} </span>}
                  {t.texto || <span className="dica">(título vazio)</span>}
                  {avisos.has(t.indice) && (
                    <span className="dica aviso-de-numero" style={{ display: "block" }} role="note">
                      {avisos.get(t.indice)}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })
      )}
    </nav>
  );
}

// ---------------------------------------------------------------------------

function MenuDeBlocos({ controle }: { controle: ControleDaBarra }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  if (!estado.aberta || !estado.posicao) return null;

  return (
    <div
      className="menu-blocos"
      role="listbox"
      aria-label="Escolha o tipo de bloco"
      style={{ left: estado.posicao.x, top: estado.posicao.y }}
    >
      {estado.itens.length === 0 ? (
        <p className="dica com-margem">
          Nenhum bloco com esse nome.
        </p>
      ) : (
        estado.itens.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="option"
            aria-selected={i === estado.selecionado}
            className={`opcao ${i === estado.selecionado ? "quente" : ""}`}
            onMouseDown={(ev) => {
              ev.preventDefault();
              controle.confirmar(i);
            }}
          >
            <span>{t.rotulo}</span>
            {t.atalho && <span className="opcao-atalho">{t.atalho}</span>}
          </button>
        ))
      )}
      <p className="dica rodape-menu">↑ ↓ para escolher · Enter para inserir · Esc para fechar</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// A lista do "@": as obras que combinam com o que foi digitado, embaixo do cursor.

function MenuDoArroba({ controle, previa, referenciaDaNota }: { controle: ControleDoArroba; previa?: PreviaDaCitacao; referenciaDaNota?: ReferenciasDasNotas }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  const caixa = useRef<HTMLDivElement>(null);
  useDentroDaTela(caixa, estado.aberta ? estado.posicao : null, estado);
  if (!estado.aberta || !estado.posicao) return null;
  const haObras = estado.itens.some((i) => i.tipo === "obra" || i.tipo === "identificador");

  return (
    <div ref={caixa} className="menu-arroba" role="listbox" aria-label={controle.modo === "outra-obra" ? "Acrescentar outra obra à citação" : "Citar uma obra"}>
      {!haObras && (
        <p className="dica com-margem">
          {estado.totalDeObras === 0 ? "Você ainda não cadastrou nenhuma obra." : "Nenhuma obra com esse nome. Continue escrevendo para seguir como texto."}
        </p>
      )}
      {estado.itens.map((item, i) => (
        <LinhaDoArroba
          key={chaveDoItem(item, i)}
          item={item}
          escolhido={i === estado.selecionado}
          previa={i === estado.selecionado && item.tipo === "obra" ? () => textoDaPrevia(item, estado.consulta.localizador, estado.consulta.depois, previa, estado.base, estado.soOAno) : null}
          referenciaDaNota={referenciaDaNota}
          chaveDaPrevia={item.tipo === "obra" ? JSON.stringify([item.referencia.id, estado.consulta.localizador, estado.consulta.depois, estado.base, estado.soOAno]) : ""}
          aoEscolher={() => controle.confirmar(i)}
        />
      ))}
      <Teclas
        className="rodape-menu"
        dicas={
          controle.modo === "outra-obra"
            ? [["↑ ↓", "escolher"], ["Enter", "acrescentar"], ["Esc", "fechar"]]
            : estado.soOAno
              ? [["↑ ↓", "escolher"], ["Enter", "inserir só o ano"], ["Esc", "fechar"]]
              : [["↑ ↓", "escolher"], ["Enter", "inserir"], ["Shift+Enter", nomeCompletoDigitado(estado) ? "nome completo no texto" : "autor no texto"], ["-@", "só o ano"], ["Esc", "fechar"]]
        }
      />
    </div>
  );
}

/** A busca do "@" é o nome completo de quem escreveu a obra escolhida (5g-2): o Shift+Enter põe o nome como foi digitado. */
function nomeCompletoDigitado(estado: EstadoDoArroba): boolean {
  const item = estado.itens[estado.selecionado];
  return item?.tipo === "obra" && !!formaDoNomeDigitado(item.referencia, estado.consulta.busca);
}

const chaveDoItem = (i: ItemDoArroba, k: number) => (i.tipo === "obra" ? i.referencia.id : `${i.tipo}-${k}`);

/** O endereço sem o "https://", cortado para caber na linha da lista. */
const enderecoCurto = (e: string) => {
  const limpo = e.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  return limpo.length > 48 ? `${limpo.slice(0, 47)}…` : limpo;
};

const rotuloDoIdentificador = (i: Extract<ItemDoArroba, { tipo: "identificador" }>) => {
  if (i.existente) {
    const r = resumoDaReferencia(i.existente);
    return `Citar ${r.autores} (${r.ano}), já no trabalho`;
  }
  return i.colado.tipo === "doi" ? `Cadastrar e citar o DOI ${i.colado.doi}` : i.colado.tipo === "isbn" ? `Cadastrar e citar o ISBN ${i.colado.isbn}` : `Cadastrar e citar a página ${enderecoCurto(i.colado.endereco)}`;
};

function textoDaPrevia(
  item: Extract<ItemDoArroba, { tipo: "obra" }>,
  localizador: Parameters<typeof citacaoRapida>[1],
  depois: string | undefined,
  previa?: PreviaDaCitacao,
  base?: Citacao | null,
  soOAno = false,
): ReturnType<PreviaDaCitacao> {
  // No ";": como a citação fica com a obra acrescentada.
  if (base) {
    const nova = acrescentarObra(base, item.referencia.id, localizador, depois);
    return nova.ok ? (previa?.(nova.citacao) ?? null) : null;
  }
  return previa?.(citacaoRapida(item.referencia.id, localizador, soOAno, soOAno ? "só o ano" : undefined, depois)) ?? null;
}

function LinhaDoArroba({
  item,
  escolhido,
  previa: calcularPrevia,
  chaveDaPrevia,
  referenciaDaNota,
  aoEscolher,
}: {
  item: ItemDoArroba;
  escolhido: boolean;
  /** Como a citação ficaria (só na obra escolhida); num estilo importado, chega do worker. */
  previa: (() => ReturnType<PreviaDaCitacao>) | null;
  chaveDaPrevia: string;
  referenciaDaNota?: ReferenciasDasNotas;
  aoEscolher: () => void;
}) {
  const previa = usePrevia(() => (calcularPrevia ? calcularPrevia() : null), `${calcularPrevia ? "sim" : "não"}${chaveDaPrevia}`);
  if (item.tipo === "restantes") {
    return <p className="dica linha-restantes">e mais {item.quantas}: continue digitando para achar a obra</p>;
  }
  const classe = `opcao ${escolhido ? "quente" : ""}`;
  const mouse = (ev: React.MouseEvent) => {
    ev.preventDefault();
    aoEscolher();
  };
  if (item.tipo === "obra") {
    const r = item.resumo;
    return (
      <button type="button" role="option" aria-selected={escolhido} className={`${classe} opcao-obra`} onMouseDown={mouse}>
        <span className="obra-autores">
          {r.autores} <span className="obra-ano">({r.ano})</span>
        </span>
        <span className="obra-titulo">{r.titulo}</span>
        {previa && (
          <span className="obra-previa">
            <PedacosDaCitacao pedacos={chamadaComANota(previa, referenciaDaNota)} />
          </span>
        )}
      </button>
    );
  }
  if (item.tipo === "identificador") {
    return (
      <button type="button" role="option" aria-selected={escolhido} className={`${classe} opcao-fixa opcao-identificador`} onMouseDown={mouse}>
        {rotuloDoIdentificador(item)}
      </button>
    );
  }
  return (
    <button type="button" role="option" aria-selected={escolhido} className={`${classe} opcao-fixa`} onMouseDown={mouse}>
      {item.tipo === "janela" ? "Mais opções…" : "Cadastrar uma obra…"}
    </button>
  );
}

// ---------------------------------------------------------------------------
// A lista da referência cruzada: as figuras e tabelas do texto, embaixo do cursor.

function MenuDaReferenciaCruzada({ controle }: { controle: ControleDaReferenciaCruzada }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  const caixa = useRef<HTMLDivElement>(null);
  useDentroDaTela(caixa, estado.aberta ? estado.posicao : null, estado);
  if (!estado.aberta || !estado.posicao) return null;
  return (
    <div ref={caixa} className="menu-arroba menu-referencia" role="listbox" aria-label="Escolher a figura ou a tabela da referência">
      {estado.semAlvos && (
        <p className="dica com-margem">
          O texto ainda não tem figuras nem tabelas. Insira uma para poder apontar para ela.
        </p>
      )}
      {estado.itens.map((item, i) => (
        <LinhaDaReferencia key={item.tipo === "alvo" ? `${item.alvo.pos}` : "apagar"} item={item} escolhido={i === estado.selecionado} aoEscolher={() => controle.confirmar(i)} />
      ))}
      <p className="dica rodape-menu">
        {estado.modo === "trocar" ? "↑ ↓ escolher · Enter trocar · Esc fechar" : `↑ ↓ escolher · Enter inserir · Esc fechar (ou digite ${SINAL_DA_REFERENCIA} no texto)`}
      </p>
    </div>
  );
}

function LinhaDaReferencia({ item, escolhido, aoEscolher }: { item: ItemDaReferencia; escolhido: boolean; aoEscolher: () => void }) {
  const mouse = (ev: React.MouseEvent) => {
    ev.preventDefault();
    aoEscolher();
  };
  if (item.tipo === "apagar") {
    return (
      <button type="button" role="option" aria-selected={escolhido} className={`opcao opcao-fixa ${escolhido ? "quente" : ""}`} onMouseDown={mouse}>
        Apagar a referência
      </button>
    );
  }
  return (
    <button type="button" role="option" aria-selected={escolhido} className={`opcao opcao-referencia ${escolhido ? "quente" : ""}`} onMouseDown={mouse}>
      <span className="referencia-icone" aria-hidden="true">
        <Icone nome={item.alvo.tipo === "tabela" ? "tabela" : "figura"} tamanho={16} />
      </span>
      <span className="referencia-texto">
        <span className="referencia-numero">{item.alvo.texto}</span>
        <span className="referencia-titulo">{item.alvo.titulo || "(sem título ainda)"}</span>
      </span>
      {item.atual && <span className="dica referencia-atual">atual</span>}
    </button>
  );
}

/** O aviso embaixo de "(Silva, 2019)" escrito à mão: Tab (ou o clique) vira citação. */
function AvisoDeCitacao({ controle }: { controle: ControleDoReconhecimento }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  const caixa = useRef<HTMLDivElement>(null);
  useDentroDaTela(caixa, estado.visivel ? estado.posicao : null, estado);
  if (!estado.visivel || !estado.posicao || !estado.trecho) return null;
  const t = estado.trecho;
  return (
    <div ref={caixa} className="aviso-citacao">
      <button
        type="button"
        className="btn"
        onMouseDown={(ev) => {
          ev.preventDefault();
          controle.aoTransformar?.(t);
        }}
      >
        <kbd>Tab</kbd> transformar em citação
      </button>
      <span className="dica">Esc deixa como texto</span>
    </div>
  );
}

/** Põe a janelinha embaixo do cursor, ou em cima se embaixo não couber, sem sair da tela. Mede depois de desenhada. */
function useDentroDaTela(caixa: React.RefObject<HTMLDivElement | null>, posicao: Posicao | null, dependencia: unknown) {
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el || !posicao) return;
    const r = el.getBoundingClientRect();
    const { x, y } = ondeFica(posicao, r.width, r.height, window.innerWidth, window.innerHeight, topoLivre());
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }, [caixa, posicao, dependencia]);
}

/**
 * As palavras do trecho selecionado (17c), ou null sem seleção. A citação conta pelo texto que mostra na norma; a nota
 * de rodapé e os outros nós sem texto, não.
 */
export function palavrasDaSelecao(estado: EditorState, citacoes: CitacoesNoTexto): number | null {
  const { from, to, empty } = estado.selection;
  if (empty) return null;
  const texto = estado.doc.textBetween(from, to, " ", (no) => {
    if (no.type.name !== NO_DA_CITACAO) return "";
    const m = citacoes.textoDe(no);
    return m ? textoDaCitacao(m) : "";
  });
  return contarTexto(texto).palavras || null;
}
