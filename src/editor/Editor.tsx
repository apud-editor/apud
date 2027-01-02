import { createPortal } from "react-dom";
import { type PreviaDaCitacao } from "./previa-da-citacao";
import { idiomaDoTexto, seguirIdiomaDoTexto } from "./idioma-do-texto";
import { useListaLigadaAoCampo } from "./lista-ligada-ao-campo";
import { Tecla, Teclas } from "../pecas/Teclas";
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { impressaoSoDeFrente, numeracaoPorCapitulo, perfilDeCitacoes, textoEmDuasColunas } from "../modelos/ponte";
import BarraDaPaginaEmBranco from "./BarraDaPaginaEmBranco";
import { EditorContent, useEditor, type Editor as EditorTipTap } from "@tiptap/react";
import { opcoesDoCursor } from "./opcoes-do-bloco";
import { blocosDoEditor, editorDosBlocos, NO_DA_CITACAO, NO_DA_FORMULA, NO_DA_LISTA_DE_REFERENCIAS, NO_DA_NOTA, NO_DA_PAGINA_EM_BRANCO, NO_DA_PARTE, NO_DA_REFERENCIA_CRUZADA, NO_DO_CODIGO, NO_DO_GLOSSARIO, NO_DO_INDICE } from "../documento/tiptap";
import type { Node as NoDoPM } from "@tiptap/pm/model";
import { textoDaMontada } from "../telas/contagem-na-tela";
import { inserirEpigrafe } from "./epigrafe";
import { NodeSelection, type EditorState } from "@tiptap/pm/state";
import { MAXIMO_DE_PARTES, novoIdDeReferencia, type Bloco, type Citacao, type Imagem, type NotaDeRodape, type Referencia, type Remissiva } from "../documento/modelo";
import { trazerParaOTrabalho } from "../biblioteca/biblioteca";
import { ligarOAvisoDoTipo } from "./aviso-do-tipo";
import { centralizarOCursor, deslizarOCursor, ligarOFoco, topoDoCursorNaTela } from "./modo-foco";
import { AparenciaDaNorma, ControleDaBarra, extensoesDoApud, inserirQuebra } from "./extensoes";
import { CitacoesNoTexto, ControleDaJanela } from "./citacoes";
import { posicoesDasListasQueFaltam } from "./listas-que-faltam";
import { avisar } from "../pecas/Aviso";
import BarraDeFerramentas from "../telas/moldura/BarraDeFerramentas";
import type { AlcanceDaTela } from "./menu-do-campo";
import { mudarTodos } from "../modelos/excecoes";
import { LUGAR_DAS_LISTAS } from "../modelos/elementos";
import Estrutura from "../telas/moldura/Estrutura";
import { AntesDeMudar } from "../tema/AntesDeMudar";
import { GavetaDaMoldura } from "../telas/moldura/GavetaDaMoldura";
import { LARGURA_DA_COLUNA, LARGURA_DA_ESTRUTURA, lugarDoTexto, tiraAEstrutura, type Direita, type VistaDaPrevia } from "../telas/moldura/lugar-do-texto";
import { useLarguraDaJanela } from "../telas/moldura/useLarguraDaJanela";
import { ColunasQueAndam, useColunasQueAndam } from "../telas/moldura/useColunasQueAndam";
import { useTextoNoLugar } from "../telas/moldura/useTextoNoLugar";
import { useGestosDoZoom } from "../telas/moldura/useGestosDoZoom";
import { ligarOTecladoDaMoldura } from "../telas/moldura/teclado";
import { ControleDaObraNoBloco, ControleDaReferenciaNaLista, ListasNoTexto } from "./listas-no-texto";
import JanelinhaDaObraNoBloco from "./JanelinhaDaObraNoBloco";
import { BlocosDaObra } from "../telas/ReferenciaDaObraNoTexto";
import { ancoraNoTexto, posicaoDoRetangulo } from "./seguir";
import { Botao } from "../pecas/Botao";
import JanelinhaDaReferenciaNaLista from "./JanelinhaDaReferencia";
import { ListasDosBlocos } from "../telas/ListaDeReferenciasNoTexto";
import { citacoesDeObraApagada, escreverArroba, inserirCitacao, lugarDaPrevia, trocarCitacao, type OndeEntraACitacao } from "./citar";
import { citacaoRapida } from "../citacoes/rapida";
import { acrescentarObra } from "../citacoes/leve";
import JanelaDeCitacao from "./JanelaDeCitacao";
import JanelinhaDaCitacao from "./JanelinhaDaCitacao";
import { descartarRascunhoDe, guardarRascunho, trazerParaAVista, type EditorDoRascunho } from "./rascunho-da-janelinha";
import { ListaDoArroba } from "./ListaDoArroba";
import { ondeEscreverNoTrabalhoNovo } from "./onde-escrever";
import JanelinhaDaObraNova from "./JanelinhaDaObraNova";
import { ControleDaEdicaoDaCitacao } from "./edicao-da-citacao";
import { ControleDaMarcaDoIndice } from "./edicao-do-termo";
import { useEdicaoDoModelo } from "./edicao-do-modelo";
import JanelinhaDoTermo from "./JanelinhaDoTermo";
import BarraDaIlustracao, { type LugarDaImagem } from "./BarraDaIlustracao";
import { acrescentarImagens, imagensQueCabem, trocarImagemDaParte } from "./partes-da-figura";
import BarraDoIndice from "./BarraDoIndice";
import JanelaDasRemissivas from "./JanelaDasRemissivas";
import { marcarTermo, termosDoTexto, tirarTermo, trechoDoTermo } from "./termo-do-indice";
import { ehAtalhoDaNota, ehAtalhoDaTabela, ehAtalhoDoIdioma, ehAtalhoDoTermo, passoDoAchado } from "../telas/atalhos";
import { useMarcaDoIdioma } from "./MarcaDoIdioma";
import JanelaDaNota, { type CampoDaNota } from "./JanelaDaNota";
import { AvisoDoColarNoCampo } from "./CampoDeParagrafos";
import JanelaDoCronograma from "./JanelaDoCronograma";
import { ControleDaNota, inserirNota, notaNaTransacao, trocarNota } from "./notas";
import { ELEMENTO_DA_NOTA } from "../modelos/excecoes";
import { lerFiguraDoArquivo } from "./figura-em-pdf";
import { usePerguntaDaPagina } from "./pergunta-da-pagina";
import { ImagensNoEditor, ImagemRecusada, TIPOS_DA_FIGURA } from "./imagens";
import JanelaDaPaginaDoPdf from "./JanelaDaPaginaDoPdf";
import { inserirCronograma, ilustracaoComOId, inserirFigura, inserirFigurasNoPonto, inserirQuadro, inserirTabela, mudarIlustracao } from "./ilustracoes";
import { seguirOBloco, seguirOTrecho } from "./lugar-que-segue";
import type { ControlesDosNos } from "./nos";
import { marcarAsLargas } from "./equacoes-largas";
import type { ComandosDoEditor, ObrasDoColar, PedidoDeInsercao } from "./comandos";
import { trocarObrasNoTexto } from "./trocar-obras-no-texto";
import { Localizar, buscaDaSelecao, type ModoDoLocalizar } from "./TelaDoLocalizar";
import { ehAtalhoDaEstrutura } from "./estrutura-recolhida";
import { alternarEstrutura, alternarVerElementos, definirEstruturaTirada, definirGavetaDaEsquerda, fecharEstruturaPorCima, sairDoModoFoco, useExibicao } from "../telas/exibicao";
import { contarTexto } from "../documento/contagem";
import { formulaComoPalavra } from "../equacoes/texto";
import { abrirACitacao, acabouDeMudar, ControleDaCitacaoAberta } from "./citacao-aberta";
import { comoEntraria, obraNoCursor, usarOTrecho } from "./usar-trecho";
import { inserirPeca } from "./peca-no-texto";
import { manterOTituloAVista, porOCursorAVista, voltarAoTexto } from "./voltar-ao-texto";
import { OndeOTrechoCai, type ControleDoTraco } from "./OndeOTrechoCai";
import { rotuloDaPagina } from "../citacoes/motor";
import { LeitorDeCitacoes } from "../modelos/citacoes";
import { citacaoDoCadastro, ControleDoArroba, itensDaOutraObra, tirarOColado, trechoDoColado, type CadastroNaGaveta, type PedidoDeCadastro, type PedidoDeColar } from "./arroba";
import JanelinhaDoColado, { type CadastroPeloArroba } from "../telas/JanelinhaDoColado";
import { JanelaDoQueNaoVeio } from "../telas/ConferenciaDoTexto";
import { botaoDoColar, fraseDoColar } from "../trazer/texto/conferencia";
import type { SugestaoDaConferencia } from "../trazer/texto/reconhecer";
import { aplicarNoColado, colarPeloMenu, lerAreaDeTransferencia, type ColagemComSugestoes } from "./colar";
import type { ObraDaBiblioteca } from "../biblioteca/biblioteca";
import type { Conferencia } from "../trazer/texto/tradutor";
import type { NomeDeIcone } from "../pecas/funcoes";
import { referenciaDoNo } from "./alvos-no-editor";
import { EquacaoNumaLinha, TextoComFormulas } from "./DesenhoDaFormula";
import { useAvisoDasFormulas } from "./aviso-das-formulas";
import { formulaDoNo } from "./equacoes-no-texto";
import { porEquacao } from "./por-equacao";
import { abrirReferenciaNoCursor, alvoComIdentificador, ControleDaReferenciaCruzada, grupoDoAlvo, SINAL_DA_REFERENCIA, type AlvoDaReferencia, type AlvosDeFora, type ItemDaReferencia } from "./referencia-cruzada";
import { ReferenciasCruzadasNoTexto } from "./partes";
import { inserirParteDoTrabalho } from "./partes-na-tela";
import { algoritmoDoCursor, inserirAlgoritmo, linhaDepoisDoAlgoritmo } from "./algoritmo-no-texto";
import { blocoDeCodigoNovo, codigoDoCursor, inicioDoPrograma, inserirCodigo, linhaDepoisDoCodigo, programaDe } from "./codigo-no-texto";
import { foraDoNome, porEnunciado } from "./enunciado";
import MenuDoEnunciado from "./MenuDoEnunciado";
import { ALTURA_DA_LISTA_DE_INSERIR, especieDaOpcao, ITENS_DE_INSERIR, cabeMaisUmaLista, itensDoMenuDeInserir, jaExistem, poeEnunciado } from "./lista-de-inserir";
import { contarAsPaginas } from "./folha-deitada";
import { deitarOuPorEmPe } from "./pagina-deitada";
import { larguraDoTextoDeitado, larguraDoTextoNaPagina } from "../forma/tabelas";
import type { PecaDaAbertura, PedidoDaAbertura } from "../telas/pecas-da-abertura";
import { Menu, type ItemDoMenu } from "../pecas/Menu";
import { naLinha, noPonto } from "../pecas/posicao";
import type { Ancora } from "../pecas/useFlutuar";
import { blocoAtual, type TipoDeBloco } from "./blocos";
import { ondeFica, type Posicao } from "./posicao";
import { topoLivre } from "./seguir";
import { ControleDoReconhecimento, transformarEmCitacao } from "./reconhecer";
import { TitulosDoTrabalho, tirarNumerosEscritos } from "./titulos";
import { osTitulosJunto, tituloDoComecoNoEditor } from "./titulo-do-comeco";
import { aplicandoConfiguracao, andarNaJanela, desfazer, desfazerOPasso, despacharComoPasso, ligarAConfiguracao, mudarConfiguracao, oTopoEPassoDoApud, refazer } from "./historico-unico";
import { destacar } from "./destaque";
import { tirarExcecaoNoTexto } from "./voltar-ao-modelo-no-texto";
import { AjustesDoBloco, ControleDosAjustes, type MudarTodos } from "./Ajustes";
import { margemDeBaixo, margemPorCausaDoAviso, quantoRolarPorCausaDoAviso } from "./longe-do-aviso";
import { ouvirOLugarDoAviso } from "../pecas/Aviso";
import { aoMudarDeTamanho } from "../pecas/zoom";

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
  aoMudarSelecao?: (palavras: PalavrasEscolhidas | null) => void;
  /** Coluna estreita de ícones, à direita de tudo (Prévia e Referências). */
  colunaDeIcones?: React.ReactNode;
  /** O que está aberto à direita (R6a): a Prévia (560 px) ou uma coluna (Referências, Opções do bloco: 400 px, 340 px na
   *  janela estreita). Com isto, o texto desliza e ajusta a largura; sem isto, nada abre à direita. */
  direita?: Direita;
  /** A Prévia está ampliada (R6e): ela cresce por cima do texto, que não se mexe. */
  previaAmpliada?: boolean;
  /** Abaixo de 1200 px, com a Prévia aberta no lugar do texto (R8d): o que a área mostra, o texto ou a Prévia. */
  vistaDaPrevia?: VistaDaPrevia;
  /** O Localizar abriu (R6e): a Prévia por cima do texto sai da frente dele. */
  aoLocalizar?: () => void;
  /** Um painel ao lado do texto (como a prévia do PDF). Pode ser uma função, para o painel que precisa do editor (as opções do bloco). */
  lateral?: React.ReactNode | ((editor: EditorTipTap | null) => React.ReactNode);
  /** A janelinha do ⚙ pede o painel completo ("Mais opções…"), no modo que estava aberto. */
  aoAbrirPainel?: (modo: "todos" | "este") => void;
  /** Depois de um colar com o que não veio (R6a): o que abre a janela do que não veio (null quando não há). A tela põe
   *  "Ver o que não veio do colar…" no menu Editar, porque o aviso some em 8 s. */
  aoMudarOColado?: (abrir: (() => void) | null) => void;
  /** O que vem acima do texto, dentro da folha (a Abertura, em blocos). */
  antes?: React.ReactNode;
  /** O que depende da norma do trabalho (o título da lista de referências). */
  aparencia?: AparenciaDaNorma;
  /** O modelo e o tipo do trabalho, para os títulos automáticos (número em cinza e página nova). */
  titulos?: TitulosDoTrabalho;
  /** "Todos os iguais" da janelinha do ⚙: muda o elemento inteiro nas escolhas do trabalho (quem guarda as escolhas é a tela do trabalho). */
  aoMudarTodos?: MudarTodos;
  /** O menu do tamanho, da entrelinha e do alinhamento da barra (R6k-4): o que ele lê e como grava. */
  alcanceDoMenu?: AlcanceDaTela;
  /** Quem sabe escrever as citações na norma (o texto mostrado em cada citação e os avisos do texto). */
  citacoes?: CitacoesNoTexto;
  /** As referências montadas dentro do bloco "Lista de referências" (5d-2). Sem isto, o bloco mostra só o aviso. */
  listas?: ListasNoTexto;
  /** As referências do trabalho, para a janela da citação. Sem isto, não há "@" nem "Citar @". */
  lerReferencias?: () => Referencia[];
  /** As obras da biblioteca da pessoa, para as citações escritas à mão num trecho colado (16f-2) e para a lista do "@" (R6i). */
  lerBiblioteca?: () => readonly ObraDaBiblioteca[];
  /** Os trechos anotados de uma obra, para a lista do "@" (R15d). */
  lerTrechos?: ControleDoArroba["lerTrechos"];
  /** O ano com a letra das obras que a têm ("2025a"), para a lista do "@" distinguir obras do mesmo autor (R6i, M-21). */
  lerAnosComLetra?: () => Record<string, string>;
  /** O nome da norma do trabalho ("ABNT"), para "Na norma · ABNT" no pé da lista do "@" (R6i). */
  nomeDaNorma?: string;
  /** As obras da biblioteca que as citações confirmadas no colar usam entram no trabalho (16f-2). */
  aoTrazerObras?: (obras: Referencia[]) => void;
  /**
   * As obras que a citação colada de outro trabalho leva entram neste (R6j, M-17). Devolve os códigos que mudaram e,
   * se alguma obra entrou, o aviso e como desfazer (tirar as obras; o editor desfaz o colar).
   */
  aoColarObras?: (obras: Referencia[]) => ObrasDoColar;
  /** Como uma citação ficaria na norma, para a janela. */
  previaDaCitacao?: PreviaDaCitacao;
  /** A citação vai em nota (sistema de notas ou estilo de notas): a janela mostra passim, Cf. e et seq. (14e). */
  citacaoEmNotas?: boolean;
  /** A janela da citação pede para cadastrar uma referência: abre a gaveta. O "@" manda também o que fazer ao salvar (17e-B). */
  aoCadastrarReferencia?: (pedido?: CadastroNaGaveta) => void;
  /** "Editar a obra" na janelinha da citação: abre a obra no formulário da gaveta (R6i, M-25). */
  aoEditarReferencia?: (obra: Referencia) => void;
  /** As obras citadas fora da lista de referências e como mudar isso: a marca na janelinha da citação (5f-4c). */
  foraDaLista?: string[];
  aoForaDaLista?: (id: string, fora: boolean) => void;
  /** Colar um DOI ou ISBN no "@" cadastra a obra e a cita (5f-4c). Sem isto, a linha não faz nada além de abrir a janelinha de erro. */
  cadastro?: CadastroPeloArroba;
  /** As imagens do trabalho (as figuras buscam e guardam aqui). Sem isto, o editor não aceita figuras novas. */
  imagens?: ImagensNoEditor;
  /**
   * A Abertura na lista de inserir (R8c): as peças de agora (as mesmas do "+ Adicionar") e quem as põe, no lugar da norma. Sem
   * isto (o Editor de modelo), o menu Inserir e a "/" não têm o grupo "Abertura".
   */
  abertura?: { pecas: () => readonly PecaDaAbertura[]; aoEscolher: (pedido: PedidoDaAbertura) => void };
  /** Recebe o "controle remoto" do editor (desfazer, inserir...), para os menus do cabeçalho. */
  comandos?: React.MutableRefObject<ComandosDoEditor | null>;
  /**
   * O que vai na gaveta da esquerda no lugar da Estrutura (o índice do Editor de modelo, 4b-6a; R6l): a gaveta abre e fecha
   * como a Estrutura (o botão da barra, Alt+E, e sai do lado do texto quando uma coluna não deixa lugar).
   */
  esquerda?: { nome: string; desenhar: (gaveta: { aoEsconder: () => void; aoEscolher?: () => void }) => React.ReactNode };
  /** Ao abrir, o cursor vai para o começo do texto (R2d-1, M-3): quem criou ou abriu o trabalho já pode escrever, sem clique. */
  focarAoAbrir?: boolean;
  /** O trabalho acabou de ser criado (Novo trabalho ou Importar; R7u-5): o cursor vai para o primeiro parágrafo vazio do corpo do texto, ou para o começo do primeiro parágrafo de texto, e não para o título. Abrir um trabalho que já existia continua no começo. */
  criadoAgora?: boolean;
  /**
   * Um desfazer só (R6k-2): o Ctrl+Z ou o Ctrl+Y passou por uma mudança de configuração, e a tela volta à configuração
   * guardada nele (a que ela mesma deu em `comandos.mudarConfiguracao`).
   */
  aoAndarNaConfiguracao?: (estado: unknown) => void;
}

export default function Editor({
  inicial,
  aoMudar,
  lerTexto,
  aoMoverCursor,
  aoMudarSelecao,
  colunaDeIcones,
  direita,
  previaAmpliada,
  vistaDaPrevia,
  aoLocalizar,
  lateral,
  aoAbrirPainel,
  aoMudarOColado,
  antes,
  abertura: aberturaParaInserir,
  aparencia: aparenciaDada,
  titulos: titulosDados,
  aoMudarTodos,
  alcanceDoMenu,
  citacoes: citacoesDadas,
  listas: listasDadas,
  lerReferencias,
  lerBiblioteca,
  lerTrechos,
  lerAnosComLetra,
  nomeDaNorma,
  aoTrazerObras,
  aoColarObras,
  previaDaCitacao,
  citacaoEmNotas,
  aoCadastrarReferencia,
  aoEditarReferencia,
  cadastro,
  foraDaLista,
  aoForaDaLista,
  imagens: imagensDadas,
  comandos,
  esquerda,
  focarAoAbrir,
  criadoAgora,
  aoAndarNaConfiguracao,
}: Props) {
  const controle = useMemo(() => new ControleDaBarra(), []);
  const janela = useMemo(() => new ControleDaJanela(), []);
  const arroba = useMemo(() => new ControleDoArroba(), []);
  // O ";" logo depois de uma citação: acrescentar outra obra a ela (parte 3i).
  const outraObra = useMemo(() => new ControleDoArroba("outra-obra"), []);
  // A citação que acabou de entrar fica aberta, à espera da página ou de outra obra (R14g).
  const aberta = useMemo(() => new ControleDaCitacaoAberta(), []);
  // A janelinha de editar a citação, embaixo dela (parte 3i).
  const edicao = useMemo(() => new ControleDaEdicaoDaCitacao(), []);
  // No Editor de modelo, as opções do bloco ainda são a gaveta ao lado do texto (até a R6l).
  const edicaoDoModelo = useEdicaoDoModelo();
  const listaDaReferencia = useMemo(() => new ControleDaReferenciaCruzada(), []);
  // Os textos das referências cruzadas ("Tabela 2"): os mesmos no texto e na janela da nota (14c).
  const referenciasCruzadas = useMemo(() => new ReferenciasCruzadasNoTexto(), []);
  const reconhecimento = useMemo(() => new ControleDoReconhecimento(), []);
  const ajustesCtl = useMemo(() => new ControleDosAjustes(), []);
  const folha = useRef<HTMLElement>(null);
  // A Estrutura (barra da esquerda) se esconde, com o botão dela, com Alt+E ou pelo menu Exibir; a escolha fica neste
  // computador. O "Ver elementos" e o modo foco (17c) moram no mesmo lugar (telas/exibicao.ts), para o menu os alcançar.
  const { estruturaRecolhida, verElementos, modoFoco, estruturaPorCima } = useExibicao();
  // O lugar do texto (R6a): a Estrutura ao lado, por cima ou fora; a largura da coluna da direita; a coluna do texto.
  const largura = useLarguraDaJanela();
  const direitaAgora: Direita = modoFoco ? null : (direita ?? null);
  const situacao = { janela: largura, estrutura: !estruturaRecolhida && !modoFoco, direita: direitaAgora, estruturaPorCima, previaAmpliada, ...(vistaDaPrevia ? { vistaDaPrevia } : {}) };
  const lugar = lugarDoTexto(situacao);
  // A gaveta da esquerda é a Estrutura ou, no Editor de modelo, o índice das regras: cada uma guarda a sua escolha de esconder.
  const indiceNaEsquerda = !!esquerda;
  useLayoutEffect(() => {
    definirGavetaDaEsquerda(indiceNaEsquerda ? "indice" : "estrutura");
    return () => definirGavetaDaEsquerda("estrutura");
  }, [indiceNaEsquerda]);
  const estruturaTirada = tiraAEstrutura(largura, direitaAgora);
  useLayoutEffect(() => definirEstruturaTirada(estruturaTirada), [estruturaTirada]);
  useEffect(() => () => definirEstruturaTirada(false), []);
  const larguraDaDireita = useRef(LARGURA_DA_COLUNA);
  if (lugar.direita) larguraDaDireita.current = lugar.direita;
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
  // O traço de onde o trecho anotado vai cair (R15d).
  const ondeCai = useRef<ControleDoTraco>(null);
  const lerModelo = useCallback(() => titulos.modelo, [titulos]);
  // As notas que recomeçam a cada capítulo (14d-2): o contador do texto recomeça no título de nível 1, como no PDF.
  const notasPorCapitulo = useSyncExternalStore(titulos.ouvir, () => !!titulos.modelo && numeracaoPorCapitulo(titulos.modelo));
  // Quanto a folha da página deitada é mais larga que o texto em pé, no papel e nas margens do modelo (R26a).
  const proporcaoDaDeitada = useSyncExternalStore(titulos.ouvir, () => (titulos.modelo ? larguraDoTextoDeitado(titulos.modelo) / larguraDoTextoNaPagina(titulos.modelo) : 1.5));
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
  const [colar, setColar] = useState<{ pedido: PedidoDeColar; posicao: Posicao; ancora: Ancora } | null>(null);
  /** O formulário curto da "Nova obra" do "@" (R6i). */
  const [novaObra, setNovaObra] = useState<{ pedido: PedidoDeCadastro; posicao: Posicao; ancora: Ancora } | null>(null);
  const notaCtl = useMemo(() => new ControleDaNota(), []);
  /** A janela do cronograma (3n-4a): a chave da abertura de agora (ela nasce do zero a cada vez), ou null se fechada. */
  const [cronograma, setCronograma] = useState<number | null>(null);
  const cronogramas = useRef(0);
  const imagens = useMemo(() => imagensDadas ?? new ImagensNoEditor(() => [], () => {}), [imagensDadas]);
  const controlesDosNos = useMemo<ControlesDosNos>(() => ({ imagens, nota: notaCtl }), [imagens, notaCtl]);
  // O problema da imagem e do colar pelo menu: um aviso de erro no canto de baixo (R6a; M-55), que só some pelo ✕.
  const setProblemaDaImagem = (texto: string | null) => {
    if (texto) avisar({ texto, erro: true });
  };
  // O que não veio ao colar (16a): o aviso curto e, se a pessoa pedir, a lista.
  const [colado, setColado] = useState<Conferencia | null>(null);
  /** O trecho colado com sugestões (16f-2): a janela do que foi colado aplica nele as que a pessoa marcar. */
  const colagem = useRef<ColagemComSugestoes | null>(null);
  const [vendoColado, setVendoColado] = useState(false);
  /** Foto grande leva alguns segundos para ser preparada: a tela avisa. */
  // A espera da imagem: um aviso no canto de baixo, que sai quando ela fica pronta (R6a; M-55).
  const tirarAEspera = useRef<(() => void) | null>(null);
  const setPreparandoImagem = (sim: boolean) => {
    tirarAEspera.current?.();
    tirarAEspera.current = sim ? avisar({ texto: "Preparando a imagem… Fotos grandes são reduzidas ao tamanho de impressão, o que leva alguns segundos." }) : null;
  };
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
  // A lista do "@" também oferece as obras da biblioteca; escolher uma a traz para o trabalho (R6i, M-23).
  const aoTrazerObrasRef = useRef(aoTrazerObras);
  aoTrazerObrasRef.current = aoTrazerObras;
  for (const c of [arroba, outraObra]) {
    c.lerBiblioteca = lerBiblioteca ?? (() => []);
    c.lerAnosComLetra = lerAnosComLetra ?? (() => ({}));
    c.trazerDaBiblioteca =
      lerBiblioteca && aoTrazerObras
        ? (o) => {
            const { obra, nova } = trazerParaOTrabalho(o, lerReferencias?.() ?? [], (existentes) => novoIdDeReferencia(existentes));
            if (nova) aoTrazerObrasRef.current?.([obra]);
            return obra;
          }
        : null;
  }
  aberta.haOutraObra = (citacao, busca) => podeCitar && itensDaOutraObra(outraObra.lerReferencias(), citacao, busca, undefined, outraObra.trazerDaBiblioteca ? outraObra.lerBiblioteca() : []).some((i) => i.tipo === "obra");
  aberta.rotuloDaPagina = (valor) => (titulos.modelo ? rotuloDaPagina(valor, new LeitorDeCitacoes(perfilDeCitacoes(titulos.modelo))) : "");
  reconhecimento.lerReferencias = lerReferencias ?? (() => []);

  // W40: a margem da rolagem do editor (17e-C: no alto, as barras do bloco; embaixo, o aviso, quando há um sobre o texto).
  const [margemDaRolagem] = useState(() => ({ top: 56, right: 5, bottom: margemDeBaixo(0), left: 5 }));
  // R14b: o editor só rola quando o cursor passa do limiar; sem ele, a margem só valeria depois de o cursor sair da tela.
  const [limiarDaRolagem] = useState(() => ({ top: 0, right: 0, bottom: margemDeBaixo(0), left: 0 }));
  const editor = useEditor({
    extensions: extensoesDoApud(controle, undefined, aparencia, citacoes, janela, controlesDosNos, { arroba, reconhecimento, outraObra, edicao, aberta }, titulos, referenciasCruzadas, listaDaReferencia, listas),
    content: editorDosBlocos(inicial),
    editorProps: {
      attributes: () => ({ class: "texto", "aria-label": "Texto do trabalho", lang: idiomaDoTexto() }),
      // 17e-C: as barras do bloco flutuam sobre o alto da folha; o cursor que a escrita leva para lá fica abaixo delas.
      // W40: a margem de baixo muda enquanto um aviso está à mostra (useLongeDoAviso): o ProseMirror a lê a cada rolagem.
      scrollMargin: margemDaRolagem,
      scrollThreshold: limiarDaRolagem,
    },
    // O bloco do cursor é o filho do editor em que ele está (o mesmo número do bloco no texto).
    onSelectionUpdate: ({ editor }) => {
      aoMoverCursorRef.current?.(editor.state.selection.$head.index(0));
      aoMudarSelecaoRef.current?.(palavrasDaSelecao(editor.state, citacoes, referenciasCruzadas, titulos.titulo));
    },
    onUpdate: ({ editor }) => {
      aoMudarRef.current?.();
      // As citações na norma dependem do texto todo: refeitas depois de uma pausa.
      citacoes.agendar(acabouDeMudar(editor.state) ? 0 : undefined);
      // A estrutura da esquerda só é refeita depois de uma pausa, para não pesar em textos longos.
      window.clearTimeout(espera.current);
      espera.current = window.setTimeout(() => setBlocos(blocosDoEditor(editor.getJSON())), 300);
    },
  });

  // Criar ou abrir um trabalho: o botão que tinha o foco (no assistente ou no Painel) some, e o foco cairia no fundo da
  // página. O cursor vai para o começo do texto, uma vez, quando o editor fica pronto (M-3). O Apud não guarda o lugar
  // onde a pessoa parou; se guardar um dia, é aqui que ele entra no lugar do "start".
  // R20a: o lugar do cursor é dito também ao abrir (e não só quando a seleção muda): a Prévia aberta antes do primeiro clique
  // abre na folha dele, e não na capa.
  useEffect(() => {
    if (editor && !editor.isDestroyed) aoMoverCursorRef.current?.(editor.state.selection.$head.index(0));
  }, [editor]);

  const focouAoAbrir = useRef(false);
  // W40: o aviso do canto de baixo não cobre a linha do cursor. Ao aparecer sobre ela, o texto rola o que falta; enquanto
  // ele está à mostra, a escrita não desce para baixo dele (a margem de baixo da rolagem).
  useEffect(() => {
    if (!editor) return;
    return ouvirOLugarDoAviso((aviso) => {
      if (editor.isDestroyed) return;
      const view = editor.view;
      const folha = view.dom.closest<HTMLElement>(".folha");
      if (!folha) return;
      const area = folha.getBoundingClientRect();
      const texto = view.dom.getBoundingClientRect();
      margemDaRolagem.bottom = limiarDaRolagem.bottom = margemDeBaixo(margemPorCausaDoAviso(aviso, area, texto));
      if (!aviso || !view.hasFocus()) return;
      try {
        const cursor = view.coordsAtPos(view.state.selection.head);
        // A linha do cursor ocupa a largura do texto (o coordsAtPos pode vir como DOMRect, que não se copia com "...").
        const rolar = quantoRolarPorCausaDoAviso(aviso, { top: cursor.top, bottom: cursor.bottom, left: texto.left, right: texto.right }, texto);
        if (rolar > 0) folha.scrollTop += rolar;
      } catch {
        // Sem medidas (os testes): nada a rolar.
      }
    });
  }, [editor, margemDaRolagem, limiarDaRolagem]);

  useEffect(() => {
    if (!focarAoAbrir || !editor || editor.isDestroyed || focouAoAbrir.current) return;
    focouAoAbrir.current = true;
    // Um trabalho criado agora (R7u-5): o cursor vai para onde se escreve, e não para o começo do primeiro título.
    const onde = criadoAgora ? ondeEscreverNoTrabalhoNovo(editor.state.doc) : null;
    editor.commands.focus(onde ?? "start");
  }, [editor, focarAoAbrir, criadoAgora]);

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
  // Os trechos anotados da obra escolhida no "@" (R15d).
  const doModelo = titulos.modelo;
  arroba.lerTrechos = lerTrechos && editor && doModelo ? lerTrechos : null;
  arroba.entraComoLonga = (t) => !!editor && !!doModelo && !!comoEntraria(editor.state, t.texto, doModelo, !!campoDaNota.current)?.forma.longo;
  arroba.usarTrecho = (e, t, trocar) => void (doModelo && usarOTrecho(e.view, t, doModelo, { naNota: e !== editor, trocar }));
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
        setColar({ pedido, posicao: posicaoDoRetangulo(c), ancora: ancoraNoTexto(e.view, pedido.ate) });
      }
    : null;
  // "Nova obra" no "@" (R6i, M-24): o formulário curto numa janelinha, sem sair da frase. Sem o cadastro da tela (os testes), vale o
  // formulário da gaveta, como antes (17e-B). "Mais dados…" também abre a gaveta, com o que já foi escrito.
  const abrirOFormularioCompleto = (pedido: PedidoDeCadastro, extras?: { sobrenome: string; titulo: string; ano: string }) =>
    aoCadastrarReferencia?.({
      sobrenome: extras?.sobrenome ?? pedido.sobrenome,
      ...(extras?.titulo ? { titulo: extras.titulo } : {}),
      ...(extras?.ano ? { ano: extras.ano } : {}),
      aoSalvar: (obra) => {
        const a = alvo();
        if (!a) return;
        const e = a.editor;
        const trecho = trechoDoColado(e.state.doc, pedido);
        const { from, to } = e.state.selection;
        const de = trecho?.de ?? from;
        e.view.dispatch(abrirACitacao(inserirCitacao(e.state, de, trecho?.ate ?? to, citacaoDoCadastro(obra, pedido)), de));
        e.commands.focus();
        a.citacoes.agendar(0);
      },
      aoCancelar: () => voltarAoTexto(alvo()?.editor),
    });
  arroba.aoCadastrar = aoCadastrarReferencia
    ? (pedido: PedidoDeCadastro) => {
        const e = alvo()?.editor;
        if (cadastro && e) setNovaObra({ pedido, posicao: posicaoDoRetangulo(e.view.coordsAtPos(pedido.ate)), ancora: ancoraNoTexto(e.view, pedido.ate) });
        else abrirOFormularioCompleto(pedido);
      }
    : null;
  /** A citação entra no lugar do trecho "@…" (ou onde está o cursor, se o texto mudou). */
  const citarColado = (pedido: PedidoDeColar, obra: Referencia) => {
    const a = alvo();
    if (!a) return;
    const e = a.editor;
    const trecho = trechoDoColado(e.state.doc, pedido);
    const { from, to } = e.state.selection;
    const de = trecho?.de ?? from;
    e.view.dispatch(abrirACitacao(inserirCitacao(e.state, de, trecho?.ate ?? to, citacaoRapida(obra.id, undefined, pedido.autorNoTexto)), de));
    e.commands.focus();
    a.citacoes.agendar(0);
  };

  useEffect(() => {
    if (!lerTexto || !editor) return;
    lerTexto.current = () => blocosDoEditor(editor.getJSON());
    return () => {
      // O texto como ficou: se a tela quebrou, a última gravação ainda vai pedir por ele (R17a).
      const ficou = blocosDoEditor(editor.getJSON());
      lerTexto.current = () => ficou;
    };
  }, [editor, lerTexto]);

  useEffect(() => () => window.clearTimeout(espera.current), []);

  // 3n-3a: o lang do texto segue o idioma do trabalho (a revisão ortográfica do programa acompanha).
  useEffect(() => (editor ? seguirIdiomaDoTexto(editor.view.dom) : undefined), [editor]);

  // Etapa 3m-2: ao mudar o tipo do bloco, as exceções "só este" que não valem no tipo novo saem. Uma frase curta diz o que
  // saiu, com "Desfazer" ao lado (R6b: é um aviso comum, no canto, e não mais uma faixa junto do bloco). Ele sai quando a
  // pessoa volta a escrever (inclusive ao desfazer) ou em 8 s.
  useEffect(() => (editor ? ligarOAvisoDoTipo(editor) : undefined), [editor]);
  // Um desfazer só (R6k-2): o Ctrl+Z que passa por uma mudança de configuração devolve a configuração à tela.
  const aoAndarNaConfiguracaoRef = useRef(aoAndarNaConfiguracao);
  aoAndarNaConfiguracaoRef.current = aoAndarNaConfiguracao;
  useEffect(() => (editor ? ligarAConfiguracao(editor, (estado) => aoAndarNaConfiguracaoRef.current?.(estado)) : undefined), [editor]);

  useEffect(() => {
    if (editor && !editor.isDestroyed) destacar(editor.view, { verTudo: verElementos });
  }, [editor, verElementos]);
  // O modo foco no texto (R6d). Onde a linha do cursor estava na tela é lido antes de a tela mudar (o React ainda não
  // pôs o modo foco novo no DOM): ao entrar ela desliza até a altura do foco, ao sair ela fica onde estava.
  const modoFocoAntes = useRef(modoFoco);
  const topoAntesDoFoco = useRef<number | null>(null);
  if (modoFoco !== modoFocoAntes.current) topoAntesDoFoco.current = editor && !editor.isDestroyed ? topoDoCursorNaTela(editor.view) : null;
  useLayoutEffect(() => {
    if (!editor || editor.isDestroyed) return;
    ligarOFoco(editor.view, modoFoco);
    const anterior = modoFocoAntes.current;
    modoFocoAntes.current = modoFoco;
    if (modoFoco === anterior) return;
    // Entrando no modo foco, o cursor vai para o texto: o que tinha o foco (a gaveta, a Estrutura) acabou de sumir.
    if (modoFoco && !folha.current?.contains(document.activeElement)) editor.commands.focus();
    return deslizarOCursor(editor.view, modoFoco, topoAntesDoFoco.current);
  }, [editor, modoFoco]);
  // Com a janela mudando de tamanho, a linha do cursor continua na altura do foco.
  useEffect(() => {
    if (!modoFoco || !editor) return;
    const aoMudar = () => {
      if (!editor.isDestroyed) centralizarOCursor(editor.view, false);
    };
    window.addEventListener("resize", aoMudar);
    return () => window.removeEventListener("resize", aoMudar);
  }, [editor, modoFoco]);

  // Com a numeração automática, o número escrito à mão nos títulos sai do texto:
  // ao abrir o trabalho e quando o modelo muda (aí o Ctrl+Z desfaz). A Estrutura se refaz.
  useEffect(() => {
    if (!editor) return;
    // Ao abrir, e só aí, o corte fica fora do histórico (R14a): o trabalho abre sem nada para desfazer.
    const acertar = (aoAbrir: boolean) => {
      // Numa mudança de configuração (R6k-2), o corte entra no mesmo passo do histórico (`mudarConfiguracao`, abaixo): o
      // Ctrl+Z devolve o número junto com a configuração, e desfazer não apaga o que havia para refazer.
      const tr = titulos.modelo && !aplicandoConfiguracao(editor.view) && tirarNumerosEscritos(editor.state, titulos.modelo);
      if (tr) editor.view.dispatch(aoAbrir ? tr.setMeta("addToHistory", false) : tr);
      setBlocos(blocosDoEditor(editor.getJSON()));
    };
    acertar(true);
    return titulos.ouvir(() => acertar(false));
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

  // O que não veio no colar (16a): o aviso do canto de baixo, com o botão que abre a janela (R6a; M-55). O colado fica
  // guardado para a janela, mesmo depois que o aviso some.
  useEffect(() => {
    if (!colado) return;
    return avisar({ texto: fraseDoColar(colado) ?? "", acoes: [{ rotulo: botaoDoColar(colado), aoClicar: () => setVendoColado(true) }] });
  }, [colado]);
  // O aviso some em 8 s; o menu Editar continua levando à janela enquanto o colado estiver guardado.
  const aoMudarOColadoRef = useRef(aoMudarOColado);
  aoMudarOColadoRef.current = aoMudarOColado;
  useEffect(() => {
    aoMudarOColadoRef.current?.(colado ? () => setVendoColado(true) : null);
  }, [colado]);
  // F6 de área em área e o Esc da moldura, que volta ao texto (R6a; M-39, M-70).
  const editorDoTeclado = useRef(editor);
  editorDoTeclado.current = editor;
  useEffect(
    () =>
      ligarOTecladoDaMoldura(() => {
        fecharEstruturaPorCima();
        voltarAoTexto(editorDoTeclado.current);
      }),
    [],
  );

  // O colar nos textos da Abertura (16f-2): o mesmo aviso do texto, sem sugestões.
  const avisoDoColarNoCampo = useCallback((c: Conferencia) => {
    colagem.current = null;
    setVendoColado(false);
    setColado(fraseDoColar(c) ? c : null);
  }, []);
  // O reconhecimento do colar (16f-2): as citações escritas à mão acham as obras do trabalho e as da biblioteca.
  controle.contextoDoColar = () => ({ obras: lerReferencias?.() ?? [], biblioteca: lerBiblioteca?.() ?? [] });
  // Colar levando a obra (R6j, M-17): as obras entram antes de o editor ler as citações; depois do colar, o aviso conta o
  // que entrou, com "Desfazer" (o colar sai do texto e as obras, do trabalho), enquanto o texto estiver como ficou.
  controle.levarObras = aoColarObras
    ? (obras) => {
        const r = aoColarObras(obras);
        if (r.aviso && editor) {
          const ed = editor;
          setTimeout(() => {
            if (ed.isDestroyed) return;
            const depois = ed.state.doc;
            avisar({
              texto: r.aviso!,
              acoes: [
                {
                  rotulo: "Desfazer",
                  aoClicar: () => {
                    if (ed.isDestroyed) return;
                    // Uma configuração mudada depois do colar não muda o texto, mas está no topo do histórico (R6k-2).
                    if (ed.state.doc !== depois || oTopoEPassoDoApud(ed.state)) return void avisar({ texto: "O texto mudou depois do colar. Use Ctrl+Z para desfazer." });
                    desfazer(ed.view);
                    r.desfazer?.();
                    ed.commands.focus();
                  },
                },
              ],
            });
          }, 0);
        }
        return r.trocas;
      }
    : null;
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
    voltarAoTexto(alvo()?.editor);
  };
  const estadoDaJanela = useSyncExternalStore(janela.ouvir, janela.ler);
  const estadoDaEdicao = useSyncExternalStore(edicao.ouvir, edicao.ler);
  const fecharEdicao = () => {
    edicao.fechar();
    voltarAoTexto(alvo()?.editor);
  };
  // Abrir de novo, do zero, a mesma citação (ou nota, ou termo) apaga o rascunho dela: o "Continuar" traria o de antes (R8e).
  useEffect(() => {
    if (estadoDaEdicao.aberta && !estadoDaEdicao.rascunho) descartarRascunhoDe("citacao", alvo()?.editor as EditorDoRascunho | undefined, estadoDaEdicao.pos);
    // só a cada abertura
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estadoDaEdicao.chave]);

  // Marcar um termo do índice remissivo (3n-4c-2): Alt+I ou Inserir › Marcar no índice…, a janelinha embaixo do trecho.
  const marcaDoIndice = useMemo(() => new ControleDaMarcaDoIndice(), []);
  const estadoDaMarca = useSyncExternalStore(marcaDoIndice.ouvir, marcaDoIndice.ler);
  useEffect(() => {
    if (estadoDaMarca.aberta && estadoDaMarca.rascunho === undefined && estadoDaMarca.trecho) descartarRascunhoDe("termo", alvo()?.editor as EditorDoRascunho | undefined, estadoDaMarca.trecho.from);
    // só a cada abertura
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estadoDaMarca.chave]);
  const marcarNoIndice = () => {
    const a = alvo();
    if (!a) return;
    const r = trechoDoTermo(a.editor.state);
    if (!r.ok) {
      // Por que o trecho não pode ser marcado: o aviso do canto de baixo (R6a; M-55).
      avisar({ texto: r.motivo });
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
  // Alt+N (a nota de rodapé) e Alt+T (a tabela), R8c: o mesmo que o menu Inserir, só com o cursor no texto do trabalho.
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      const pedido = ehAtalhoDaNota(ev) ? "nota" : ehAtalhoDaTabela(ev) ? "tabela" : null;
      if (!pedido || document.querySelector('[aria-modal="true"]')) return;
      if (!editor || editor.isDestroyed || !editor.isFocused || campoDaNota.current) return;
      ev.preventDefault();
      insercaoDoEditor.current?.(pedido);
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [editor]);
  // O Localizar e substituir (R6d): Ctrl+F abre a barrinha; Ctrl+H, o cartão. `vez` sobe a cada pedido.
  const [localizando, setLocalizando] = useState<{ modo: ModoDoLocalizar; vez: number; texto: string } | null>(null);
  const abrirOLocalizar = (modo: ModoDoLocalizar) => {
    if (!editor || editor.isDestroyed) return;
    // O Localizar mora no texto: no modo foco, sai-se dele primeiro.
    if (modoFoco) sairDoModoFoco();
    aoLocalizar?.();
    setLocalizando((antes) => ({ modo, vez: (antes?.vez ?? 0) + 1, texto: antes ? "" : buscaDaSelecao(editor) }));
  };
  const abrirOLocalizarRef = useRef(abrirOLocalizar);
  abrirOLocalizarRef.current = abrirOLocalizar;
  const raizDaArea = useRef<HTMLDivElement>(null);
  const noEditorDeModelo = useRef(false);
  noEditorDeModelo.current = !!edicaoDoModelo;
  /** Enquanto o Localizar está aberto: vai para a próxima palavra achada (1) ou para a anterior (-1). */
  const andarNoLocalizar = useRef<((passo: 1 | -1) => void) | null>(null);
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      const passo = passoDoAchado(ev);
      const comCtrl = (ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey;
      const tecla = comCtrl ? ev.key.toLowerCase() : "";
      if (passo === null && tecla !== "f" && tecla !== "h") return;
      if (document.querySelector('[aria-modal="true"]')) return;
      // Em qualquer lugar da tela do trabalho (R24: antes, no cabeçalho o Ctrl+F abria a busca do navegador). Uma janelinha que mora
      // fora da área do texto (a nota) fica com o foco; e no Editor de modelo o Ctrl+F de fora do texto é da busca das regras
      // (telas/busca-da-tela.ts), que mora no índice, à esquerda.
      const ativo = document.activeElement;
      const fora = !!ativo && ativo !== document.body && (!raizDaArea.current?.contains(ativo) || !!ativo.closest(".em-indice"));
      if (fora && noEditorDeModelo.current) return;
      ev.preventDefault();
      if (fora && ativo.closest('[role="dialog"]')) return;
      // F3 e Ctrl+G andam entre as achadas; com o Localizar fechado, eles o abrem.
      if (passo !== null && andarNoLocalizar.current) andarNoLocalizar.current(passo);
      else abrirOLocalizarRef.current(tecla === "h" ? "cartao" : "barra");
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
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
  useEffect(() => {
    if (estadoDaNota.aberta && !estadoDaNota.rascunho && estadoDaNota.modo === "editar") descartarRascunhoDe("nota", editor as EditorDoRascunho | null, estadoDaNota.de);
    // só a cada abertura
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estadoDaNota.chave]);
  // A janelinha da nota fica embaixo da marca dela, e a acompanha quando a tela rola ou o texto muda de tamanho (R20b).
  const ancoraDaNota = useRef<{ chave: number; ancora: Ancora } | null>(null);
  const ancoraDaNotaAberta = (chave: number, de: number): Ancora => {
    if (ancoraDaNota.current?.chave !== chave) ancoraDaNota.current = { chave, ancora: editor ? ancoraNoTexto(editor.view, de) : noPonto(200, 200) };
    return ancoraDaNota.current.ancora;
  };

  /** Segue o lugar das imagens enquanto a pessoa escolhe e enquanto elas ficam prontas (R17b): o texto pode andar. */
  const seguirOLugar = (onde: LugarDaImagem) => {
    if (!editor || onde.tipo === "nova") return null;
    if (onde.tipo === "ponto") {
      const lugar = seguirOTrecho(editor, onde.pos, onde.pos);
      return { ler: () => lugar.ler().de as number | null, parar: lugar.parar };
    }
    const lugar = seguirOBloco(editor, onde.pos);
    const id = editor.state.doc.nodeAt(onde.pos)?.attrs.id as string | null;
    return { ler: () => lugar.ler() ?? (onde.tipo === "parte" ? null : ilustracaoComOId(editor.state.doc, id)), parar: lugar.parar };
  };

  // O PDF de várias páginas (R27e-2): a janela pergunta qual entra, de um arquivo em um.
  const paginaDoPdf = usePerguntaDaPagina(() => setPreparandoImagem(false));
  const paginaEscolhida = (pagina: number | null) => {
    setPreparandoImagem(true);
    paginaDoPdf.responder(pagina);
  };

  /** Lê os arquivos de imagem e os põe no lugar. O que não entrou vira um aviso, e o resto entra. */
  const porImagens = async (arquivos: File[], onde: LugarDaImagem, lugar: ReturnType<typeof seguirOLugar>) => {
    if (!editor) return;
    setProblemaDaImagem(null);
    setPreparandoImagem(true);
    let problema: string | null = null;
    try {
      const lidas: Imagem[] = [];
      for (const arquivo of arquivos)
        try {
          const lida = await lerFiguraDoArquivo(arquivo, { escolherPagina: paginaDoPdf.perguntar });
          if (lida) lidas.push(lida);
        } catch (e) {
          problema ??= e instanceof ImagemRecusada ? e.message : "Não consegui colocar essa imagem. Tente outro arquivo.";
        }
      if (editor.isDestroyed || !lidas.length) return;
      const agora = lugar?.ler() ?? null;
      if (lugar && agora === null) return void (problema = "A figura não está mais no texto, e a imagem não entrou.");
      const { state } = editor;
      const ids = lidas.map((i) => i.id);
      const cabem = onde.tipo === "acrescentar" ? imagensQueCabem(state.doc.nodeAt(agora!)!) : ids.length;
      if (ids.length > cabem) problema = `Uma figura tem até ${MAXIMO_DE_PARTES} imagens. ${cabem ? `${ids.length - cabem === 1 ? "Uma ficou" : `${ids.length - cabem} ficaram`} de fora.` : "Esta já está completa."}`;
      const tr =
        onde.tipo === "nova"
          ? inserirFigura(state, ids[0])
          : onde.tipo === "ponto"
            ? inserirFigurasNoPonto(state, agora!, ids)
            : onde.tipo === "trocar"
              ? mudarIlustracao(state, agora!, { imagem: ids[0] })
              : onde.tipo === "parte"
                ? trocarImagemDaParte(state, agora!, ids[0])
                : acrescentarImagens(state, agora!, ids);
      if (!tr) return;
      lidas.slice(0, cabem).forEach((i) => imagens.adicionar(i));
      editor.view.dispatch(tr);
      if (!paginaDoPdf.haPergunta()) editor.commands.focus();
      if (onde.tipo === "nova" || onde.tipo === "ponto") void manterOTituloAVista(editor);
    } catch {
      problema ??= "Não consegui colocar essa imagem. Tente outro arquivo.";
    } finally {
      lugar?.parar();
      setPreparandoImagem(false);
      if (problema) setProblemaDaImagem(problema);
    }
  };

  /**
   * Abre o seletor de arquivo e coloca a imagem: numa figura nova, no lugar da imagem de uma figura ou de uma parte dela, ou
   * a mais numa figura (R26b), e só aí dá para escolher várias. O seletor só abre por um clique ou tecla da pessoa (regra
   * do navegador), e é o caso aqui.
   */
  const escolherImagem = (onde: LugarDaImagem = { tipo: "nova" }) => {
    if (!editor) return;
    const campo = document.createElement("input");
    campo.type = "file";
    campo.accept = TIPOS_DA_FIGURA;
    campo.multiple = onde.tipo === "acrescentar";
    const lugar = seguirOLugar(onde);
    campo.oncancel = () => lugar?.parar();
    campo.onchange = () => {
      const arquivos = Array.from(campo.files ?? []);
      if (!arquivos.length) return lugar?.parar();
      void porImagens(arquivos, onde, lugar);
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
      // As que abrem uma lista ou uma janelinha embaixo do cursor: se a pessoa rolou para longe dele, ele volta à vista antes.
      if (o === "nota" || o === "referencia" || o === "referencia-da-obra") porOCursorAVista(editor);
      if (o === "nota") notaCtl.abrirParaInserir(editor.state.selection.from, editor.state.selection.to);
      else if (o === "cronograma") setCronograma(++cronogramas.current);
      else if (o === "tabela" || o === "quadro") {
        editor.view.dispatch(o === "quadro" ? inserirQuadro(editor.state) : inserirTabela(editor.state));
        editor.commands.focus();
      } else if (o === "codigo") {
        // Um passo só do Ctrl+Z (R27d-1).
        despacharComoPasso(editor.view, inserirCodigo(editor.state, blocoDeCodigoNovo()));
        editor.commands.focus();
      } else if (o === "algoritmo") {
        despacharComoPasso(editor.view, inserirAlgoritmo(editor.state));
        editor.commands.focus();
      } else if (o === "equacao") porEquacao((campoDaNota.current?.editor ?? editor).view);
      else if (o === "referencia") abrirReferenciaNoCursor(editor.view, listaDaReferencia, titulos);
      else if (o === "referencia-da-obra") pedirReferenciaDaObra();
      else escolherImagem();
    };
    controle.aoSoltarImagens = (arquivos, em) => {
      const onde: LugarDaImagem = "figura" in em ? { tipo: "acrescentar", pos: em.figura } : { tipo: "ponto", pos: em.ponto };
      void porImagens(arquivos, onde, seguirOLugar(onde));
    };
    return () => {
      controle.aoPedir = null;
      controle.aoSoltarImagens = null;
    };
    // escolherImagem só depende do editor e das imagens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, controle, notaCtl, imagens, listaDaReferencia, titulos]);

  // A "/" oferece as peças da Abertura a quem escreve o nome delas, e as põe pela Abertura (R8c).
  useEffect(() => {
    controle.pecasDaAbertura = aberturaParaInserir ? aberturaParaInserir.pecas : null;
    controle.aoPedirAAbertura = aberturaParaInserir ? aberturaParaInserir.aoEscolher : null;
    return () => {
      controle.pecasDaAbertura = null;
      controle.aoPedirAAbertura = null;
    };
  }, [controle, aberturaParaInserir]);

  const insercaoDoEditor = useRef<((o: PedidoDeInsercao) => void) | null>(null);
  // O que a lista de inserir pede, num só lugar: o menu Inserir do cabeçalho, o "Inserir ▾" da barra e a "/" fazem o mesmo (R6b).
  useEffect(() => {
    if (!editor) return;
    /** Uma peça que o Apud monta sozinho: o cursor fica no texto de baixo, e não com ela selecionada (R27o-1, item 5). */
    const porPeca = (tipo: string, attrs?: Record<string, unknown>) => {
      editor.view.dispatch(inserirPeca(editor.state, editor.schema.nodes[tipo].create(attrs)));
      editor.commands.focus();
    };
    const inserir = (o: PedidoDeInsercao) => {
      if (editor.isDestroyed) return;
      // O que entra no texto entra onde está o cursor: se a pessoa rolou para longe, ele volta à vista. As duas que abrem
      // uma janela no meio da tela deixam a folha parada (R18a).
      if (o !== "cronograma" && o !== "citacao") porOCursorAVista(editor);
      // No nome de um enunciado cabe o que é da frase; um bloco vai para o texto dele (R27c).
      if (!DA_FRASE.has(o) && !poeEnunciado(o)) {
        const tr = foraDoNome(editor.state);
        if (tr) editor.view.dispatch(tr);
      }
      // Dentro de um programa só cabe texto (R27d-1): o que é da frase não entra, e o bloco que entraria no lugar do cursor vai para
      // uma linha nova depois dele. Os outros já entram depois do bloco do cursor.
      if (codigoDoCursor(editor.state)) {
        if (DA_FRASE.has(o) && o !== "equacao") return void avisar({ texto: SO_TEXTO_NO_CODIGO });
        const tr = NO_LUGAR_DO_CURSOR.has(o) ? linhaDepoisDoCodigo(editor.state) : null;
        if (tr) editor.view.dispatch(tr);
      }
      // Num passo de um algoritmo (R27d-2) cabe o que é da frase; o bloco que entraria no lugar do cursor vai para depois dele.
      const depoisDele = NO_LUGAR_DO_CURSOR.has(o) && algoritmoDoCursor(editor.state) ? linhaDepoisDoAlgoritmo(editor.state) : null;
      if (depoisDele) editor.view.dispatch(depoisDele);
      if (o === "quebra") inserirQuebra(editor);
      else if (o === "espaco") editor.chain().focus().inserirEspaco().run();
      else if (o === "glossario" && irAteOBloco(editor, NO_DO_GLOSSARIO)) return;
      else if (o === "apendice" || o === "anexo" || o === "glossario") {
        const tr = inserirParteDoTrabalho(editor.state, o);
        if (tr) editor.view.dispatch(tr);
        editor.commands.focus();
      } else if (o === "lista-de-referencias") {
        // Um trabalho tem uma lista só: se já existe, o menu leva até ela em vez de pôr outra. Com uma por capítulo ou por bloco, põe outra.
        if (cabeMaisUmaLista(editor.storage) || !irAteOBloco(editor, NO_DA_LISTA_DE_REFERENCIAS)) porPeca(NO_DA_LISTA_DE_REFERENCIAS);
      } else if (o === "epigrafe") inserirEpigrafe(editor.chain().focus()).run();
      else if (o === "pagina-em-branco") porPeca(NO_DA_PAGINA_EM_BRANCO);
      else if (o === "pagina-deitada") {
        // Um passo só do Ctrl+Z, separado do que se escreveu antes (R26a).
        const tr = deitarOuPorEmPe(editor.state);
        if (tr) despacharComoPasso(editor.view, tr);
        editor.commands.focus();
      } else if (poeEnunciado(o)) {
        // Um passo só do Ctrl+Z (R27c).
        const tr = porEnunciado(editor.state, { especie: especieDaOpcao(o)! });
        if (tr) despacharComoPasso(editor.view, tr);
        editor.commands.focus();
      } else if (o === "indice-remissivo") porPeca(NO_DO_INDICE, { lista: "todos", remissivas: [] });
      else if (o === "marcar-no-indice") marcarNoIndiceRef.current();
      else if (o === "marcar-idioma") marcarIdiomaRef.current();
      else if (o === "referencia") controle.aoPedir?.("referencia");
      else if (o === "referencia-da-obra") pedirReferenciaDaObra();
      else if (o === "citacao") janela.abrirParaInserir("botao", editor.state.selection.to);
      else if (o === "lista") editor.chain().focus().toggleBulletList().run();
      else if (o === "lista-em-sequencia") editor.chain().focus().toggleOrderedList().run();
      else if (o === "citacao-longa") editor.chain().focus().transformarBloco("citacao").run();
      else controle.aoPedir?.(o);
    };
    controle.aoInserir = inserir;
    insercaoDoEditor.current = inserir;
    return () => {
      controle.aoInserir = null;
      insercaoDoEditor.current = null;
    };
    // as mesmas dependências do controle remoto, abaixo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, controle, janela]);

  // O controle remoto para os menus do cabeçalho: faz o mesmo que os botões da barra.
  useEffect(() => {
    if (!comandos || !editor) return;
    comandos.current = {
      // Pelos menus e pela barra, o cursor volta ao texto; pelo Ctrl+Z de fora do texto (um botão, o ⚙), o foco fica onde está.
      desfazer: (comFoco = true) => {
        desfazer(editor.view);
        if (comFoco) editor.commands.focus();
      },
      refazer: (comFoco = true) => {
        refazer(editor.view);
        if (comFoco) editor.commands.focus();
      },
      mudarConfiguracao: (antes, fazer, geracao, junto) => (editor.isDestroyed ? (fazer(), null) : mudarConfiguracao(editor.view, antes, fazer, { ...(geracao ? { geracao } : {}), junto: osTitulosJunto(titulos, junto) })),
      desfazerOPasso: (marca) => !editor.isDestroyed && desfazerOPasso(editor.view, marca),
      andarNaJanela: (acao, desde) => !editor.isDestroyed && andarNaJanela(editor.view, acao, desde),
      colar: (soTexto) => {
        void lerAreaDeTransferencia().then((dados) => {
          if (editor.isDestroyed) return;
          if (!dados) return setProblemaDaImagem("O Windows não deixou o programa ler o que foi copiado. Use Ctrl+V (ou Ctrl+Shift+V, só o texto).");
          editor.commands.focus();
          // O mesmo que o Ctrl+V (R0d-2): se nada entrou, o aviso, e nunca um colar que não faz nada.
          const colou = colarPeloMenu(editor, dados, soTexto, { imagens: () => imagens, aoColar: () => controle.aoColar, contexto: () => controle.contextoDoColar?.() });
          if (!colou) setProblemaDaImagem("Não deu para colar pelo menu o que foi copiado. Use Ctrl+V (ou Ctrl+Shift+V, só o texto).");
        });
      },
      copiar: (recortar) => {
        if (editor.isDestroyed || editor.state.selection.empty) return;
        editor.commands.focus();
        // W38: o mesmo caminho do Ctrl+X e do Ctrl+C (o evento de copiar do editor, que leva a citação, a nota e o termo).
        let copiou = false;
        try {
          copiou = document.execCommand(recortar ? "cut" : "copy");
        } catch {
          copiou = false;
        }
        if (!copiou) setProblemaDaImagem(`O Windows não deixou o programa ${recortar ? "recortar" : "copiar"} pelo menu. Use ${recortar ? "Ctrl+X" : "Ctrl+C"}.`);
      },
      inserir: (o) => insercaoDoEditor.current?.(o),
      citarObras: (ids) => {
        const primeira = ids[0];
        if (!primeira) return;
        let citacao: Citacao = citacaoRapida(primeira);
        for (const id of ids.slice(1)) {
          const r = acrescentarObra(citacao, id);
          if (r.ok) citacao = r.citacao;
        }
        const { from, to } = editor.state.selection;
        editor.view.dispatch(inserirCitacao(editor.state, from, to, citacao));
        editor.commands.focus();
        citacoes.agendar(0);
      },
      usarTrecho: (t) => {
        const a = alvo();
        ondeCai.current?.mostrar(null);
        if (!a || editor.isDestroyed || !titulos.modelo) return false;
        const usou = usarOTrecho(a.editor.view, t, titulos.modelo, { naNota: a.editor !== editor });
        a.citacoes.agendar(0);
        return usou;
      },
      mostrarOndeCai: (texto) => ondeCai.current?.mostrar(campoDaNota.current ? null : texto),
      obraNoCursor: () => (editor.isDestroyed ? null : obraNoCursor(editor.state)),
      escrevendoNaNota: () => !!campoDaNota.current,
      jaExistem: () => jaExistem(editor.state, editor.storage),
      contarAsDeitadas: (paginas) => {
        if (!editor.isDestroyed) contarAsPaginas(editor.view, paginas);
      },
      marcarAsEquacoesLargas: (lugares) => {
        if (!editor.isDestroyed) marcarAsLargas(editor.view, lugares);
      },
      podeCitar,
      irParaBloco: (indice) => {
        const doc = editor.state.doc;
        if (indice < 0 || indice >= doc.childCount) return;
        let pos = 0;
        for (let i = 0; i < indice; i++) pos += doc.child(i).nodeSize;
        // Primeiro o cursor (o foco rola o texto só até o bloco aparecer), depois o centro da tela.
        editor.chain().focus().setTextSelection(pos + 1).run();
        (editor.view.nodeDOM(pos) as HTMLElement | null)?.scrollIntoView?.({ block: "center" });
      },
      citacoesApagadas: (existem) => citacoesDeObraApagada(editor.state.doc, existem).length,
      irParaCitacaoApagada: (existem) => {
        const primeira = citacoesDeObraApagada(editor.state.doc, existem)[0];
        if (!primeira) return;
        // O cursor logo depois da citação (ou do número da nota): a janelinha dela diz o que houve.
        editor.chain().focus().setTextSelection(primeira.pos + primeira.no.nodeSize).run();
        (editor.view.nodeDOM(primeira.pos) as HTMLElement | null)?.scrollIntoView?.({ block: "center" });
      },
      mudarTexto: (fazer) => {
        if (editor.isDestroyed) return;
        const tr = editor.state.tr;
        fazer(tr);
        despacharComoPasso(editor.view, tr);
      },
      tirarExcecao: (bloco, nota, propriedade) => tirarExcecaoNoTexto(editor, bloco, nota, propriedade),
      devolverOCursor: () => {
        if (editor.isDestroyed) return;
        // Na hora (R14a): o `commands.focus()` do Tiptap só foca no quadro seguinte, e tirava o teclado da janela que o menu abriu.
        // Sem rolar (R18a): quem fecha uma janela ou sai de um menu continua vendo o mesmo pedaço do texto.
        editor.view.focus();
      },
      trocarObras: (trocas) => {
        if (editor.isDestroyed) return;
        const tr = trocarObrasNoTexto(editor.state, trocas);
        if (tr) editor.view.dispatch(tr);
        citacoes.agendar(0);
      },
      localizar: (modo) => abrirOLocalizarRef.current(modo),
      opcoesDoCursor: () => (editor.isDestroyed ? null : opcoesDoCursor(editor)),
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
    voltarAoTexto(a.editor);
    a.citacoes.agendar(0);
  };

  // As colunas e o texto andam juntos, sem refazer a página a cada quadro (R18b).
  const colunas = useRef<HTMLDivElement>(null);
  const andar = useMemo(() => new ColunasQueAndam(() => colunas.current), []);
  const pinca = useTextoNoLugar(folha, { situacao, comZoom: !edicaoDoModelo, proporcaoDaDeitada }, editor, andar);
  useGestosDoZoom(folha, pinca, !edicaoDoModelo);
  const estruturaAberta = lugar.estrutura !== "fora";
  const porCima = lugar.estrutura === "por-cima";

  // No modo foco a coluna da direita some, mas fica montada (o que estava escrito nela não se perde, 17c).
  const conteudoDaDireita = direita ? ((typeof lateral === "function" ? lateral(editor) : lateral) ?? null) : null;
  const chaveDasColunas = [lugar.estrutura, lugar.direita, direitaAgora, lugar.colunaPorCima, modoFoco].join();
  useColunasQueAndam(colunas, andar, chaveDasColunas);

  return (
    <div className="area md-area" ref={raizDaArea}>
      <AntesDeMudar chave={chaveDasColunas} fazer={() => andar.fotografar()} />
      <BarraDeFerramentas
        editor={editor}
        janela={podeCitar ? janela : undefined}
        aoInserir={(o) => controle.aoPedir?.(o)}
        aoInserirDaLista={(o) => insercaoDoEditor.current?.(o)}
        {...(aberturaParaInserir ? { abertura: { pecas: aberturaParaInserir.pecas, aoEscolher: (p: PecaDaAbertura) => aberturaParaInserir.aoEscolher(p.pedido) } } : {})}
        titulos={titulos}
        aoMudarTodos={aoMudarTodos}
        {...(alcanceDoMenu ? { alcanceDaTela: alcanceDoMenu } : {})}
        verElementos={verElementos}
        aoAlternarVerElementos={alternarVerElementos}
        estrutura={{ aberta: estruturaAberta, aoAlternar: alternarEstrutura, ...(esquerda ? { nome: esquerda.nome } : {}) }}
        contextoNoTipo={
          // Revisão das fotos da R6c: o "Tabela ▾" (ou o "Figura ▾") no lugar do campo do tipo.
          <BarraDaIlustracao editor={editor} titulos={titulos} aoEscolherImagem={escolherImagem} emDuasColunas={emDuasColunas} parte="menu" {...(lerReferencias ? { lerReferencias, aoCitar: () => citacoes.agendar(0), ...(aoCadastrarReferencia ? { aoCadastrar: () => aoCadastrarReferencia() } : {}) } : {})} />
        }
        contexto={
          // R6c (M-14): as barras do bloco onde o cursor está moram na barra de ferramentas, no lugar dos botões de inserir.
          <>
            <BarraDaIlustracao editor={editor} titulos={titulos} aoEscolherImagem={escolherImagem} emDuasColunas={emDuasColunas} parte="barra" {...(lerReferencias ? { lerReferencias, aoCitar: () => citacoes.agendar(0), ...(aoCadastrarReferencia ? { aoCadastrar: () => aoCadastrarReferencia() } : {}) } : {})} />
            <BarraDaPaginaEmBranco editor={editor} soDeFrente={soDeFrente} />
            <BarraDoIndice editor={editor} aoAbrirRemissivas={setRemissivasDoBloco} />
          </>
        }
      />
      {colado && vendoColado && (
        <JanelaDoQueNaoVeio
          conferencia={colado}
          aoAplicar={colagem.current && editor ? (escolhidas) => aplicarSugestoesDoColado(escolhidas) : undefined}
          aoFechar={() => {
            setVendoColado(false);
            setColado(null);
            voltarAoTexto(editor);
          }}
        />
      )}
      <AvisosDoTexto titulos={titulos} citacoes={citacoes} editor={editor} />
      {/* Abaixo de 1200 px, com a Prévia aberta no lugar do texto, o alto da área é da troca "Texto | Prévia" (R8d). */}
      <div ref={colunas} className={`colunas md-colunas${edicaoDoModelo ? "" : " na-tela"}${modoFoco ? " modo-foco" : ""}`} data-troca-da-previa={lugar.previa?.noLugar ? "" : undefined}>
        <GavetaDaMoldura lado="esquerda" largura={LARGURA_DA_ESTRUTURA} porCima={porCima} rotulo={esquerda?.nome ?? "Estrutura"}>
          {estruturaAberta ? (
            esquerda ? (
              esquerda.desenhar({ aoEsconder: porCima ? fecharEstruturaPorCima : alternarEstrutura, ...(porCima ? { aoEscolher: fecharEstruturaPorCima } : {}) })
            ) : (
              <Estrutura
                blocos={blocos}
                editor={editor}
                aparencia={aparencia}
                titulos={titulos}
                aoEsconder={porCima ? fecharEstruturaPorCima : alternarEstrutura}
                {...(porCima ? { aoEscolher: fecharEstruturaPorCima } : {})}
                aoIrAoBloco={(indice) => aoMoverCursorRef.current?.(indice)}
              />
            )
          ) : null}
        </GavetaDaMoldura>
        {/* "ver-elementos" vale também para os blocos da Abertura, que ficam acima do texto. */}
        <main
          className={`folha ${verElementos ? "ver-elementos" : ""}${modoFoco ? " modo-foco" : ""}${notasPorCapitulo ? " notas-por-capitulo" : ""}`}
          ref={folha}
          // A Estrutura por cima do texto fecha quando a pessoa volta ao texto.
          onMouseDown={porCima ? fecharEstruturaPorCima : undefined}
        >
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
          {editor && <OndeOTrechoCai ref={ondeCai} editor={editor} folha={folha} modelo={lerModelo} />}
        </main>
        {localizando && editor && (
          // Um ponto sem largura entre o texto e a gaveta da direita: a barrinha se prende à borda direita do texto.
          <div className="localizar-lugar">
            <Localizar
              editor={editor}
              modo={localizando.modo}
              vez={localizando.vez}
              textoInicial={localizando.texto}
              aoPedirParaAndar={andarNoLocalizar}
              aoMudarModo={(modo) => setLocalizando((l) => (l ? { ...l, modo, vez: l.vez + 1 } : l))}
              aoFechar={() => setLocalizando(null)}
            />
          </div>
        )}
        {/* Abaixo de 988 px, a coluna da direita abre por cima do texto, como camada (R9a, W3): não ocupa lugar ao lado dele. */}
        <GavetaDaMoldura lado="direita" largura={direitaAgora === "previa" || lugar.colunaPorCima ? lugar.direita : larguraDaDireita.current} larguraDaCamada={lugar.previa?.largura ?? lugar.colunaPorCima ?? undefined} soOAlto={lugar.previa?.vista === "texto"} rotulo={direita === "previa" ? "Prévia" : "Coluna da direita"}>
          {conteudoDaDireita}
        </GavetaDaMoldura>
        {colunaDeIcones}
      </div>
      <MenuDeBlocos controle={controle} editor={editor} />
      {editor && <MenuDoEnunciado controle={controle} editor={editor} titulos={titulos} />}
      <ListaDoArroba controle={arroba} previa={previaNoLugar(editor ? () => ({ modo: "inserir", de: editor.state.selection.from, ate: editor.state.selection.from }) : null)} referenciaDaNota={listas.referenciaDaNota} nomeDaNorma={nomeDaNorma} />
      <ListaDoArroba controle={outraObra} previa={previaDaCitacao} referenciaDaNota={listas.referenciaDaNota} nomeDaNorma={nomeDaNorma} />
      <MenuDaReferenciaCruzada controle={listaDaReferencia} />
      <ListasDosBlocos listas={listas} editor={editor} controle={referenciaNaLista} tituloDasConsultadas={listas.pronta?.tituloDasConsultadas ?? "Obras consultadas"} {...(alcanceDoMenu ? { aoFazerUmaEmCadaBloco: () => fazerUmaListaEmCadaBloco(alcanceDoMenu) } : {})} />
      <BlocosDaObra listas={listas} editor={editor} controle={obraNoBloco} />
      <JanelinhaDaObraNoBloco controle={obraNoBloco} listas={listas} editor={editor} {...(lerReferencias ? { lerReferencias } : {})} aoFechar={() => voltarAoTexto(editor)} {...(aoCadastrarReferencia ? { aoCadastrar: () => aoCadastrarReferencia() } : {})} />
      <JanelinhaDaReferenciaNaLista controle={referenciaNaLista} listas={listas} editor={editor} />
      <AvisoDeCitacao controle={reconhecimento} />
      {podeCitar && <DicaDaCitacaoAberta controle={aberta} />}
      {paginaDoPdf.pedido && <JanelaDaPaginaDoPdf key={paginaDoPdf.pedido.vez} pdf={paginaDoPdf.pedido.pdf} aoEscolher={paginaEscolhida} aoFechar={() => paginaEscolhida(null)} />}
      {cronograma !== null && (
        <JanelaDoCronograma
          key={`cronograma-${cronograma}`}
          aoCancelar={() => {
            setCronograma(null);
            voltarAoTexto(editor);
          }}
          aoConfirmar={(etapas, meses, opcoes) => {
            if (editor) editor.view.dispatch(inserirCronograma(editor.state, etapas, meses, opcoes));
            setCronograma(null);
            voltarAoTexto(editor);
          }}
        />
      )}
      {estadoDaNota.aberta && (
        <JanelaDaNota
          key={`nota-${estadoDaNota.chave}`}
          estado={estadoDaNota}
          ancora={ancoraDaNotaAberta(estadoDaNota.chave, estadoDaNota.de)}
          titulos={titulos}
          aoMudarTodos={aoMudarTodos}
          citar={
            alvosDoTexto && {
              principal: () => editor?.state ?? null,
              citacoes,
              janela,
              rapido: { arroba, reconhecimento, outraObra, edicao, aberta },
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
            voltarAoTexto(editor);
          }}
          aoGuardarRascunho={(r) => {
            notaCtl.fechar();
            voltarAoTexto(editor);
            if (!editor) return;
            // "Nota não salva", com "Continuar" (R8e): a janelinha volta como estava, onde a nota estiver agora. Uma nota
            // nova não deixou número no texto: o rascunho guarda o lugar em que ela entraria.
            const { modo, de, ate } = estadoDaNota;
            guardarRascunho({
              tipo: "nota",
              editor: editor as EditorDoRascunho,
              posicoes: [de, ate],
              ainda: (doc, [p]) => modo === "inserir" || doc.nodeAt(p)?.type.name === NO_DA_NOTA,
              reabrir: ([p, q]) => {
                trazerParaAVista(editor.view, p);
                if (modo === "inserir") return notaCtl.abrirParaInserir(p, q, r);
                const no = editor.state.doc.nodeAt(p);
                if (no?.attrs.dados) notaCtl.abrirParaEditar(p, no.attrs.dados as NotaDeRodape, r);
              },
            });
          }}
          aoConfirmar={(nota, opcoes) => {
            if (!editor) return;
            const { modo, de, ate } = estadoDaNota;
            if (opcoes?.todos?.length && aoMudarTodos) {
              // Os "Iguais" da nota e o texto dela, num passo só do Ctrl+Z (R8e).
              const r = aoMudarTodos(ELEMENTO_DA_NOTA, opcoes.todos, (tr) => void notaNaTransacao(tr, modo, de, ate, nota));
              if (!r.ok) {
                avisar({ texto: r.erro, erro: true });
                return;
              }
            } else {
              const tr = modo === "editar" ? trocarNota(editor.state, de, nota) : inserirNota(editor.state, de, ate, nota);
              if (tr) editor.view.dispatch(tr);
            }
            notaCtl.fechar();
            // "Mais opções…" no trabalho abre uma janela, que pega o foco (R6k): o texto não o toma de volta.
            if (!(opcoes?.painel && aoAbrirPainel && !edicaoDoModelo)) voltarAoTexto(editor);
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
            voltarAoTexto(editor);
          }}
        />
      )}
      {podeCitar && cadastro && novaObra && (
        <JanelinhaDaObraNova
          sobrenome={novaObra.pedido.sobrenome}
          posicao={novaObra.posicao}
          noTexto={novaObra.ancora}
          existentes={(lerReferencias?.() ?? []).map((r) => r.id)}
          aoCitar={(obra) => {
            const pedido = novaObra.pedido;
            setNovaObra(null);
            const salva = cadastro.salvar(obra);
            const a = alvo();
            if (!a) return;
            const e = a.editor;
            const trecho = trechoDoColado(e.state.doc, pedido);
            const { from, to } = e.state.selection;
            const de = trecho?.de ?? from;
            e.view.dispatch(abrirACitacao(inserirCitacao(e.state, de, trecho?.ate ?? to, citacaoDoCadastro(salva, pedido)), de));
            voltarAoTexto(e);
            a.citacoes.agendar(0);
          }}
          aoMaisDados={(dados) => {
            const pedido = novaObra.pedido;
            setNovaObra(null);
            abrirOFormularioCompleto(pedido, dados);
          }}
          aoFechar={() => {
            setNovaObra(null);
            voltarAoTexto(editor);
          }}
        />
      )}
      {podeCitar && cadastro && colar && (
        <JanelinhaDoColado
          colado={colar.pedido.colado}
          cadastro={cadastro}
          posicao={colar.posicao}
          noTexto={colar.ancora}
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
            const pedido = colar.pedido;
            setColar(null);
            const e = alvo()?.editor;
            const tr = e ? tirarOColado(e.state, pedido) : null;
            if (e && tr) e.view.dispatch(tr);
            voltarAoTexto(e);
          }}
          aoDeixar={() => {
            setColar(null);
            voltarAoTexto(editor);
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
            voltarAoTexto(editor);
          }}
          aoConfirmar={(r) => {
            const no = editor.state.doc.nodeAt(remissivasDoBloco);
            if (no) editor.view.dispatch(editor.state.tr.setNodeMarkup(remissivasDoBloco, undefined, { ...no.attrs, remissivas: r }));
            setRemissivasDoBloco(null);
            voltarAoTexto(editor);
          }}
        />
      )}
      {marcaDoIdioma.janelinha}
      {estadoDaMarca.aberta && estadoDaMarca.trecho && (
        <JanelinhaDoTermo
          key={`termo-${estadoDaMarca.chave}`}
          estado={estadoDaMarca}
          {...(alvo() ? { ancora: ancoraNoTexto(alvo()!.editor.view, estadoDaMarca.trecho.from, estadoDaMarca.trecho.to) } : {})}
          aoFechar={() => {
            marcaDoIndice.fechar();
            voltarAoTexto(alvo()?.editor);
          }}
          aoGuardarRascunho={(d) => {
            const a = alvo();
            const t = estadoDaMarca.trecho;
            marcaDoIndice.fechar();
            voltarAoTexto(a?.editor);
            if (!a || !t) return;
            // "Termo não salvo", com "Continuar" (R8e): os campos voltam como estavam, no trecho de agora.
            guardarRascunho({
              tipo: "termo",
              editor: a.editor as EditorDoRascunho,
              posicoes: [t.from, t.to],
              ainda: (_doc, [de, ate]) => ate > de,
              reabrir: ([de, ate]) => {
                const v = a.editor.view;
                trazerParaAVista(v, de);
                const ini = v.coordsAtPos(de);
                const fim = v.coordsAtPos(ate);
                marcaDoIndice.abrir({ ...t, from: de, to: ate, texto: a.editor.state.doc.textBetween(de, ate) }, { x: ini.left, y: Math.max(ini.bottom, fim.bottom) + 6, acima: ini.top - 6 }, d);
              },
            });
          }}
          aoAplicar={(d) => {
            const a = alvo();
            const t = estadoDaMarca.trecho;
            const tr = a && t ? marcarTermo(a.editor.state, t, d) : null;
            if (a && tr) a.editor.view.dispatch(tr);
            marcaDoIndice.fechar();
            voltarAoTexto(a?.editor);
          }}
          aoTirar={() => {
            const a = alvo();
            const t = estadoDaMarca.trecho;
            const tr = a && t ? tirarTermo(a.editor.state, t) : null;
            if (a && tr) a.editor.view.dispatch(tr);
            marcaDoIndice.fechar();
            voltarAoTexto(a?.editor);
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
          biblioteca={lerBiblioteca?.() ?? []}
          anosComLetra={lerAnosComLetra?.() ?? {}}
          trazerDaBiblioteca={arroba.trazerDaBiblioteca ?? undefined}
          {...(aoEditarReferencia ? { aoEditarObra: aoEditarReferencia } : {})}
          aoFechar={fecharEdicao}
          rascunho={estadoDaEdicao.rascunho}
          aoGuardarRascunho={(r) => {
            const a = alvo();
            fecharEdicao();
            if (!a) return;
            // "Citação não salva", com "Continuar" (R8e): a janelinha volta como estava, onde a citação estiver agora.
            guardarRascunho({
              tipo: "citacao",
              editor: a.editor as EditorDoRascunho,
              posicoes: [estadoDaEdicao.pos],
              ainda: (doc, [p]) => doc.nodeAt(p)?.type.name === NO_DA_CITACAO,
              reabrir: ([p]) => {
                const no = a.editor.state.doc.nodeAt(p);
                if (!no?.attrs.dados) return;
                trazerParaAVista(a.editor.view, p);
                const r2 = a.editor.view.coordsAtPos(p);
                edicao.abrir(p, no.attrs.dados as Citacao, { x: r2.left, y: r2.bottom + 6, acima: r2.top - 6 }, r);
              },
            });
          }}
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
            voltarAoTexto(a.editor);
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
            voltarAoTexto(a.editor);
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

/** Avisos sobre o texto todo (falta a lista de referências, ou ela aparece mais de uma vez). Não impedem o PDF. Desde a R6a
 *  (M-55) vão para o aviso do canto de baixo, cada vez que mudam, e não empurram mais o texto. */
function AvisosDoTexto({ citacoes, editor, titulos }: { citacoes: CitacoesNoTexto; editor: EditorTipTap | null; titulos: TitulosDoTrabalho }) {
  useSyncExternalStore(citacoes.ouvir, citacoes.ler);
  const dasFormulas = useAvisoDasFormulas(citacoes);
  const mensagens = [...citacoes.avisosDoTexto.filter((a) => a.tipo !== "formula-com-erro").map((a) => a.mensagem), dasFormulas].filter(Boolean).join(" ");
  const faltam = citacoes.avisosDoTexto.some((a) => a.tipo === "capitulo-sem-lista");
  const editorAgora = useRef(editor);
  editorAgora.current = editor;
  useEffect(() => {
    if (!mensagens) return;
    // Com a lista ao fim de cada capítulo (5d-2): põe o bloco da lista no fim de cada capítulo que cita e não tem.
    const inserirAsQueFaltam = () => {
      const e = editorAgora.current;
      if (!e) return;
      const tipo = e.schema.nodes[NO_DA_LISTA_DE_REFERENCIAS];
      const tr = e.state.tr;
      for (const pos of posicoesDasListasQueFaltam(e.state.doc, titulos.titulo)) tr.insert(pos, tipo.create());
      if (!tr.docChanged) return;
      e.view.dispatch(tr);
      citacoes.agendar(0);
    };
    return avisar({ texto: mensagens, ...(faltam ? { acoes: [{ rotulo: "Inserir as listas que faltam", aoClicar: inserirAsQueFaltam }] } : {}) });
  }, [mensagens, faltam, citacoes, titulos]);
  return null;
}

// ---------------------------------------------------------------------------

export { rotuloDaTabela } from "../telas/moldura/BarraDeFerramentas";

// ---------------------------------------------------------------------------

/** O segundo bloco da lista, com uma lista só no trabalho: liga "uma em cada bloco de lista", num passo do Ctrl+Z (R27o-8). */
function fazerUmaListaEmCadaBloco(alcance: AlcanceDaTela) {
  const { base, escolhas } = alcance.ler();
  const mudadas = mudarTodos(base, escolhas, "referencias", "listas", LUGAR_DAS_LISTAS[2]);
  const r = mudadas.ok ? alcance.gravar(escolhas, mudadas.resultado) : mudadas;
  if (!r.ok) avisar({ texto: r.erro, erro: true });
}

/** Leva o cursor ao bloco que já existe e é único (a lista de referências, o glossário), no meio da tela. Devolve se ele existia. */
function irAteOBloco(editor: EditorTipTap, nome: string): boolean {
  let onde = -1;
  editor.state.doc.forEach((no, pos) => {
    if (onde < 0 && no.type.name === nome) onde = pos;
  });
  if (onde < 0) return false;
  editor.chain().focus().setNodeSelection(onde).run();
  (editor.view.nodeDOM(onde) as HTMLElement | null)?.scrollIntoView?.({ block: "center" });
  return true;
}

/** A "/": a mesma lista do menu Inserir e do "Inserir ▾" (R6b), na peça `Menu`. O texto fica com o foco; as setas e o Enter são do
 * `ControleDaBarra`, a linha da seta fica pintada e o ✓ está no tipo do bloco. */
function MenuDeBlocos({ controle, editor }: { controle: ControleDaBarra; editor: EditorTipTap | null }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  const aberta = estado.aberta && !!estado.posicao;
  const { idDaLista } = useListaLigadaAoCampo(aberta, estado.itens.length ? estado.selecionado : -1, (lista, i) => `${lista}-${estado.itens[i]?.id}`);
  const ancora = useMemo(() => (estado.posicao ? naLinha(estado.posicao) : null), [estado.posicao]);
  if (!aberta || !ancora) return null;
  const naSeta = estado.itens[estado.selecionado]?.id ?? null;
  // O ✓ fica no tipo que o bloco já tem, e a seta só pinta a linha (R14c).
  const atual = editor ? blocoAtual(editor).id : null;
  const itens = itensDaBarra(estado.itens, naSeta, atual, (t) => controle.confirmar(estado.itens.findIndex((x) => x.id === t)), editor ? jaExistem(editor.state, editor.storage) : undefined);
  return <Menu papel="lista" id={idDaLista} rotulo="Escolha o tipo de bloco" itens={itens} ancora={ancora} aoFechar={() => controle.fechar()} largura={272} alturaMaxima={ALTURA_DA_LISTA_DE_INSERIR} escolhaNoTexto />;
}

/** As linhas da "/": os tipos que só mudam o bloco (Parágrafo e os Títulos) e, em seguida, a lista de inserir, só o que a busca deixou. */
function itensDaBarra(tipos: TipoDeBloco[], naSeta: string | null, atual: string | null, aoEscolher: (id: string) => void, existentes?: ReturnType<typeof jaExistem>): ItemDoMenu[] {
  const daLista = new Set(ITENS_DE_INSERIR.map((i) => i.id));
  const pecas = tipos.flatMap((t) => (t.peca ? [t.peca] : []));
  const deEstilo = tipos.filter((t) => !daLista.has(t.id) && !t.peca);
  const saida: ItemDoMenu[] = [];
  if (deEstilo.length) {
    saida.push({ tipo: "grupo", id: "grupo-tipo", rotulo: "Tipo do bloco" });
    for (const t of deEstilo) saida.push({ tipo: "item", id: t.id, rotulo: t.rotulo, ...(t.atalho ? { atalho: t.atalho } : {}), naSeta: naSeta === t.id, ...(atual === t.id ? { marcado: true } : {}), aoEscolher: () => aoEscolher(t.id) });
  }
  saida.push(...itensDoMenuDeInserir({ somente: tipos.map((t) => t.id), naSeta, marcado: atual, existentes, aoEscolher: (i) => aoEscolher(i.id), ...(pecas.length ? { abertura: { pecas, lugar: "barra" as const, aoEscolher: (p: PecaDaAbertura) => aoEscolher(p.id) } } : {}) }));
  return saida;
}

// ---------------------------------------------------------------------------
// A lista da referência cruzada: o que o texto tem para apontar, embaixo do cursor.

/** O que entra no meio de uma frase, também no nome de um enunciado (R27c). */
const DA_FRASE: ReadonlySet<PedidoDeInsercao> = new Set<PedidoDeInsercao>(["citacao", "equacao", "nota", "referencia", "marcar-no-indice", "marcar-idioma"]);

/** Os que entram no lugar do cursor, e não depois do bloco dele. */
const NO_LUGAR_DO_CURSOR: ReadonlySet<PedidoDeInsercao> = new Set<PedidoDeInsercao>(["quebra", "espaco", "glossario", "apendice", "anexo", "lista-de-referencias", "epigrafe", "pagina-em-branco", "indice-remissivo", "lista", "lista-em-sequencia", "citacao-longa"]);
const SO_TEXTO_NO_CODIGO = "Dentro do código só cabe texto. Ctrl+Enter sai dele.";

const ICONE_DO_ALVO: Record<AlvoDaReferencia["tipo"], NomeDeIcone> = { figura: "figura", parte: "figura", tabela: "tabela", codigo: "codigo", algoritmo: "algoritmo", linha: "codigo", equacao: "equacao", enunciado: "enunciado", item: "lista-em-sequencia", titulo: "titulos", apendice: "apendice", anexo: "anexo" };

function MenuDaReferenciaCruzada({ controle }: { controle: ControleDaReferenciaCruzada }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  const aberta = estado.aberta && !!estado.posicao;
  const { idDaLista } = useListaLigadaAoCampo(aberta, estado.itens.length ? estado.selecionado : -1, (lista, i) => `${lista}-${idDaLinhaDaReferencia(estado.itens[i], i)}`);
  const ancora = useMemo(() => (estado.posicao ? naLinha(estado.posicao) : null), [estado.posicao]);
  if (!aberta || !ancora) return null;
  // As figuras e tabelas, as seções e os apêndices e anexos, cada grupo com o nome (R23), na peça `Menu` (a mesma lista do "@" e
  // da "/", R6m-1). O texto fica com o foco; as setas e o Enter são do controle, e a linha da seta fica pintada (sem ✓). As ações
  // ficam paradas no pé: num trabalho com muitas seções, elas não somem embaixo da lista. Sem nada para apontar, uma linha
  // apagada explica o que fazer.
  const itens: ItemDoMenu[] = [];
  let grupoDeCima = "";
  estado.itens.forEach((item, i) => {
    const id = idDaLinhaDaReferencia(item, i);
    const naSeta = { naSeta: i === estado.selecionado };
    if (item.tipo === "apagar") {
      itens.push({ tipo: "item", id, rotulo: "Apagar a referência", icone: "apagar", perigoso: true, noPe: true, ...naSeta, aoEscolher: () => controle.confirmar(i) });
      return;
    }
    const { alvo } = item;
    if (item.tipo === "soNumero") {
      const oQue = alvo.tipo === "apendice" || alvo.tipo === "anexo" ? "a letra" : "o número";
      itens.push({ tipo: "item", id, rotulo: item.ligar ? `Mostrar só ${oQue}` : `Mostrar “${alvo.texto}”`, icone: "referencia-cruzada", noPe: true, ...naSeta, aoEscolher: () => controle.confirmar(i) });
      return;
    }
    const grupo = grupoDoAlvo(alvo);
    // Na busca por um número, o grupo pode voltar mais abaixo: o que tem esse número vem primeiro (R27o-1).
    if (grupo !== grupoDeCima) itens.push({ tipo: "grupo", id: `grupo-${grupo}-${i}`, rotulo: grupo });
    grupoDeCima = grupo;
    itens.push({
      tipo: "item",
      id,
      ...(alvo.tipo === "titulo"
        ? { rotulo: alvo.numero ? `${alvo.numero} ${alvo.titulo}` : alvo.titulo, recuo: (alvo.nivel ?? 1) - 1 }
        : // R26b: as partes de uma figura, recuadas embaixo dela, com a letra e a legenda. As linhas de um código (R27d-1) também.
          alvo.tipo === "parte" || alvo.tipo === "linha"
          ? { rotulo: alvo.texto, ...(alvo.titulo ? { detalhe: alvo.titulo } : {}), recuo: 1 }
          : { rotulo: alvo.texto, detalhe: alvo.titulo || "(sem título ainda)" }),
      ...(alvo.formula ? { desenho: { detalhe: <EquacaoNumaLinha codigo={alvo.formula} /> } } : {}),
      ...(alvo.trechos ? { desenho: { [alvo.tipo === "titulo" ? "rotulo" : "detalhe"]: <>{alvo.tipo === "titulo" && alvo.numero ? `${alvo.numero} ` : null}<TextoComFormulas trechos={alvo.trechos} /></> } } : {}),
      icone: alvo.doAlgoritmo ? "algoritmo" : ICONE_DO_ALVO[alvo.tipo],
      ...(item.atual ? { marca: "marcado" as const, marcaDica: "É o alvo de agora" } : {}),
      ...naSeta,
      aoEscolher: () => controle.confirmar(i),
    });
  });
  if (estado.semAlvos || itens.length === 0) itens.unshift({ tipo: "item", id: "sem-alvos", rotulo: "O texto ainda não tem seções, figuras nem tabelas", detalhe: "Escreva um título ou insira uma figura para poder apontar para eles.", desativado: true, aoEscolher: () => {} });
  return (
    <Menu
      papel="lista"
      id={idDaLista}
      rotulo="Escolher o que a referência aponta"
      itens={itens}
      ancora={ancora}
      aoFechar={() => controle.fechar()}
      // 440, e não 340 (R9b, W14): a largura pedida agora vale (antes a lista crescia com o texto).
      largura={440}
      escolhaNoTexto
      // Só quem abriu pelo menu aprende o sinal; nas outras vezes o pé não existe (R11d).
      rodape={estado.peloMenu ? <Teclas dicas={[[SINAL_DA_REFERENCIA, "abre esta lista no texto"]]} /> : undefined}
    />
  );
}

/** O id que a linha tem no menu (a lista aponta para ele enquanto a linha está marcada). */
const idDaLinhaDaReferencia = (item: ItemDaReferencia | undefined, i: number): string => (item?.tipo === "alvo" ? `alvo-${item.alvo.pos}${item.alvo.linha === undefined ? "" : `-${item.alvo.linha}`}` : `${item?.tipo ?? "x"}-${i}`);

/** O aviso embaixo de "(Silva, 2019)" escrito à mão: Tab (ou o clique) vira citação. */
function AvisoDeCitacao({ controle }: { controle: ControleDoReconhecimento }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  const caixa = useRef<HTMLDivElement>(null);
  useDentroDaTela(caixa, estado.visivel ? estado.posicao : null, estado);
  if (!estado.visivel || !estado.posicao || !estado.trecho) return null;
  const t = estado.trecho;
  return (
    <div ref={caixa} className="citar-dica" role="status">
      {/* O clique não tira o foco do texto: o cursor continua onde estava. */}
      <span
        onMouseDown={(ev) => {
          ev.preventDefault();
          controle.aoTransformar?.(t);
        }}
      >
        <Botao variante="comum" altura={28} tabIndex={-1}>
          <Tecla>Tab</Tecla> transformar em citação
        </Botao>
      </span>
      <span className="citar-dica__apoio">
        <Tecla>Esc</Tecla> deixa como texto
      </span>
    </div>
  );
}

/**
 * As teclas da citação aberta (R14g), embaixo da linha em que se escreve, enquanto ela estiver aberta. "outra obra" também se
 * clica: faz o mesmo que o ";". Enquanto a lista do ";" está à mostra, ela ocupa o lugar da dica.
 */
function DicaDaCitacaoAberta({ controle }: { controle: ControleDaCitacaoAberta }) {
  const estado = useSyncExternalStore(controle.ouvir, controle.ler);
  const caixa = useRef<HTMLDivElement>(null);
  const [, medirDeNovo] = useReducer((n: number) => n + 1, 0);
  // O leitor de tela ouve uma vez por citação que se abre, com o que ela aceita naquela hora.
  const [anuncio, setAnuncio] = useState("");
  const vez = estado?.vez ?? 0;
  useEffect(() => {
    setAnuncio(estado ? `Citação aberta. ${estado.aceitaPagina ? "Vírgula e o número: página. " : ""}${estado.aceitaOutraObra ? "Ponto e vírgula: outra obra. " : ""}Espaço: termina.` : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vez]);
  const aVista = !!estado && !estado.escolhendoObra;
  useEffect(() => {
    if (!aVista) return;
    // A folha rolou ou a janela mudou de tamanho: a dica acompanha a linha.
    window.addEventListener("scroll", medirDeNovo, true);
    window.addEventListener("resize", medirDeNovo);
    const pararDeOuvir = aoMudarDeTamanho(medirDeNovo);
    return () => {
      pararDeOuvir();
      window.removeEventListener("scroll", medirDeNovo, true);
      window.removeEventListener("resize", medirDeNovo);
    };
  }, [aVista]);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el || !estado || estado.view.isDestroyed) return;
    const cursor = estado.view.coordsAtPos(estado.ate);
    const peca = estado.view.nodeDOM(estado.pos);
    const comeco = peca instanceof Element ? peca.getClientRects()[0] : undefined;
    // Embaixo do começo da citação, ou do cursor, se ela passou para outra linha.
    const x = comeco && comeco.bottom > cursor.top ? comeco.left : cursor.left;
    // A caixa da citação aberta passa um pouco da linha do cursor: a dica fica abaixo das duas.
    const base = Math.max(cursor.bottom, comeco && comeco.bottom > cursor.top ? comeco.bottom : 0);
    const r = el.getBoundingClientRect();
    const onde = ondeFica({ x, y: base + 6, acima: cursor.top - 6 }, r.width, r.height, window.innerWidth, window.innerHeight, topoLivre());
    el.style.left = `${onde.x}px`;
    el.style.top = `${onde.y}px`;
    // A linha saiu da vista: a dica não fica solta por cima da barra.
    const area = estado.view.dom.closest(".folha")?.getBoundingClientRect();
    el.style.visibility = area && (cursor.bottom < area.top || cursor.top > area.bottom) ? "hidden" : "";
  });
  // Na nota de rodapé, a dica fica por cima da janelinha dela, que mora no corpo da página.
  const naNota = !!estado?.view.dom.closest(".ap-janelinha");
  const dica = aVista && (
    <div
      ref={caixa}
      className="citar-dica citar-dica--aberta"
      data-na-nota={naNota ? "" : undefined}
      // O clique não tira o foco do texto (a citação continua aberta) nem conta como fora da janelinha da nota (que fecharia).
      onMouseDown={(ev) => {
        ev.preventDefault();
        ev.stopPropagation();
      }}
    >
      {estado.aceitaPagina && (
        <span className="citar-dica__apoio" aria-hidden="true">
          <Tecla>, 15</Tecla> página
        </span>
      )}
      {estado.aceitaOutraObra && (
        <button type="button" className="citar-dica__apoio citar-dica__outra" tabIndex={-1} onClick={() => estado.view.dispatch(estado.view.state.tr.insertText(";"))}>
          <Tecla>;</Tecla> outra obra
        </button>
      )}
      <span className="citar-dica__apoio" aria-hidden="true">
        <Tecla>Espaço</Tecla> termina
      </span>
    </div>
  );
  return (
    <>
      <span className="ap-so-leitor" role="status">
        {anuncio}
      </span>
      {naNota ? createPortal(dica, document.body) : dica}
    </>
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

/** As palavras escolhidas: as que são do "Texto" da contagem e as que estão fora dele (apêndice, anexo, glossário). */
export interface PalavrasEscolhidas {
  noTexto: number;
  fora: number;
}

/**
 * As palavras do trecho selecionado (17c), ou null sem seleção. Contam como o "Texto" da contagem (R14b): o que está num
 * apêndice, num anexo ou no glossário vai à parte, para a barra nunca dizer mais escolhidas que o total. A citação conta
 * pelo texto que mostra na norma, a referência cruzada, pelo rótulo ("Tabela 2"), e a fórmula na frase, como uma palavra; a nota de rodapé e o título do
 * trabalho no começo do texto (`titulo`; R14h), não.
 */
export function palavrasDaSelecao(estado: EditorState, citacoes: CitacoesNoTexto, referencias?: ReferenciasCruzadasNoTexto, titulo = ""): PalavrasEscolhidas | null {
  const { from, to, empty } = estado.selection;
  if (empty) return null;
  const doNo = (no: NoDoPM) => {
    if (no.type.name === NO_DA_REFERENCIA_CRUZADA) return referencias?.textoDe(referenciaDoNo(no)).texto ?? "";
    if (no.type.name === NO_DA_FORMULA) return formulaComoPalavra(formulaDoNo(no));
    if (no.type.name !== NO_DA_CITACAO) return "";
    const m = citacoes.textoDe(no);
    return m ? textoDaMontada(m).corpo : "";
  };
  const soma: PalavrasEscolhidas = { noTexto: 0, fora: 0 };
  let naParte = false;
  const doComeco = tituloDoComecoNoEditor(estado.doc, titulo)?.no;
  estado.doc.forEach((no, pos) => {
    if (no === doComeco) return;
    const tipo = no.type.name;
    if (tipo === NO_DA_PARTE) naParte = true;
    else if (tipo === NO_DO_GLOSSARIO || tipo === NO_DO_INDICE || tipo === NO_DA_LISTA_DE_REFERENCIAS) naParte = false;
    const a = Math.max(from, pos);
    const b = Math.min(to, pos + no.nodeSize);
    if (a >= b) return;
    let palavras = contarTexto(estado.doc.textBetween(a, b, " ", doNo)).palavras;
    if (tipo === NO_DO_CODIGO) {
      // O programa não se conta (R27d-1), como na janela da contagem: só o título, a fonte e a nota.
      const inicio = inicioDoPrograma(no, pos);
      const [de, ate] = [Math.max(a, inicio), Math.min(b, inicio + programaDe(no).length)];
      if (de < ate) palavras -= contarTexto(estado.doc.textBetween(de, ate)).palavras;
    }
    if (naParte || tipo === NO_DO_GLOSSARIO) soma.fora += palavras;
    else soma.noTexto += palavras;
  });
  return soma.noTexto || soma.fora ? soma : null;
}
