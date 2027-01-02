import type { Transaction } from "@tiptap/pm/state";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { textoDe } from "../documento/lista";
import { aberturaNaTela, documentoDaTela } from "../forma/abertura-na-lista";
import { tituloPorExtenso } from "../documento/titulo-do-comeco";
import { tituloPorExtensoEmTrechos } from "../documento/titulo-com-forma";
import { modeloComAjustes } from "../modelos/ajustes";
import { formulasDoTrabalho } from "../equacoes/avisos";
import { useMarcarAsLargas } from "./marcar-as-largas";
import { ligarAsFormulasDoTrabalho } from "../editor/equacao-aberta";
import { avisarOsAtalhos, ligarOsAtalhosDoTrabalho } from "../editor/atalhos-no-texto";
import { comAMudanca } from "../documento/atalhos";
import type { Atalho } from "../equacoes/atalhos";
import { vezesQueSeUsa, type MudancaDosAtalhos, type Reescrita } from "../equacoes/lista-de-atalhos";
import { mudarIdiomaDoTexto } from "../editor/idioma-do-texto";
import Editor from "../editor/Editor";
import type { PalavrasEscolhidas } from "../editor/Editor";
import type { ComandosDoEditor } from "../editor/comandos";
import {
  VERSAO_DO_FORMATO,
  novoIdDeReferencia,
  imagensUsadas,
  comALogoDoModelo,
  documentoVazio,
  type Abertura,
  type Bloco,
  type Citacao,
  type DadosDoTrabalho,
  type Documento,
  type Imagem,
  type ObraSemCitacao,
  type Referencia,
} from "../documento/modelo";
import { avisar, contagemDosAvisos, tirarOsAvisosDesde, type AcaoDoAviso } from "../pecas/Aviso";
import { useDataDaEdicao } from "./data-da-edicao";
import { useAvisoDoModeloMudou } from "./aviso-do-modelo-mudou";
import { Botao, BotaoDeIcone } from "../pecas/Botao";
import SeloDoModelo from "./moldura/SeloDoModelo";
import { MarcaDeEstado } from "../pecas/Etiqueta";
import { separarAEscolha } from "../trazer/texto/abrir";
import { armazenamento, arquivosDeFora, caminhoNaPasta, rodandoNoPrograma } from "../arquivos/armazenamento";
import { escreverConferido, VERSAO_DO_ARQUIVO, type Trabalho } from "../arquivos/formato";
import { comCopiaAntesDeGravar, SalvamentoAutomatico, type SituacaoDoSalvamento } from "../arquivos/salvamento";
import { AvisoDeNaoSalvar, motivoDaFalha, problemaDepoisDe, textoDoQueMudouPorFora, type OQueFazerComOAviso } from "../arquivos/aviso-de-nao-salvar";
import { registrarAntesDeSair, registrarAvisoAoSair } from "./sair";
import { lembrarPasta } from "./pastas";
import Previa from "./Previa";
import { focoNaTroca, usePreviaNaJanela } from "./moldura/usePreviaNaJanela";
import { useLarguraDaJanela } from "./moldura/useLarguraDaJanela";
import { ligarOEscDaPrevia } from "./moldura/esc-da-previa";
import { comAMarca, comForaDaLista, marcasDasQueExistem, temObraSemCitacao, type MarcasDasObras } from "../referencias/marcas";
import { bibliotecaDaPessoa, desfazerDoColar, gravarDoTrabalho, receberDoColar } from "../biblioteca/guardada";
import { avisoDasObrasColadas } from "../biblioteca/levar-ao-colar";
import type { ObrasDoColar } from "../editor/comandos";
import { anotacoesDaPessoa } from "../anotacoes/guardada";
import type { ObraDaAnotacao } from "../anotacoes/modelo";
import { porNaBibliotecaComPagina } from "../anotacoes/por-na-biblioteca";
import { abrirAsPaginasPedidas } from "../anotacoes/lendo/principal";
import type { AlvoDoPopUp } from "../anotacoes/lendo/conversa";
import { anotarLendoNoTrabalho, ColunaDasAnotacoes, type AnotacaoNaoSalva, type PedidoDaColuna } from "../anotacoes/tela/ColunaDasAnotacoes";
import { obraDaAnotacao } from "../anotacoes/tela/lista";
import { trechosNoArroba, type TrabalhoAberto } from "../anotacoes/usar";
import { codigoNaBiblioteca, ligarAoAbrir, obraDaBiblioteca, trazerParaOTrabalho } from "../biblioteca/biblioteca";
import { destravarObras, oQueMostrarAoDestravar, podeTravar, porNaBiblioteca, travarObra, type EscolhaAoDestravar } from "../biblioteca/trava";
import { trocarAsMarcasDoTrabalho, trocarNoValor } from "../biblioteca/trocar-obras";
import { linhasDasObrasQueMudaram, type LinhaDaObraQueMudou } from "./obras-mudaram";
import { MarcaDasObrasTravadas } from "./obras/MarcaDasObrasTravadas";
import { JanelaDestravar } from "./obras/JanelaDestravar";
import { resolverIdentificador } from "../referencias/buscaDeObra";
import type { CadastroPeloArroba } from "./JanelinhaDoColado";
import { lerOsTrabalhosDaPasta } from "../biblioteca/dos-trabalhos";
import { corrigiuNaBiblioteca, fraseDaCorrecao, outrosQueUsam } from "./obras/correcao-em-outros";
import { listaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import { anosComLetra, listasPorCapitulo, umaListaEmCadaBloco } from "../citacoes/dados-da-lista";
import { listasDoEditor } from "../citacoes/lista-no-editor";
import { ListasNoTexto } from "../editor/listas-no-texto";
import { citacoesDoEstiloNoWorker, doProcessadorNoWorker, motorDaLista } from "../citacoes/lista-no-worker";
import { origemDasCitacoes } from "../citacoes/motor";
import { numericoSemNotas } from "../citacoes/numerico";
import { estilosEmbutidos, textoNoModelo } from "../modelos/embutidos";
import { opcoesDeModelo, problemaDoNome } from "../modelos/galeria";
import type { Modelo, ModeloResolvido } from "../modelos/tipos";
import { lojaDeModelos, useModelos } from "./modelos-disponiveis";
import JanelinhaDoModeloMudou, { type DecisaoDaMudanca } from "./moldura/JanelinhaDoModeloMudou";
import { frasePorQuantidade, linhasDoModeloMudou } from "./o-modelo-mudou";
import type { TrabalhoAoAbrir } from "./modelo-ao-abrir";
import { JanelaDoNome } from "./trabalhos/JanelasDaTela";
import { Interruptor } from "../pecas/Interruptor";
import { modeloParaSalvar, oQueOsDadosLevam, trabalhoNoModeloNovo } from "./salvar-como-modelo";
import { normaDoTrabalho, nomeDoModelo } from "../modelos/norma";
import { escolhasSemValer } from "./escolhas-sem-valer";
import { foraDaNormaNoTrabalho, type LugarDoBloco } from "../modelos/fora-da-norma";
import { paraOndeIr } from "./fora-da-norma-lista";
import type { AlvoDoPainel } from "../editor/PainelCompleto";
import { formaDasAfiliacoes } from "./afiliacoes";
import { alvoNaAbertura, aberturaComExcecoes, type LugarNaAbertura } from "./alvo-da-abertura";
import { tirarExcecao } from "../modelos/excecoes";
import { AparenciaDaNorma } from "../editor/extensoes";
import { TitulosDoTrabalho } from "../editor/titulos";
import { ImagensNoEditor } from "../editor/imagens";
import { CitacoesNoTexto } from "../editor/citacoes";
import { citacoesEmNotas, montaNotas } from "../citacoes/notas";
import { documentoDaPrevia, montarTodas, previaDaCitacao, previaNoLugar } from "../citacoes/todas";
import type { NormaDoTrabalho } from "../modelos/norma";
import Gaveta, { type PedidoDeFormulario } from "./Gaveta";
import { useObraPelaMetade } from "./obra-pela-metade";
import { useCtrlSDoTrabalho } from "./ctrl-s";
import { lugarDoTrabalho, moverOsRascunhos } from "./obras/rascunho-da-obra";
import { estiloDoFormulario } from "./estilo-do-formulario";
import { obrasQueSaem, resumirOQueFalta, type DadoQueFalta, type ResumoDoQueFalta } from "../referencias/faltam";
import { ignorarOQueFaltaComAviso } from "./obras/ignorar-o-que-falta";
import ColunaDeIcones from "./ColunaDeIcones";
import { ATALHO_DE_EXPORTAR, ATALHO_DO_FOCO, ehAtalhoDasConfiguracoes, ehAtalhoDasPreferencias, ehAtalhoDeExportar, ehAtalhoDeNovoTrabalho, ehAtalhoDeVerElementos, ehAtalhoDoFoco, zoomDoAtalho, type Painel } from "./atalhos";
import { aumentarOTexto, diminuirOTexto, tamanhoNormalDoTexto, useLimiteDoZoom } from "./zoom-do-texto";
import ZoomNoRodape from "./ZoomNoRodape";
import { useAtalhosDosPaineis } from "./foco-dos-paineis";
import BarraDeStatus from "./BarraDeStatus";
import JanelaDaContagem from "./JanelaDaContagem";
import { contagemDaTela } from "./contagem-na-tela";
import type { Contagem } from "../documento/contagem";
import { alvosDasReferencias, alvosPeloId, textoDaReferenciaCruzada } from "../modelos/alvos";
import { rotulosDoResumo } from "../forma/abertura";
import { tituloSemNumeroDoModelo } from "../modelos/titulos";
import { useFocoNaTela } from "./moldura/useFocoNaTela";
import { alternarEstrutura, alternarModoFoco, alternarVerElementos, lerExibicao, ligarOEscDoFoco, restaurarExibicao, sairDoModoFoco, useExibicao } from "./exibicao";
import JanelaDeExportar from "./exportar/JanelaDeExportar";
import { avisosDoFormato, descricaoDoFormato, type FormatoDeExportacao } from "../exportar/formatos";
import { arquivosDoMarkdown } from "../exportar/do-markdown";
import { lerLembrancaDeExportar, lembrarExportado, nomeDoCaminho, type ExportadoUmaVez } from "../exportar/lembrancas";
import { mensagemDoErroDeExportar } from "../exportar/erro";
import { montarESalvar } from "../exportar/exportar-trabalho";
import { nomeArrumado } from "./trabalhos/nomes-dos-trabalhos";
import { usePerguntaDoNome } from "./trabalhos/PerguntaDoNome";
import { avisarQueSubstituiu, conferirONome, renomearOTrabalho, semTrocaDeNome, substituirOTrabalho } from "./trabalhos/renomear";
import { registrarTrabalhoAberto } from "./trabalhos/trabalho-aberto";
import { gravarFormatoDeExportacao, gravarOpcoesDoMarkdown, lerFormatoDeExportacao, lerOpcoesDoMarkdown, type OpcoesDoMarkdownNaJanela } from "../exportar/preferencia";
import { alvoDoElemento } from "./editor-de-modelo";
import PainelDoCursor from "../editor/PainelDoCursor";
import type { PedidoDoPainel } from "../editor/PainelCompleto";
import type { Escrita } from "../editor/janelinha";
import type { AlcanceDaTela } from "../editor/menu-do-campo";
import { escolhasDoModelo, modeloComAsEscolhas } from "../modelos/alcance-no-modelo";
import { escolhasDoTrabalho } from "../referencias/como-citar";
import type { EscolhaDoAutor } from "../referencias/escolhas";
import { ConfiguracaoDoTrabalho, type EstadoDaConfiguracao, type GuardarNoHistorico } from "./configuracao-do-trabalho";
import { FRASE_DO_DESFAZER_RECUSADO, ultimaMarca, zerarGeracao, type GeracaoDosPassos } from "../editor/historico-unico";
import { ligarAsTeclasDoHistorico } from "./teclas-do-historico";
import AberturaEmBlocos from "./AberturaEmBlocos";
import { pecasDaAbertura, type PedidoDaAbertura } from "./pecas-da-abertura";
import { funcaoPadraoDoOrientador, situacaoDaPaginaDeTitulo } from "./abertura";
import TrocaDeNorma from "./TrocaDeNorma";
import { oQueSaiNaTroca, trocarComOTitulo } from "./titulo-na-troca";
import { aplicarTroca, perguntaDaTroca, type PerguntaDaTroca } from "./troca-de-norma";
import Configuracoes from "./Configuracoes";
import { assuntoDoElemento, type AssuntoDasConfiguracoes } from "./configuracoes-assuntos";
import type { OpcoesDoBloco } from "../editor/opcoes-do-bloco";
import { limparDados } from "./trabalho";
import BarraDeMenus from "./BarraDeMenus";
import { itensDosModelos, montarMenus } from "./menus";
import { JanelaPreferencias } from "./preferencias/JanelaPreferencias";
import { JanelaSobre } from "./Sobre";
import JanelaNovoTrabalho from "./comecar/JanelaNovoTrabalho";
import { criarOTrabalho } from "./comecar/criar-o-trabalho";
import { fazerACopia, mostrarNaPasta } from "./trabalhos/duplicar";
import { abrirOTrabalho, type AoAbrirOTrabalho } from "./trabalhos/abrir-o-trabalho";
import { abrirOPedido, atenderPedidos, type PedidoDeAbrir } from "../janela/pedido-de-abrir";
import { pedirAjuda } from "./ajuda/AjudaDoApp";
import { salvarAntes as salvarAntesDe } from "./salvar-antes";
import { nomeEntreAspas } from "../percurso/aspas";
import { Simbolo } from "../marca/Marca";
import type { EscolhaDeTema } from "../tema/tema";
import { EstiloDaTelaContexto, type EstiloDaTela } from "../editor/como-no-estilo";
import { EdicaoDoModeloContexto, type EdicaoDoModelo } from "../editor/edicao-do-modelo";
import type { Armazenamento } from "../arquivos/armazenamento";

/**
 * O Editor de modelo (4b-6a) abre o documento de exemplo nesta mesma tela: o
 * texto, a Abertura, o ⚙, o painel e a Prévia são os do trabalho. O que muda:
 * o cabeçalho e a coluna da esquerda são dele, nada é gravado no disco (o
 * documento de exemplo não é salvo), e "todos os iguais" escreve no modelo.
 */
export interface EdicaoNaTela {
  contexto: EdicaoDoModelo;
  /** O modelo de cima, já somado: a base do painel (a norma, os cadeados, "Voltar ao da APA"). */
  deCima: ModeloResolvido;
  /** O modelo que está sendo editado, somado ao de cima. Quando ele muda por fora (Salvar), a tela troca a cópia. */
  modelo: ModeloResolvido;
  /** Escreve uma mudança no modelo; devolve o modelo novo, somado. */
  mudar: (elemento: string, escrita: Escrita) => { ok: true; avisos: string[]; modelo: ModeloResolvido } | { ok: false; erro: string };
  /** O modelo de agora, como a pessoa o edita (sem somar): o que o Ctrl+Z guarda (R6k-2). */
  lerModelo: () => Modelo;
  /** O Ctrl+Z devolve o modelo de antes: a tela do Editor de modelo volta a ele. Devolve o modelo somado. */
  porModelo: (m: Modelo) => ModeloResolvido;
  /** Sobe a cada "Salvar": o histórico das regras recomeça (R6k-2). */
  marco: number;
  cabecalho: ReactNode;
  /**
   * O índice dos assuntos (R6l), dentro da gaveta da esquerda: `abrir` mostra as regras de um item (e põe uma linha à vista).
   * `atual` é o item das regras abertas; `gaveta.aoEsconder` recolhe a gaveta.
   */
  indice: (abrir: (item: string, linha?: string) => void, atual: string | null, gaveta: { aoEsconder: () => void; aoEscolher?: () => void }) => ReactNode;
  /** O pé da tela (R6l): "Texto de exemplo" e quantas mudanças faltam salvar. */
  rodape: ReactNode;
  /** O que o painel mostra para um item do índice (o elemento, as linhas, o que vem antes delas). */
  alvoDoItem: (item: string, linha?: string) => Omit<AlvoDoPainel, "chave" | "escreverExcecoes">;
}

/** O que o Ctrl+Z guarda de uma mudança no Editor de modelo (R6k-2): o modelo inteiro, como a pessoa o edita. */
interface EstadoDaEdicao {
  tipo: "modelo";
  modelo: Modelo;
}

/** No Editor de modelo, o documento de exemplo não vai para o disco. */
const semGravar = (a: Armazenamento): Armazenamento =>
  Object.assign(Object.create(a) as Armazenamento, { salvar: async () => {}, renomear: async (arquivo: string) => arquivo });

interface Props {
  arquivo: string;
  trabalho: Trabalho;
  /** O trabalho acabou de ser criado (Novo trabalho ou Importar): o cursor vai para o primeiro parágrafo vazio do corpo do texto (R7u-5). */
  novo?: boolean;
  /** Volta à tela Trabalhos; `arquivo`: o trabalho de onde se saiu (o nome de agora); o Tab entra na lista de lá por ele (R10f). */
  aoVoltar: (arquivo?: string) => void;
  /** "Abrir a Biblioteca" da gaveta Referências (R3c, R6j): salva, sai e abre a Biblioteca com "Voltar a “<o trabalho>”". */
  aoAbrirABiblioteca?: (arquivo: string, nome: string) => void;
  /** Uma página de anotações que não cabe na coluna daqui (a de outro trabalho, a sem obra), pedida no pop-up "Anotar lendo". */
  aoAbrirAPagina?: (alvo: AlvoDoPopUp, arquivo: string) => void;
  /**
   * Abre outro trabalho no lugar deste (R8f): o novo de Arquivo › "Novo trabalho…" (Ctrl+O) e a cópia de "Duplicar".
   * Sem isto (o Editor de modelo), esses itens não aparecem.
   */
  aoAbrirOutro?: AoAbrirOTrabalho;
  /** Arquivo › Importar… (R6a): o arquivo escolhido vai para a tela Trabalhos, que abre a conferência dele. */
  aoImportar?: (deFora: { principal: File; apoio: File[] }) => void;
  /** O tema escolhido e como trocá-lo: fica em Arquivo › Preferências. */
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  /** O modelo de agora entrou sozinho ao abrir (4b-1, modelo-ao-abrir.ts): o trabalho precisa ser salvo. */
  atualizadoAoAbrir?: boolean;
  /** O modelo mudou no que mexe no PDF (4b-3): a faixa "o modelo mudou" e a janela com as escolhas. */
  perguntaDoModelo?: TrabalhoAoAbrir["aPerguntar"];
  /** Dentro do Editor de modelo (4b-6a): o documento de exemplo, que escreve no modelo. */
  edicao?: EdicaoNaTela;
  /**
   * O arquivo estava numa versão antiga e foi convertido ao abrir (R0c-4, B-M4): a versão dele. A primeira gravação
   * guarda antes uma cópia do arquivo como estava.
   */
  convertidoDaVersao?: number;
}

/** As gavetas da tira de ícones no trabalho: as opções do bloco moram nas Configurações (R6k), e não numa gaveta. */
const PAINEIS_DO_TRABALHO: Painel[] = ["referencias", "previa", "anotacoes"];

export default function TelaDoTrabalho({ arquivo, trabalho, novo, aoVoltar, aoAbrirABiblioteca, aoAbrirAPagina, aoAbrirOutro, aoImportar, temaEscolhido, aoEscolherTema, atualizadoAoAbrir, perguntaDoModelo, edicao, convertidoDaVersao }: Props) {
  // O "controle remoto" do editor, para os menus (desfazer, inserir...).
  const comandos = useRef<ComandosDoEditor | null>(null);
  const lerTexto = useRef<(() => Bloco[]) | null>(null);
  // R3g-1: a Abertura mora na lista do trabalho, antes do texto; a tela de hoje a vê como antes
  // (forma/abertura-na-lista.ts), com o modelo do trabalho e as escolhas dele (o mesmo da conversão dos arquivos antigos).
  const [naTela] = useState(() => ({
    texto: textoDe(trabalho.documento),
    abertura: aberturaNaTela(trabalho.documento, modeloComAjustes(trabalho.modelo, trabalho.ajustes)),
  }));
  const ultimoTexto = useRef<Bloco[]>(naTela.texto);
  // As referências não passam pelo editor: ficam aqui, e o documento é montado
  // na hora de gravar. Assim, nada que aconteça no editor apaga uma referência.
  const referencias = useRef<Referencia[]>(trabalho.documento.referencias);
  // As obras que entram na lista sem citação no texto (5d-2): "nas referências" e "consultada". Ficam aqui, como as referências.
  const obrasSemCitacao = useRef<MarcasDasObras | undefined>(trabalho.documento.obrasSemCitacao);
  // As obras citadas que ficam fora da lista (5f-1a; a tela é da 5f-4). Ficam aqui e voltam inteiras ao gravar.
  const foraDaLista = useRef<string[] | undefined>(trabalho.documento.foraDaLista);
  // As obras do trabalho travadas, com a data (R3g-2). Travar e destravar o trabalho inteiro é da R6j: o cadeado do alto da
  // coluna Referências, Arquivo › "Travar as obras deste trabalho" e a marca "Obras travadas". Fica num ref (o salvamento
  // lê na hora de gravar) e num estado (a tela se redesenha).
  const [obrasTravadasEm, setObrasTravadasEmNaTela] = useState(trabalho.documento.obrasTravadasEm);
  const travadasEm = useRef(trabalho.documento.obrasTravadasEm);
  const mudarObrasTravadasEm = (v: string | undefined) => {
    travadasEm.current = v;
    setObrasTravadasEmNaTela(v);
  };
  // Os atalhos da pessoa nas fórmulas (R27e-1). O editor, a busca e a fórmula aberta leem daqui a lista de agora; ela já vale antes
  // de o editor se montar.
  const atalhos = useRef<readonly Atalho[]>(trabalho.documento.atalhos ?? []);
  const mudarAtalhos = useRef<((m: MudancaDosAtalhos) => void) | null>(null);
  const ligarOsAtalhos = () => ligarOsAtalhosDoTrabalho(() => atalhos.current, edicao ? null : (m) => mudarAtalhos.current?.(m));
  useState(ligarOsAtalhos);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(ligarOsAtalhos, []);
  /** As marcas do trabalho, como vão para o documento: as das obras e os atalhos das fórmulas. */
  const marcasDoTrabalho = (): Pick<Documento, "obrasSemCitacao" | "foraDaLista" | "obrasTravadasEm" | "atalhos"> => ({
    ...(atalhos.current.length ? { atalhos: [...atalhos.current] } : {}),
    ...(obrasSemCitacao.current ? { obrasSemCitacao: obrasSemCitacao.current } : {}),
    ...(foraDaLista.current?.length ? { foraDaLista: foraDaLista.current } : {}),
    ...(travadasEm.current ? { obrasTravadasEm: travadasEm.current } : {}),
  });
  // Os dados do trabalho, a abertura (capa, resumos...) e as imagens também
  // ficam aqui, fora do editor, e voltam inteiros ao gravar. Os dados e a
  // abertura são mudados pelas Configurações e pela Abertura em blocos;
  // a tela se redesenha pela versaoDaAbertura (os valores ficam nos refs).
  const dados = useRef<DadosDoTrabalho>(trabalho.documento.dados);
  mudarIdiomaDoTexto(dados.current.idioma);
  const abertura = useRef<Abertura>(naTela.abertura);
  const imagens = useRef<Imagem[]>(trabalho.documento.imagens);
  // Etapa 3m-1: a Abertura aberta ou recolhida, lembrada por trabalho (começa recolhida).
  const aberturaAberta = useRef(!!trabalho.documento.aberturaAberta);
  // As figuras buscam e guardam as imagens aqui. A imagem de uma figura apagada
  // fica guardada até fechar o trabalho (para o "desfazer" funcionar), mas não vai para o arquivo.
  // Desde a 4a-4, a logo que o modelo traz (decisão 5) também é achada aqui, para a capa a mostrar.
  const imagensNoEditor = useMemo(
    () =>
      new ImagensNoEditor(
        () => {
          const { logo, segundaLogo } = modeloAtual.current.dadosDaInstituicao ?? {};
          const faltam = [logo, segundaLogo].filter((l): l is Imagem => !!l && !imagens.current.some((i) => i.id === l.id));
          return faltam.length ? [...imagens.current, ...faltam] : imagens.current;
        },
        (i) => (imagens.current = [...imagens.current, i]),
      ),
    [],
  );
  // A norma do trabalho: a cópia do modelo que o trabalho leva no arquivo
  // (decisão 4 da v2), com as escolhas que ele guarda para esse modelo. Trocar
  // a norma troca a cópia pela do modelo que vem no Apud; as escolhas de cada
  // modelo ficam guardadas, e voltar para o anterior as encontra como estavam.
  const modeloAtual = useRef(trabalho.modelo);
  const ajustes = useRef(trabalho.ajustes);
  const [nomeDaNorma, setNomeDaNorma] = useState(trabalho.modelo.identificacao.nome);
  const norma = useRef<NormaDoTrabalho | null>(null);
  const lerNorma = useRef<() => NormaDoTrabalho>(() => {
    if (!norma.current) {
      const m = modeloAtual.current;
      norma.current = normaDoTrabalho(m, estilosEmbutidos(), ajustes.current[m.identificacao.nome] ?? {}, dados.current.idioma);
    }
    return norma.current;
  });
  // O estilo do trabalho para o formulário de fonte (5e-3): lê a norma de agora a cada pedido.
  const estiloDoForm = useMemo(() => estiloDoFormulario(() => lerNorma.current()), []);
  const estiloDaTela = useMemo<EstiloDaTela>(() => ({ lerNorma: () => lerNorma.current() }), []);
  const rotuloDaLista = () => tituloSemNumeroDoModelo(lerNorma.current().modelo, "referencias", "título") ?? "Referências";
  const aparencia = useMemo(() => new AparenciaDaNorma(rotuloDaLista()), []);
  // Os títulos automáticos do editor (número em cinza, página nova): seguem o
  // modelo do trabalho, com as escolhas dele, e o tipo de trabalho.
  const titulos = useMemo(() => new TitulosDoTrabalho(), []);
  /** "Ir ao bloco" da lista de fora da norma: fecha as Configurações e leva ao bloco do texto ou da Abertura. */
  const irAoBloco = (lugar: LugarDoBloco) => {
    setConfiguracoes(null);
    const { onde, bloco } = paraOndeIr(lugar);
    // Espera as Configurações saírem da tela para o foco não voltar para elas.
    requestAnimationFrame(() => {
      if (onde === "texto") comandos.current?.irParaBloco(bloco);
      else setPedidoDeIr({ bloco, n: Date.now() });
    });
  };
  /**
   * "Voltar ao modelo" numa linha de Fora da norma de um bloco: tira só a exceção dessa propriedade do bloco do texto, da
   * nota, da peça ou do bloco da Abertura. O texto vai pelo editor (um passo do Ctrl+Z).
   */
  const tirarExcecaoDoBloco = (lugar: LugarDoBloco, propriedade: string) => {
    if (lugar.parte === "texto" || lugar.parte === "nota") {
      comandos.current?.tirarExcecao(lugar.bloco, lugar.parte === "nota" ? lugar.nota : undefined, propriedade);
      return;
    }
    const onde: LugarNaAbertura = lugar.parte === "abertura" ? { tipo: "bloco", bloco: lugar.bloco } : { tipo: "peça", bloco: lugar.bloco, faixa: lugar.faixa, peca: lugar.peca };
    const alvo = alvoNaAbertura(abertura.current, lerNorma.current().modelo, onde, dados.current);
    if (!alvo?.excecoes) return;
    const novas = tirarExcecao(alvo.excecoes, propriedade);
    mudarAbertura((a) => aberturaComExcecoes(a, lerNorma.current().modelo, onde, novas, dados.current), true);
  };
  /** Fecha a janela de configurações e devolve o cursor ao texto, onde estava (o Esc e o "Fechar"). */
  const fecharConfiguracoes = () => {
    setConfiguracoes(null);
    requestAnimationFrame(() => comandos.current?.devolverOCursor());
  };
  /** "Editar na Abertura": fecha a janela e abre a Abertura no texto, no bloco pedido (a folha aberta na lista) ou no primeiro. */
  const editarNaAbertura = (bloco = 0) => {
    setConfiguracoes(null);
    requestAnimationFrame(() => setPedidoDeIr({ bloco, n: Date.now() }));
  };
  const avisarTitulos = () => {
    titulos.mudarOTitulo(tituloPorExtenso(dados.current), tituloPorExtensoEmTrechos(dados.current));
    titulos.mudar(lerNorma.current().modelo, dados.current.tipo, modeloAtual.current);
  };
  if (!titulos.modelo) avisarTitulos();
  // O texto de cada citação na norma: o motor monta todas juntas, na ordem do
  // texto, depois de uma pausa, e refaz quando as referências, a norma ou as
  // escolhas do autor mudam. Num estilo importado (4a-3b, decisão 17), as
  // citações vêm do processador, no worker, e o editor espera a resposta para
  // mostrá-las (escolha do Francisco, 01/12/2026).
  const citacoes = useMemo(
    () =>
      new CitacoesNoTexto((blocos) => {
        const doc = documentoDaTela({ versao: VERSAO_DO_FORMATO, dados: dados.current, referencias: referencias.current, imagens: imagens.current, ...marcasDoTrabalho() }, abertura.current, blocos, lerNorma.current().modelo);
        const n = lerNorma.current();
        return origemDasCitacoes(n.perfil) === "estilo" ? citacoesDoEstiloNoWorker(doc, n.modelo, n.csl) : montarTodas(doc, n.perfil);
      }, () => ({
        // Os avisos do texto (5d-2): com a lista ao fim de cada capítulo, vários blocos são o esperado; e uma obra
        // marcada "nas referências" ou "consultada" pede a lista mesmo sem citação.
        porCapitulo: listasPorCapitulo(lerNorma.current().modelo),
        umaPorBloco: umaListaEmCadaBloco(lerNorma.current().modelo),
        semCitacao: temObraSemCitacao(obrasSemCitacao.current, referencias.current.map((r) => r.id)),
        // O sistema numérico com notas de rodapé (14a): avisa, sem impedir. Num estilo importado, o numérico é o do estilo (14a-2).
        numericoSemNotas: numericoSemNotas(lerNorma.current().perfil, lerNorma.current().csl),
        titulo: tituloPorExtenso(dados.current),
      }), () => referencias.current),
    [],
  );
  // A lista de referências como texto no editor (5d-2): o mesmo cálculo do PDF (doProcessadorNoWorker),
  // refeito depois das citações, que mudam com o texto, as obras e a norma.
  const listasNoTexto = useMemo(
    () =>
      new ListasNoTexto(async (blocos) => {
        const doc = documentoDaTela({ versao: VERSAO_DO_FORMATO, dados: dados.current, referencias: referencias.current, imagens: imagens.current, ...marcasDoTrabalho() }, abertura.current, blocos, lerNorma.current().modelo);
        const n = lerNorma.current();
        const { listas } = await doProcessadorNoWorker(doc, n.modelo, n.csl);
        return listasDoEditor(doc, listas, textoNoModelo(n.modelo, "referencias", "título das obras consultadas") || "Obras consultadas");
      }, () => montaNotas(lerNorma.current().perfil)),
    [],
  );
  /** O documento inteiro, como vai para o arquivo e para o PDF. */
  const lerDocumento = useRef<() => Documento>(() => {
    // Se o editor não estiver disponível, usa o último texto lido: nunca grava um texto vazio por engano.
    if (lerTexto.current) ultimoTexto.current = lerTexto.current();
    const doc = documentoDaTela(
      { versao: VERSAO_DO_FORMATO, dados: limparDados(dados.current), referencias: referencias.current, ...marcasDoTrabalho(), imagens: imagens.current },
      abertura.current,
      ultimoTexto.current,
      lerNorma.current().modelo,
    );
    const usadas = imagensUsadas(doc.blocos);
    // Uma folha arrumada à mão que mostra a logo do modelo guarda a imagem no trabalho (escolha do Francisco, 4b):
    // se o modelo trocar ou tirar a logo depois, a folha continua como a pessoa deixou.
    const { logo, segundaLogo } = modeloAtual.current.dadosDaInstituicao ?? {};
    imagens.current = comALogoDoModelo(comALogoDoModelo(imagens.current, usadas, logo), usadas, segundaLogo);
    return {
      ...doc,
      imagens: imagens.current.filter((i) => usadas.has(i.id)),
      ...(aberturaAberta.current ? { aberturaAberta: true as const } : {}),
    };
  });
  const nomeSalvo = useRef(trabalho.nome);
  const [nome, setNome] = useState(trabalho.nome);
  const [situacao, setSituacao] = useState<SituacaoDoSalvamento>({ tipo: "salvo", quando: null });
  const [problema, setProblema] = useState<string | null>(null);
  const campoDoNome = useRef<HTMLInputElement>(null);
  const mudancas = useMemo(() => new EventTarget(), []);
  // O bloco em que está o cursor, para a prévia acompanhar.
  const cursor = useMemo(() => new EventTarget(), []);
  const indiceDoCursor = useRef<number | null>(null);
  const lerCursor = useCallback(() => indiceDoCursor.current, []);
  const contarAsDeitadas = useCallback((paginas: number[]) => comandos.current?.contarAsDeitadas(paginas), []);
  const marcarAsEquacoesLargas = useCallback((lugares: number[]) => comandos.current?.marcarAsEquacoesLargas(lugares), []);
  useMarcarAsLargas({ lerTexto: lerDocumento, lerNorma, mudancas, marcar: marcarAsEquacoesLargas });
  const moverCursor = useCallback(
    (indice: number) => {
      if (indice === indiceDoCursor.current) return;
      indiceDoCursor.current = indice;
      cursor.dispatchEvent(new Event("mudou"));
    },
    [cursor],
  );
  // O painel da direita: a prévia do PDF ou a gaveta de referências. Um de cada vez, como no protótipo.
  // No Editor de modelo, as regras (o painel completo) começam abertas.
  const [painel, setPainel] = useState<Painel | null>(edicao ? "ajustes" : null);
  // O elemento que o índice do Editor de modelo mostrou no painel (e a linha que a busca pediu).
  const [alvoDoIndice, setAlvoDoIndice] = useState<{ elemento: string; linha?: string; n: number } | null>(null);
  const [elementoNoPainel, setElementoNoPainel] = useState<string | null>(null);
  // Abrir um painel pelo menu ou pelo atalho tira do modo foco (17c): o que se pediu aparece, e não fica escondido.
  const alternarPainelRef = useRef<(qual: Painel) => void>(() => {});
  // "Ampliar" na Prévia (R6e): ela sempre abre sem ampliar, mesmo que tenha sido ampliada antes (pendência 7). Abaixo de 1200 px,
  // a Prévia ocupa o lugar do texto, com a troca "Texto | Prévia" (R8d).
  const larguraDaJanela = useLarguraDaJanela();
  const previaNaJanela = usePreviaNaJanela(painel === "previa", larguraDaJanela);
  const { ampliacao, alternar: alternarAAmpliacao, reduzir: reduzirAPrevia } = previaNaJanela;
  // O que se pediu à coluna Anotações (R15d): a página de uma obra ou a anotação que ficou sem salvar. Vale até ela fechar.
  const [pedidoDaColuna, setPedidoDaColuna] = useState<PedidoDaColuna | null>(null);
  const pedirAColuna = (p: { tipo: "trabalho" } | { tipo: "obra"; obra: ObraDaAnotacao } | { tipo: "continuar"; rascunho: AnotacaoNaoSalva }) => {
    if (lerExibicao().modoFoco) sairDoModoFoco();
    setPedidoDaColuna((antes) => ({ ...p, n: (antes?.n ?? 0) + 1 }));
    setPainel("anotacoes");
  };
  useEffect(() => {
    if (painel !== "anotacoes") setPedidoDaColuna(null);
  }, [painel]);
  const aindaAberto = useRef(false);
  useEffect(() => {
    aindaAberto.current = true;
    return () => void (aindaAberto.current = false);
  }, []);
  const alternarPainel = (qual: Painel) => {
    // No Editor de modelo não há trabalho: nada para anotar.
    if (qual === "anotacoes" && edicao) return;
    // Abaixo de 1200 px, com a Prévia aberta, o ícone e o Alt+P fazem a troca "Texto | Prévia" (R8d); o ✕ e o Esc a fecham.
    if (qual === "previa" && painel === "previa" && previaNaJanela.vista && !lerExibicao().modoFoco) {
      previaNaJanela.mostrar(previaNaJanela.vista === "previa" ? "texto" : "previa");
      return;
    }
    // No trabalho, as opções do bloco não são mais uma gaveta (R6k): o menu e o Alt+O abrem as Configurações na página do bloco.
    if (qual === "ajustes" && !edicao) {
      const alvo = comandos.current?.opcoesDoCursor() ?? null;
      abrirOpcoesAvancadas(alvo, alvo?.excecoes && Object.keys(alvo.excecoes).length ? "este" : "todos");
      return;
    }
    if (lerExibicao().modoFoco) {
      sairDoModoFoco();
      setPainel(qual);
    } else setPainel((atual) => (atual === qual ? null : qual));
  };
  alternarPainelRef.current = alternarPainel;
  const exibicao = useExibicao();
  // O modo foco (R6d): a tela inteira vira o texto; o mouse e o teclado dizem o que aparece (useFocoNaTela.ts).
  const emFoco = exibicao.modoFoco && !edicao;
  // A obra pela metade na coluna Referências (R8b, pendência 43a): o rascunho é deste trabalho (o arquivo e a data em que
  // nasceu), e não aparece na Biblioteca nem em outro trabalho. Trocar o nome do arquivo o leva junto (confirmarNome).
  const [arquivoDoRascunho, setArquivoDoRascunho] = useState(arquivo);
  const obraPelaMetade = useObraPelaMetade({
    lugar: edicao ? "editor-de-modelo" : lugarDoTrabalho(trabalho.criadoEm, arquivoDoRascunho),
    colunaAberta: painel === "referencias",
    abrirAColuna: () => {
      if (lerExibicao().modoFoco) sairDoModoFoco();
      setPainel("referencias");
    },
  });
  const raizDaTela = useRef<HTMLDivElement>(null);
  useFocoNaTela(emFoco, raizDaTela);
  // Ao fechar o trabalho, o modo foco e o "Ver elementos" voltam a desligados.
  useEffect(() => restaurarExibicao, []);

  // Os símbolos usados neste trabalho, na busca das equações (R27a-2).
  const formulasDaqui = () => formulasDoTrabalho(dados.current, abertura.current.blocos, lerTexto.current ? lerTexto.current() : ultimoTexto.current);
  useEffect(() => ligarAsFormulasDoTrabalho(formulasDaqui), []); // eslint-disable-line react-hooks/exhaustive-deps

  // A contagem de palavras (17c): o número da barra de status e a janela por parte. Refeita 300 ms depois de uma mudança
  // no texto, na Abertura, nas citações ou nas listas montadas.
  const [contagem, setContagem] = useState<Contagem | null>(null);
  const [selecionadas, setSelecionadas] = useState<PalavrasEscolhidas | null>(null);
  const [contagemAberta, setContagemAberta] = useState(false);
  const contar = useCallback((): Contagem | null => {
    try {
      const blocos = lerTexto.current ? lerTexto.current() : ultimoTexto.current;
      const modelo = lerNorma.current().modelo;
      const titulo = tituloPorExtenso(dados.current);
      const alvos = alvosPeloId(alvosDasReferencias(blocos, modelo, { tipo: dados.current.tipo, titulo }));
      return contagemDaTela({
        abertura: abertura.current,
        blocos,
        titulo,
        montadas: citacoes.montadasNaOrdem(),
        referenciasDasNotas: listasNoTexto.referenciaDaNota,
        listas: listasNoTexto.pronta,
        referenciaCruzada: (r) => textoDaReferenciaCruzada(alvos, r),
        rotuloDoResumo: (r) => rotulosDoResumo(modelo, r).rotulo,
        dados: dados.current,
        modelo,
      });
    } catch (e) {
      // A contagem é só informação: nunca derruba a tela.
      console.warn("Não consegui contar as palavras:", e);
      return null;
    }
  }, [citacoes, listasNoTexto]);
  useEffect(() => {
    if (edicao) return;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const atualizar = (ms = 300) => {
      clearTimeout(relogio);
      relogio = setTimeout(() => setContagem(contar()), ms);
    };
    const aoMudar = () => atualizar();
    atualizar(0);
    mudancas.addEventListener("mudou", aoMudar);
    const soltarCitacoes = citacoes.ouvir(aoMudar);
    const soltarListas = listasNoTexto.ouvir(aoMudar);
    return () => {
      clearTimeout(relogio);
      mudancas.removeEventListener("mudou", aoMudar);
      soltarCitacoes();
      soltarListas();
    };
  }, [edicao, contar, citacoes, listasNoTexto, mudancas]);
  // O painel completo das opções do bloco: a janelinha do ⚙ ("Mais opções…") o abre já no modo dela.
  const [pedidoDoPainel, setPedidoDoPainel] = useState<PedidoDoPainel>({ n: 0, modo: null });
  /** As opções avançadas de um bloco (R6k, decisão do Francisco de 18/12/2026): as Configurações, na página do bloco. */
  const abrirOpcoesAvancadas = (alvo: OpcoesDoBloco | null, modo: "todos" | "este") => {
    if (!alvo) return;
    setConfiguracoes({ assunto: assuntoDoElemento(alvo.elemento), buscar: false, bloco: { alvo, modo } });
  };
  const abrirPainelDeOpcoes = (modo: "todos" | "este") => {
    if (!edicao) {
      abrirOpcoesAvancadas(comandos.current?.opcoesDoCursor() ?? null, modo);
      return;
    }
    sairDoModoFoco();
    setPainel("ajustes");
    setPedidoDoPainel((p) => ({ n: p.n + 1, modo }));
  };
  // O painel numa peça ou num bloco da Abertura: ele segue esse lugar até a pessoa clicar no texto (aí volta a seguir o cursor) ou fechar.
  const [lugarNaAbertura, setLugarNaAbertura] = useState<LugarNaAbertura | null>(null);
  const abrirPainelDaAbertura = (lugar: LugarNaAbertura, modo: "todos" | "este") => {
    if (!edicao) {
      const alvo = alvoNaAbertura(abertura.current, lerNorma.current().modelo, lugar, dados.current);
      abrirOpcoesAvancadas(
        alvo && {
          chave: `abertura:${lugar.tipo}:${lugar.tipo === "cabeçalho" ? "" : lugar.bloco}:${lugar.tipo === "peça" ? `${lugar.faixa}:${lugar.peca}` : ""}:${alvo.elemento}`,
          ...alvo,
          escreverExcecoes: (ex) => mudarAbertura((a) => aberturaComExcecoes(a, lerNorma.current().modelo, lugar, ex, dados.current), true),
        },
        modo,
      );
      return;
    }
    setLugarNaAbertura(lugar);
    abrirPainelDeOpcoes(modo);
  };
  useEffect(() => {
    if (painel !== "ajustes") {
      setLugarNaAbertura(null);
      setAlvoDoIndice(null);
    }
  }, [painel]);

  // O estilo da lista de referências fica pronto no worker logo que o trabalho abre (ou a norma muda):
  // ler o estilo da APA leva quase meio segundo, e assim a primeira Prévia não espera (parte 5a).
  useEffect(() => {
    try {
      motorDaLista.preparar(lerNorma.current().csl);
    } catch {
      // Sem a norma, a Prévia mostra o problema.
    }
  }, [nomeDaNorma]);

  // Alt+R: Referências; Alt+P: Prévia; Alt+O: as opções do bloco. A gaveta e o painel recebem o foco, e o Esc os fecha e
  // devolve o cursor ao texto (R2d-1, M-39). Com uma janela aberta na frente (como a do "@"), os atalhos esperam.
  useAtalhosDosPaineis({
    painel,
    alternar: (qual) => alternarPainelRef.current(qual),
    fechar: () => setPainel(null),
    devolverOCursor: () => comandos.current?.devolverOCursor(),
  });
  // O Esc da Prévia por cima do texto (R6e; R8d): ampliada, "Reduzir"; no lugar do texto (abaixo de 1200 px, mostrando a
  // Prévia), fecha; o cursor volta ao texto.
  const daPrevia = useRef({ ampliada: false, porCima: false });
  daPrevia.current = { ampliada: ampliacao !== null, porCima: painel === "previa" && previaNaJanela.vista === "previa" };
  // A troca "Texto | Prévia" (abaixo de 1200 px): mostrando a Prévia, o foco vai para a troca (o texto, escondido, não recebe o
  // que se digita); voltando ao texto, o cursor volta onde estava.
  const vistaAntes = useRef(previaNaJanela.vista);
  useEffect(() => {
    const antes = vistaAntes.current;
    vistaAntes.current = previaNaJanela.vista;
    if (previaNaJanela.vista === antes) return;
    const foco = focoNaTroca(antes, previaNaJanela.vista, !!document.activeElement?.closest?.(".previa"), document.activeElement === document.body);
    if (foco === "troca") document.querySelector<HTMLElement>('.previa .previa-troca [role="radio"][aria-checked="true"]')?.focus();
    else if (foco === "texto") comandos.current?.devolverOCursor();
  }, [previaNaJanela.vista]);
  useEffect(
    () =>
      ligarOEscDaPrevia({
        ampliada: () => daPrevia.current.ampliada,
        porCima: () => daPrevia.current.porCima,
        reduzir: reduzirAPrevia,
        fechar: () => setPainel(null),
        devolverOCursor: () => comandos.current?.devolverOCursor(),
      }),
    [],
  );
  const limiteDoZoom = useLimiteDoZoom();
  // Alt+M: o modo foco (não existe no Editor de modelo); Alt+V: o "Ver elementos"; Ctrl e +, − ou 0: o zoom do texto. Com uma janela aberta na frente, esperam.
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      if (document.querySelector('[aria-modal="true"]')) return;
      if (ehAtalhoDoFoco(ev) && !edicao) {
        ev.preventDefault();
        alternarModoFoco();
      } else if (ehAtalhoDeVerElementos(ev)) {
        ev.preventDefault();
        alternarVerElementos();
      }
      // O zoom do texto (R20b): o tamanho é só do texto na tela, e o programa inteiro não aumenta junto.
      const zoom = edicao ? null : zoomDoAtalho(ev);
      if (zoom === null) return;
      ev.preventDefault();
      if (zoom === 0) tamanhoNormalDoTexto();
      else if (zoom === 1) aumentarOTexto();
      else diminuirOTexto();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [edicao]);
  // Esc sai do foco (o ouvinte e o porquê da fase de captura estão em exibicao.ts).
  useEffect(() => ligarOEscDoFoco(), []);
  // Ctrl+, : as Configurações do trabalho, com o cursor na busca (17d-1). Se já estão abertas, o cursor volta à busca.
  useEffect(() => {
    if (edicao) return;
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDasConfiguracoes(ev)) return;
      const janelaAberta = document.querySelector<HTMLElement>(".janela-configuracoes");
      if (!janelaAberta && document.querySelector('[aria-modal="true"]')) return;
      ev.preventDefault();
      if (janelaAberta) janelaAberta.querySelector<HTMLInputElement>(".cfg-busca")?.focus();
      else setConfiguracoes({ assunto: "mais-usadas", buscar: true });
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [edicao]);
  // Alt+, : as Preferências do programa (R3d; R6h). Espera se há uma janela aberta na frente.
  useEffect(() => {
    if (edicao) return;
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDasPreferencias(ev) || document.querySelector('[aria-modal="true"]')) return;
      ev.preventDefault();
      setPreferencias(true);
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [edicao]);
  // Ctrl+O (R8f, linha 72; era Ctrl+N até a R24): "Novo trabalho…", como na tela Trabalhos. Espera se há uma janela aberta na frente; a do
  // navegador embutido nunca abre (janela/teclas-do-navegador.ts).
  useEffect(() => {
    if (edicao || !aoAbrirOutro) return;
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDeNovoTrabalho(ev)) return;
      ev.preventDefault();
      if (ev.repeat || document.querySelector('[aria-modal="true"]')) return;
      void pedirNovoTrabalhoRef.current();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, [edicao, aoAbrirOutro]);
  const abrirExportarRef = useRef<() => void>(() => {});
  // Alt+X ou Ctrl+P: a janela Exportar (6e), igual aos outros: espera se há uma janela aberta na frente.
  useEffect(() => {
    const aoApertar = (ev: KeyboardEvent) => {
      if (!ehAtalhoDeExportar(ev) || document.querySelector('[aria-modal="true"]')) return;
      ev.preventDefault();
      abrirExportarRef.current();
    };
    document.addEventListener("keydown", aoApertar);
    return () => document.removeEventListener("keydown", aoApertar);
  }, []);
  // Sobe quando as referências ou os ajustes mudam, para a gaveta se redesenhar (os dados ficam nos refs).
  const [versaoDosDados, setVersaoDosDados] = useState(0);
  // Sobe quando os dados ou a abertura mudam por uma tela que precisa se redesenhar.
  const [, setVersaoDaAbertura] = useState(0);
  // O que a lista de inserir (o menu Inserir, o "Inserir ▾" e a "/") pede à Abertura: pôr uma peça, ir até ela, abrir as escolhas (R8c).
  const [pedidoDaPeca, setPedidoDaPeca] = useState<{ n: number; pedido: PedidoDaAbertura } | null>(null);
  const pedirAAbertura = (pedido: PedidoDaAbertura) => setPedidoDaPeca((antes) => ({ n: (antes?.n ?? 0) + 1, pedido }));
  const pecasDaAberturaDeAgora = () => pecasDaAbertura(abertura.current, lerNorma.current().modelo, dados.current.tipo);
  // "Ir ao bloco" da Abertura: ela abre (começa recolhida) e a tela leva ao bloco.
  const [pedidoDeIr, setPedidoDeIr] = useState<{ bloco: number; n: number } | null>(null);
  // A janela de configurações (17d-1): o assunto aberto e se o cursor começa na busca.
  const [configuracoes, setConfiguracoes] = useState<{ assunto: AssuntoDasConfiguracoes; buscar: boolean; bloco?: { alvo: OpcoesDoBloco; modo: "todos" | "este" } } | null>(null);
  // Arquivo › "Preferências…" (R6h): a mesma janela do ícone da tela Trabalhos; "Sobre o Apud" abre dali.
  const [preferencias, setPreferencias] = useState<boolean | "texto">(false);
  const [sobre, setSobre] = useState(false);
  // Arquivo › "Novo trabalho…" e Ctrl+O (R8f): a janela "Novo trabalho" por cima do trabalho.
  const [novoTrabalho, setNovoTrabalho] = useState(false);
  const [pastaDosTrabalhos, setPastaDosTrabalhos] = useState("");
  useEffect(() => {
    if (!preferencias) return;
    let vivo = true;
    armazenamento.pasta().then(
      (p) => vivo && setPastaDosTrabalhos(p),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, [preferencias]);
  const [exportando, setExportando] = useState(false);
  // O PDF costuma sair rápido: o favo só aparece se a montagem demorar (marca/espera.ts).
  // A janela Exportar (6e): aberta ou não; "concluida" fecha a janela quando o arquivo foi salvo.
  const [oQueFalta, setOQueFalta] = useState<ResumoDoQueFalta | undefined>(undefined);
  /** Quantas citações apontam para uma obra apagada (W6), contadas ao abrir a janela Exportar. */
  const [citacoesApagadas, setCitacoesApagadas] = useState(0);
  const obrasQueExistem = () => new Set(referencias.current.map((r) => r.id));
  /** A coluna Referências mostra só as obras com "faltam dados" (R8f: o "Ver" da janela Exportar), até a coluna fechar. */
  const [soAsQueFaltam, setSoAsQueFaltam] = useState(false);
  // O filtro das obras com dados faltando (R8f) vale só até a coluna Referências fechar.
  useEffect(() => {
    if (painel !== "referencias") setSoAsQueFaltam(false);
  }, [painel]);
  const [janelaDeExportar, setJanelaDeExportar] = useState<{ formatoInicial: FormatoDeExportacao; markdownInicial: OpcoesDoMarkdownNaJanela; ultimos: Partial<Record<FormatoDeExportacao, ExportadoUmaVez>> } | null>(null);
  const [exportacaoConcluida, setExportacaoConcluida] = useState(false);
  const [exportado, setExportado] = useState<{ onde: string; salvo: string; aviso?: string } | null>(null);
  // A exportação que não se salvou (R6g): o aviso de erro diz o que fazer e oferece "Tentar de novo" com as mesmas escolhas.
  const [erroDeExportar, setErroDeExportar] = useState<{ texto: string; tentar?: { formato: FormatoDeExportacao; markdown?: OpcoesDoMarkdownNaJanela } } | null>(null);
  // R14b: a pergunta leva junto o nome do modelo de antes e a marca do passo da troca, para "Voltar" desfazê-la.
  const [trocaDeNorma, setTrocaDeNorma] = useState<{ pergunta: PerguntaDaTroca; nomeDeAntes: string; marca: number | null; modelo: ModeloResolvido } | null>(null);
  const manterDepoisDaTroca = useCallback(() => setTrocaDeNorma(null), []);

  // A "Última edição" (R9a, W9): só muda quando a pessoa mexe no trabalho; o que o Apud grava sozinho ao abrir (a conversão de
  // um arquivo antigo, o modelo de agora, uma obra juntada) leva a data de antes.
  const dataDaEdicao = useDataDaEdicao(arquivo, trabalho.modificadoEm);
  // As imagens já lidas de volta numa gravação: a leitura de volta não relê o texto delas a cada pausa (R0c-1).
  const imagensConferidas = useMemo(() => new WeakSet<Imagem>(), []);
  const salvamento = useMemo(
    () =>
      new SalvamentoAutomatico({
        // Um trabalho de versão antiga ganha uma cópia do arquivo de antes, antes da primeira gravação por cima (R0c-4).
        armazenamento: edicao ? semGravar(armazenamento) : convertidoDaVersao ? comCopiaAntesDeGravar(armazenamento, convertidoDaVersao) : armazenamento,
        arquivo,
        aoGuardarODeFora: (copia) =>
          avisar({
            texto: textoDoQueMudouPorFora(nomeSalvo.current),
            fica: true,
            ficaAoSair: true,
            ...(rodandoNoPrograma
              ? {
                  acoes: [
                    {
                      rotulo: "Mostrar na pasta",
                      aoClicar: () =>
                        void armazenamento
                          .pasta()
                          .then((raiz) => armazenamento.mostrarArquivo(caminhoNaPasta(raiz, copia)))
                          .catch((e: unknown) => avisar({ texto: `Não consegui mostrar o arquivo: ${(e as Error).message}.`, erro: true })),
                    },
                  ],
                }
              : {}),
          }),
        // Lido de volta antes de gravar (R0c-1, A-M3): o que não abriria não vai por cima do arquivo.
        conteudo: () =>
          escreverConferido(
            {
              ...trabalho,
              nome: nomeSalvo.current,
              modificadoEm: dataDaEdicao.atual,
              modelo: modeloAtual.current,
              ajustes: ajustes.current,
              documento: lerDocumento.current(),
            },
            imagensConferidas,
          ),
      }),
    // Um salvamento por trabalho aberto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [arquivo],
  );

  // O trabalho que não salva (R8b, linha 49): a primeira falha fica discreta, no pé; a terceira seguida mostra um aviso
  // que não some sozinho, com "Tentar agora" e "Salvar uma cópia em…". As contas moram em aviso-de-nao-salvar.ts.
  const avisosAntes = useRef(contagemDosAvisos());
  const avisoDeNaoSalvar = useMemo(() => new AvisoDeNaoSalvar(), [salvamento]);
  const tirarOAvisoDeNaoSalvar = useRef<(() => void) | null>(null);
  /** Sobe a cada gravação que a pessoa pediu e deu certo (Ctrl+S): o ponto do "Salvo" pulsa de novo. */
  const [pulsoDoSalvo, setPulsoDoSalvo] = useState(0);
  const fazerComOAvisoDeNaoSalvar = (o: OQueFazerComOAviso) => {
    if (!o || edicao) return;
    tirarOAvisoDeNaoSalvar.current?.();
    tirarOAvisoDeNaoSalvar.current = null;
    if (o.tipo === "tirar") return;
    // Fechado no ✕, o aviso só volta depois de o trabalho ter salvado; fechado por "Tentar agora", volta na próxima falha.
    let pelaAcao = false;
    const acoes: AcaoDoAviso[] = [
      {
        rotulo: "Tentar agora",
        aoClicar: () => {
          pelaAcao = true;
          void salvarAPedido();
        },
      },
    ];
    if (armazenamento.salvarCopiaEm)
      acoes.push({
        rotulo: "Salvar uma cópia em…",
        aoClicar: () => {
          pelaAcao = true;
          void salvarUmaCopia();
        },
      });
    tirarOAvisoDeNaoSalvar.current = avisar({
      texto: o.texto,
      erro: true,
      acoes,
      aoSumir: () => {
        tirarOAvisoDeNaoSalvar.current = null;
        avisoDeNaoSalvar.aoSair(!pelaAcao);
      },
    });
  };
  const fazerComOAvisoRef = useRef(fazerComOAvisoDeNaoSalvar);
  fazerComOAvisoRef.current = fazerComOAvisoDeNaoSalvar;
  /** Ctrl+S e "Tentar agora" (R8b, linha 50): grava na hora; se falhar, o aviso aparece já na primeira vez. */
  const salvarAPedido = () =>
    salvamento.salvarAgora().then(
      () => setPulsoDoSalvo((n) => n + 1),
      () => fazerComOAvisoRef.current(avisoDeNaoSalvar.aoFalharAPedido(salvamento.situacao)),
    );
  const salvarAPedidoRef = useRef(salvarAPedido);
  salvarAPedidoRef.current = salvarAPedido;
  /**
   * Antes de "Novo trabalho…", "Duplicar" e "Mostrar na pasta" (R8f): grava o trabalho na hora. Se não gravar, a pessoa
   * fica no trabalho, com o aviso "O trabalho não está sendo salvo" (R8b), e a ação não acontece.
   */
  const salvarAntes = async () => {
    await nomeDecidido();
    return salvarAntesDe(
      () => salvamento.salvarAgora(),
      () => fazerComOAvisoRef.current(avisoDeNaoSalvar.aoFalharAPedido(salvamento.situacao)),
    );
  };
  /** "Salvar uma cópia em…": o .apud inteiro, como seria gravado, onde a pessoa escolher. */
  const salvarUmaCopia = async () => {
    let conteudo: string;
    try {
      conteudo = salvamento.montar();
    } catch (e) {
      avisar({ texto: `Não consegui montar a cópia: ${(e as Error).message}.`, erro: true });
      return;
    }
    try {
      const onde = await armazenamento.salvarCopiaEm!(`${nomeSalvo.current.trim() || "Trabalho sem título"}.apud`, conteudo);
      if (!onde) return;
      // A pessoa tem a cópia: o aviso só volta se o trabalho salvar e parar de novo.
      avisoDeNaoSalvar.aoSair(true);
      avisar({ texto: `Cópia salva em ${onde}.` });
    } catch (e) {
      const mensagem = (e as Error).message;
      avisar({ texto: `Não consegui salvar a cópia. ${motivoDaFalha(mensagem) ?? mensagem.charAt(0).toUpperCase() + mensagem.slice(1) + "."}`, erro: true });
    }
  };

  useEffect(() => {
    salvamento.comecar();
    const parar = salvamento.ouvir((s) => {
      setSituacao(s);
      setProblema((antes) => problemaDepoisDe(s, antes));
      fazerComOAvisoRef.current(avisoDeNaoSalvar.aoMudar(s));
    });
    // Ao fechar o programa: grava o que faltar. Se não conseguir, não deixa fechar sem avisar (sair.ts).
    // (O documento de exemplo do Editor de modelo não é gravado: quem pergunta é o editor.)
    const desregistrar = edicao ? () => {} : registrarAntesDeSair(async () => {
      try {
        await decisaoDoNome.current.ateAPergunta;
        await salvamento.salvarAgora();
        return null;
      } catch (e) {
        return (e as Error).message;
      }
    });
    // O aviso de fechar sem perder (o trabalho e, desde a R0c-4, a biblioteca) aparece na faixa desta tela.
    const pararDeAvisar = registrarAvisoAoSair(setProblema);
    return () => {
      parar();
      desregistrar();
      pararDeAvisar();
      salvamento.encerrar();
      // As ações dos avisos que este trabalho mostrou ("Desfazer") mexeriam num trabalho que não está mais na tela (R17a).
      tirarOsAvisosDesde(avisosAntes.current);
      // Fora do trabalho, o aviso de que ele não salva não fica na tela.
      tirarOAvisoDeNaoSalvar.current?.();
      tirarOAvisoDeNaoSalvar.current = null;
    };
  }, [salvamento]);

  // Ctrl+S (R8b, linha 50): salva na hora e o ponto do "Salvo" pulsa, sem aviso. Nunca abre a janela de salvar do
  // navegador embutido. Vale também com uma janela aberta na frente: salvar não mexe em nada da tela.
  useCtrlSDoTrabalho(!edicao, () => void salvarAPedidoRef.current());

  /** O trabalho mudou: depois de um gesto da pessoa, a "Última edição" passa a ser agora (R9a, W9). */
  const mudouPelaPessoa = () => {
    dataDaEdicao.mudou();
    salvamento.houveMudanca();
  };

  // O modelo de agora entrou sozinho (só o que não muda o PDF): grava a cópia nova, com a data de antes (R9a, W9).
  useEffect(() => {
    if (atualizadoAoAbrir) salvamento.houveMudanca();
  }, [atualizadoAoAbrir, salvamento]);

  // O nome do alto (R14d). A troca é decidida depois de ler a pasta e, com o nome de outro trabalho, depois da resposta da
  // pessoa: quem sai do trabalho nesse meio-tempo espera (`nomeDecidido`). Fechar o programa espera só até a pergunta.
  const { perguntar: perguntarDoNome, janela: perguntaDoNome } = usePerguntaDoNome();
  const decisaoDoNome = useRef<{ fim: Promise<void>; ateAPergunta: Promise<void> }>({ fim: Promise.resolve(), ateAPergunta: Promise.resolve() });
  const nomeDecidido = async () => {
    await decisaoDoNome.current.fim;
    await semTrocaDeNome();
  };
  const confirmarNome = () => {
    const limpo = nomeArrumado(nome);
    if (!limpo) {
      setNome(nomeSalvo.current);
      return;
    }
    if (limpo === nomeSalvo.current) return;
    setNome(limpo);
    let perguntou = () => {};
    const ateAPergunta = new Promise<void>((r) => (perguntou = r));
    const fim = decisaoDoNome.current.fim.then(() => trocarONome(limpo, perguntou)).finally(perguntou);
    decisaoDoNome.current = { fim, ateAPergunta };
  };
  const trocarONome = async (limpo: string, perguntou: () => void) => {
    const este = { arquivo: salvamento.arquivo, nome: nomeSalvo.current, criadoEm: trabalho.criadoEm };
    try {
      const { outros, livre } = await conferirONome(este, limpo);
      if (outros.length) perguntou();
      const resposta = outros.length ? await perguntarDoNome({ nome: limpo, livre, quantos: outros.length }) : "renomear";
      if (resposta === "substituir") avisarQueSubstituiu(await substituirOTrabalho(este, limpo, outros[0]), limpo);
      else if (resposta !== "cancelar") {
        const para = resposta === "manter" ? livre : limpo;
        if (para !== este.nome) await renomearOTrabalho(este, para);
      }
    } catch (e) {
      setProblema(`Não consegui trocar o nome do trabalho: ${(e as Error).message}.`);
    }
    // O que valeu: o nome novo, ou o de antes (cancelou, ou não deu).
    setNome(nomeSalvo.current);
  };
  // Quem troca o nome deste trabalho (o campo do alto e o "Desfazer" de um aviso) passa por aqui: o arquivo muda na fila do
  // salvamento, e o que se escreve no meio vai para o arquivo certo.
  useEffect(() => {
    if (edicao) return;
    return registrarTrabalhoAberto({
      get arquivo() {
        return salvamento.arquivo;
      },
      preparar: async () => {},
      renomearArquivo: async (para, voltando) => {
        const antes = salvamento.arquivo;
        const depois = await salvamento.renomear(para, !voltando);
        moverOsRascunhos(lugarDoTrabalho(trabalho.criadoEm, antes), lugarDoTrabalho(trabalho.criadoEm, depois));
        setArquivoDoRascunho(depois);
        return depois;
      },
      gravarNome: async (para, voltar) => {
        const nomeDeAntes = nomeSalvo.current;
        const antes = dataDaEdicao.atual;
        nomeSalvo.current = para;
        if (voltar) dataDaEdicao.voltar(voltar.depois, voltar.antes);
        else dataDaEdicao.mudou();
        const depois = dataDaEdicao.atual;
        salvamento.houveMudanca();
        try {
          await salvamento.salvarAgora();
        } catch (e) {
          nomeSalvo.current = nomeDeAntes;
          dataDaEdicao.voltar(depois, antes);
          throw e;
        }
        setNome(para);
        return { antes, depois };
      },
    });
    // Um registro por trabalho aberto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salvamento]);

  /** Abre a janela Exportar, no último formato que a pessoa escolheu. */
  const abrirExportar = () => {
    if (exportando) return;
    setExportacaoConcluida(false);
    setJanelaDeExportar({ formatoInicial: lerFormatoDeExportacao(), markdownInicial: lerOpcoesDoMarkdown(), ultimos: lerLembrancaDeExportar(salvamento.arquivo).ultimo });
    // R8f (linha 55): quantas obras deste trabalho têm a etiqueta "faltam dados" (a mesma conta da coluna Referências).
    setOQueFalta(undefined);
    // Só as obras que saem no que se exporta (R9b, W19): a "ainda não citada" não entra na conta.
    void resumirOQueFalta(obrasQueSaem(referencias.current, textoDe(lerDocumento.current()), obrasSemCitacao.current ?? {}), estiloDoForm).then(setOQueFalta, () => setOQueFalta(undefined));
    // W6: as citações que apontam para uma obra apagada (saem como "(referência apagada)" em todos os formatos).
    setCitacoesApagadas(comandos.current?.citacoesApagadas(obrasQueExistem()) ?? 0);
  };
  /** "Ver" da linha das citações de obra apagada: a janela fecha e o cursor vai para a primeira delas. */
  const verCitacoesApagadas = () => {
    setJanelaDeExportar(null);
    comandos.current?.irParaCitacaoApagada(obrasQueExistem());
  };
  /** "Ver" da linha das obras com dados faltando: a janela fecha, e a coluna Referências mostra só essas obras. */
  const verObrasComFalta = () => {
    setJanelaDeExportar(null);
    setSoAsQueFaltam(true);
    setPainel("referencias");
  };
  abrirExportarRef.current = abrirExportar;
  const fecharExportar = useCallback(() => setJanelaDeExportar(null), []);
  const arquivosDoMarkdownDoTrabalho = useCallback((citacoes: OpcoesDoMarkdownNaJanela["citacoes"]) => arquivosDoMarkdown(lerDocumento.current(), citacoes), []);
  const avisosDaExportacao = useCallback((f: FormatoDeExportacao) => avisosDoFormato(f, lerDocumento.current(), lerNorma.current().modelo), []);

  const exportar = async (formato: FormatoDeExportacao, markdown?: OpcoesDoMarkdownNaJanela) => {
    setExportando(true);
    setProblema(null);
    setExportado(null);
    setErroDeExportar(null);
    const descricao = descricaoDoFormato(formato);
    // O Apud lembra onde este trabalho foi exportado por último: a janela "Salvar como" começa lá (R3e; R6g).
    const pasta = lerLembrancaDeExportar(salvamento.arquivo).pasta;
    /** O que só se soube ao montar as páginas (uma equação que saiu menor, R27a-1). */
    let depoisDeMontar = "";
    /** O arquivo foi salvo em `onde`: vira o último do formato, e o aviso do canto de baixo diz onde. */
    const salvou = (onde: string | null) => {
      if (!onde) return;
      lembrarExportado(salvamento.arquivo, formato, onde);
      setExportado({ onde, salvo: descricao.salvo, ...(depoisDeMontar ? { aviso: depoisDeMontar } : {}) });
      setExportacaoConcluida(true);
    };
    try {
      // O mesmo caminho do "Exportar…" do ⋯ da tela Trabalhos (R6h): o arquivo sai igual pelos dois.
      salvou(await montarESalvar({ formato, doc: lerDocumento.current(), norma: lerNorma.current(), titulo: nomeSalvo.current, ...(markdown ? { markdown } : {}), pasta, aoMontar: (aviso) => (depoisDeMontar = aviso) }, armazenamento));
    } catch (e) {
      // Um arquivo aberto no Word, por exemplo: o aviso diz o que fazer e só some pelo ✕.
      setErroDeExportar({ texto: mensagemDoErroDeExportar(formato, e, lerDocumento.current()), tentar: { formato, ...(markdown ? { markdown } : {}) } });
      setJanelaDeExportar(null);
    } finally {
      setExportando(false);
    }
  };

  // Os modelos que o trabalho pode usar (4b-1): os do Apud e os da pessoa. O do
  // trabalho entra mesmo quando não está mais na pasta (apagado, ou mandado por outra pessoa).
  const modelos = useModelos();
  const opcoes = useMemo(() => {
    const lista = opcoesDeModelo(modelos?.doApud ?? [], modelos?.daPessoa ?? []);
    const atual = modeloAtual.current;
    return lista.some((o) => o.id === atual.identificacao.id)
      ? lista
      : [...lista, { id: atual.identificacao.id, nome: `${atual.identificacao.nome} (só neste trabalho)`, grupo: "pessoa" as const, modelo: atual }];
    // O nome do modelo muda quando o trabalho troca de modelo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelos, nomeDaNorma]);
  const [salvarComoModelo, setSalvarComoModelo] = useState(false);
  // "O modelo mudou" (4b-3): a pergunta que veio ao abrir, a janela aberta e o aviso do que foi decidido.
  const [modeloMudou, setModeloMudou] = useState(perguntaDoModelo);
  const [mudouAberta, setMudouAberta] = useState(false);
  // O que a pessoa já decidiu em cada linha da pergunta, e a cópia do modelo de antes da primeira decisão (as contas partem dela).
  const [decisoesDoModelo, setDecisoesDoModelo] = useState<Record<number, DecisaoDaMudanca>>({});
  const origemDoModelo = useRef<{ modelo: ModeloResolvido; ajustes: typeof trabalho.ajustes } | null>(null);
  const marcaDoModelo = useRef<HTMLButtonElement>(null);
  /** Depois de um colar com o que não veio: abre a janela do que não veio (o menu Editar a oferece; R6a). */
  const [verOQueNaoVeio, setVerOQueNaoVeio] = useState<(() => void) | null>(null);
  const [avisoDoModelo, setAvisoDoModelo] = useState<string | null>(null);

  // A pergunta e as decisões também em refs: a configuração do trabalho é lida na hora (o Ctrl+Z a guarda inteira; R6k-2).
  const perguntaAgora = useRef(perguntaDoModelo);
  const decisoesAgora = useRef<Record<number, DecisaoDaMudanca>>({});

  /** Como a configuração do trabalho está agora: o que o Ctrl+Z guarda (R6k-2). */
  const lerConfiguracao = (): EstadoDaConfiguracao => ({
    tipo: "trabalho",
    modelo: modeloAtual.current,
    ajustes: ajustes.current,
    pergunta: perguntaAgora.current,
    decisoes: decisoesAgora.current,
    origem: origemDoModelo.current,
    atalhos: atalhos.current,
  });
  /** A lista de atalhos mudou: as fórmulas da Abertura, que não são do histórico do texto, e tudo o que está à vista acompanham. */
  const porOsAtalhos = (novos: readonly Atalho[], reescrever?: Reescrita) => {
    atalhos.current = novos;
    abertura.current = comAMudanca(abertura.current, reescrever, novos);
    // R27e-3: as do título do trabalho também.
    dados.current = comAMudanca(dados.current, reescrever, novos);
    // O título do começo do texto muda com ele, antes das outras fórmulas do texto: assim ele continua igual ao dos Dados.
    titulos.mudarOTitulo(tituloPorExtenso(dados.current), tituloPorExtensoEmTrechos(dados.current));
    avisarOsAtalhos(reescrever ?? null);
    setVersaoDaAbertura((v) => v + 1);
  };
  /**
   * Põe a configuração do trabalho na tela: a mudança da pessoa e a que o Ctrl+Z devolve passam por aqui. A norma, a barra,
   * o ⚙, a Prévia, "Diferente da norma" e o salvamento acompanham na hora.
   */
  const porConfiguracao = (e: EstadoDaConfiguracao) => {
    const outroModelo = e.modelo !== modeloAtual.current;
    modeloAtual.current = e.modelo;
    ajustes.current = e.ajustes;
    origemDoModelo.current = e.origem;
    perguntaAgora.current = e.pergunta;
    decisoesAgora.current = e.decisoes;
    if (e.atalhos !== atalhos.current || e.reescrita) porOsAtalhos(e.atalhos, e.reescrita);
    setModeloMudou(e.pergunta);
    setDecisoesDoModelo(e.decisoes);
    if (!e.pergunta) setMudouAberta(false);
    norma.current = null;
    if (outroModelo) setNomeDaNorma(e.modelo.identificacao.nome);
    aparencia.mudar(rotuloDaLista());
    avisarTitulos();
    depoisDeMudarOsDados();
  };
  /** O histórico do editor (R6k-2): sem editor ainda, a mudança vale sem entrar no Ctrl+Z. */
  const historicoDoEditor = (): GuardarNoHistorico | null => {
    const c = comandos.current;
    return c ? (antes, fazer, junto) => c.mudarConfiguracao(antes, fazer, edicao ? geracaoDaEdicao.current : undefined, junto) : null;
  };
  const configuracao = useMemo(
    () => new ConfiguracaoDoTrabalho({ ler: () => lerConfiguracaoRef.current(), por: (e) => porConfiguracaoRef.current(e), historico: () => historicoDoEditorRef.current(), estilos: estilosEmbutidos }),
    [],
  );
  mudarAtalhos.current = (m) => void configuracao.mudarOsAtalhos(m);
  const lerConfiguracaoRef = useRef(lerConfiguracao);
  lerConfiguracaoRef.current = lerConfiguracao;
  const porConfiguracaoRef = useRef(porConfiguracao);
  porConfiguracaoRef.current = porConfiguracao;
  const historicoDoEditorRef = useRef(historicoDoEditor);
  historicoDoEditorRef.current = historicoDoEditor;

  const trocarNorma = (id: string) => {
    if (id === modeloAtual.current.identificacao.id) return;
    const escolhido = opcoes.find((o) => o.id === id)?.modelo;
    if (escolhido) usarModelo(escolhido);
  };

  /** O trabalho passa a usar outro modelo (o do Apud, um da pessoa, ou o que acabou de ser salvo). É um passo do Ctrl+Z. */
  const usarModelo = (m: ModeloResolvido, perguntar = true, novosAjustes?: typeof trabalho.ajustes) => {
    const nomeDeAntes = modeloAtual.current.identificacao.nome;
    // O título do trabalho no começo do texto (R14h; titulo-na-troca.ts). Salvar o trabalho como modelo (`perguntar` falso) não
    // mexe no texto.
    const r = configuracao.trocarModelo(m, novosAjustes, perguntar ? oQueSaiNaTroca(m, dados.current) : undefined);
    if (!r.ok) return setProblema(`Não consegui trocar o modelo: ${r.erro}.`);
    // A norma é um ponto de partida: nada sai da Abertura sozinho. A pergunta diz o que a nova norma não pede e o que ela põe de início.
    const pergunta = perguntar ? perguntaDaTroca(abertura.current, m, dados.current.tipo, { dados: dados.current, texto: lerBlocos() }) : null;
    if (perguntar) setTrocaDeNorma(pergunta && { pergunta, nomeDeAntes, marca: r.marca, modelo: m });
  };

  /**
   * A pessoa decidiu sobre o que o modelo mudou (R6k): uma linha de cada vez, na janelinha, e vale na hora. Cada decisão refaz a
   * conta a partir da cópia do modelo como estava quando a pergunta chegou: as linhas em "Atualizar" entram, as outras ficam como
   * estavam. Com todas decididas, a pergunta acaba e a marca some. Desde a R6k-2, cada decisão é um passo do Ctrl+Z (desfazer traz
   * de volta a pergunta e a marca), e o "Desfazer" do aviso desfaz só ela.
   */
  const decidirModeloMudou = (novas: Record<number, DecisaoDaMudanca>) => {
    if (!perguntaAgora.current) return;
    const r = configuracao.decidir(novas, trabalho);
    if (!r.ok) {
      setMudouAberta(false);
      setProblema(`Não consegui aplicar as mudanças do modelo: ${r.erro}.`);
      return;
    }
    const { completo, atualizadas, linhas, saidas } = r;
    const frase = completo
      ? atualizadas === linhas
        ? "As mudanças do modelo foram aplicadas neste trabalho."
        : atualizadas === 0
          ? "O trabalho continua como estava. O programa não vai perguntar de novo sobre estas mudanças."
          : `Foram atualizadas ${atualizadas} de ${frasePorQuantidade(linhas)}. As outras ficam como estavam, e o programa não vai perguntar de novo sobre elas.`
      : `${atualizadas} de ${frasePorQuantidade(linhas)} atualizadas.`;
    avisar({
      texto: frase + (saidas ? ` ${saidas === 1 ? "Uma escolha sua saiu" : `${saidas} escolhas suas saíram`} porque o modelo não ${saidas === 1 ? "a aceita" : "as aceita"} mais.` : ""),
      acoes: r.marca === null ? [] : [{ rotulo: "Desfazer", aoClicar: () => desfazerDoAviso(r.marca!) }],
    });
  };
  const decidirTudoDoModelo = (decisao: DecisaoDaMudanca) => {
    const pergunta = perguntaAgora.current;
    if (!pergunta) return;
    decidirModeloMudou(Object.fromEntries(linhasDoModeloMudou(pergunta.mudou).map((_, i) => [i, decisao])));
  };
  // O Ctrl+Z fora do texto (R6k-2; teclas-do-historico.ts). Com a janela Configurações aberta, ele anda só pelo que mudou
  // desde que ela abriu: a marca do primeiro passo dela fica guardada enquanto ela está aberta.
  const marcaDaJanela = useRef<number | null>(null);
  const configuracoesAbertas = configuracoes !== null;
  useEffect(() => {
    marcaDaJanela.current = configuracoesAbertas ? ultimaMarca() + 1 : null;
  }, [configuracoesAbertas]);
  const andarPeloHistorico = (destino: "historico" | "janela", acao: "desfazer" | "refazer", comFoco = false) => {
    const c = comandos.current;
    if (!c) return;
    if (destino === "janela") {
      if (marcaDaJanela.current !== null) c.andarNaJanela(acao, marcaDaJanela.current);
    } else c[acao](comFoco);
  };
  const andarPeloHistoricoRef = useRef(andarPeloHistorico);
  andarPeloHistoricoRef.current = andarPeloHistorico;
  useEffect(() => ligarAsTeclasDoHistorico((destino, acao) => andarPeloHistoricoRef.current(destino, acao)), []);

  /** O "Desfazer" de um aviso de configuração: só a mudança dele, e só se ela ainda for a última (R6k-2). */
  const desfazerDoAviso = (marca: number) => {
    if (!comandos.current?.desfazerOPasso(marca)) avisar({ texto: FRASE_DO_DESFAZER_RECUSADO });
  };

  /** No Editor de modelo: o modelo mudou (uma regra, Salvar). O texto de exemplo se refaz com ele. */
  const trocarCopiaDoModelo = (m: ModeloResolvido) => {
    modeloAtual.current = m;
    // O exemplo mostra o nome, o curso e a cidade que o modelo traz (4b-6c).
    const doModelo = m.dadosDaInstituicao;
    if (doModelo) dados.current = { ...dados.current, ...Object.fromEntries((["instituicao", "curso", "cidade"] as const).filter((c) => doModelo[c]).map((c) => [c, doModelo[c]])) };
    norma.current = null;
    aparencia.mudar(rotuloDaLista());
    avisarTitulos();
    depoisDeMudarOsDados();
  };
  // O modelo do Editor de modelo, como a tela o viu por último, e a geração das regras no Ctrl+Z (R6k-2): "Salvar"
  // zera o histórico das regras (o do texto de exemplo continua).
  const ultimoDaEdicao = useRef(edicao?.lerModelo());
  const marcoDaEdicao = useRef(edicao?.marco);
  const geracaoDaEdicao = useRef<GeracaoDosPassos>({ valida: true });
  useEffect(() => {
    if (!edicao) return;
    const agora = edicao.lerModelo();
    if (edicao.marco !== marcoDaEdicao.current) {
      marcoDaEdicao.current = edicao.marco;
      geracaoDaEdicao.current = zerarGeracao(geracaoDaEdicao.current);
      ultimoDaEdicao.current = agora;
      trocarCopiaDoModelo(edicao.modelo);
      return;
    }
    if (agora === ultimoDaEdicao.current) return;
    // O modelo mudou por fora da tela (os dados da instituição, a logo, o estilo): também é um passo do Ctrl+Z.
    const antes: EstadoDaEdicao = { tipo: "modelo", modelo: ultimoDaEdicao.current! };
    ultimoDaEdicao.current = agora;
    const fazer = () => {
      trocarCopiaDoModelo(edicao.modelo);
      return { tipo: "modelo", modelo: agora } satisfies EstadoDaEdicao;
    };
    const guardar = historicoDoEditor();
    if (guardar) guardar(antes, fazer);
    else fazer();
  }, [edicao?.modelo, edicao?.marco]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Fonte nova ou editada (o código é o mesmo). O PDF e as citações se refazem.
   * Desde a 5e, a obra vai também para a biblioteca da pessoa (mudar num
   * trabalho muda a biblioteca; os outros trabalhos que a usam recebem a
   * correção ao abrir), menos a travada, ou com o trabalho travado (R3g-2). O
   * formulário não conhece a ligação: ela vem da obra de antes. O documento de
   * exemplo do Editor de modelo não mexe na biblioteca.
   */
  const salvarReferencia = (nova: Referencia) => {
    const antes = referencias.current.find((x) => x.id === nova.id);
    const comLigacao = antes?.biblioteca && !nova.biblioteca ? { ...nova, biblioteca: antes.biblioteca } : nova;
    const r = edicao ? comLigacao : gravarDoTrabalho(bibliotecaDaPessoa, comLigacao, trabalho.criadoEm, referencias.current, undefined, !!travadasEm.current);
    referencias.current = antes ? referencias.current.map((x) => (x.id === r.id ? r : x)) : [...referencias.current, r];
    depoisDeMudarOsDados();
    // "Salvar" fica no formulário: a correção vai para os outros trabalhos que usam a obra, e o aviso diz quais (M-49).
    if (!edicao && r.biblioteca && corrigiuNaBiblioteca(antes, r)) {
      const codigo = r.biblioteca.codigo;
      void lerOsTrabalhosDaPasta(listaDosTrabalhos).then(
        (trabalhos) => {
          const b = bibliotecaDaPessoa.atual();
          const frase = b ? fraseDaCorrecao(outrosQueUsam(b, trabalhos, codigo, salvamento.arquivo)) : null;
          if (frase) avisar({ texto: frase });
        },
        () => {},
      );
    }
  };

  /**
   * "Ignorar os dados que faltam" no ⋯ da obra (R11b): a obra ganha a marca em tudo o que falta agora e é gravada como no
   * Salvar do formulário (a biblioteca e os outros trabalhos recebem a mudança; a obra travada fica com ela só aqui). O
   * "Desfazer" do aviso tira só essas marcas.
   */
  const ignorarOQueFalta = (obra: Referencia, faltam: DadoQueFalta[]) =>
    ignorarOQueFaltaComAviso(obra, faltam, (mudar) => {
      const atual = referencias.current.find((x) => x.id === obra.id);
      if (atual) salvarReferencia(mudar(atual));
      return !!atual;
    });

  /** As citações dessa fonte continuam no texto: o motor as marca como referência apagada. */
  const apagarReferencia = (id: string) => {
    referencias.current = referencias.current.filter((x) => x.id !== id);
    obrasSemCitacao.current = marcasDasQueExistem(obrasSemCitacao.current, referencias.current.map((x) => x.id));
    foraDaLista.current = foraDaLista.current?.filter((x) => x !== id);
    depoisDeMudarOsDados();
  };

  /** "Usar neste trabalho" na aba Biblioteca da gaveta: a obra entra aqui, ligada à da biblioteca. */
  const trazerDaBiblioteca = (obra: Referencia) => {
    referencias.current = [...referencias.current, obra];
    depoisDeMudarOsDados();
  };

  // ---- travar e destravar as obras (R6j; R3g-2, pendência 12) ----------------------------------------------------

  /** A janela "Destravar" aberta: as obras que mudaram na Biblioteca e quais vão ser destravadas (todas, sem `quais`). */
  const [destravando, setDestravando] = useState<{ linhas: LinhaDaObraQueMudou[]; outras: number; quais?: ReadonlySet<string> } | null>(null);

  /** Travar não pergunta e não perde nada: o aviso tem "Desfazer" (R3c). */
  const travarAsObras = () => {
    mudarObrasTravadasEm(new Date().toISOString());
    mudouPelaPessoa();
    mudancas.dispatchEvent(new Event("mudou"));
    avisar({ texto: "As obras deste trabalho estão travadas.", acoes: [{ rotulo: "Desfazer", aoClicar: () => aplicarODestravar({}, undefined) }] });
  };

  /** Destravar é sempre pedido: mostra o que mudou na Biblioteca; sem nada mudado, destrava direto. */
  const pedirODestravar = (quais?: ReadonlySet<string>) => {
    const b = bibliotecaDaPessoa.atual();
    if (!b) {
      avisar({ texto: "A Biblioteca não abriu, e as obras continuam travadas. Tente de novo daqui a pouco.", erro: true });
      return;
    }
    const mostrar = oQueMostrarAoDestravar(b, referencias.current, quais);
    if (!mostrar.length) return aplicarODestravar({}, quais);
    const vaoDestravar = referencias.current.filter((r) => podeTravar(r) && (!quais || quais.has(r.id))).length;
    setDestravando({ linhas: linhasDasObrasQueMudaram(mostrar, referencias.current), outras: Math.max(0, vaoDestravar - mostrar.length), quais });
  };

  /**
   * Destrava (R6j): cada obra escolhida recebe os dados da Biblioteca; a que continua travada fica com a cópia e a base
   * de agora. Depois, as obras se ligam de novo: uma juntada que esperava o destravar troca a obra também no texto aberto
   * (antes, uma cópia do arquivo vai para "Cópias de segurança").
   */
  const aplicarODestravar = async (escolhas: Record<string, EscolhaAoDestravar>, quais: ReadonlySet<string> | undefined) => {
    setDestravando(null);
    const b = bibliotecaDaPessoa.atual();
    const destravadas = b ? destravarObras(b, referencias.current, escolhas, quais) : referencias.current.map((r) => (quais && !quais.has(r.id) ? r : r.biblioteca?.travada ? { ...r, biblioteca: { ...r.biblioteca, travada: undefined } } : r));
    if (!quais) mudarObrasTravadasEm(undefined);
    const ligado = b ? bibliotecaDaPessoa.mudar((bib) => { const l = ligarAoAbrir(bib, { criadoEm: trabalho.criadoEm, referencias: destravadas, travado: !!travadasEm.current }, new Date().toISOString()); return { biblioteca: l.biblioteca, valor: l }; })?.valor : null;
    const trocas = ligado?.trocas ?? {};
    if (Object.keys(trocas).length) {
      try {
        await armazenamento.guardarCopia(salvamento.arquivo, VERSAO_DO_ARQUIVO);
      } catch (e) {
        avisar({ texto: `Não consegui guardar a cópia do trabalho antes de juntar as obras (${(e as Error).message}). As obras foram destravadas, e as juntadas esperam a próxima vez.`, erro: true });
        referencias.current = destravadas;
        depoisDeMudarOsDados();
        return;
      }
      comandos.current?.trocarObras(trocas);
      abertura.current = trocarNoValor(abertura.current, trocas);
      const marcas = trocarAsMarcasDoTrabalho({ obrasSemCitacao: obrasSemCitacao.current, foraDaLista: foraDaLista.current }, trocas);
      obrasSemCitacao.current = marcas.obrasSemCitacao;
      foraDaLista.current = marcas.foraDaLista;
      referencias.current = (ligado?.referencias ?? destravadas).filter((r) => !trocas[r.id]);
      setVersaoDaAbertura((v) => v + 1);
    } else referencias.current = [...(ligado?.referencias ?? destravadas)];
    depoisDeMudarOsDados();
    const juntadas = Object.keys(trocas).length;
    avisar({ texto: `${quais?.size === 1 ? "A obra foi destravada." : "As obras foram destravadas."}${juntadas ? ` ${juntadas === 1 ? "Uma obra juntada na Biblioteca virou uma só também neste trabalho." : `${juntadas} obras juntadas na Biblioteca viraram uma só também neste trabalho.`}` : ""}` });
  };

  /** O cadeado de uma obra: fechar trava (com "Desfazer"); abrir pede o destravar dela. */
  const travarAObra = (id: string, travar: boolean) => {
    if (!travar) return pedirODestravar(new Set([id]));
    referencias.current = referencias.current.map((r) => (r.id === id ? travarObra(r) : r));
    depoisDeMudarOsDados();
    avisar({
      texto: "A obra está travada.",
      acoes: [
        {
          rotulo: "Desfazer",
          aoClicar: () => {
            referencias.current = referencias.current.map((r) => (r.id === id && r.biblioteca?.travada ? { ...r, biblioteca: { ...r.biblioteca, travada: undefined } } : r));
            depoisDeMudarOsDados();
          },
        },
      ],
    });
  };

  /** "Pôr na biblioteca" (R6j): a obra "só neste trabalho" volta a ela, com o código de antes. */
  const porAObraNaBiblioteca = (id: string) => {
    const r = referencias.current.find((x) => x.id === id);
    if (!r) return;
    const feito = bibliotecaDaPessoa.mudar((b) => {
      const p = porNaBiblioteca(b, r, new Date().toISOString());
      return { biblioteca: p.biblioteca, valor: p.obra };
    });
    if (!feito) return void avisar({ texto: "A Biblioteca não abriu. Tente de novo daqui a pouco.", erro: true });
    referencias.current = referencias.current.map((x) => (x.id === id ? feito.valor : x));
    depoisDeMudarOsDados();
    avisar({ texto: "A obra voltou para a Biblioteca." });
  };

  /** As obras trazidas de um arquivo (5f-4b) entram no trabalho, todas de uma vez (uma só conta da lista e do PDF). */
  const trazerVariasDaBiblioteca = (obras: Referencia[]) => {
    referencias.current = [...referencias.current, ...obras];
    depoisDeMudarOsDados();
  };

  /**
   * Colar levando a obra (R6j, M-17): as obras que a citação colada de outro trabalho leva entram aqui (e na biblioteca,
   * as que faltam), sem pergunta. O "Desfazer" do aviso as tira de novo.
   */
  const receberObrasDoColar = (levadas: Referencia[]): ObrasDoColar => {
    const r = receberDoColar(edicao ? null : bibliotecaDaPessoa, levadas, referencias.current, trabalho.criadoEm);
    if (!r.novas.length) return { trocas: r.trocas };
    trazerVariasDaBiblioteca(r.novas);
    const ids = new Set(r.novas.map((x) => x.id));
    return {
      trocas: r.trocas,
      aviso: avisoDasObrasColadas(r.novas, r.criadasNaBiblioteca),
      desfazer: () => {
        referencias.current = referencias.current.filter((x) => !ids.has(x.id));
        if (!edicao) desfazerDoColar(bibliotecaDaPessoa, r.criadasNaBiblioteca);
        depoisDeMudarOsDados();
      },
    };
  };

  /** O trabalho como está na tela, para a coluna Anotações e para os trechos do "@" (R15d). */
  const trabalhoAberto: TrabalhoAberto = {
    arquivo: salvamento.arquivo,
    nome: nomeSalvo.current,
    criadoEm: trabalho.criadoEm,
    referencias: referencias.current,
    modelo: modeloAtual.current,
    ajustes: ajustes.current,
  };
  /** "Anotações", no ⋯ da coluna Referências. A obra que está só neste trabalho vai para a Biblioteca antes. */
  const abrirAsAnotacoesDaObra = (id: string) => {
    const r = referencias.current.find((x) => x.id === id);
    if (!r) return;
    const b = bibliotecaDaPessoa.atual();
    const codigo = b && codigoNaBiblioteca(b, trabalho.criadoEm, r);
    const o = b && codigo ? obraDaBiblioteca(b, codigo) : undefined;
    if (o) return pedirAColuna({ tipo: "obra", obra: obraDaAnotacao(o) });
    const posta = porNaBibliotecaComPagina(bibliotecaDaPessoa, anotacoesDaPessoa, r);
    if (!posta || posta.pagina.dono.tipo !== "obra") return void avisar({ texto: b ? "As anotações desta obra não abrem agora. Tente de novo daqui a pouco." : "A Biblioteca não abriu. Tente de novo daqui a pouco.", erro: true });
    referencias.current = referencias.current.map((x) => (x.id === id ? posta.obra : x));
    depoisDeMudarOsDados();
    pedirAColuna({ tipo: "obra", obra: posta.pagina.dono.obra });
    avisar({
      texto: "A obra foi para a Biblioteca",
      acoes: [
        {
          rotulo: "Desfazer",
          aoClicar: () => {
            setPainel("referencias");
            posta.voltar();
            referencias.current = referencias.current.map((x) => (x.id === id ? { ...x, biblioteca: r.biblioteca } : x));
            depoisDeMudarOsDados();
          },
        },
      ],
    });
  };

  /** O formulário que o "Conferir no formulário" do "@" pede à gaveta, e o que fazer se a pessoa salvar (5f-4c). */
  const [pedidoDeFormulario, setPedidoDeFormulario] = useState<PedidoDeFormulario | null>(null);
  /** Colar um DOI ou ISBN no "@": o editor chama estas funções (a identidade é fixa; o que elas fazem se lê na hora). */
  const cadastroAtual = useRef<CadastroPeloArroba | null>(null);
  cadastroAtual.current = {
    resolver: async (colado, sinal) => {
      const r = await resolverIdentificador(colado, referencias.current, edicao ? null : bibliotecaDaPessoa.atual(), sinal);
      if (r.tipo === "no-trabalho") return { tipo: "obra", obra: r.obra };
      if (r.tipo === "na-biblioteca") {
        // Só a biblioteca tem: entra neste trabalho, ligada a ela (como "Usar neste trabalho"), e é citada.
        const { obra, nova } = trazerParaOTrabalho(r.obra, referencias.current, (existentes) => novoIdDeReferencia(existentes));
        if (nova) trazerDaBiblioteca(obra);
        return { tipo: "obra", obra };
      }
      return r;
    },
    montar: (r) => estiloDoForm.montar([r]).then(([pedacos]) => (pedacos?.length ? pedacos : null)),
    salvar: (r) => {
      salvarReferencia(r);
      return referencias.current.find((x) => x.id === r.id) ?? r;
    },
    conferir: (base, origem, aoSalvar) => {
      setPedidoDeFormulario({ chave: Date.now(), base, origem, aoSalvar });
      setPainel("referencias");
    },
  };
  const cadastroDoArroba = useMemo<CadastroPeloArroba>(
    () => ({
      resolver: (c, s) => cadastroAtual.current!.resolver(c, s),
      montar: (r) => cadastroAtual.current!.montar(r),
      salvar: (r) => cadastroAtual.current!.salvar(r),
      conferir: (r, o, f) => cadastroAtual.current!.conferir(r, o, f),
    }),
    [],
  );

  /** Põe a obra citada fora da lista de referências, ou de volta nela (5f-4b; o Documento.foraDaLista é da versão 30). */
  const marcarForaDaLista = (id: string, fora: boolean) => {
    foraDaLista.current = comForaDaLista(foraDaLista.current, id, fora);
    depoisDeMudarOsDados();
  };

  /** Marca a obra que não é citada: "nas referências" ou "consultada" (`null` tira a marca). A lista e o PDF se refazem. */
  const marcarObra = (id: string, marca: ObraSemCitacao | null) => {
    obrasSemCitacao.current = comAMarca(obrasSemCitacao.current, id, marca);
    depoisDeMudarOsDados();
  };

  const depoisDeMudarOsDados = () => {
    setVersaoDosDados((v) => v + 1);
    citacoes.agendar(0);
    mudouPelaPessoa();
    mudancas.dispatchEvent(new Event("mudou"));
  };

  const depoisDeMudarDadosOuAbertura = (redesenhar: boolean) => {
    if (redesenhar) setVersaoDaAbertura((v) => v + 1);
    mudouPelaPessoa();
    mudancas.dispatchEvent(new Event("mudou"));
  };

  /** Os dados do trabalho (título, autores...) mudaram: o PDF e a prévia se refazem. */
  const mudarDados = (d: DadosDoTrabalho) => {
    const outroIdioma = d.idioma !== dados.current.idioma;
    dados.current = d;
    mudarIdiomaDoTexto(d.idioma);
    // O idioma do trabalho (3n-3a) muda as palavras da citação e da lista: a norma se refaz.
    if (outroIdioma) {
      norma.current = null;
      aparencia.mudar(rotuloDaLista());
    }
    avisarTitulos();
    depoisDeMudarDadosOuAbertura(true);
  };

  /** A Abertura abriu ou se recolheu: só o arquivo muda (o PDF, não). */
  const mudarAberturaAberta = useCallback((aberta: boolean) => {
    aberturaAberta.current = aberta;
    salvamento.houveMudanca();
  }, [salvamento]);

  const mudarAbertura = (fazer: (a: Abertura) => Abertura, redesenhar: boolean) => {
    abertura.current = fazer(abertura.current);
    depoisDeMudarDadosOuAbertura(redesenhar);
  };

  /** O que o painel mostra quando está numa peça ou num bloco da Abertura (lido de novo a cada desenho: a tela segue o que a pessoa muda). */
  const alvoDaAbertura: AlvoDoPainel | null = (() => {
    if (!lugarNaAbertura) return null;
    const modelo = lerNorma.current().modelo;
    const alvo = alvoNaAbertura(abertura.current, modelo, lugarNaAbertura, dados.current);
    if (!alvo) return null;
    const l = lugarNaAbertura;
    return {
      chave: l.tipo === "cabeçalho" ? `abertura:${l.tipo}:${alvo.elemento}` : `abertura:${l.tipo}:${l.bloco}:${l.tipo === "peça" ? `${l.faixa}:${l.peca}` : ""}:${alvo.elemento}`,
      ...alvo,
      escreverExcecoes: (ex) => mudarAbertura((a) => aberturaComExcecoes(a, lerNorma.current().modelo, l, ex, dados.current), true),
    };
  })();
  /** Uma escolha do autor: grava em ajustes[norma] só o que difere do padrão do perfil. É um passo do Ctrl+Z (R6k-2). */
  const escolher = (e: EscolhaDoAutor, valor: string) => {
    const r = configuracao.escolher(e, valor);
    if (!r.ok) setProblema(`Não consegui aplicar essa escolha: ${r.erro}`);
  };

  /**
   * "Todos os iguais" (a barra, o ⚙, a página do bloco, as linhas das Configurações): grava nas escolhas do trabalho (a
   * mesma camada das Escolhas do autor), com o aviso de quando o valor sai da norma. No Editor de modelo, escreve no
   * modelo. É um passo do Ctrl+Z (R6k-2): a marca vai para o "Desfazer" do aviso.
   */
  const mudarTodos = (elemento: string, escrita: Escrita, junto?: (tr: Transaction) => void): { ok: true; avisos: string[]; marca?: number | null } | { ok: false; erro: string } => {
    if (edicao) {
      let r: ReturnType<EdicaoNaTela["mudar"]> | null = null;
      const fazer = () => {
        r = edicao.mudar(elemento, escrita);
        if (!r.ok) return null;
        trocarCopiaDoModelo(r.modelo);
        ultimoDaEdicao.current = edicao.lerModelo();
        return { tipo: "modelo", modelo: ultimoDaEdicao.current } satisfies EstadoDaEdicao;
      };
      const antes: EstadoDaEdicao = { tipo: "modelo", modelo: edicao.lerModelo() };
      const guardar = historicoDoEditor();
      const marca = guardar ? guardar(antes, fazer, junto) : (fazer(), null);
      const feito = r as ReturnType<EdicaoNaTela["mudar"]> | null;
      if (!feito) return { ok: false, erro: "Não foi possível mudar o modelo." };
      return feito.ok ? { ok: true, avisos: feito.avisos, marca } : feito;
    }
    return configuracao.mudarTodos(elemento, escrita, junto);
  };

  /**
   * O menu do tamanho, da entrelinha e do alinhamento da barra (R6k-4). No trabalho: a cópia do modelo e as escolhas do
   * trabalho. No Editor de modelo: o modelo de cima e as diferenças do modelo da pessoa (as mesmas contas), gravadas no
   * modelo. Nos dois, as escolhas e o que muda no texto entram num passo só do Ctrl+Z.
   */
  const alcanceDoMenu: AlcanceDaTela = {
    ler: () => {
      const documento = lerDocumento.current();
      if (edicao) return { base: edicao.deCima, escolhas: escolhasDoModelo(edicao.lerModelo()), documento, emModelo: true };
      const c = lerConfiguracaoRef.current();
      return { base: c.modelo, escolhas: c.ajustes[c.modelo.identificacao.nome] ?? {}, documento, emModelo: false };
    },
    gravar: (antes, depois, junto) => {
      if (!edicao) return configuracao.mudarEscolhas(depois, junto);
      let r: ReturnType<typeof modeloComAsEscolhas> | null = null;
      const fazer = () => {
        r = modeloComAsEscolhas(edicao.deCima, edicao.lerModelo(), antes, depois);
        if (!r.ok) return null;
        trocarCopiaDoModelo(edicao.porModelo(r.modelo));
        ultimoDaEdicao.current = edicao.lerModelo();
        return { tipo: "modelo", modelo: ultimoDaEdicao.current } satisfies EstadoDaEdicao;
      };
      const estadoAntes: EstadoDaEdicao = { tipo: "modelo", modelo: edicao.lerModelo() };
      const guardar = historicoDoEditor();
      const marca = guardar ? guardar(estadoAntes, fazer, junto) : (fazer(), null);
      const feito = r as ReturnType<typeof modeloComAsEscolhas> | null;
      if (!feito) return { ok: false, erro: "Não foi possível mudar o modelo." };
      return feito.ok ? { ok: true, marca } : feito;
    },
  };

  /** O Ctrl+Z ou o Ctrl+Y passou por uma mudança de configuração (R6k-2): a tela volta a ela. */
  const andarNaConfiguracao = (estado: unknown) => {
    const e = estado as EstadoDaConfiguracao | EstadoDaEdicao;
    if (e.tipo === "trabalho") return configuracao.andar(e);
    if (!edicao) return;
    ultimoDaEdicao.current = e.modelo;
    trocarCopiaDoModelo(edicao.porModelo(e.modelo));
  };

  const lerBlocos = useCallback(() => textoDe(lerDocumento.current()), []);
  // O "2020a" das obras na gaveta (5e-4): as mesmas letras das citações e da lista.
  const lerAnosComLetra = useCallback(() => anosComLetra(lerDocumento.current(), lerNorma.current().modelo), []);
  const lerReferencias = useCallback(() => referencias.current, []);
  /** Como uma citação ficaria na norma, para a janela do "@". */
  const previa = useCallback((c: Citacao, lugar?: { blocos: Bloco[]; indice: number }) => {
    const n = lerNorma.current();
    // No lugar dela no texto (14e): a nota da vez depende do que vem antes.
    if (lugar) {
      if (origemDasCitacoes(n.perfil) === "apud") return previaNoLugar(lugar.blocos, referencias.current, n.perfil, c, lugar.indice);
      const doc = { ...documentoVazio(), referencias: referencias.current, blocos: lugar.blocos };
      return citacoesDoEstiloNoWorker(doc, n.modelo, n.csl).then((todas) => todas[lugar.indice] ?? null);
    }
    const blocos = textoDe(lerDocumento.current());
    if (origemDasCitacoes(n.perfil) === "apud") return previaDaCitacao(blocos, referencias.current, n.perfil, c);
    // Num estilo importado (4a-3b): a citação no fim do texto, montada no worker; a janela espera a resposta.
    return citacoesDoEstiloNoWorker(documentoDaPrevia(blocos, referencias.current, c), n.modelo, n.csl).then((todas) => todas[todas.length - 1] ?? null);
  }, []);

  const escolhas = useMemo(
    () => escolhasDoTrabalho(modeloAtual.current, ajustes.current[nomeDaNorma]),
    // As escolhas mudam com a norma e com os ajustes (versaoDosDados sobe a cada mudança).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nomeDaNorma, versaoDosDados],
  );

  /**
   * Volta ao Painel. Com `paraOInicio` (o clique na logo, pedido do Francisco em
   * 02/12/2026), volta à lista geral, e não à pasta aberta da última vez.
   */
  const voltar = async (mesmoSemSalvar = false, paraOInicio = false) => {
    await nomeDecidido();
    if (!mesmoSemSalvar) {
      try {
        await salvamento.salvarAgora();
      } catch (e) {
        setProblema(`Não consegui salvar: ${(e as Error).message}.`);
        return;
      }
    }
    if (paraOInicio) lembrarPasta(null);
    obraPelaMetade.aoSair();
    // A tela Trabalhos marca o trabalho de onde se saiu (R6f), com o nome do arquivo de agora (pode ter mudado).
    aoVoltar(salvamento.arquivo);
  };

  /** Sai deste trabalho para abrir outro (R8f): o novo ou a cópia. O trabalho já foi gravado por `salvarAntes`. */
  const abrirOutro: AoAbrirOTrabalho = (...args) => {
    obraPelaMetade.aoSair();
    aoAbrirOutro?.(...args);
  };
  /**
   * O .apud aberto com dois cliques no Explorador (R9d, W25): salva este, como ao trocar de trabalho pela lista, e abre o
   * outro. O mesmo trabalho que está aberto só faz a janela vir para a frente. Se não salvar, a pessoa fica aqui, com o
   * aviso de sempre.
   */
  const atenderPedidoRef = useRef<(pedido: PedidoDeAbrir) => Promise<boolean>>(async () => true);
  atenderPedidoRef.current = async (pedido) => {
    if (pedido.naPasta === salvamento.arquivo) return true;
    if (!(await salvarAntes())) return true;
    // Enquanto o outro é lido, a pessoa pode ter escrito mais: grava de novo logo antes de trocar.
    await abrirOPedido(pedido, (outro) => abrirOTrabalho(outro, abrirOutro, salvarAntes));
    return true;
  };
  useEffect(() => (edicao || !aoAbrirOutro ? undefined : atenderPedidos((pedido) => atenderPedidoRef.current(pedido))), [edicao, aoAbrirOutro]);
  /** Arquivo › "Novo trabalho…" e Ctrl+O (R8f, linha 72): salva e abre a mesma janela da tela Trabalhos, por cima do trabalho. */
  const pedirNovoTrabalho = async () => {
    if (await salvarAntes()) setNovoTrabalho(true);
  };
  const pedirNovoTrabalhoRef = useRef(pedirNovoTrabalho);
  pedirNovoTrabalhoRef.current = pedirNovoTrabalho;
  const criarONovo = async (t: Trabalho) => {
    try {
      const criado = await criarOTrabalho(t);
      abrirOutro(criado.arquivo, criado.trabalho, true);
    } catch (e) {
      setNovoTrabalho(false);
      avisar({ texto: `Não consegui criar o trabalho: ${(e as Error).message}.`, erro: true });
    }
  };
  /** Arquivo › "Duplicar" (R8f): salva, faz a cópia ao lado e avisa "Cópia criada", com "Abrir". */
  const duplicar = async () => {
    if (!(await salvarAntes())) return;
    try {
      const copia = await fazerACopia(salvamento.arquivo);
      avisar({
        texto: `Cópia criada: ${nomeEntreAspas(copia.nome)}.`,
        acoes: [{ rotulo: "Abrir", aoClicar: () => void salvarAntes().then((ok) => ok && abrirOTrabalho(copia.arquivo, abrirOutro, salvarAntes)) }],
      });
    } catch (e) {
      avisar({ texto: `Não consegui duplicar o trabalho: ${(e as Error).message}.`, erro: true });
    }
  };
  /** Arquivo › "Mostrar na pasta" (R8f; só no programa instalado): salva e abre o Explorador com o trabalho escolhido. */
  const mostrarOTrabalhoNaPasta = async () => {
    if (!(await salvarAntes())) return;
    try {
      await mostrarNaPasta(salvamento.arquivo);
    } catch (e) {
      avisar({ texto: `Não consegui mostrar o trabalho na pasta: ${(e as Error).message}.`, erro: true });
    }
  };

  /** "Abrir a Biblioteca" (R6j): salva e sai para a Biblioteca, que mostra "Voltar a “<o trabalho>”". */
  const abrirABiblioteca = async () => {
    if (await salvarParaSair()) aoAbrirABiblioteca?.(salvamento.arquivo, nomeSalvo.current);
  };
  const salvarParaSair = async (): Promise<boolean> => {
    await nomeDecidido();
    try {
      await salvamento.salvarAgora();
    } catch (e) {
      setProblema(`Não consegui salvar: ${(e as Error).message}.`);
      return false;
    }
    obraPelaMetade.aoSair();
    return true;
  };
  // "Abrir a página", no pop-up "Anotar lendo" (R15e): a de uma obra e a deste trabalho abrem na coluna; as outras, na aba.
  const abrirPaginaPedida = async (alvo: AlvoDoPopUp) => {
    if (alvo.tipo === "obra") pedirAColuna({ tipo: "obra", obra: alvo.obra });
    else if (alvo.tipo === "trabalho" && alvo.trabalho.arquivo === salvamento.arquivo && alvo.trabalho.criadoEm === trabalho.criadoEm) pedirAColuna({ tipo: "trabalho" });
    else if (await salvarParaSair()) aoAbrirAPagina?.(alvo, salvamento.arquivo);
  };
  const abrirPaginaPedidaAgora = useRef(abrirPaginaPedida);
  abrirPaginaPedidaAgora.current = abrirPaginaPedida;
  const noEditorDeModelo = !!edicao;
  useEffect(() => (noEditorDeModelo ? undefined : abrirAsPaginasPedidas((alvo) => void abrirPaginaPedidaAgora.current(alvo))), [noEditorDeModelo]);

  // O índice do Editor de modelo pediu as regras de um elemento: o painel mostra ele (até a pessoa clicar no texto).
  const alvoDoIndiceNoPainel: AlvoDoPainel | null = alvoDoIndice
    ? { ...(edicao?.alvoDoItem ?? alvoDoElemento)(alvoDoIndice.elemento, alvoDoIndice.linha), chave: `indice:${alvoDoIndice.elemento}:${alvoDoIndice.linha ?? ""}:${alvoDoIndice.n}`, escreverExcecoes: () => {} }
    : null;
  const abrirDoIndice = (elemento: string, linha?: string) => {
    setLugarNaAbertura(null);
    setAlvoDoIndice({ elemento, ...(linha ? { linha } : {}), n: Date.now() });
    setPainel("ajustes");
  };

  // Os avisos da tela (R6a; M-55): no canto de baixo, sem empurrar o texto. O que cada um diz continua guardado aqui até
  // ele sair da tela.
  useEffect(() => {
    if (!problema) return;
    return avisar({
      texto: `${problema} O texto continua aqui na tela.`,
      erro: true,
      acoes: [
        {
          rotulo: "Tentar de novo",
          aoClicar: () => {
            setProblema(null);
            salvamento.salvarAgora().catch((e: unknown) => setProblema(`Não consegui salvar: ${(e as Error).message}.`));
          },
        },
      ],
      aoSumir: () => setProblema((atual) => (atual === problema ? null : atual)),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problema]);
  useEffect(() => {
    if (!avisoDoModelo) return;
    return avisar({ texto: avisoDoModelo, aoSumir: () => setAvisoDoModelo((atual) => (atual === avisoDoModelo ? null : atual)) });
  }, [avisoDoModelo]);
  useEffect(() => {
    if (!exportado) return;
    const tirar = avisar({
      texto: `${exportado.salvo}: ${nomeDoCaminho(exportado.onde)}${exportado.aviso ? `. ${exportado.aviso}` : ""}`,
      // Fica até a pessoa agir ou voltar a escrever (R8g): ela pode demorar a olhar o Word ou a pasta.
      fica: true,
      // Só o programa instalado tem uma pasta para mostrar e um programa para abrir o arquivo (na prévia do navegador ele vai para os downloads).
      ...(rodandoNoPrograma
        ? {
            acoes: [
              { rotulo: "Mostrar na pasta", aoClicar: () => void armazenamento.mostrarArquivo(exportado.onde).catch((e) => setErroDeExportar({ texto: `Não consegui mostrar o arquivo: ${(e as Error).message}.` })) },
              { rotulo: "Abrir", aoClicar: () => void armazenamento.abrirExportado().catch((e) => setErroDeExportar({ texto: `Não consegui abrir o arquivo: ${(e as Error).message}.` })) },
            ],
          }
        : {}),
      aoSumir: () => setExportado((atual) => (atual === exportado ? null : atual)),
    });
    // Voltar a escrever (qualquer mudança no trabalho) tira o aviso.
    const aoVoltarAEscrever = () => {
      tirar();
      setExportado(null);
    };
    mudancas.addEventListener("mudou", aoVoltarAEscrever);
    return () => {
      mudancas.removeEventListener("mudou", aoVoltarAEscrever);
      tirar();
    };
  }, [exportado, mudancas]);
  useEffect(() => {
    if (!erroDeExportar) return;
    return avisar({
      texto: erroDeExportar.texto,
      erro: true,
      // Tentar de novo abre o "Salvar como" outra vez, com as mesmas escolhas.
      ...(erroDeExportar.tentar ? { acoes: [{ rotulo: "Tentar de novo", aoClicar: () => void exportar(erroDeExportar.tentar!.formato, erroDeExportar.tentar!.markdown) }] } : {}),
      aoSumir: () => setErroDeExportar((atual) => (atual === erroDeExportar ? null : atual)),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [erroDeExportar]);
  // O modelo mudou desde que o trabalho foi feito: o aviso ao abrir, a marca "Modelo mudou" no cabeçalho e Modelo › Ver o que
  // mudou… enquanto durar.
  useAvisoDoModeloMudou(modeloMudou, !!edicao, (p) =>
    avisar({
      texto: `O modelo ${p.atual.identificacao.nome} mudou`,
      acoes: [{ rotulo: "Ver o que mudou", aoClicar: () => setMudouAberta(true) }],
    }),
  );

  /** Arquivo › Importar… (R6a): a mesma janela da tela Trabalhos. Salva o trabalho e vai para lá, com o arquivo escolhido. */
  const importar = () => {
    if (!aoImportar) return;
    arquivosDeFora.escolher().then(
      async (escolha) => {
        if (!escolha) return;
        const separada = separarAEscolha(escolha);
        if ("erro" in separada) return void avisar({ texto: separada.erro, erro: true });
        await nomeDecidido();
        try {
          await salvamento.salvarAgora();
        } catch (e) {
          setProblema(`Não consegui salvar: ${(e as Error).message}.`);
          return;
        }
        obraPelaMetade.aoSair();
        aoImportar(separada);
      },
      (e: unknown) => avisar({ texto: e instanceof Error ? e.message : "Não consegui abrir o arquivo.", erro: true }),
    );
  };

  const tela = (
    <div ref={raizDaTela} className={`tela ${edicao ? "tela-do-editor-de-modelo" : ""}${emFoco ? " em-foco" : ""}`}>
      {edicao ? edicao.cabecalho : (
      <header className="md-cabecalho" data-tauri-drag-region>
        <button type="button" className="md-cabecalho__simbolo mk-gatilho" onClick={() => voltar(false, true)} aria-label="Voltar para o início" data-dica="Voltar para o início">
          <Simbolo altura={34} titulo="" />
        </button>
        <div className="md-cabecalho__linha md-cabecalho__linha--topo" data-tauri-drag-region>
          <label className="oculto" htmlFor="nome-do-trabalho">
            Nome do trabalho
          </label>
          <input
            id="nome-do-trabalho"
            ref={campoDoNome}
            className="md-cabecalho__nome"
            value={nome}
            size={Math.max(12, Math.min(nome.length + 1, 60))}
            onChange={(e) => setNome(e.target.value)}
            onBlur={confirmarNome}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                // Sem o preventDefault, a mesma tecla clicaria no botão da pergunta que abre logo depois (R14d).
                e.preventDefault();
                e.currentTarget.blur();
              }
              if (e.key === "Escape") {
                // O Esc do nome desfaz o que se escreveu (e não volta ao texto, como o resto da moldura).
                e.preventDefault();
                setNome(nomeSalvo.current);
                setTimeout(() => campoDoNome.current?.blur());
              }
            }}
          />
          <SeloDoModelo
            nome={nomeDaNorma}
            dica={`${nomeDoModelo(modeloAtual.current)} · trocar o modelo`}
            itens={() => itensDosModelos({ norma: modeloAtual.current.identificacao.id, modelos: opcoes, aoTrocarNorma: trocarNorma, aoSalvarComoModelo: () => setSalvarComoModelo(true) }).filter((i) => i.tipo !== "separador" || i.id !== "sep-modelos")}
          />
          {/* O lugar das marcas de estado: "Modelo mudou" (R6k) primeiro, depois "Obras travadas" (R6j). */}
          <span className="md-cabecalho__marcas">
            {modeloMudou && !edicao ? (
              <MarcaDeEstado ref={marcaDoModelo} aoClicar={() => setMudouAberta((a) => !a)} aberta={mudouAberta} nome={`O modelo ${modeloMudou.atual.identificacao.nome} mudou: ver o que mudou`}>
                Modelo mudou
              </MarcaDeEstado>
            ) : null}
            {obrasTravadasEm && !edicao ? <MarcaDasObrasTravadas travadasEm={obrasTravadasEm} aoDestravar={() => pedirODestravar()} /> : null}
          </span>
        </div>
        <div className="md-cabecalho__linha md-cabecalho__linha--menus" data-tauri-drag-region>
          <BarraDeMenus
            devolverOCursor={() => comandos.current?.devolverOCursor()}
            menus={montarMenus({
              norma: modeloAtual.current.identificacao.id,
              modelos: opcoes,
              aoSalvarComoModelo: () => setSalvarComoModelo(true),
              painelAberto: painel,
              ...(edicao ? {} : { opcoesNaJanela: true, temAnotacoes: true, aoAnotarLendo: () => anotarLendoNoTrabalho(trabalhoAberto, painel === "anotacoes") }),
              estruturaRecolhida: exibicao.estruturaRecolhida,
              verElementos: exibicao.verElementos,
              modoFoco: exibicao.modoFoco,
              aoAlternarEstrutura: alternarEstrutura,
              aoAlternarVerElementos: alternarVerElementos,
              aoAlternarModoFoco: alternarModoFoco,
              ...(edicao ? {} : { zoom: { limite: limiteDoZoom, aumentar: aumentarOTexto, diminuir: diminuirOTexto, normal: tamanhoNormalDoTexto, ajustar: () => setPreferencias("texto") } }),
              podeCitar: true,
              exportando,
              temEscolhasDoAutor: escolhas.length > 0,
              aoVoltar: () => voltar(),
              ...(edicao || !aoAbrirOutro
                ? {}
                : {
                    aoNovoTrabalho: () => void pedirNovoTrabalho(),
                    aoDuplicar: () => void duplicar(),
                    ...(rodandoNoPrograma ? { aoMostrarNaPasta: () => void mostrarOTrabalhoNaPasta() } : {}),
                  }),
              aoPedirAjuda: pedirAjuda,
              ...(edicao ? {} : { obras: { travadas: !!obrasTravadasEm, aoTravar: travarAsObras, aoDestravar: () => pedirODestravar() } }),
              ...(aoImportar ? { aoImportar: importar } : {}),
              ...(modeloMudou ? { aoVerOQueMudou: () => setMudouAberta(true) } : {}),
              ...(verOQueNaoVeio ? { aoVerOQueNaoVeio: verOQueNaoVeio } : {}),
              aoExportar: abrirExportar,
              aoAbrirConfiguracoes: (assunto, buscar = false) => setConfiguracoes({ assunto, buscar }),
              pecasDaAbertura: pecasDaAberturaDeAgora,
              aoEscolherPecaDaAbertura: (p) => pedirAAbertura(p.pedido),
              aoAbrirPreferencias: () => setPreferencias(true),
              aoTrocarNorma: trocarNorma,
              aoAlternarPainel: alternarPainel,
              desfazer: () => andarPeloHistorico(configuracoes ? "janela" : "historico", "desfazer", true),
              refazer: () => andarPeloHistorico(configuracoes ? "janela" : "historico", "refazer", true),
              colar: (soTexto) => comandos.current?.colar(soTexto),
              copiar: (recortar) => comandos.current?.copiar(recortar),
              localizar: (modo) => comandos.current?.localizar(modo),
              inserir: (o) => comandos.current?.inserir(o),
              jaExistem: () => comandos.current?.jaExistem() ?? new Set(),
            })}
          />
          <span className="md-cabecalho__resto" data-tauri-drag-region />
          <BotaoDeIcone nome={`${exibicao.modoFoco ? "Sair do foco" : "Modo foco"} (${ATALHO_DO_FOCO.texto})`} icone="modo-foco" ligado={exibicao.modoFoco} aria-keyshortcuts={ATALHO_DO_FOCO.texto} onClick={alternarModoFoco} />
          {/* Na janela estreita, o botão fica só com o ícone (moldura.css): o nome vai no aria-label. O modo foco vem antes, o "Exportar…" na ponta (R10c).
              O clique do mouse não tira o cursor do texto: ao fechar a janela, o teclado volta para ele (R18a). */}
          <Botao variante="principal" icone="exportar" onClick={abrirExportar} disabled={exportando} aria-label="Exportar…" data-exportar="" onMouseDown={(ev) => ev.preventDefault()} data-dica={`Exportar o trabalho (${ATALHO_DE_EXPORTAR.texto})`} aria-keyshortcuts={ATALHO_DE_EXPORTAR.texto}>
            Exportar…
          </Botao>
        </div>
      </header>
      )}
      <Editor
        abertura={{ pecas: pecasDaAberturaDeAgora, aoEscolher: pedirAAbertura }}
        focarAoAbrir={!edicao}
        criadoAgora={novo}
        inicial={naTela.texto}
        aparencia={aparencia}
        titulos={titulos}
        aoMudarTodos={mudarTodos}
        alcanceDoMenu={alcanceDoMenu}
        citacoes={citacoes}
        listas={listasNoTexto}
        lerReferencias={lerReferencias}
        lerTrechos={(obra, daBiblioteca, localizador) => (edicao ? [] : trechosNoArroba(anotacoesDaPessoa.atual() ?? new Map(), bibliotecaDaPessoa.atual(), { criadoEm: trabalho.criadoEm, referencias: referencias.current }, obra, daBiblioteca, localizador))}
        lerBiblioteca={() => (edicao ? [] : (bibliotecaDaPessoa.atual()?.obras ?? []))}
        lerAnosComLetra={lerAnosComLetra}
        nomeDaNorma={nomeDaNorma}
        aoTrazerObras={trazerVariasDaBiblioteca}
        aoColarObras={receberObrasDoColar}
        previaDaCitacao={previa}
        citacaoEmNotas={citacoesEmNotas(lerNorma.current().perfil)}
        aoCadastrarReferencia={(pedido) => {
          // Pelo "@": a gaveta abre no formulário de obra nova (17e-B). Pela janela da citação: só abre a gaveta.
          if (pedido) setPedidoDeFormulario({ chave: Date.now(), novo: { sobrenome: pedido.sobrenome, titulo: pedido.titulo, ano: pedido.ano }, aoSalvar: pedido.aoSalvar, aoCancelar: pedido.aoCancelar });
          setPainel("referencias");
        }}
        aoEditarReferencia={(obra) => {
          // "Editar a obra" da janelinha da citação: a gaveta abre no formulário da obra (R6i, M-25).
          setPedidoDeFormulario({ chave: Date.now(), base: obra, aoSalvar: () => {} });
          setPainel("referencias");
        }}
        cadastro={cadastroDoArroba}
        foraDaLista={foraDaLista.current}
        aoForaDaLista={marcarForaDaLista}
        imagens={imagensNoEditor}
        comandos={comandos}
        aoAndarNaConfiguracao={andarNaConfiguracao}
        aoMudar={() => {
          mudouPelaPessoa();
          mudancas.dispatchEvent(new Event("mudou"));
        }}
        lerTexto={lerTexto}
        aoMoverCursor={moverCursor}
        aoMudarSelecao={setSelecionadas}
        esquerda={
          edicao
            ? { nome: "Regras do modelo", desenhar: (gaveta) => edicao.indice(abrirDoIndice, painel === "ajustes" ? (alvoDoIndice?.elemento ?? alvoDaAbertura?.elemento ?? elementoNoPainel) : null, gaveta) }
            : undefined
        }
        antes={
          <>
          <AberturaEmBlocos
            abertura={abertura.current}
            dados={dados.current}
            nomeDaNorma={nomeDaNorma}
            // O modelo com as escolhas do trabalho (o mesmo do PDF): o ⚙ das peças mostra o que vale.
            modelo={lerNorma.current().modelo}
            aoMudar={mudarAbertura}
            aoMudarDados={mudarDados}
            pedidoDaPeca={pedidoDaPeca}
            aoMudarTodos={mudarTodos}
            aoAbrirPainel={abrirPainelDaAbertura}
            imagens={imagensNoEditor}
            lerBlocos={lerBlocos}
            mudancas={mudancas}
            abertaDeInicio={aberturaAberta.current}
            aoMudarAberta={mudarAberturaAberta}
            pedidoDeIr={pedidoDeIr}
            aoIrAoTitulo={(indice) => comandos.current?.irParaBloco(indice)}
            titulos={titulos}
            rotuloDasReferencias={aparencia.rotuloDasReferencias}
            aoSeguirParaOTexto={() => comandos.current?.irParaBloco(0)}
          />
          </>
        }
        direita={painel === "previa" ? "previa" : painel ? "coluna" : null}
        previaAmpliada={ampliacao !== null}
        {...(previaNaJanela.vista ? { vistaDaPrevia: previaNaJanela.vista } : {})}
        // O Localizar abre no texto: a Prévia por cima dele sai da frente (ampliada, volta ao tamanho de antes; no lugar do texto,
        // abaixo de 1200 px, a área volta ao texto e a Prévia continua aberta).
        aoLocalizar={() => {
          if (painel !== "previa") return;
          if (ampliacao !== null) reduzirAPrevia();
          if (previaNaJanela.vista === "previa") previaNaJanela.mostrar("texto");
        }}
        colunaDeIcones={<ColunaDeIcones aberto={painel} aoAlternar={alternarPainel} {...(edicao ? { paineis: ["previa", "ajustes"] as Painel[], rotuloDasOpcoes: "Regras do elemento" } : { paineis: PAINEIS_DO_TRABALHO })} />}
        lateral={
          painel === "previa" ? (
            <Previa
              lerTexto={lerDocumento}
              lerNorma={lerNorma}
              mudancas={mudancas}
              nome={nome}
              {...(edicao ? {} : { guardarComo: `${arquivo}|${trabalho.criadoEm}` })}
              aoFechar={() => setPainel(null)}
              cursor={cursor}
              lerCursor={lerCursor}
              aoContarAsDeitadas={contarAsDeitadas}
              ampliada={ampliacao}
              {...(previaNaJanela.vista ? { troca: { vista: previaNaJanela.vista, aoMudar: previaNaJanela.mostrar } } : { aoAmpliar: alternarAAmpliacao })}
            />
          ) : painel === "referencias" ? (
            <Gaveta
              referencias={referencias.current}
              aoCitar={(obras: Referencia[]) => comandos.current?.citarObras(obras.map((o) => o.id))}
              escolhas={escolhas}
              nomeDaNorma={nomeDaNorma}
              lerBlocos={lerBlocos}
              lerAnosComLetra={lerAnosComLetra}
              mudancas={mudancas}
              aoSalvar={salvarReferencia}
              aoApagar={apagarReferencia}
              marcas={obrasSemCitacao.current ?? {}}
              aoMarcar={marcarObra}
              foraDaLista={foraDaLista.current}
              aoForaDaLista={marcarForaDaLista}
              aoAbrirEscolhas={() => setConfiguracoes({ assunto: "citacoes", buscar: false })}
              aoFechar={() => setPainel(null)}
              estilo={estiloDoForm}
              pedidoDeFormulario={pedidoDeFormulario}
              aoAtenderOPedido={() => setPedidoDeFormulario(null)}
              rascunhos={{ lugar: obraPelaMetade.lugar, aoMudar: obraPelaMetade.aoMudar, retomar: obraPelaMetade.retomar }}
              {...(soAsQueFaltam ? { soAsQueFaltam: { aoMostrarTodas: () => setSoAsQueFaltam(false) } } : {})}
              aoIgnorarOQueFalta={ignorarOQueFalta}
              {...(edicao
                ? {}
                : {
                    aoAbrirAnotacoes: abrirAsAnotacoesDaObra,
                    biblioteca: {
                      loja: bibliotecaDaPessoa,
                      arquivo: salvamento.arquivo,
                      nome,
                      criadoEm: trabalho.criadoEm,
                      lerTrabalhos: () => lerOsTrabalhosDaPasta(listaDosTrabalhos),
                      aoTrazer: trazerDaBiblioteca,
                      aoTrazerVarias: trazerVariasDaBiblioteca,
                      ...(aoAbrirABiblioteca ? { aoAbrirABiblioteca: () => void abrirABiblioteca() } : {}),
                    },
                    trava: {
                      travado: !!obrasTravadasEm,
                      aoTravarTudo: travarAsObras,
                      aoDestravarTudo: () => pedirODestravar(),
                      aoTravarObra: travarAObra,
                      aoPorNaBiblioteca: porAObraNaBiblioteca,
                    },
                  })}
            />
          ) : painel === "anotacoes" ? (
            (editor) => (
              <ColunaDasAnotacoes
                trabalho={trabalhoAberto}
                editor={editor}
                comandos={() => comandos.current}
                aoTrazer={trazerDaBiblioteca}
                pedido={pedidoDaColuna}
                aoContinuar={(rascunho) => pedirAColuna({ tipo: "continuar", rascunho })}
                noTrabalho={() => aindaAberto.current}
                aoFechar={() => setPainel(null)}
              />
            )
          ) : painel === "ajustes" ? (
            (editor) => (
              <PainelDoCursor
                editor={editor}
                titulos={titulos}
                lerBase={() => (edicao ? edicao.deCima : modeloAtual.current)}
                aoMudarTodos={mudarTodos}
                pedido={pedidoDoPainel}
                alvoDeFora={alvoDaAbertura ?? alvoDoIndiceNoPainel}
                aoSoltarAlvoDeFora={() => {
                  setLugarNaAbertura(null);
                  setAlvoDoIndice(null);
                }}
                {...(edicao ? { aoVerAlvo: setElementoNoPainel } : {})}
                aoFechar={() => setPainel(null)}
                aoAbrirPrevia={() => setPainel("previa")}
              />
            )
          ) : null
        }
        aoAbrirPainel={abrirPainelDeOpcoes}
        aoMudarOColado={(abrir) => setVerOQueNaoVeio(() => abrir)}
      />
      {!edicao && (
        <BarraDeStatus
          palavras={contagem ? contagem.texto.palavras : null}
          selecionadas={selecionadas}
          aoAbrirContagem={() => {
            setContagem(contar());
            setContagemAberta(true);
          }}
        >
          <ZoomNoRodape />
          <Situacao s={situacao} pulso={pulsoDoSalvo} />
        </BarraDeStatus>
      )}
      {edicao ? edicao.rodape : null}
      {emFoco && (
        <>
          {/* O alto da tela ainda arrasta a janela: o cabeçalho que a arrastava sumiu. */}
          <div className="foco-arrastar" data-tauri-drag-region />
          <div className="foco-sair">
            <Botao icone="modo-foco" onClick={sairDoModoFoco} data-dica={`Sair do modo foco (Esc ou ${ATALHO_DO_FOCO.texto})`} aria-keyshortcuts={`Escape ${ATALHO_DO_FOCO.texto}`}>
              Sair do foco
            </Botao>
          </div>
        </>
      )}
      {contagemAberta && contagem && <JanelaDaContagem contagem={contagem} aoFechar={() => setContagemAberta(false)} />}
      {trocaDeNorma && (
        <TrocaDeNorma
          pergunta={trocaDeNorma.pergunta}
          nomeDeAntes={trocaDeNorma.nomeDeAntes}
          aoVoltar={() => {
            setTrocaDeNorma(null);
            if (trocaDeNorma.marca !== null) desfazerDoAviso(trocaDeNorma.marca);
          }}
          aoManter={manterDepoisDaTroca}
          aoAplicar={(tirar, por, comOTitulo) => {
            setTrocaDeNorma(null);
            if (comOTitulo)
              trocarComOTitulo({
                configuracao,
                modelo: trocaDeNorma.modelo,
                marca: trocaDeNorma.marca,
                ler: () => ({ dados: dados.current, modelo: lerNorma.current().modelo }),
                desfazerOPasso: (marca) => !!comandos.current?.desfazerOPasso(marca),
                mudarTexto: (fazer) => comandos.current?.mudarTexto(fazer),
              });
            if (tirar.length || por.length) mudarAbertura((a) => aplicarTroca(a, tirar, por), true);
          }}
        />
      )}
      {mudouAberta && modeloMudou && (
        <JanelinhaDoModeloMudou
          nomeDoModelo={modeloMudou.atual.identificacao.nome}
          mudou={modeloMudou.mudou}
          decisoes={decisoesDoModelo}
          aoDecidir={(linha, decisao) => decidirModeloMudou({ ...decisoesAgora.current, [linha]: decisao })}
          aoDecidirTudo={decidirTudoDoModelo}
          ancora={marcaDoModelo}
          aoFechar={() => setMudouAberta(false)}
        />
      )}
      {janelaDeExportar && (
        <JanelaDeExportar
          formatoInicial={janelaDeExportar.formatoInicial}
          avisosDe={avisosDaExportacao}
          exportando={exportando}
          concluida={exportacaoConcluida}
          aoEscolherFormato={gravarFormatoDeExportacao}
          markdownInicial={janelaDeExportar.markdownInicial}
          ultimos={janelaDeExportar.ultimos}
          aoMostrar={rodandoNoPrograma ? (caminho) => void armazenamento.mostrarArquivo(caminho).catch((e) => setErroDeExportar({ texto: `Não consegui mostrar o arquivo: ${(e as Error).message}.` })) : undefined}
          arquivosDoMarkdown={arquivosDoMarkdownDoTrabalho}
          aoMudarOpcoesDoMarkdown={gravarOpcoesDoMarkdown}
          aoSalvar={(f, markdown) => void exportar(f, markdown)}
          aoFechar={fecharExportar}
          oQueFalta={oQueFalta}
          aoVerObrasComFalta={verObrasComFalta}
          citacoesApagadas={citacoesApagadas}
          aoVerCitacoesApagadas={verCitacoesApagadas}
        />
      )}
      {destravando ? (
        <JanelaDestravar
          linhas={destravando.linhas}
          outras={destravando.outras}
          titulo={destravando.quais?.size === 1 ? "Destravar a obra" : "Destravar as obras"}
          aoCancelar={() => setDestravando(null)}
          aoDestravar={(escolhas) => void aplicarODestravar(escolhas, destravando.quais)}
        />
      ) : null}
      {perguntaDoNome}
      {salvarComoModelo && (
        <JanelaDeSalvarComoModelo
          nomeDoModelo={nomeDaNorma}
          dadosLevam={oQueOsDadosLevam(lerDocumento.current())}
          nomesDoApud={(modelos?.doApud ?? []).map((m) => m.identificacao.nome)}
          nomesDaPessoa={(modelos?.daPessoa ?? []).flatMap((m) => (m.modelo ? [m.modelo.identificacao.nome] : []))}
          aoCancelar={() => setSalvarComoModelo(false)}
          aoSalvar={async (nome, levarDados, usar) => {
            const base = modeloAtual.current;
            const r = modeloParaSalvar(base, ajustes.current[base.identificacao.nome] ?? {}, lerDocumento.current(), nome, levarDados, estilosEmbutidos());
            if ("erro" in r) throw new Error(`Não consegui fazer o modelo: ${r.erro}.`);
            const criado = await lojaDeModelos().criar(r.modelo);
            if (!criado.resolvido) throw new Error(`O modelo foi gravado, mas tem um problema: ${criado.mensagens[0]?.texto ?? "não pôde ser lido"}.`);
            setSalvarComoModelo(false);
            if (usar) {
              const agora = trabalhoNoModeloNovo({ modelo: base, ajustes: ajustes.current }, criado.resolvido);
              // As escolhas estão no modelo novo: o PDF sai igual, e nada muda na Abertura (sem a pergunta da troca).
              usarModelo(agora.modelo, false, agora.ajustes);
            }
          }}
        />
      )}
      {preferencias && (
        <JanelaPreferencias
          {...(preferencias === "texto" ? { assunto: "texto" as const } : {})}
          temaEscolhido={temaEscolhido}
          aoEscolherTema={aoEscolherTema}
          pasta={pastaDosTrabalhos}
          aoMostrarAPasta={() => void armazenamento.mostrarPasta().catch(() => {})}
          aoAbrirSobre={() => {
            setPreferencias(false);
            setSobre(true);
          }}
          aoFechar={() => setPreferencias(false)}
          aoTrocarAPasta={setPastaDosTrabalhos}
          // O trabalho aberto vai junto: antes de levar os arquivos, ele é gravado como está.
          antesDeTrocar={() => salvamento.salvarAgora()}
        />
      )}
      {sobre && <JanelaSobre aoFechar={() => setSobre(false)} />}
      {novoTrabalho && <JanelaNovoTrabalho aoCriar={(t) => void criarONovo(t)} aoCancelar={() => setNovoTrabalho(false)} />}
      {configuracoes && (
        <Configuracoes
          assunto={configuracoes.assunto}
          {...(configuracoes.bloco ? { bloco: configuracoes.bloco } : {})}
          focarNaBusca={configuracoes.buscar}
          aoTrocarAssunto={(assunto) => setConfiguracoes({ assunto, buscar: false })}
          dados={dados.current}
          abertura={abertura.current}
          nomeDaNorma={nomeDaNorma}
          modelo={modeloAtual.current}
          lerModelo={() => lerNorma.current().modelo}
          modelos={opcoes}
          escolhas={escolhas}
          referencias={referencias.current}
          aoMudarDados={mudarDados}
          aoMudarAbertura={(f) => mudarAbertura(f, true)}
          aoTrocarNorma={trocarNorma}
          aoEscolher={escolher}
          aoMudarTodos={mudarTodos}
          paginaDeTitulo={situacaoDaPaginaDeTitulo(lerNorma.current().modelo, dados.current, abertura.current)}
          funcaoDoOrientador={funcaoPadraoDoOrientador(lerNorma.current().modelo)}
          funcaoDoCoorientador={funcaoPadraoDoOrientador(lerNorma.current().modelo, "coorientador")}
          formaDasAfiliacoes={formaDasAfiliacoes(lerNorma.current().modelo, abertura.current)}
          ajustes={ajustes.current[modeloAtual.current.identificacao.nome] ?? {}}
          lerForaDaNorma={() => {
            const documento = lerDocumento.current();
            return { fora: foraDaNormaNoTrabalho(modeloAtual.current, lerNorma.current().modelo, documento), documento };
          }}
          aoIrAoBloco={irAoBloco}
          aoTirarExcecaoDoBloco={tirarExcecaoDoBloco}
          {...(edicao ? {} : { semValer: { escolhas: escolhasSemValer(modeloAtual.current, ajustes.current), aoDecidir: (f) => void configuracao.decidirSemValer(f) } })}
          tiposNoTexto={textoDe(lerDocumento.current()).map((b) => b.tipo)}
          aoEditarNaAbertura={editarNaAbertura}
          {...(edicao
            ? {}
            : {
                atalhos: {
                  lista: atalhos.current,
                  contarUsos: (nome: string) => vezesQueSeUsa(nome, formulasDaqui(), atalhos.current),
                  aoMudar: (m: MudancaDosAtalhos) => void configuracao.mudarOsAtalhos(m),
                },
              })}
          aoFechar={fecharConfiguracoes}
        />
      )}
    </div>
  );
  // "Como no estilo" (R14f): as linhas das regras leem o valor no estilo da norma de agora.
  const comOEstilo = <EstiloDaTelaContexto.Provider value={estiloDaTela}>{tela}</EstiloDaTelaContexto.Provider>;
  return edicao ? <EdicaoDoModeloContexto.Provider value={edicao.contexto}>{comOEstilo}</EdicaoDoModeloContexto.Provider> : comOEstilo;
}

export function Situacao({ s, pulso = 0 }: { s: SituacaoDoSalvamento; /** Sobe a cada Ctrl+S que deu certo (R8b): o ponto pulsa de novo. */ pulso?: number }) {
  // O ponto (a abelha) fica sempre ao lado do texto: apagado enquanto salva (ou
  // tenta de novo), firme e com um pulso quando salva. O pulso só vale depois de
  // ter visto "Salvando" (ou o erro): ao abrir um trabalho já salvo, o ponto não pulsa.
  // O Ctrl+S (R8b) pulsa sempre: o ponto nasce de novo (a `key`), e a animação recomeça.
  const viuSalvando = useRef(false);
  if (s.tipo !== "salvo" || pulso > 0) viuSalvando.current = true;
  const ponto = (
    <span
      key={pulso}
      className="mk-ponto"
      data-estado={s.tipo === "salvo" ? "salvo" : "salvando"}
      data-pulsa={viuSalvando.current ? "sim" : "nao"}
      aria-hidden="true"
    />
  );
  if (s.tipo === "erro")
    return (
      <span className="aviso aviso-com-ponto aviso-erro">
        {ponto}Não salvo: tentando de novo
      </span>
    );
  if (s.tipo === "salvo") {
    const hora = s.quando?.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    return (
      <span className="aviso aviso-com-ponto">
        {ponto}
        {hora ? `Salvo às ${hora}` : "Salvo"}
      </span>
    );
  }
  return (
    <span className="aviso aviso-com-ponto">
      {ponto}Salvando…
    </span>
  );
}

/** "Salvar como modelo…" (4b-1): o nome, os dados da instituição e se o trabalho passa a usar o modelo novo. */
function JanelaDeSalvarComoModelo({
  nomeDoModelo,
  dadosLevam,
  nomesDoApud,
  nomesDaPessoa,
  aoSalvar,
  aoCancelar,
}: {
  nomeDoModelo: string;
  dadosLevam?: string;
  nomesDoApud: string[];
  nomesDaPessoa: string[];
  aoSalvar: (nome: string, levarDados: boolean, usar: boolean) => Promise<void>;
  aoCancelar: () => void;
}) {
  const [levarDados, setLevarDados] = useState(true);
  const [usar, setUsar] = useState(true);
  return (
    <JanelaDoNome
      titulo="Salvar como modelo"
      rotuloDoCampo="Nome do modelo"
      explicacao={`O modelo novo vem de ${nomeDoModelo} e guarda as escolhas deste trabalho (a fonte, os espaços, as regras que você mudou). Fica em Modelos, para usar em outros trabalhos.`}
      inicial=""
      problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa)}
      botao="Salvar o modelo"
      aoCancelar={aoCancelar}
      aoConfirmar={(nome) => aoSalvar(nome.trim().replace(/\s+/g, " "), levarDados, usar)}
    >
      <div className="em-opcoes-da-janela">
        {dadosLevam && (
          <Interruptor ligado={levarDados} aoMudar={setLevarDados}>
            Levar os dados da instituição deste trabalho ({dadosLevam}): um trabalho novo com o modelo já vem com eles.
          </Interruptor>
        )}
        <Interruptor ligado={usar} aoMudar={setUsar}>
          Usar o modelo novo neste trabalho (o PDF sai igual)
        </Interruptor>
      </div>
    </JanelaDoNome>
  );
}
