import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { textoDe } from "../documento/lista";
import { aberturaNaTela, documentoDaTela, type TituloRepetidoNaTela } from "../forma/abertura-na-lista";
import { modeloComAjustes } from "../modelos/ajustes";
import { mudarIdiomaDoTexto } from "../editor/idioma-do-texto";
import Editor from "../editor/Editor";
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
import { esqueletoDoTrabalho, type EsqueletoDisponivel } from "../esqueletos/esqueleto";
import { JanelaDeApagarEsqueleto, JanelaDeSalvarComoEsqueleto, JanelaDoEsqueleto } from "./JanelasDosEsqueletos";
import { lojaDeEsqueletos, useEsqueletos } from "./esqueletos-disponiveis";
import Janela from "./Janela";
import { armazenamento, nomeDoDocx, nomeDoMarkdown, nomeDoPdf, nomeDoPdfa, nomeDoZipDoMarkdown, rodandoNoPrograma } from "../arquivos/armazenamento";
import { motorDoWord } from "../word/motor-do-word";
import { escreverConferido, type Trabalho } from "../arquivos/formato";
import { comCopiaAntesDeGravar, SalvamentoAutomatico, type SituacaoDoSalvamento } from "../arquivos/salvamento";
import { registrarAntesDeSair, registrarAvisoAoSair } from "./sair";
import { lembrarPasta } from "./pastas";
import { escolherCorretor, useCorretor } from "../tema/corretor";
import Previa from "./Previa";
import { documentoParaTypst } from "../conversor/typst";
import { comAMarca, comForaDaLista, marcasDasQueExistem, temObraSemCitacao, type MarcasDasObras } from "../referencias/marcas";
import { bibliotecaDaPessoa, gravarDoTrabalho } from "../biblioteca/guardada";
import { decidirAsMudancas, trazerParaOTrabalho, type ObraQueMudou } from "../biblioteca/biblioteca";
import { resolverIdentificador } from "../referencias/buscaDeObra";
import type { CadastroPeloArroba } from "./JanelinhaDoColado";
import { lerOsTrabalhosDaPasta } from "../biblioteca/dos-trabalhos";
import { listaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import JanelaAsObrasMudaram from "./JanelaAsObrasMudaram";
import { avisoDepoisDeDecidir, fraseDaFaixa, linhasDasObrasQueMudaram } from "./obras-mudaram";
import { anosComLetra, listasPorCapitulo } from "../citacoes/dados-da-lista";
import { listasDoEditor } from "../citacoes/lista-no-editor";
import { ListasNoTexto } from "../editor/listas-no-texto";
import { citacoesDoEstiloNoWorker, doProcessadorNoWorker, motorDaLista } from "../citacoes/lista-no-worker";
import { origemDasCitacoes } from "../citacoes/motor";
import { numericoSemNotas } from "../citacoes/numerico";
import { arquivosDasImagens } from "../conversor/elementos";
import { motor } from "../conversor/motor";
import { estilosEmbutidos, textoNoModelo } from "../modelos/embutidos";
import { opcoesDeModelo, problemaDoNome } from "../modelos/galeria";
import type { ModeloResolvido } from "../modelos/tipos";
import { lojaDeModelos, useModelos } from "./modelos-disponiveis";
import JanelaOModeloMudou from "./JanelaOModeloMudou";
import { frasePorQuantidade, linhasDoModeloMudou } from "./o-modelo-mudou";
import type { TrabalhoAoAbrir } from "./modelo-ao-abrir";
import { trabalhoComModeloNovo } from "../modelos/mudou";
import MenuSuspenso from "./MenuSuspenso";
import { JanelaDoNome } from "./JanelasDosModelos";
import { modeloParaSalvar, oQueOsDadosLevam, trabalhoNoModeloNovo } from "./salvar-como-modelo";
import { normaDoTrabalho, nomeDoModelo, trocarOModelo } from "../modelos/norma";
import { foraDaNormaNoTrabalho, type LugarDoBloco } from "../modelos/fora-da-norma";
import { paraOndeIr } from "./fora-da-norma-lista";
import type { AlvoDoPainel } from "../editor/PainelCompleto";
import { formaDasAfiliacoes } from "./afiliacoes";
import { alvoNaAbertura, aberturaComExcecoes, type LugarNaAbertura } from "./alvo-da-abertura";
import { AparenciaDaNorma } from "../editor/extensoes";
import { TitulosDoTrabalho } from "../editor/titulos";
import { ImagensNoEditor } from "../editor/imagens";
import { CitacoesNoTexto } from "../editor/citacoes";
import { citacoesEmNotas, montaNotas } from "../citacoes/notas";
import { documentoDaPrevia, montarTodas, previaDaCitacao, previaNoLugar } from "../citacoes/todas";
import type { NormaDoTrabalho } from "../modelos/norma";
import Gaveta, { type PedidoDeFormulario } from "./Gaveta";
import { estiloDoFormulario } from "./estilo-do-formulario";
import ColunaDeIcones from "./ColunaDeIcones";
import { ATALHO_DE_EXPORTAR, ehAtalhoDasConfiguracoes, ehAtalhoDeExportar, ehAtalhoDeVerElementos, ehAtalhoDoFoco, type Painel } from "./atalhos";
import { useAtalhosDosPaineis } from "./foco-dos-paineis";
import BarraDeStatus from "./BarraDeStatus";
import JanelaDaContagem from "./JanelaDaContagem";
import { contagemDaTela } from "./contagem-na-tela";
import type { Contagem } from "../documento/contagem";
import { ilustracoesPeloId, numerarIlustracoes, REFERENCIA_SEM_ALVO, textoDaReferencia as textoDaIlustracao } from "../modelos/ilustracoes";
import { rotulosDoResumo } from "../forma/abertura";
import { alternarEstrutura, alternarModoFoco, alternarVerElementos, lerExibicao, ligarOEscDoFoco, restaurarExibicao, sairDoModoFoco, useExibicao } from "./exibicao";
import JanelaDeExportar from "./JanelaDeExportar";
import { avisosDoFormato, descricaoDoFormato, type FormatoDeExportacao } from "../exportar/formatos";
import { trabalhoDesenhadoParaPdfa } from "../exportar/pdfa";
import { desenharNoWorker } from "../pdf/motor-do-desenho";
import { PADRAO_DO_PDFA } from "../conversor/padrao-do-pdf";
import { arquivosDoMarkdown, markdownTemCitacoes } from "../exportar/do-markdown";
import { gravarFormatoDeExportacao, gravarOpcoesDoMarkdown, lerFormatoDeExportacao, lerOpcoesDoMarkdown, type OpcoesDoMarkdownNaJanela } from "../exportar/preferencia";
import { pacoteDoMarkdown } from "../markdown/pacote";
import { alvoDoElemento } from "./editor-de-modelo";
import PainelDoCursor from "../editor/PainelDoCursor";
import type { PedidoDoPainel } from "../editor/PainelCompleto";
import { escreverTodos, type Escrita } from "../editor/janelinha";
import { ajustesComComoCitar, CHAVE_DO_COMO_CITAR, comoCitar, escolhasDoTrabalho } from "../referencias/como-citar";
import { ajustesComEscolha, type EscolhaDoAutor } from "../referencias/escolhas";
import AberturaEmBlocos from "./AberturaEmBlocos";
import LinhaDoTituloRepetido from "./LinhaDoTituloRepetido";
import { funcaoPadraoDoOrientador, situacaoDaPaginaDeTitulo } from "./abertura";
import TrocaDeNorma from "./TrocaDeNorma";
import { aplicarTroca, perguntaDaTroca, type PerguntaDaTroca } from "./troca-de-norma";
import Configuracoes from "./Configuracoes";
import type { AssuntoDasConfiguracoes } from "./configuracoes-assuntos";
import { limparDados } from "./trabalho";
import BarraDeMenus from "./BarraDeMenus";
import { itensDosModelos, montarMenus } from "./menus";
import { Simbolo } from "../marca/Marca";
import type { EscolhaDeTema } from "../tema/tema";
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
  /** O modelo que está sendo editado, somado ao de cima. Quando ele muda por fora (Descartar, Salvar), a tela troca a cópia. */
  modelo: ModeloResolvido;
  /** Escreve uma mudança no modelo; devolve o modelo novo, somado. */
  mudar: (elemento: string, escrita: Escrita) => { ok: true; avisos: string[]; modelo: ModeloResolvido } | { ok: false; erro: string };
  cabecalho: ReactNode;
  /** O índice dos módulos: `abrir` mostra as regras de um item (e põe uma linha à vista). `atual` é o item das regras abertas. */
  indice: (abrir: (item: string, linha?: string) => void, atual: string | null) => ReactNode;
  /** O que o painel mostra para um item do índice (o elemento, as linhas, o que vem antes delas). */
  alvoDoItem: (item: string, linha?: string) => Omit<AlvoDoPainel, "chave" | "escreverExcecoes">;
}

/** No Editor de modelo, o documento de exemplo não vai para o disco. */
const semGravar = (a: Armazenamento): Armazenamento =>
  Object.assign(Object.create(a) as Armazenamento, { salvar: async () => {}, renomear: async (arquivo: string) => arquivo });

interface Props {
  arquivo: string;
  trabalho: Trabalho;
  /** O trabalho acabou de ser criado: o nome já vem selecionado para trocar. */
  novo?: boolean;
  aoVoltar: () => void;
  /** O tema escolhido e como trocá-lo: fica em Arquivo › Preferências. */
  temaEscolhido: EscolhaDeTema;
  aoEscolherTema: (escolha: EscolhaDeTema) => void;
  /** O modelo de agora entrou sozinho ao abrir (4b-1, modelo-ao-abrir.ts): o trabalho precisa ser salvo. */
  atualizadoAoAbrir?: boolean;
  /** O modelo mudou no que mexe no PDF (4b-3): a faixa "o modelo mudou" e a janela com as escolhas. */
  perguntaDoModelo?: TrabalhoAoAbrir["aPerguntar"];
  /** As obras do trabalho que mudaram na biblioteca (5e-2): a faixa "as obras mudaram" e a janela com as escolhas. */
  obrasQueMudaram?: ObraQueMudou[];
  /** Dentro do Editor de modelo (4b-6a): o documento de exemplo, que escreve no modelo. */
  edicao?: EdicaoNaTela;
  /**
   * O arquivo estava numa versão antiga e foi convertido ao abrir (R0c-4, B-M4): a versão dele. A primeira gravação
   * guarda antes uma cópia do arquivo como estava.
   */
  convertidoDaVersao?: number;
}

export default function TelaDoTrabalho({ arquivo, trabalho, novo, aoVoltar, temaEscolhido, aoEscolherTema, atualizadoAoAbrir, perguntaDoModelo, obrasQueMudaram, edicao, convertidoDaVersao }: Props) {
  // O "controle remoto" do editor, para os menus (desfazer, inserir...).
  const comandos = useRef<ComandosDoEditor | null>(null);
  const lerTexto = useRef<(() => Bloco[]) | null>(null);
  // R3g-1: a Abertura mora na lista do trabalho, antes do texto; a tela de hoje a vê como antes
  // (forma/abertura-na-lista.ts), com o modelo do trabalho e as escolhas dele (o mesmo da conversão dos arquivos antigos).
  const [naTela] = useState(() => ({
    texto: textoDe(trabalho.documento),
    ...aberturaNaTela(trabalho.documento, modeloComAjustes(trabalho.modelo, trabalho.ajustes)),
  }));
  const ultimoTexto = useRef<Bloco[]>(naTela.texto);
  // As referências não passam pelo editor: ficam aqui, e o documento é montado
  // na hora de gravar. Assim, nada que aconteça no editor apaga uma referência.
  const referencias = useRef<Referencia[]>(trabalho.documento.referencias);
  // As obras que entram na lista sem citação no texto (5d-2): "nas referências" e "consultada". Ficam aqui, como as referências.
  const obrasSemCitacao = useRef<MarcasDasObras | undefined>(trabalho.documento.obrasSemCitacao);
  // As obras citadas que ficam fora da lista (5f-1a; a tela é da 5f-4). Ficam aqui e voltam inteiras ao gravar.
  const foraDaLista = useRef<string[] | undefined>(trabalho.documento.foraDaLista);
  /** As marcas das obras no trabalho, como vão para o documento. */
  const marcasDoTrabalho = (): Pick<Documento, "obrasSemCitacao" | "foraDaLista"> => ({
    ...(obrasSemCitacao.current ? { obrasSemCitacao: obrasSemCitacao.current } : {}),
    ...(foraDaLista.current?.length ? { foraDaLista: foraDaLista.current } : {}),
  });
  // Os dados do trabalho, a abertura (capa, resumos...) e as imagens também
  // ficam aqui, fora do editor, e voltam inteiros ao gravar. Os dados e a
  // abertura são mudados pelas Configurações e pela Abertura em blocos;
  // a tela se redesenha pela versaoDaAbertura (os valores ficam nos refs).
  const dados = useRef<DadosDoTrabalho>(trabalho.documento.dados);
  mudarIdiomaDoTexto(dados.current.idioma);
  const abertura = useRef<Abertura>(naTela.abertura);
  const imagens = useRef<Imagem[]>(trabalho.documento.imagens);
  // O "só este" do título repetido no começo do texto (etapa 3j) também fica aqui e volta inteiro ao gravar.
  // A linha fina que o mostra no alto do texto, e o Delete que o muda, são da 3j-2 (LinhaDoTituloRepetido).
  const tituloRepetido = useRef<TituloRepetidoNaTela>(naTela.tituloRepetido);
  // Etapa 3m-1: a Abertura aberta ou recolhida, lembrada por trabalho (começa recolhida).
  const aberturaAberta = useRef(!!trabalho.documento.aberturaAberta);
  // As figuras buscam e guardam as imagens aqui. A imagem de uma figura apagada
  // fica guardada até fechar o trabalho (para o "desfazer" funcionar), mas não vai para o arquivo.
  // Desde a 4a-4, a logo que o modelo traz (decisão 5) também é achada aqui, para a capa a mostrar.
  const imagensNoEditor = useMemo(
    () =>
      new ImagensNoEditor(
        () => {
          const logo = modeloAtual.current.dadosDaInstituicao?.logo;
          return logo && !imagens.current.some((i) => i.id === logo.id) ? [...imagens.current, logo] : imagens.current;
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
  const rotuloDaLista = () => textoNoModelo(lerNorma.current().modelo, "referencias", "título") ?? "Referências";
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
  const avisarTitulos = () => titulos.mudar(lerNorma.current().modelo, dados.current.tipo, modeloAtual.current);
  if (!titulos.modelo) avisarTitulos();
  // O texto de cada citação na norma: o motor monta todas juntas, na ordem do
  // texto, depois de uma pausa, e refaz quando as referências, a norma ou as
  // escolhas do autor mudam. Num estilo importado (4a-3b, decisão 17), as
  // citações vêm do processador, no worker, e o editor espera a resposta para
  // mostrá-las (escolha do Francisco, 01/12/2026).
  const citacoes = useMemo(
    () =>
      new CitacoesNoTexto((blocos) => {
        const doc = documentoDaTela({ versao: VERSAO_DO_FORMATO, dados: dados.current, referencias: referencias.current, imagens: imagens.current, ...marcasDoTrabalho() }, abertura.current, tituloRepetido.current, blocos, lerNorma.current().modelo);
        const n = lerNorma.current();
        return origemDasCitacoes(n.perfil) === "estilo" ? citacoesDoEstiloNoWorker(doc, n.modelo, n.csl) : montarTodas(doc, n.perfil);
      }, () => ({
        // Os avisos do texto (5d-2): com a lista ao fim de cada capítulo, vários blocos são o esperado; e uma obra
        // marcada "nas referências" ou "consultada" pede a lista mesmo sem citação.
        porCapitulo: listasPorCapitulo(lerNorma.current().modelo),
        semCitacao: temObraSemCitacao(obrasSemCitacao.current, referencias.current.map((r) => r.id)),
        // O sistema numérico com notas de rodapé (14a): avisa, sem impedir. Num estilo importado, o numérico é o do estilo (14a-2).
        numericoSemNotas: numericoSemNotas(lerNorma.current().perfil, lerNorma.current().csl),
      }), () => referencias.current),
    [],
  );
  // A lista de referências como texto no editor (5d-2): o mesmo cálculo do PDF (doProcessadorNoWorker),
  // refeito depois das citações, que mudam com o texto, as obras e a norma.
  const listasNoTexto = useMemo(
    () =>
      new ListasNoTexto(async (blocos) => {
        const doc = documentoDaTela({ versao: VERSAO_DO_FORMATO, dados: dados.current, referencias: referencias.current, imagens: imagens.current, ...marcasDoTrabalho() }, abertura.current, tituloRepetido.current, blocos, lerNorma.current().modelo);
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
      tituloRepetido.current,
      ultimoTexto.current,
      lerNorma.current().modelo,
    );
    const usadas = imagensUsadas(doc.blocos);
    // Uma folha arrumada à mão que mostra a logo do modelo guarda a imagem no trabalho (escolha do Francisco, 4b):
    // se o modelo trocar ou tirar a logo depois, a folha continua como a pessoa deixou.
    imagens.current = comALogoDoModelo(imagens.current, usadas, modeloAtual.current.dadosDaInstituicao?.logo);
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
  const alternarPainel = (qual: Painel) => {
    if (lerExibicao().modoFoco) {
      sairDoModoFoco();
      setPainel(qual);
    } else setPainel((atual) => (atual === qual ? null : qual));
  };
  alternarPainelRef.current = alternarPainel;
  const exibicao = useExibicao();
  // Ao fechar o trabalho, o modo foco e o "Ver elementos" voltam a desligados.
  useEffect(() => restaurarExibicao, []);

  // A contagem de palavras (17c): o número da barra de status e a janela por parte. Refeita 300 ms depois de uma mudança
  // no texto, na Abertura, nas citações ou nas listas montadas (molde: LinhaDoTituloRepetido).
  const [contagem, setContagem] = useState<Contagem | null>(null);
  const [selecionadas, setSelecionadas] = useState<number | null>(null);
  const [contagemAberta, setContagemAberta] = useState(false);
  const contar = useCallback((): Contagem | null => {
    try {
      const blocos = lerTexto.current ? lerTexto.current() : ultimoTexto.current;
      const modelo = lerNorma.current().modelo;
      const alvos = ilustracoesPeloId(numerarIlustracoes(blocos, modelo));
      return contagemDaTela({
        abertura: abertura.current,
        blocos,
        montadas: citacoes.montadasNaOrdem(),
        referenciasDasNotas: listasNoTexto.referenciaDaNota,
        listas: listasNoTexto.pronta,
        referenciaCruzada: (alvo) => {
          const n = alvos.get(alvo);
          return n ? textoDaIlustracao(n) : REFERENCIA_SEM_ALVO;
        },
        rotuloDoResumo: (r) => rotulosDoResumo(modelo, r).rotulo,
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
  const abrirPainelDeOpcoes = (modo: "todos" | "este") => {
    sairDoModoFoco();
    setPainel("ajustes");
    setPedidoDoPainel((p) => ({ n: p.n + 1, modo }));
  };
  // O painel numa peça ou num bloco da Abertura: ele segue esse lugar até a pessoa clicar no texto (aí volta a seguir o cursor) ou fechar.
  const [lugarNaAbertura, setLugarNaAbertura] = useState<LugarNaAbertura | null>(null);
  const abrirPainelDaAbertura = (lugar: LugarNaAbertura, modo: "todos" | "este") => {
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
  // Alt+M: o modo foco (não existe no Editor de modelo); Alt+V: o "Ver elementos". Com uma janela aberta na frente, esperam.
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
  const abrirExportarRef = useRef<() => void>(() => {});
  // Alt+E: a janela Exportar (6e), igual aos outros: espera se há uma janela aberta na frente.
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
  // O menu Modelo › Adicionar à abertura… abre a lista da Abertura.
  const [pedidoDeAdicionar, setPedidoDeAdicionar] = useState(0);
  // "Ir ao bloco" da Abertura: ela abre (começa recolhida) e a tela leva ao bloco.
  const [pedidoDeIr, setPedidoDeIr] = useState<{ bloco: number; n: number } | null>(null);
  // A janela de configurações (17d-1): o assunto aberto e se o cursor começa na busca.
  const [configuracoes, setConfiguracoes] = useState<{ assunto: AssuntoDasConfiguracoes; buscar: boolean } | null>(null);
  const [exportando, setExportando] = useState(false);
  const corretor = useCorretor();
  // O PDF costuma sair rápido: o favo só aparece se a montagem demorar (marca/espera.ts).
  // A janela Exportar (6e): aberta ou não; "concluida" fecha a janela quando o arquivo foi salvo.
  const [janelaDeExportar, setJanelaDeExportar] = useState<{ formatoInicial: FormatoDeExportacao; markdownInicial: OpcoesDoMarkdownNaJanela; temCitacoes: boolean } | null>(null);
  const [exportacaoConcluida, setExportacaoConcluida] = useState(false);
  const [exportado, setExportado] = useState<{ onde: string; salvo: string; abrir: string } | null>(null);
  const [trocaDeNorma, setTrocaDeNorma] = useState<PerguntaDaTroca | null>(null);
  const manterDepoisDaTroca = useCallback(() => setTrocaDeNorma(null), []);

  // As imagens já lidas de volta numa gravação: a leitura de volta não relê o texto delas a cada pausa (R0c-1).
  const imagensConferidas = useMemo(() => new WeakSet<Imagem>(), []);
  const salvamento = useMemo(
    () =>
      new SalvamentoAutomatico({
        // Um trabalho de versão antiga ganha uma cópia do arquivo de antes, antes da primeira gravação por cima (R0c-4).
        armazenamento: edicao ? semGravar(armazenamento) : convertidoDaVersao ? comCopiaAntesDeGravar(armazenamento, convertidoDaVersao) : armazenamento,
        arquivo,
        // Lido de volta antes de gravar (R0c-1, A-M3): o que não abriria não vai por cima do arquivo.
        conteudo: () =>
          escreverConferido(
            {
              ...trabalho,
              nome: nomeSalvo.current,
              modificadoEm: new Date().toISOString(),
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

  useEffect(() => {
    const parar = salvamento.ouvir((s) => {
      setSituacao(s);
      // O texto não abriria de novo (R0c-1): tentar de novo sozinho não resolve, então a faixa diz por quê.
      if (s.tipo === "erro" && s.naoAbriria) setProblema((antes) => antes ?? `Não consegui salvar: ${s.mensagem}. O arquivo de antes continua como estava.`);
    });
    // Ao fechar o programa: grava o que faltar. Se não conseguir, não deixa fechar sem avisar (sair.ts).
    // (O documento de exemplo do Editor de modelo não é gravado: quem pergunta é o editor.)
    const desregistrar = edicao ? () => {} : registrarAntesDeSair(async () => {
      try {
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
    };
  }, [salvamento]);

  useEffect(() => {
    if (novo) campoDoNome.current?.select();
  }, [novo]);

  // O modelo de agora entrou sozinho (só o que não muda o PDF): grava a cópia nova.
  useEffect(() => {
    if (atualizadoAoAbrir) salvamento.houveMudanca();
  }, [atualizadoAoAbrir, salvamento]);

  const confirmarNome = async () => {
    const limpo = nome.replace(/\s+/g, " ").trim();
    if (!limpo) {
      setNome(nomeSalvo.current);
      return;
    }
    if (limpo === nomeSalvo.current) return;
    nomeSalvo.current = limpo;
    setNome(limpo);
    salvamento.houveMudanca();
    try {
      await salvamento.renomear(limpo);
    } catch (e) {
      setProblema(`Não consegui trocar o nome do arquivo: ${(e as Error).message}.`);
    }
  };

  /** Abre a janela Exportar, no último formato que a pessoa escolheu. */
  const abrirExportar = () => {
    if (exportando) return;
    setExportacaoConcluida(false);
    setJanelaDeExportar({ formatoInicial: lerFormatoDeExportacao(), markdownInicial: lerOpcoesDoMarkdown(), temCitacoes: markdownTemCitacoes(lerDocumento.current()) });
  };
  abrirExportarRef.current = abrirExportar;
  const fecharExportar = useCallback(() => setJanelaDeExportar(null), []);
  const arquivosDoMarkdownDoTrabalho = useCallback((citacoes: OpcoesDoMarkdownNaJanela["citacoes"]) => arquivosDoMarkdown(lerDocumento.current(), citacoes), []);
  const avisosDaExportacao = useCallback((f: FormatoDeExportacao) => avisosDoFormato(f, lerDocumento.current(), lerNorma.current().modelo), []);

  const exportar = async (formato: FormatoDeExportacao, markdown?: OpcoesDoMarkdownNaJanela) => {
    setExportando(true);
    setProblema(null);
    setExportado(null);
    const descricao = descricaoDoFormato(formato);
    try {
      const { modelo, csl } = lerNorma.current();
      const doc = lerDocumento.current();
      // A lista e, num estilo importado (4a-3b), as citações do texto vêm do processador, no worker.
      const { listas, citacoes } = await doProcessadorNoWorker(doc, modelo, csl);
      if (formato === "docx") {
        // O Word (6a-2) é montado no worker dele, com a mesma lista e as mesmas citações do PDF.
        const { bytes } = await motorDoWord.montar(doc, modelo, { titulo: nomeSalvo.current, listas, citacoes });
        const onde = await armazenamento.exportarDocx(nomeDoDocx(nomeSalvo.current), bytes);
        if (onde) {
          setExportado({ onde, salvo: descricao.salvo, abrir: descricao.abrir });
          setExportacaoConcluida(true);
        }
        return;
      }
      if (formato === "md") {
        // O Markdown (6d) é montado aqui mesmo: é só texto, sem paginar. As citações e os arquivos vêm da escolha da janela.
        const opcoes = markdown ?? lerOpcoesDoMarkdown();
        const nomeBase = nomeDoMarkdown(nomeSalvo.current).replace(/\.md$/, "");
        const pacote = await pacoteDoMarkdown(doc, modelo, { nomeBase, listas, citacoes, citacoesComo: opcoes.citacoes, arquivos: opcoes.arquivos });
        const onde = await armazenamento.exportarMarkdown((pacote.tipo === "zip" ? nomeDoZipDoMarkdown : nomeDoMarkdown)(nomeSalvo.current), pacote);
        if (onde) {
          setExportado({ onde, salvo: descricao.salvo, abrir: descricao.abrir });
          setExportacaoConcluida(true);
        }
        return;
      }
      // O PDF/A (6e): as imagens em PDF viram o desenho da primeira página delas (6b-1c; o PDF/A não aceita PDF dentro
      // dele), e as propriedades levam o título e os autores.
      const pdfa = formato === "pdfa";
      const t = pdfa ? await trabalhoDesenhadoParaPdfa(doc, modelo, desenharNoWorker) : { doc, modelo };
      const typst = documentoParaTypst(t.doc, t.modelo, { titulo: nomeSalvo.current, listas, citacoes, ...(pdfa ? { paraPdfa: true } : {}) });
      const pdf = await motor.pdf(typst, arquivosDasImagens(t.doc, t.modelo), pdfa ? PADRAO_DO_PDFA : undefined);
      const onde = await armazenamento.exportarPdf((pdfa ? nomeDoPdfa : nomeDoPdf)(nomeSalvo.current), pdf);
      if (onde) {
        setExportado({ onde, salvo: descricao.salvo, abrir: descricao.abrir });
        setExportacaoConcluida(true);
      }
    } catch (e) {
      setProblema(`Não consegui exportar ${descricao.nome}: ${(e as Error).message}.`);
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
  // 16d: os esqueletos de texto. "escolher" abre a janela do Inserir › Esqueleto; "salvar" guarda os títulos do trabalho.
  const esqueletos = useEsqueletos();
  const [janelaDoEsqueleto, setJanelaDoEsqueleto] = useState<"escolher" | "salvar" | null>(null);
  const [apagandoEsqueleto, setApagandoEsqueleto] = useState<EsqueletoDisponivel | null>(null);
  // "O modelo mudou" (4b-3): a pergunta que veio ao abrir, a janela aberta e o aviso do que foi decidido.
  const [modeloMudou, setModeloMudou] = useState(perguntaDoModelo);
  const [mudouAberta, setMudouAberta] = useState(false);
  const [avisoDoModelo, setAvisoDoModelo] = useState<string | null>(null);
  // "As obras mudaram" (5e-2): as obras que a biblioteca corrigiu, a janela aberta e o aviso do que foi decidido.
  const [obrasMudaram, setObrasMudaram] = useState<ObraQueMudou[]>(obrasQueMudaram ?? []);
  const [obrasAberta, setObrasAberta] = useState(false);
  const [avisoDasObras, setAvisoDasObras] = useState<string | null>(null);

  const trocarNorma = (id: string) => {
    if (id === modeloAtual.current.identificacao.id) return;
    const escolhido = opcoes.find((o) => o.id === id)?.modelo;
    if (escolhido) usarModelo(escolhido);
  };

  /** O trabalho passa a usar outro modelo (o do Apud, um da pessoa, ou o que acabou de ser salvo). */
  const usarModelo = (m: ModeloResolvido, perguntar = true) => {
    try {
      // Um modelo que não monta (sem o estilo das referências, por exemplo) não entra: trocarOModelo dá o erro.
      // É o mesmo caminho da conferência ABNT ↔ APA (5g-1).
      const troca = trocarOModelo({ modelo: modeloAtual.current, ajustes: ajustes.current }, m, estilosEmbutidos());
      // A norma é um ponto de partida: nada sai da Abertura sozinho. A pergunta diz o que a nova norma não pede e o que ela põe de início.
      if (perguntar) setTrocaDeNorma(perguntaDaTroca(abertura.current, m, dados.current.tipo));
      modeloAtual.current = troca.trabalho.modelo;
      norma.current = troca.norma;
      setNomeDaNorma(m.identificacao.nome);
      aparencia.mudar(rotuloDaLista());
      avisarTitulos();
      citacoes.agendar(0);
      salvamento.houveMudanca();
      mudancas.dispatchEvent(new Event("mudou"));
    } catch (e) {
      setProblema(`Não consegui trocar o modelo: ${(e as Error).message}.`);
    }
  };


  /**
   * A pessoa decidiu sobre o que o modelo mudou: aplica as mudanças marcadas na
   * cópia do modelo do trabalho (as escolhas dele continuam por cima) e grava.
   * O que ficou sem marca é lembrado no arquivo e não é perguntado de novo.
   */
  const aplicarModeloMudou = (aceitas: string[]) => {
    if (!modeloMudou) return;
    try {
      const { atual, mudou } = modeloMudou;
      const feito = trabalhoComModeloNovo({ ...trabalho, modelo: modeloAtual.current, ajustes: ajustes.current }, atual, aceitas);
      // Antes de trocar: um modelo que não monta (com as escolhas do trabalho) não entra.
      normaDoTrabalho(feito.trabalho.modelo, estilosEmbutidos(), feito.trabalho.ajustes[feito.trabalho.modelo.identificacao.nome] ?? {});
      const linhas = linhasDoModeloMudou(mudou);
      const marcadas = new Set(aceitas);
      const aplicadas = linhas.filter((l) => l.chaves.every((c) => marcadas.has(c))).length;
      ajustes.current = feito.trabalho.ajustes;
      usarModelo(feito.trabalho.modelo, false);
      const saidas = feito.escolhasQueSairam.length;
      setAvisoDoModelo(
        (aplicadas === linhas.length
          ? "As mudanças do modelo foram aplicadas neste trabalho."
          : aplicadas === 0
            ? "O trabalho continua como estava. O Apud não vai perguntar de novo sobre estas mudanças."
            : `Foram aplicadas ${aplicadas} de ${frasePorQuantidade(linhas.length)}. As outras ficam como estavam, e o Apud não vai perguntar de novo sobre elas.`) +
          (saidas ? ` ${saidas === 1 ? "Uma escolha sua saiu" : `${saidas} escolhas suas saíram`} porque o modelo não ${saidas === 1 ? "a aceita" : "as aceita"} mais.` : ""),
      );
      setModeloMudou(undefined);
      setMudouAberta(false);
    } catch (e) {
      setMudouAberta(false);
      setProblema(`Não consegui aplicar as mudanças do modelo: ${(e as Error).message}.`);
    }
  };

  /** No Editor de modelo: o modelo mudou (uma regra, Descartar, Salvar). O texto de exemplo se refaz com ele. */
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
  useEffect(() => {
    if (edicao && edicao.modelo !== modeloAtual.current) trocarCopiaDoModelo(edicao.modelo);
  }, [edicao?.modelo]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Fonte nova ou editada (o código é o mesmo). O PDF e as citações se refazem.
   * Desde a 5e, a obra vai também para a biblioteca da pessoa (mudar num
   * trabalho muda a biblioteca; os outros trabalhos que a usam perguntam ao
   * abrir). O formulário não conhece a ligação: ela vem da obra de antes. O
   * documento de exemplo do Editor de modelo não mexe na biblioteca.
   */
  const salvarReferencia = (nova: Referencia) => {
    const antes = referencias.current.find((x) => x.id === nova.id);
    const comLigacao = antes?.biblioteca && !nova.biblioteca ? { ...nova, biblioteca: antes.biblioteca } : nova;
    const r = edicao ? comLigacao : gravarDoTrabalho(bibliotecaDaPessoa, comLigacao, trabalho.criadoEm, referencias.current);
    referencias.current = antes ? referencias.current.map((x) => (x.id === r.id ? r : x)) : [...referencias.current, r];
    // Quem mexeu na obra aqui decidiu: a edição vale mais que a correção que esperava na biblioteca.
    tirarDasQueMudaram(r.id);
    depoisDeMudarOsDados();
  };

  /** A obra deixa de esperar a decisão sobre a mudança da biblioteca (foi editada ou apagada neste trabalho). */
  const tirarDasQueMudaram = (id: string) => setObrasMudaram((m) => (m.some((x) => x.obra === id) ? m.filter((x) => x.obra !== id) : m));

  /** As citações dessa fonte continuam no texto: o motor as marca como referência apagada. */
  const apagarReferencia = (id: string) => {
    referencias.current = referencias.current.filter((x) => x.id !== id);
    obrasSemCitacao.current = marcasDasQueExistem(obrasSemCitacao.current, referencias.current.map((x) => x.id));
    foraDaLista.current = foraDaLista.current?.filter((x) => x !== id);
    tirarDasQueMudaram(id);
    depoisDeMudarOsDados();
  };

  /**
   * A pessoa decidiu sobre as obras que mudaram na biblioteca: as marcadas
   * passam a ter os dados dela; as outras ficam como estão. As duas ficam
   * ligadas à revisão de agora (o Apud não pergunta de novo até a obra mudar
   * outra vez). Vai para o arquivo na próxima gravação, como a ligação.
   */
  const decidirObras = (marcadas: string[]) => {
    setObrasAberta(false);
    const total = obrasMudaram.length;
    const atualizar = new Set(marcadas);
    // A biblioteca guarda a versão que este trabalho manteve, para ela não voltar ao abrir (R0c-3, B-D2).
    const feito = bibliotecaDaPessoa.mudar((b) => {
      const d = decidirAsMudancas(b, trabalho.criadoEm, referencias.current, atualizar);
      return { biblioteca: d.biblioteca, valor: d.referencias };
    });
    if (!feito) return;
    referencias.current = feito.valor;
    setAvisoDasObras(avisoDepoisDeDecidir(marcadas.length, total));
    setObrasMudaram([]);
    depoisDeMudarOsDados();
  };

  /** "Usar neste trabalho" na aba Biblioteca da gaveta: a obra entra aqui, ligada à da biblioteca. */
  const trazerDaBiblioteca = (obra: Referencia) => {
    referencias.current = [...referencias.current, obra];
    depoisDeMudarOsDados();
  };

  /** As obras trazidas de um arquivo (5f-4b) entram no trabalho, todas de uma vez (uma só conta da lista e do PDF). */
  const trazerVariasDaBiblioteca = (obras: Referencia[]) => {
    referencias.current = [...referencias.current, ...obras];
    depoisDeMudarOsDados();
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
    salvamento.houveMudanca();
    mudancas.dispatchEvent(new Event("mudou"));
  };

  const depoisDeMudarDadosOuAbertura = (redesenhar: boolean) => {
    if (redesenhar) setVersaoDaAbertura((v) => v + 1);
    salvamento.houveMudanca();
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

  /** O "só este" do título repetido mudou (a linha fina no alto do texto): vai para o arquivo e para o PDF. */
  /** A Abertura abriu ou se recolheu: só o arquivo muda (o PDF, não). */
  const mudarAberturaAberta = useCallback((aberta: boolean) => {
    aberturaAberta.current = aberta;
    salvamento.houveMudanca();
  }, [salvamento]);

  const mudarTituloRepetido = (novo: TituloRepetidoNaTela) => {
    tituloRepetido.current = novo;
    depoisDeMudarDadosOuAbertura(true);
  };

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
  /** Uma escolha do autor: grava em ajustes[norma] só o que difere do padrão do perfil. */
  const escolher = (e: EscolhaDoAutor, valor: string) => {
    const nome = modeloAtual.current.identificacao.nome;
    // "Como citar" (14b-2) são duas regras juntas: o sistema de chamada e o estilo pronto.
    const como = e.chave === CHAVE_DO_COMO_CITAR ? comoCitar(modeloAtual.current, ajustes.current[nome]) : undefined;
    const novos = como ? ajustesComComoCitar(ajustes.current, nome, como, valor) : ajustesComEscolha(ajustes.current, nome, e.chave, valor, e.padrao);
    try {
      // Confere antes de guardar: uma escolha que o modelo não aceita nunca chega ao arquivo.
      const { problemas } = normaDoTrabalho(modeloAtual.current, estilosEmbutidos(), novos[nome] ?? {});
      if (problemas.length) throw new Error(problemas.map((p) => p.texto).join(" "));
    } catch (erro) {
      setProblema(`Não consegui aplicar essa escolha: ${(erro as Error).message}`);
      return;
    }
    ajustes.current = novos;
    norma.current = null;
    aparencia.mudar(rotuloDaLista());
    avisarTitulos();
    depoisDeMudarOsDados();
  };

  /**
   * "Todos os iguais" da janelinha do ⚙: grava nas escolhas do trabalho (a mesma
   * camada das Escolhas do autor), com o aviso de quando o valor sai da norma.
   */
  const mudarTodos = (elemento: string, escrita: Escrita): { ok: true; avisos: string[] } | { ok: false; erro: string } => {
    if (edicao) {
      const r = edicao.mudar(elemento, escrita);
      if (!r.ok) return r;
      trocarCopiaDoModelo(r.modelo);
      return { ok: true, avisos: r.avisos };
    }
    const nome = modeloAtual.current.identificacao.nome;
    const r = escreverTodos(modeloAtual.current, ajustes.current[nome] ?? {}, elemento, escrita);
    if (!r.ok) return r;
    const novos = { ...ajustes.current };
    if (Object.keys(r.ajustes).length) novos[nome] = r.ajustes;
    else delete novos[nome];
    try {
      // Confere antes de guardar: uma escolha que o modelo não aceita nunca chega ao arquivo.
      const { problemas } = normaDoTrabalho(modeloAtual.current, estilosEmbutidos(), novos[nome] ?? {});
      if (problemas.length) return { ok: false, erro: problemas.map((p) => p.texto).join(" ") };
    } catch (erro) {
      return { ok: false, erro: (erro as Error).message };
    }
    ajustes.current = novos;
    norma.current = null;
    aparencia.mudar(rotuloDaLista());
    avisarTitulos();
    depoisDeMudarOsDados();
    return { ok: true, avisos: r.avisos };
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
    if (!mesmoSemSalvar) {
      try {
        await salvamento.salvarAgora();
      } catch (e) {
        setProblema(`Não consegui salvar: ${(e as Error).message}.`);
        return;
      }
    }
    if (paraOInicio) lembrarPasta(null);
    aoVoltar();
  };

  // O índice do Editor de modelo pediu as regras de um elemento: o painel mostra ele (até a pessoa clicar no texto).
  const alvoDoIndiceNoPainel: AlvoDoPainel | null = alvoDoIndice
    ? { ...(edicao?.alvoDoItem ?? alvoDoElemento)(alvoDoIndice.elemento, alvoDoIndice.linha), chave: `indice:${alvoDoIndice.elemento}:${alvoDoIndice.linha ?? ""}:${alvoDoIndice.n}`, escreverExcecoes: () => {} }
    : null;
  const abrirDoIndice = (elemento: string, linha?: string) => {
    setLugarNaAbertura(null);
    setAlvoDoIndice({ elemento, ...(linha ? { linha } : {}), n: Date.now() });
    setPainel("ajustes");
  };

  const tela = (
    <div className={`tela ${edicao ? "tela-do-editor-de-modelo" : ""}`}>
      {edicao ? edicao.cabecalho : (
      <header className="cab" data-tauri-drag-region>
        <button
          type="button"
          className="cab-simbolo mk-gatilho"
          onClick={() => voltar(false, true)}
          aria-label="Voltar para o início"
          title="Voltar para o início"
        >
          <Simbolo altura={34} titulo="" />
        </button>
        <div className="cab-andar1" data-tauri-drag-region>
          <label className="oculto" htmlFor="nome-do-trabalho">
            Nome do trabalho
          </label>
          <input
            id="nome-do-trabalho"
            ref={campoDoNome}
            className="campo-nome"
            value={nome}
            size={Math.max(12, Math.min(nome.length + 1, 60))}
            onChange={(e) => setNome(e.target.value)}
            onBlur={confirmarNome}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                setNome(nomeSalvo.current);
                setTimeout(() => campoDoNome.current?.blur());
              }
            }}
          />
          <MenuSuspenso
            rotulo={
              <>
                {nomeDaNorma}
                <span className="cab-norma-seta" aria-hidden="true">
                  ▾
                </span>
              </>
            }
            rotuloAcessivel={`Modelo do trabalho: ${nomeDaNorma}`}
            titulo={`${nomeDoModelo(modeloAtual.current)} · trocar o modelo`}
            classeDoBotao="cab-norma cab-seletor"
            itens={() => itensDosModelos({ norma: modeloAtual.current.identificacao.id, modelos: opcoes, aoTrocarNorma: trocarNorma, aoSalvarComoModelo: () => setSalvarComoModelo(true) }).filter((i) => i.tipo !== "separador" || i.id !== "sep-modelos")}
          />
          <span style={{ flex: 1, alignSelf: "stretch" }} data-tauri-drag-region />
          <button type="button" className="btn primario" onClick={abrirExportar} disabled={exportando} title={`Exportar o trabalho (${ATALHO_DE_EXPORTAR.texto})`} aria-keyshortcuts={ATALHO_DE_EXPORTAR.texto}>
            Exportar…
          </button>
        </div>
        <div className="cab-andar2" data-tauri-drag-region>
          <BarraDeMenus
            menus={montarMenus({
              corretorLigado: corretor,
              aoAlternarCorretor: () => escolherCorretor(!corretor),
              norma: modeloAtual.current.identificacao.id,
              modelos: opcoes,
              aoSalvarComoModelo: () => setSalvarComoModelo(true),
              aoEscolherEsqueleto: () => setJanelaDoEsqueleto("escolher"),
              aoSalvarComoEsqueleto: () => setJanelaDoEsqueleto("salvar"),
              temaEscolhido,
              painelAberto: painel,
              estruturaRecolhida: exibicao.estruturaRecolhida,
              verElementos: exibicao.verElementos,
              modoFoco: exibicao.modoFoco,
              aoAlternarEstrutura: alternarEstrutura,
              aoAlternarVerElementos: alternarVerElementos,
              aoAlternarModoFoco: alternarModoFoco,
              podeCitar: true,
              exportando,
              temEscolhasDoAutor: escolhas.length > 0,
              aoVoltar: () => voltar(),
              aoExportar: abrirExportar,
              aoAbrirConfiguracoes: (assunto, buscar = false) => setConfiguracoes({ assunto, buscar }),
              aoAdicionarAAbertura: () => setPedidoDeAdicionar((n) => n + 1),
              aoEscolherTema,
              aoTrocarNorma: trocarNorma,
              aoAlternarPainel: alternarPainel,
              desfazer: () => comandos.current?.desfazer(),
              refazer: () => comandos.current?.refazer(),
              colar: (soTexto) => comandos.current?.colar(soTexto),
              inserir: (o) => comandos.current?.inserir(o),
            })}
          />
        </div>
      </header>
      )}
      {modeloMudou && (
        <div className="faixa-aviso faixa-info faixa-do-modelo" role="status">
          <span>
            O modelo <b>{modeloMudou.atual.identificacao.nome}</b> mudou desde que este trabalho foi feito: {frasePorQuantidade(linhasDoModeloMudou(modeloMudou.mudou).length)} para você decidir.
          </span>
          <button type="button" className="btn" onClick={() => setMudouAberta(true)}>
            Ver o que mudou
          </button>
        </div>
      )}
      {obrasMudaram.length > 0 && (
        <div className="faixa-aviso faixa-info faixa-do-modelo" role="status">
          <span>{fraseDaFaixa(obrasMudaram.length)}</span>
          <button type="button" className="btn" onClick={() => setObrasAberta(true)}>
            Ver o que mudou
          </button>
        </div>
      )}
      {avisoDasObras && (
        <div className="faixa-ok" role="status">
          <span>{avisoDasObras}</span>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={() => setAvisoDasObras(null)}>
            Fechar aviso
          </button>
        </div>
      )}
      {avisoDoModelo && (
        <div className="faixa-ok" role="status">
          <span>{avisoDoModelo}</span>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={() => setAvisoDoModelo(null)}>
            Fechar aviso
          </button>
        </div>
      )}
      {exportado && (
        <div className="faixa-ok" role="status">
          <span>
            {exportado.salvo} <b>{exportado.onde}</b>
          </span>
          <span style={{ flex: 1 }} />
          {rodandoNoPrograma && (
            <button type="button" className="btn" onClick={() => armazenamento.abrirExportado().catch((e) => setProblema((e as Error).message))}>
              {exportado.abrir}
            </button>
          )}
          <button type="button" className="btn" onClick={() => setExportado(null)}>
            Fechar aviso
          </button>
        </div>
      )}
      {problema && (
        <div className="faixa-erro" role="alert">
          <span>{problema} O texto continua aqui na tela.</span>
          <span style={{ flex: 1 }} />
          <button
            type="button"
            className="btn"
            onClick={async () => {
              setProblema(null);
              try {
                await salvamento.salvarAgora();
              } catch (e) {
                setProblema(`Não consegui salvar: ${(e as Error).message}.`);
              }
            }}
          >
            Tentar de novo
          </button>
          <button type="button" className="btn" onClick={() => setProblema(null)}>
            Fechar aviso
          </button>
        </div>
      )}
      <Editor
        focarAoAbrir={!edicao}
        inicial={naTela.texto}
        aparencia={aparencia}
        titulos={titulos}
        aoMudarTodos={mudarTodos}
        citacoes={citacoes}
        listas={listasNoTexto}
        lerReferencias={lerReferencias}
        lerBiblioteca={() => (edicao ? [] : (bibliotecaDaPessoa.atual()?.obras ?? []))}
        aoTrazerObras={trazerVariasDaBiblioteca}
        previaDaCitacao={previa}
        citacaoEmNotas={citacoesEmNotas(lerNorma.current().perfil)}
        aoCadastrarReferencia={(pedido) => {
          // Pelo "@": a gaveta abre no formulário de obra nova (17e-B). Pela janela da citação: só abre a gaveta.
          if (pedido) setPedidoDeFormulario({ chave: Date.now(), novo: { sobrenome: pedido.sobrenome }, aoSalvar: pedido.aoSalvar, aoCancelar: pedido.aoCancelar });
          setPainel("referencias");
        }}
        cadastro={cadastroDoArroba}
        foraDaLista={foraDaLista.current}
        aoForaDaLista={marcarForaDaLista}
        imagens={imagensNoEditor}
        comandos={comandos}
        aoMudar={() => {
          salvamento.houveMudanca();
          mudancas.dispatchEvent(new Event("mudou"));
        }}
        lerTexto={lerTexto}
        aoMoverCursor={moverCursor}
        aoMudarSelecao={setSelecionadas}
        esquerda={edicao?.indice(abrirDoIndice, painel === "ajustes" ? (alvoDoIndice?.elemento ?? alvoDaAbertura?.elemento ?? elementoNoPainel) : null)}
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
            pedidoDeAdicionar={pedidoDeAdicionar}
            aoMudarTodos={mudarTodos}
            aoAbrirPainel={abrirPainelDaAbertura}
            imagens={imagensNoEditor}
            lerBlocos={lerBlocos}
            mudancas={mudancas}
            abertaDeInicio={aberturaAberta.current}
            aoMudarAberta={mudarAberturaAberta}
            pedidoDeIr={pedidoDeIr}
          />
          <LinhaDoTituloRepetido
            modelo={lerNorma.current().modelo}
            dados={dados.current}
            valor={tituloRepetido.current}
            aoMudar={mudarTituloRepetido}
            lerBlocos={lerBlocos}
            mudancas={mudancas}
            abertura={abertura.current}
          />
          </>
        }
        colunaDeIcones={<ColunaDeIcones aberto={painel} aoAlternar={alternarPainel} {...(edicao ? { paineis: ["previa", "ajustes"] as Painel[], rotuloDasOpcoes: "Regras do modelo" } : {})} />}
        lateral={
          painel === "previa" ? (
            <Previa
              lerTexto={lerDocumento}
              lerNorma={lerNorma}
              mudancas={mudancas}
              nome={nome}
              aoFechar={() => setPainel(null)}
              cursor={cursor}
              lerCursor={lerCursor}
            />
          ) : painel === "referencias" ? (
            <Gaveta
              referencias={referencias.current}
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
              {...(edicao
                ? {}
                : {
                    biblioteca: {
                      loja: bibliotecaDaPessoa,
                      arquivo,
                      nome,
                      criadoEm: trabalho.criadoEm,
                      lerTrabalhos: () => lerOsTrabalhosDaPasta(listaDosTrabalhos),
                      aoTrazer: trazerDaBiblioteca,
                      aoTrazerVarias: trazerVariasDaBiblioteca,
                    },
                  })}
            />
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
          <Situacao s={situacao} />
        </BarraDeStatus>
      )}
      {contagemAberta && contagem && <JanelaDaContagem contagem={contagem} aoFechar={() => setContagemAberta(false)} />}
      {trocaDeNorma && (
        <TrocaDeNorma
          pergunta={trocaDeNorma}
          aoManter={manterDepoisDaTroca}
          aoAplicar={(tirar, por) => {
            setTrocaDeNorma(null);
            if (tirar.length || por.length) mudarAbertura((a) => aplicarTroca(a, tirar, por), true);
          }}
        />
      )}
      {mudouAberta && modeloMudou && (
        <JanelaOModeloMudou nomeDoModelo={modeloMudou.atual.identificacao.nome} mudou={modeloMudou.mudou} aoAplicar={aplicarModeloMudou} aoAdiar={() => setMudouAberta(false)} />
      )}
      {obrasAberta && obrasMudaram.length > 0 && (
        <JanelaAsObrasMudaram linhas={linhasDasObrasQueMudaram(obrasMudaram, referencias.current)} aoAtualizar={decidirObras} aoAdiar={() => setObrasAberta(false)} />
      )}
      {janelaDeExportar && (
        <JanelaDeExportar
          formatoInicial={janelaDeExportar.formatoInicial}
          avisosDe={avisosDaExportacao}
          exportando={exportando}
          concluida={exportacaoConcluida}
          aoEscolherFormato={gravarFormatoDeExportacao}
          markdownInicial={janelaDeExportar.markdownInicial}
          temCitacoes={janelaDeExportar.temCitacoes}
          arquivosDoMarkdown={arquivosDoMarkdownDoTrabalho}
          aoMudarOpcoesDoMarkdown={gravarOpcoesDoMarkdown}
          aoSalvar={(f, markdown) => void exportar(f, markdown)}
          aoFechar={fecharExportar}
        />
      )}
      {janelaDoEsqueleto === "escolher" && (
        <JanelaDoEsqueleto
          disponiveis={esqueletos}
          textoSemNada={comandos.current?.textoSemNada() ?? true}
          aoCancelar={() => setJanelaDoEsqueleto(null)}
          aoApagar={(e) => setApagandoEsqueleto(e)}
          aoPor={(esqueleto, modo) => {
            setJanelaDoEsqueleto(null);
            comandos.current?.inserirEsqueleto(esqueleto, modo);
          }}
        />
      )}
      {janelaDoEsqueleto === "salvar" &&
        (() => {
          const guardaveis = esqueletoDoTrabalho(textoDe(lerDocumento.current()), "Esqueleto");
          if ("erro" in guardaveis) {
            return (
              <Janela idDoTitulo="titulo-do-esqueleto-vazio" titulo="Salvar como esqueleto" aoFechar={() => setJanelaDoEsqueleto(null)} classe="janela-do-nome">
                <p className="dica-form">{guardaveis.erro}</p>
                <div className="troca-botoes">
                  <button type="button" className="btn primario" onClick={() => setJanelaDoEsqueleto(null)}>
                    Entendi
                  </button>
                </div>
              </Janela>
            );
          }
          const secoes = guardaveis.esqueleto.itens.filter((i) => i.tipo === "secao");
          return (
            <JanelaDeSalvarComoEsqueleto
              disponiveis={esqueletos}
              resumo={{ secoes: secoes.length, orientacoes: secoes.filter((i) => i.tipo === "secao" && i.dica).length }}
              aoCancelar={() => setJanelaDoEsqueleto(null)}
              aoSalvar={async (nome) => {
                const r = esqueletoDoTrabalho(textoDe(lerDocumento.current()), nome);
                if ("erro" in r) throw new Error(r.erro);
                const guardado = await lojaDeEsqueletos().criar(r.esqueleto);
                setJanelaDoEsqueleto(null);
                setAvisoDoModelo(`O esqueleto “${guardado.esqueleto.nome}” foi guardado. Ele aparece no Novo trabalho e em Inserir › Esqueleto.`);
              }}
            />
          );
        })()}
      {apagandoEsqueleto && (
        <JanelaDeApagarEsqueleto
          nome={apagandoEsqueleto.esqueleto.nome}
          aoCancelar={() => setApagandoEsqueleto(null)}
          aoConfirmar={async () => {
            await lojaDeEsqueletos().apagar(apagandoEsqueleto);
            setApagandoEsqueleto(null);
          }}
        />
      )}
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
              ajustes.current = agora.ajustes;
              // As escolhas estão no modelo novo: o PDF sai igual, e nada muda na Abertura (sem a pergunta da troca).
              usarModelo(agora.modelo, false);
            }
          }}
        />
      )}
      {configuracoes && (
        <Configuracoes
          assunto={configuracoes.assunto}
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
          formaDasAfiliacoes={formaDasAfiliacoes(lerNorma.current().modelo, abertura.current)}
          lerForaDaNorma={() => {
            const documento = lerDocumento.current();
            return { fora: foraDaNormaNoTrabalho(modeloAtual.current, lerNorma.current().modelo, documento), documento };
          }}
          aoIrAoBloco={irAoBloco}
          tiposNoTexto={textoDe(lerDocumento.current()).map((b) => b.tipo)}
          aoEditarNaAbertura={editarNaAbertura}
          aoFechar={fecharConfiguracoes}
        />
      )}
    </div>
  );
  return edicao ? <EdicaoDoModeloContexto.Provider value={edicao.contexto}>{tela}</EdicaoDoModeloContexto.Provider> : tela;
}

export function Situacao({ s }: { s: SituacaoDoSalvamento }) {
  // O ponto (a abelha) fica sempre ao lado do texto: apagado enquanto salva (ou
  // tenta de novo), firme e com um pulso quando salva. O pulso só vale depois de
  // ter visto "Salvando" (ou o erro): ao abrir um trabalho já salvo, o ponto não pulsa.
  const viuSalvando = useRef(false);
  if (s.tipo !== "salvo") viuSalvando.current = true;
  const ponto = (
    <span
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
      explicacao={`O modelo novo vem de ${nomeDoModelo} e guarda as escolhas deste trabalho (a fonte, os espaços, as regras que você mudou). Fica em Modelos, para usar em outros trabalhos.`}
      inicial=""
      problema={(n) => problemaDoNome(n, nomesDoApud, nomesDaPessoa)}
      botao="Salvar o modelo"
      aoCancelar={aoCancelar}
      aoConfirmar={(nome) => aoSalvar(nome, levarDados, usar)}
    >
      {dadosLevam && (
        <label className="marcar-form">
          <input type="checkbox" checked={levarDados} onChange={(e) => setLevarDados(e.target.checked)} />
          <span>Levar os dados da instituição deste trabalho ({dadosLevam}): um trabalho novo com o modelo já vem com eles.</span>
        </label>
      )}
      <label className="marcar-form">
        <input type="checkbox" checked={usar} onChange={(e) => setUsar(e.target.checked)} />
        <span>Usar o modelo novo neste trabalho (o PDF sai igual)</span>
      </label>
    </JanelaDoNome>
  );
}
