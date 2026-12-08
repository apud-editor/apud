// O conversor: junta o texto do trabalho (blocos) com o modelo da norma e
// escreve o código Typst, que o motor Typst transforma em páginas.
//
// Todas as medidas vêm do modelo (margens, fonte, entrelinhas, recuos, títulos,
// listas, número de página), lidas na árvore de elementos (versão 2, etapa 1c):
// cada valor é o do elemento ou, se ele não diz, o do elemento de cima. Nada de
// norma fica escrito aqui, e não há caminhos "se é ABNT, se é APA": o que muda
// entre as normas vem dos valores do modelo (por exemplo, a figura da APA, com
// o número em negrito e o título em itálico na linha de baixo, é a Identificação
// com "título na linha de baixo: sim").
//
// Títulos automáticos (versão 2, etapa 2, decisão 10): quando o modelo liga,
// o Apud numera os títulos (1, 1.1...), aplica as maiúsculas do destaque e
// começa o título numa página nova (modelos/titulos.ts, a mesma conta que o
// editor mostra). Com a opção desligada, vale o que a pessoa escreveu: as
// letras como estão, o número escrito no começo ("1.1 Contexto") e a página
// nova só onde ela pôs uma quebra. A lista de referências sai onde ela pôs o
// bloco "Lista de referências". Tudo o que sai no PDF tem um lugar no editor.
//
// Citações e referências (fase 2): cada citação é montada pelo motor de
// citações (citacoes/motor.ts) com as regras de citação do modelo. A lista de
// referências, só com as obras citadas, chega pronta (parte 5a): o citeproc-js
// a monta fora do Typst, com o estilo CSL do modelo (citacoes/lista.ts), e o
// conversor só a escreve.
//
// Citação longa, notas de rodapé, figuras e tabelas (fase 3): a forma de
// cada um vem do modelo (recuo, fonte menor, espaço simples, fios da tabela).
// As figuras e tabelas são numeradas sozinhas, na ordem do texto; na ABNT,
// cada espécie de ilustração (Figura, Gráfico, Quadro) tem a sua contagem.
// As imagens não vão dentro do código: o motor as recebe como arquivos
// (arquivosDasImagens, em elementos.ts).
//
// Abertura (fase 3, parte 4): capa, folha de rosto, dedicatória,
// agradecimentos, epígrafe, resumos e sumário (ABNT), ou página de título e
// resumos (APA). Cada elemento ocupa a própria folha, e o texto começa na
// folha seguinte. A ordem e a frase da natureza ficam em abertura.ts; a forma,
// aqui, pelo modelo. Sem nenhum elemento ligado, o PDF sai como antes.
//
// Exceções "só este" (etapa 2 da v2): um parágrafo ou título com exceção
// sai com a forma dele, numa regra que vale só para ele; os outros seguem as
// regras gerais. Um Parágrafo diferente do Texto ("todos os parágrafos", nas
// escolhas do trabalho) também sai assim, parágrafo por parágrafo.
//
// Entrelinhas como no Word: no Word, a linha "simples" mede 1,15 vez o tamanho
// da fonte (Times 12 pt = 13,8 pt), e 1,5 linha mede 1,5 vez isso (20,7 pt).
// Aqui, cada linha é uma caixa de 1,15 em, e o espaço entre as caixas completa
// o resto.

import {
  FAIXAS,
  ehCitacao,
  ehNota,
  ehParteDepoisDoTexto,
  ehReferenciaCruzada,
  ehTexto,
  type Epigrafe,
  type Glossario,
  type Indice,
  type PaginaEmBranco,
  type Errata,
  type ListaDeSiglas,
  paresEmOrdem,
  type ParteDepoisDoTexto,
  type Bloco,
  type Paragrafo,
  type CitacaoLonga,
  type Excecoes,
  type FaixasDaFolha,
  type FolhaEmFaixas,
  type PecaDaFolha,
  type Documento,
  type Figura,
  type FichaCatalografica,
  type Imagem,
  type ItemDeLista,
  type Espaco,
  type TamanhoDoEspaco,
  type Lista,
  type NotaDeRodape,
  termosEmOrdem,
  textosDosBlocos,
  trechosNaOrdemDeLeitura,
  type TipoDeTrabalho,
  type NivelDeTitulo,
  type Tabela,
  type Titulo,
  type Resumo,
  type Trecho,
  type TrechoDeTexto,
  type ReferenciaDaObra,
} from "../documento/modelo";
import { caminhosDasImagens, imagensDoTrabalho, larguraPadrao, pontoDaCitacaoLonga } from "./elementos";
import {
  afiliacoesDaFolha,
  ELEMENTO_DA_FOLHA,
  elementoDaPeca,
  faixasDaFolha,
  membrosDaBanca,
  textoDaPeca,
  tituloEmOutroIdiomaNaFolha,
  type MembroNaFolha,
  type PedacoDaPeca,
} from "./pecas";
import {
  cabecalhoComTituloCurto,
  paginaDeTituloPropria,
  sobrenomeNoCabecalho,
  comecaEmPaginaNovaNaAbertura,
  elementosDaAbertura,
  idiomaParaTypst,
  linhasDaErrata,
  ocupaAFolha,
  palavrasChave,
  paginaNovaPodeSair,
  rotulosDoResumo,
  tituloCurtoDoTrabalho,
  tituloRepetido,
  type ElementoDaAbertura,
} from "./abertura";
import { separarNumero } from "../documento/estrutura";
import { alinhamentosPorCelula, chaveDaCelula, juncoesPorCelula, larguraDaTabela, mapaDaGrade, temGradeDaTabela } from "../documento/tabela";
import { valorEfetivo } from "../modelos/herdar";
import { SOB_O_TEXTO_DA_ALINEA, semEspaco, tamanhoDoValor } from "../modelos/valores";
import { alturaDaLinhaEmPontos, recuoDaListaEmCm } from "./fluidez";
import { ELEMENTO_DA_NOTA, ELEMENTO_DO_QUADRO, valorNoBloco } from "../modelos/excecoes";
import { emFrenteEVerso, numeracaoDasPaginas, paginaImpressa, paginaNaoContadaSai, type LugarDoNumero, type PaginaImpressa, type ParteDaNumeracao } from "./numeracao";
import { formaDosTitulos, numeraSozinho, numeroEscritoNoTitulo, vaiEmMaiusculas, type FormaDoTitulo } from "../modelos/titulos";
import { numeracaoPorCapitulo, perfilDeCitacoes } from "../modelos/ponte";
import { idiomaDoApud, modeloNoIdioma, palavraNoIdioma } from "../modelos/idiomas";
import {
  REFERENCIA_SEM_ALVO,
  entraNaListaDeIlustracoes,
  ilustracoesPeloId,
  numerarIlustracoes,
  textoDaReferencia,
  tituloDaListaDaEspecie,
  type ListaDaIlustracao,
  type NumeroDaIlustracao,
} from "../modelos/ilustracoes";
import { letrasDasPartes, parteDeCadaBloco, type LetraDaParte } from "../documento/partes";
import { entradasDoIndice, etiquetaDaOcorrencia, etiquetasDoIndice, ocorrenciasNoTexto, type EntradaDoIndice } from "../documento/indice";
import type { ModeloResolvido } from "../modelos/tipos";
import { citacoesDoTexto, criarMotor, temGrifo, type CitacaoMontada, type Motor, type Pedaco } from "../citacoes/motor";
import type { ListaPronta, ListasProntas, PedacoDaLista, ReferenciaPronta } from "../citacoes/lista";
import { comAsMudancas, referenciaDoBloco, referenciasDasNotas } from "../citacoes/lista-a-mao";
import { notasPeloApud, pedacosDaLatina, pedacosDaNota, type NotaMontada, type ReferenciasDasNotas } from "../citacoes/notas";
import { EXPRESSOES_LATINAS, FORMAS_DAS_NOTAS_SEGUINTES } from "../modelos/citacoes";
import { LUGARES_DAS_NOTAS, NIVEIS_DO_SUMARIO, NUMERACOES_DAS_NOTAS, SINAIS_DOS_SEPARADORES, TITULOS_DO_INDICE } from "../modelos/elementos";

/** Altura da linha simples, em "em" (vezes o tamanho da fonte), como no Word. */
const LINHA_SIMPLES = 1.15;

export interface OpcoesDoConversor {
  /** Nome do trabalho, que vai para as propriedades do PDF. */
  titulo?: string;
  /**
   * 6e: o PDF é para o PDF/A (a entrega em repositório). As propriedades do PDF
   * passam a levar o título do trabalho (o dos Dados, se houver) e os autores:
   * os repositórios leem o título e o autor ali. O PDF comum não muda.
   */
  paraPdfa?: boolean;
  /**
   * As listas de referências prontas, montadas pelo citeproc-js com o estilo
   * CSL do modelo (citacoes/lista.ts): no programa, no worker da lista
   * (citacoes/lista-no-worker.ts); nos scripts e nos testes, na hora
   * (conversor/com-lista.ts). Desde a 5d-1b, uma por bloco da lista que sai
   * (ao fim de cada capítulo, se o modelo pede) e as consultadas à parte.
   * Obrigatórias quando o texto tem a lista de referências e obras para ela.
   */
  listas?: ListasProntas;
  /**
   * Num estilo importado (4a-3b, decisão 17), as citações do texto montadas
   * pelo processador, na ordem do texto (citacoesDoTexto), com o que é do Apud
   * por cima (citacoes/do-estilo.ts). Vêm com a lista, do mesmo processador:
   * no programa, do worker; nos scripts e nos testes, de conversor/com-lista.ts.
   * Obrigatórias quando o estilo é importado e o texto tem citações.
   */
  citacoes?: CitacaoMontada[];
  /**
   * Só para a prévia: uma marca invisível antes de cada bloco do texto e, no fim,
   * a lista de onde cada marca ficou (página e altura), para a prévia acompanhar
   * o cursor. O PDF exportado não leva as marcas.
   */
  marcarBlocos?: boolean;
}

/** A marca de cada bloco (o valor é a posição do bloco no texto) e a lista de onde elas ficaram. */
export const MARCA_DO_BLOCO = "apud-bloco";
export const MARCA_DAS_POSICOES = "apud-posicoes";

// ---------------------------------------------------------------------------
// Leitura do modelo

class Leitor {
  constructor(readonly modelo: ModeloResolvido) {}

  protected v(elemento: string, propriedade: string) {
    const v = valorEfetivo(this.modelo, elemento, propriedade);
    if (!v) throw new Error(`o modelo ${this.modelo.identificacao.nome} não dá valor a “${propriedade}” em ${elemento}`);
    return v;
  }

  /** O valor como texto ("justificado", "canto superior direito"). */
  texto(elemento: string, propriedade: string): string {
    return this.v(elemento, propriedade).texto;
  }

  /** Um texto que pode ser "nenhuma" (vazio). */
  textoOuVazio(elemento: string, propriedade: string): string {
    const v = this.v(elemento, propriedade).valor;
    return v.tipo === "texto" ? v.valor : "";
  }

  /** Uma medida para o Typst: "1.25cm", "12pt". Zero sai como "0pt". */
  medida(elemento: string, propriedade: string): string {
    const v = this.v(elemento, propriedade).valor;
    if (v.tipo !== "medida") throw new Error(`“${propriedade}” em ${elemento} precisa ser uma medida`);
    return v.numero === 0 ? "0pt" : `${numero(v.numero)}${v.unidade}`;
  }

  /** Um espaço do modelo (antes, depois, entre as referências): em linhas (com meia linha) ou em pontos (4a-1). */
  espaco(elemento: string, propriedade: string): TamanhoDoEspaco {
    return tamanhoDoValor(this.v(elemento, propriedade).valor, `“${propriedade}” em ${elemento}`);
  }

  /** Um número: entrelinha (1, 1,5, 2), linhas em branco, medida. */
  numero(elemento: string, propriedade: string): number {
    const v = this.v(elemento, propriedade).valor;
    if (v.tipo === "espacamento" || v.tipo === "quantidade" || v.tipo === "medida") return v.numero;
    throw new Error(`“${propriedade}” em ${elemento} precisa ser um número`);
  }

  destaque(elemento: string, propriedade: string) {
    const v = this.v(elemento, propriedade).valor;
    if (v.tipo !== "destaque") throw new Error(`“${propriedade}” em ${elemento} precisa ser um destaque`);
    return v;
  }

  lista(elemento: string, propriedade: string): string[] {
    const v = this.v(elemento, propriedade).valor;
    return v.tipo === "lista" ? v.itens : [];
  }

  sim(elemento: string, propriedade: string): boolean {
    const v = this.v(elemento, propriedade).valor;
    return v.tipo === "simnao" && v.valor;
  }

  /** Uma regra de citação (elemento Citações e referências), como texto. Todo modelo tem um valor (o Em branco dá o neutro). */
  citacao(chave: string): string {
    return this.texto("citacoes", chave);
  }
}

/** O Leitor de um bloco com exceções "só este": no elemento do bloco, a exceção vem antes do modelo. */
class LeitorDoBloco extends Leitor {
  constructor(
    modelo: ModeloResolvido,
    private readonly elemento: string,
    private readonly excecoes: Excecoes,
  ) {
    super(modelo);
  }

  protected v(elemento: string, propriedade: string) {
    if (elemento !== this.elemento) return super.v(elemento, propriedade);
    const v = valorNoBloco(this.modelo, elemento, propriedade, this.excecoes);
    if (!v) throw new Error(`o modelo ${this.modelo.identificacao.nome} não dá valor a “${propriedade}” em ${elemento}`);
    return v;
  }
}

function numero(n: number): string {
  return String(Math.round(n * 1000) / 1000);
}

/** A fonte pedida e outra com as mesmas medidas, para quando a pedida não estiver instalada. */
function fontes(familia: string): string {
  const parecidas: Record<string, string> = {
    "times new roman": "Liberation Serif",
    georgia: "Gelasio",
    arial: "Liberation Sans",
    calibri: "Carlito",
    aptos: "Liberation Sans",
  };
  const reserva = parecidas[familia.toLowerCase()] ?? "Liberation Serif";
  return `(${texto(familia)}, ${texto(reserva)})`;
}

/**
 * As propriedades do PDF (título e, no PDF/A, os autores). No PDF comum, o nome
 * do trabalho, como sempre. No PDF/A (6e), o título que a pessoa escreveu nos
 * Dados, com o subtítulo, e os autores; a data o Typst põe sozinho (a da montagem).
 */
export function propriedadesDoPdf(doc: Documento, opcoes: OpcoesDoConversor): string {
  const campos: string[] = [];
  const titulo = opcoes.paraPdfa ? [doc.dados.titulo, doc.dados.subtitulo].map((t) => t?.trim()).filter(Boolean).join(": ") || opcoes.titulo : opcoes.titulo;
  if (titulo) campos.push(`title: ${texto(titulo)}`);
  const autores = opcoes.paraPdfa ? doc.dados.autores.map((a) => a.trim()).filter(Boolean) : [];
  if (autores.length) campos.push(`author: (${autores.map(texto).join(", ")}${autores.length === 1 ? "," : ""})`);
  return campos.length ? `#set document(${campos.join(", ")})` : "";
}

/** Um texto como string do Typst, entre aspas. */
function texto(s: string): string {
  return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\u0000-\u001f]/g, (c) => `\\u{${c.charCodeAt(0).toString(16)}}`)}"`;
}

/**
 * Texto da pessoa dentro do código Typst. Sinais que o Typst entende como
 * comando (# * _ $ @ < [ ] \ e outros) ganham uma barra antes e saem como estão.
 * As aspas ficam livres: o Typst as troca pelas aspas curvas do português.
 */
export function escaparTexto(s: string): string {
  return s.replace(/[!#-&(-/:-@[-`{-~]/g, (c) => `\\${c}`).replace(/[\u0000-\u001f]/g, " ");
}

// ---------------------------------------------------------------------------

/** As medidas que os blocos usam, já lidas do modelo. */
interface Medidas {
  /** 3n-1a: o texto em duas colunas (a figura e a tabela com "duasColunas" ocupam as duas). */
  duasColunas: boolean;
  /** Espaço entre as caixas das linhas (entrelinhas). */
  entre: string;
  /** Uma linha inteira, para "1 linha em branco". */
  passo: string;
  /** Recuo de parágrafo. */
  recuo: string;
  /** As margens da página (a ficha catalográfica que ocupa a página inteira passa por cima delas). */
  margens: { esquerda: string; superior: string; direita: string; inferior: string };
  /** Títulos que continuam na mesma linha do texto (APA, níveis 4 e 5). */
  naMesmaLinha: Set<NivelDeTitulo>;
  /** O que fecha um título na mesma linha ("." na APA). */
  finalNaMesmaLinha: string;
  listas: {
    recuo: string;
    recuoSub: string;
    /** 3n-2c: a sub-lista sob o texto da alínea de cima (aninhada no texto dela). */
    sobOTexto: boolean;
    /** Como numerar: "a)" (ABNT, alíneas), "1." (APA, em sequência), "•" (APA, sem sequência). */
    marcador: (sequencia: boolean, nivel: number, i: number) => string;
  };
  citacaoLonga: {
    recuo: string;
    tamanho: string;
    /** Espaço entre as linhas dentro da citação. */
    entre: string;
    /** Espaço antes do bloco. */
    fora: string;
    /** Espaço depois do bloco. */
    foraDepois: string;
    ponto: "antes" | "depois" | undefined;
    /** Etapa 3m-1: o recuo da primeira linha do segundo parágrafo em diante ("0pt": nenhum). */
    recuoDosSeguintes: string;
    /** Só quando a citação tem alinhamento próprio ("só esta", ou para todas): senão segue o do texto. */
    alinhamento?: string;
  };
  ilustracoes: Ilustracoes;
  /** O modelo, para os blocos com exceção (que leem o valor do bloco). */
  modelo: ModeloResolvido;
  /** A forma do parágrafo nas regras gerais (a do Texto). Um parágrafo diferente sai com a própria. */
  formaDoTexto: FormaDoParagrafo;
  /** O número, a página nova e as maiúsculas de cada título do texto (os vazios não contam). */
  formasDosTitulos: Map<Bloco, FormaDoTitulo>;
  /**
   * 3n-2c (ideia 15): o espaço em cima e embaixo de cada parágrafo do texto que
   * tem espaço antes ou depois (ou vem depois de um que tem). Sem nenhum, o
   * parágrafo sai como antes.
   */
  espacosDosParagrafos: Map<Bloco, { acima: string; abaixo: string }>;
  /**
   * Os títulos com destaque próprio ("só este": destaque ou maiúsculas) e a
   * etiqueta de cada um, para o sumário mostrá-los como saem no texto (etapa 3d).
   */
  titulosComDestaque: Map<Bloco, string>;
  /** As notas com "só esta" e a etiqueta de cada uma (etapa 3d). */
  notasComExcecao: Map<NotaDeRodape, string>;
  /** O número de cada figura e tabela, na ordem do texto (modelos/ilustracoes.ts, a mesma conta do editor). */
  numeros: Map<Bloco, NumeroDaIlustracao>;
  /**
   * A etiqueta de cada figura e tabela, só quando há uma lista de ilustrações
   * ou de tabelas, ou uma referência cruzada: a lista lê a página da etiqueta,
   * e a referência cruzada vira um link para ela (etapa 3g).
   */
  etiquetas: Map<Bloco, string>;
  /** A letra de cada apêndice e anexo (etapa 3g). */
  letras: Map<Bloco, LetraDaParte>;
  /** Os blocos que estão dentro de um apêndice ou anexo (os títulos deles não entram no sumário). */
  dentroDeParte: Set<Bloco>;
  /** O tipo do trabalho, para a página nova "menos em artigo" da lista de referências. */
  tipoDoTrabalho: TipoDeTrabalho;
}

/** O que muda de um parágrafo para outro: o alinhamento, a entrelinha e o recuo da primeira linha. */
interface FormaDoParagrafo {
  alinhamento: string;
  entrelinha: number;
  recuo: string;
}

/** A forma de um elemento (Texto ou Parágrafo), com as exceções do bloco, se houver. */
function formaDoParagrafo(modelo: ModeloResolvido, elemento: string, excecoes?: Excecoes): FormaDoParagrafo {
  const v = (p: string) => {
    const achado = valorNoBloco(modelo, elemento, p, excecoes);
    if (!achado) throw new Error(`o modelo ${modelo.identificacao.nome} não dá valor a “${p}” em ${elemento}`);
    return achado.valor;
  };
  const alinhamento = v("alinhamento");
  const entrelinha = v("entrelinha");
  const recuo = v("recuo da primeira linha");
  if (alinhamento.tipo !== "opcao" || entrelinha.tipo !== "espacamento" || recuo.tipo !== "medida") throw new Error(`a forma do parágrafo em ${elemento} está estragada`);
  return { alinhamento: alinhamento.valor, entrelinha: entrelinha.numero, recuo: recuo.numero === 0 ? "0pt" : `${numero(recuo.numero)}${recuo.unidade}` };
}

/** A forma das figuras e tabelas, lida do modelo. */
interface Ilustracoes {
  /** "Figura 1" com o destaque do número; o título com o dele, na mesma linha (com o separador) ou na de baixo. */
  destaqueDoNumero: (x: string) => string;
  destaqueDoTitulo: (x: string) => string;
  tituloNaLinhaDeBaixo: boolean;
  /** Espaço entre a identificação e o que vem embaixo. */
  entreDaIdentificacao: string;
  /** A fonte vai dentro da nota ("Nota. ... Fonte"), em vez de "Fonte: ..." e depois a nota. */
  fonteDentroDaNota: boolean;
  destaqueDoRotuloDaNota: (x: string) => string;
  /** O título e a fonte na largura da ilustração (ABNT), ou na largura do texto. */
  naLarguraDaIlustracao: boolean;
  /** A tabela na largura do conteúdo, no meio da página (IBGE), ou na largura do texto. */
  tabelaNaLarguraDoConteudo: boolean;
  separador: string;
  rotuloDaFonte: string;
  fonteSua: string;
  rotuloDaNota: string;
  /** Espaço antes e depois da figura ou tabela. */
  fora: string;
  foraDepois: string;
  centralizada: boolean;
  /** O tamanho da letra dentro da tabela, só quando é diferente do Texto (etapa 3d). */
  tamanhoDaTabela?: string;
  /** Tamanho e espaço da fonte e da nota (ABNT: fonte menor, espaço simples). */
  tamanhoDoRodape: string;
  entreDoRodape: string;
  entreDoCorpo: string;
  /** Espaço de cima e de baixo de cada célula: o espaçamento do corpo dividido entre as duas bordas. */
  respiroDaCelula: string;
  fios: boolean;
  alinhar: boolean;
  /**
   * Tabela em mais de uma página (IBGE, 8.3): número e título repetidos em cada
   * página, com as indicações da primeira, das do meio e da última. Null: só o
   * cabeçalho se repete.
   */
  continuidade: { continua: string; continuacao: string; conclusao: string; direita: boolean } | null;
  /** Largura do texto na página, em cm, para a largura padrão das figuras. */
  larguraDoTexto: number;
  /** 3n-2a (ideia 18): a identificação embaixo da ilustração, e não em cima. */
  identificacaoEmbaixo: boolean;
  /** 3n-2a: o alinhamento da identificação e o da fonte e da nota ("left", "center" ou "right"). */
  alinharIdentificacao: string;
  alinharFonte: string;
}

/** 3n-2a: o alinhamento da legenda no Typst. */
const ALINHAMENTO_DA_LEGENDA: Record<string, string> = { "à esquerda": "left", centralizado: "center", "à direita": "right" };

/** A forma da legenda (o lugar e os alinhamentos), lida num elemento ou numa figura ou tabela com exceções. */
function formaDaLegenda(r: Leitor, el: string): Pick<Ilustracoes, "identificacaoEmbaixo" | "alinharIdentificacao" | "alinharFonte"> {
  return {
    identificacaoEmbaixo: r.texto(el, "lugar da identificação") === "embaixo",
    alinharIdentificacao: ALINHAMENTO_DA_LEGENDA[r.texto(el, "alinhamento da identificação")] ?? "left",
    alinharFonte: ALINHAMENTO_DA_LEGENDA[r.texto(el, "alinhamento da fonte")] ?? "left",
  };
}

/** Escreve o código Typst do trabalho. */
export function documentoParaTypst(doc: Documento, modeloDoTrabalho: ModeloResolvido, opcoes: OpcoesDoConversor = {}): string {
  // 3n-3a: o texto todo no idioma do trabalho (as palavras do modelo pela tabela do idioma; em português, o próprio modelo).
  const modelo = modeloNoIdioma(modeloDoTrabalho, doc.dados.idioma);
  const idioma = idiomaDoApud(doc.dados.idioma);
  const r = new Leitor(modelo);
  const k = r.numero("texto", "entrelinha");
  const entre = `${numero((k - 1) * LINHA_SIMPLES)}em`;
  const passo = `${numero(k * LINHA_SIMPLES)}em`;
  const justificado = r.texto("texto", "alinhamento") === "justificado";
  const fonte = { familia: r.texto("texto", "fonte"), tamanho: r.medida("texto", "tamanho") };
  const margens = {
    esquerda: r.medida("pagina", "margem esquerda"),
    superior: r.medida("pagina", "margem superior"),
    direita: r.medida("pagina", "margem direita"),
    inferior: r.medida("pagina", "margem inferior"),
  };

  const linhas: string[] = [];
  const l = (s = "") => linhas.push(s);
  // Figuras e tabelas: o número de cada uma, na ordem do texto (etapa 3g). Uma lista sem nada não sai.
  const numeros = numerarIlustracoes(doc.blocos, modelo);
  const elementos = elementosDaAbertura(doc.abertura).filter(
    (el) =>
      (el.tipo !== "listaDeIlustracoes" || numeros.some((n) => entraNaListaDeIlustracoes(n, el.especie))) &&
      (el.tipo !== "listaDeTabelas" || numeros.some((n) => n.lista === "tabelas")),
  );
  // ABNT: o número só aparece a partir da primeira folha do texto. APA: desde a página de título.
  const esconderAteOTexto = elementos.length > 0 && r.texto("pagina.numero", "mostrar desde") === "primeira folha do texto";
  const id = modelo.identificacao;

  l(`// Gerado pelo Apud com o modelo ${id.nome}${id.versao ? ` ${id.versao}` : ""}, revisão ${id.revisao}.`);
  const propriedades = propriedadesDoPdf(doc, opcoes);
  if (propriedades) l(propriedades);

  // Página e número de página
  const impressa = paginaImpressa(modelo);
  const numeracao = numeracaoDasPaginas(modelo);
  const formaDasNotas = formaDasNotasNoTypst(r, modelo);
  l(`#set page(`);
  l(`  paper: ${impressa.papel === "Carta" ? '"us-letter"' : '"a4"'},`);
  if (impressa.invertidasNoVerso) {
    // Etapa 3k-1a, frente e verso: a margem esquerda é a interna (do lado da encadernação) e a direita, a externa.
    l(`  margin: (inside: ${margens.esquerda}, outside: ${margens.direita}, top: ${margens.superior}, bottom: ${margens.inferior}),`);
    l(`  binding: left,`);
  } else {
    l(`  margin: (left: ${margens.esquerda}, top: ${margens.superior}, right: ${margens.direita}, bottom: ${margens.inferior}),`);
  }
  // Sem abertura, o texto começa na página 1. Com ela, a contagem e o lugar onde o número aparece seguem a norma.
  const tamanhoDoNumero = r.medida("pagina.numero", "tamanho");
  // Etapa 3k-1a: a numeração em partes. Cada parte tem os algarismos e o lugar dela (as duas costumam ser
  // iguais, e então o código é um só). Em frente e verso, o número da página par (o verso) fica do outro lado;
  // a paridade é a da folha de papel (a mesma das margens interna e externa).
  const sobrenome = sobrenomeNoCabecalho(modelo, doc.dados, doc.abertura.semIdentificacao);
  const numeroDaParte = (p: ParteDaNumeracao) => {
    const frente = placeDoNumero(lugarDoNumero(p.lugar, margens.direita), tamanhoDoNumero, p.formato, sobrenome);
    if (!numeracao.lugarNoVerso) return frente;
    return `if calc.odd(here().page()) { ${frente} } else { ${placeDoNumero(lugarDoNumero(numeracao.lugarNoVerso, margens.direita), tamanhoDoNumero, p.formato, sobrenome)} }`;
  };
  const noTexto = `i.len() == 0 or here().page() >= i.first().location().page()`;
  const naParteDoTexto = numeroDaParte(numeracao.texto);
  const naParteDeAntes = numeroDaParte(numeracao.antesDoTexto);
  const duasPartes = elementos.length > 0 && !esconderAteOTexto && naParteDeAntes !== naParteDoTexto;
  const soONumero = duasPartes ? `if ${noTexto} { ${naParteDoTexto} } else { ${naParteDeAntes} }` : naParteDoTexto;
  // Etapa 3h: o título curto no cabeçalho (APA profissional), na altura do número, do lado oposto.
  const cabecalho = cabecalhoParaTypst(doc, r, margens.esquerda);
  const comNumeroNoCabecalho = cabecalho ? `{ ${soONumero}; ${cabecalho} }` : soONumero;
  // A capa que não conta (ABNT) não leva número, mesmo quando o número aparece desde a primeira página contada.
  const capaSemNumero = !esconderAteOTexto && !numeracao.contarACapa && elementos.some((el) => el.tipo === "capa");
  const comACapa = capaSemNumero ? `{ if here().page() > 1 { ${comNumeroNoCabecalho} } }` : comNumeroNoCabecalho;
  // Etapa 3k-2: a ficha catalográfica que não conta também não leva número (antes, repetia o da página de antes),
  // quando o número aparece desde a primeira página contada. Na ABNT padrão o número só aparece no texto, e nada muda.
  const fichaSemNumero =
    !esconderAteOTexto && elementos.some((el) => el.tipo === "fichaCatalografica") && paginaNaoContadaSai(modelo, r.sim("abertura.fichaCatalografica", "contada"));
  // 3n-1b: a página em branco (a do texto que não mostra o número e a solta da Abertura) e a folha que separa os
  // apêndices ou os anexos sem o número usam a mesma marca da ficha.
  const separaSemNumero = (["depois.apendice", "depois.anexo"] as const).some(
    (el) => doc.blocos.some((b) => b.tipo === (el === "depois.apendice" ? "apendice" : "anexo")) && r.sim(el, "folha que separa") && r.texto(el, "folha que separa, número") === "não aparece",
  );
  const comPaginaSemNumero =
    fichaSemNumero ||
    separaSemNumero ||
    doc.blocos.some((b) => b.tipo === "paginaEmBranco" && !b.mostrarNumero) ||
    elementos.some((el) => el.tipo === "paginaEmBranco");
  const numeroDaPagina = comPaginaSemNumero ? `{ if query(<${ETIQUETA_SEM_NUMERO}>).all(x => x.location().page() != here().page()) { ${comACapa} } }` : comACapa;
  // 3n-1a (ideia 25): a imagem de fundo do modelo, atrás do texto.
  const fundo = imagemDeFundo(doc, r, impressa, margens, elementos.some((el) => el.tipo === "capa"));
  if (fundo) l(`  background: ${fundo},`);
  if (esconderAteOTexto) {
    l(`  foreground: context { let i = query(<apud-texto>); if ${noTexto} { ${numeroDaPagina} } },`);
  } else if (duasPartes) {
    l(`  foreground: context { let i = query(<apud-texto>); ${numeroDaPagina} },`);
  } else {
    l(`  foreground: context ${numeroDaPagina},`);
  }
  // A numeração das notas que recomeça a cada página (14d-2, ideia 23): o cabeçalho, que o Apud não usa, zera a contagem.
  if (formaDasNotas.lugar === "pe" && formaDasNotas.numeracao === "pagina") l(`  header: counter(footnote).update(0),`);
  l(`)`);

  // Texto
  l(
    `#set text(font: ${fontes(fonte.familia)}, size: ${fonte.tamanho}, lang: ${texto(idioma.lang)}${idioma.region ? `, region: ${texto(idioma.region)}` : ""}, top-edge: 0.8em, bottom-edge: -0.35em, hyphenate: ${r.sim("texto", "hifenização")}, overhang: false)`,
  );
  const recuo = r.medida("texto", "recuo da primeira linha");
  l(`#set par(justify: ${justificado}, leading: ${entre}, spacing: ${entre}, first-line-indent: (amount: ${recuo}, all: true))`);

  // A etiqueta de cada figura e tabela, quando alguém precisa dela (etapa 3g).
  const comListas = elementos.some((el) => el.tipo === "listaDeIlustracoes" || el.tipo === "listaDeTabelas");
  // Também a referência que só existe numa nota de rodapé (14c): sem a etiqueta, o Typst não acharia o alvo.
  const comReferencias = textosDosBlocos(doc.blocos).some((ts) => trechosNaOrdemDeLeitura(ts).some(({ trecho }) => ehReferenciaCruzada(trecho)));
  const etiquetas = new Map<Bloco, string>(comListas || comReferencias ? numeros.map((n, k) => [n.bloco, `apud-ilustracao-${k + 1}`]) : []);
  const alvos = ilustracoesPeloId(numeros);
  const partes = parteDeCadaBloco(doc.blocos);
  const dentroDeParte = new Set(doc.blocos.filter((b, i) => partes[i] && !ehParteDepoisDoTexto(b)));

  // Títulos
  const medidas: Medidas = {
    entre,
    passo,
    recuo,
    margens,
    naMesmaLinha: new Set(([1, 2, 3, 4, 5] as NivelDeTitulo[]).filter((n) => r.texto(`titulos.nivel${n}`, "texto depois") === "na mesma linha")),
    finalNaMesmaLinha: r.texto("titulos", "final na mesma linha") === "ponto" ? "." : "",
    listas: listas(r),
    citacaoLonga: citacaoLonga(r, entre, passo),
    ilustracoes: ilustracoes(r, entre, passo, margens),
    duasColunas: r.texto("pagina", "colunas") === "duas",
    modelo,
    formaDoTexto: formaDoParagrafo(modelo, "texto"),
    formasDosTitulos: formasDosTitulos(doc, modelo, dentroDeParte),
    espacosDosParagrafos: espacosDosParagrafos(doc, modelo, entre, passo),
    // As etiquetas só servem ao sumário: sem ele, os títulos saem como antes.
    titulosComDestaque: elementos.some((el) => el.tipo === "sumario") ? titulosComDestaque(doc, modelo) : new Map(),
    notasComExcecao: notasComExcecao(doc),
    numeros: new Map(numeros.map((n) => [n.bloco, n])),
    etiquetas,
    letras: letrasDasPartes(doc.blocos),
    dentroDeParte,
    tipoDoTrabalho: doc.dados.tipo,
  };
  escreverTitulos(l, r, medidas);
  escreverNotas(l, r, justificado, medidas.notasComExcecao, formaDasNotas);

  // Itens de lista: o marcador numa coluna, o texto alinhado ao lado.
  l(`#let alinea(recuo, marcador, corpo) = block(above: ${entre}, below: ${entre}, pad(left: recuo, grid(columns: (auto, 1fr), column-gutter: 0.25em, marcador, {`);
  l(`  set par(first-line-indent: 0pt)`);
  l(`  corpo`);
  l(`})))`);
  l();

  // As citações são montadas na ordem do texto (algumas regras dependem da primeira citação).
  // Num estilo importado (4a-3b), elas chegam prontas do processador, e cada uma é achada pela própria citação.
  const motor = comAsCitacoesProntas(criarMotor(doc, perfilDeCitacoes(modelo)), doc, opcoes.citacoes);
  // As imagens do trabalho e a logo que o modelo traz (4a-4).
  const imagens = imagensDoTrabalho(doc, modelo);
  const caminhos = caminhosDasImagens(doc, modelo);
  // A lista de referências sai onde está o primeiro bloco "Lista de referências".
  // Sem o bloco, o PDF sai sem lista (o editor avisa). Um segundo bloco não repete a lista.
  // Desde a 5d-1b, com a lista ao fim de cada capítulo, cada bloco tem a sua (opcoes.listas
  // diz qual sai em cada bloco), e as consultadas à parte saem depois da última.
  const temLista = doc.blocos.some((b) => b.tipo === "referencias");
  const prontas = opcoes.listas;
  const listaDoBloco = new Map<Bloco, ListaPronta>((prontas?.porBloco ?? []).map((l) => [doc.blocos[l.bloco], l.lista]));
  // As consultadas à parte saem com o bloco da última lista (ou no primeiro bloco, se não há lista).
  const ondeAsConsultadas = prontas?.consultadas ? doc.blocos[prontas.porBloco[prontas.porBloco.length - 1]?.bloco ?? doc.blocos.findIndex((b) => b.tipo === "referencias")] : undefined;
  const jaSairam = new Set<Bloco>();
  const temObras = (b: Bloco) => (listaDoBloco.get(b)?.referencias.length ?? 0) > 0 || (b === ondeAsConsultadas && (prontas?.consultadas?.referencias.length ?? 0) > 0);
  // As referências completas das notas do Apud (14d): como saem na lista, ou montadas sozinhas.
  if (motor.obrasDasNotas.length && !prontas) throw new Error("falta a lista de referências pronta (citacoes/lista.ts) para escrever as notas");
  const escrita: Escrita = {
    motor,
    ...(motor.obrasDasNotas.length ? { referenciasDasNotas: referenciasDasNotas(prontas, doc.blocos) } : {}),
    semLista: !temLista,
    imagem: (id) => {
      const imagem = imagens.find((im) => im.id === id);
      return imagem ? { imagem, caminho: caminhos.get(id)! } : undefined;
    },
    enfase: enfaseDepoisDoDestaque(r),
    notas: medidas.notasComExcecao,
    formaDasNotas,
    notasDeFim: { contagem: 0, numeros: new Map(), entradas: [] },
    ...(doc.blocos.some((b) => b.tipo === "indice") ? { termos: etiquetasDoIndice(doc.blocos) } : {}),
    referencia: (alvo) => {
      const n = alvos.get(alvo);
      if (!n) return escaparTexto(REFERENCIA_SEM_ALVO);
      const t = escaparTexto(textoDaReferencia(n));
      const etiqueta = etiquetas.get(n.bloco);
      // Um link para a figura ou tabela (a etiqueta pode se repetir na tabela que passa de página: vale a primeira).
      return etiqueta ? `#context link(query(<${etiqueta}>).first().location())[${t}]` : t;
    },
    temALista: (b) => !jaSairam.has(b) && temObras(b),
    porCapitulo: !!prontas?.porCapitulo,
    lista: (b) => {
      if (jaSairam.has(b)) return "";
      if (!prontas && motor.citadas.length) throw new Error("falta a lista de referências pronta (citacoes/lista.ts) para escrever a lista");
      if (!temObras(b)) return "";
      jaSairam.add(b);
      const lista = listaDoBloco.get(b);
      const partes: string[] = [];
      // As referências escritas à mão e as movidas (5d-1b) são do bloco, "só esta".
      if (lista?.referencias.length) partes.push(listaDeReferencias({ ...lista, referencias: comAsMudancas(lista.referencias, b as Extract<Bloco, { tipo: "referencias" }>, prontas!.ordem).referencias }, r, { porCapitulo: prontas!.porCapitulo }));
      const consultadas = b === ondeAsConsultadas ? prontas?.consultadas : undefined;
      if (consultadas?.referencias.length) {
        partes.push(listaDeReferencias({ ...consultadas, referencias: comAsMudancas(consultadas.referencias, b as Extract<Bloco, { tipo: "referencias" }>, prontas!.ordem).referencias }, r, { titulo: r.texto("referencias", "título das obras consultadas") || palavraNoIdioma(modelo, "Obras consultadas") }));
      }
      return partes.join("\n");
    },
    referenciaDaObra: (b) => {
      const existe = doc.referencias.some((x) => x.id === b.obra);
      if (existe && !prontas?.daObra) throw new Error("falta a referência pronta (citacoes/lista.ts) para escrever o bloco “Referência da obra”");
      const pronta = prontas?.daObra?.[b.obra];
      const { referencia } = referenciaDoBloco(existe ? pronta?.referencias[0] : undefined, b, prontas?.ordem);
      return referencia ? referenciaDaObraParaTypst(referencia, pronta?.recuoDoEstilo ?? false, r) : "";
    },
  };
  // 3n-1a (ideia 36): o texto em duas colunas. A troca vem logo depois da última folha inteira da Abertura (o
  // Typst começa a página seguinte já em duas colunas, sem página em branco); o que fica no alto da primeira página
  // do texto (a página de título do artigo, os resumos sem página nova) sai em largura cheia.
  const colunas = medidas.duasColunas ? `#set page(columns: 2)\n#set columns(gutter: ${r.medida("pagina", "espaço entre as colunas")})\n` : "";
  if (elementos.length) {
    const partes = aberturaParaTypst(doc, elementos, r, medidas, escrita, fichaSemNumero);
    for (const parte of colunas ? comAsColunas(partes, colunas, medidas) : partes) l(parte);
    // A marca do começo do texto: daqui em diante o número da página aparece (ABNT).
    l(`#metadata("texto") <apud-texto>`);
    // Etapa 3k-1a: o texto pode recomeçar a contagem em 1 (as páginas de antes, em romanos, por exemplo).
    if (numeracao.texto.contagem === "recomeça em 1") l(`#counter(page).update(1)`);
  } else if (colunas) l(colunas);
  // 3n-1a (ideia 4): a numeração das linhas, do texto em diante (as notas de rodapé não levam número).
  if (r.sim("pagina", "numeração das linhas")) {
    const escopo = r.texto("pagina", "numeração das linhas, contagem") === "a cada página" ? "page" : "document";
    const lado = r.texto("pagina", "numeração das linhas, lado") === "direito" ? "right" : "left";
    l(`#set par.line(numbering: n => text(size: ${tamanhoDoNumero}, weight: "regular", style: "normal")[#n], numbering-scope: "${escopo}", number-margin: ${lado})`);
    // As notas e o filete delas (que o Typst numeraria como uma linha) ficam sem número.
    l(`#show footnote.entry: set par.line(numbering: none)`);
    l(`#set footnote.entry(separator: { set par.line(numbering: none); ${separadorDasNotas(r)} })`);
  }
  // APA: o título do trabalho se repete no começo do texto (menos com o "só este: não repetir", etapa 3j).
  if (tituloRepetido(modelo, doc)?.sai) {
    l(`#heading(level: 1, numbering: none, outlined: false)[${tituloParaTypst(doc, (x) => x)}]`);
    l();
  }
  // Etapa 3k-1a: em frente e verso, a seção primária (e as partes depois do texto) começa numa página ímpar.
  const paginaNovaDaSecaoPrimaria = impressa.secaoPrimariaEmPaginaImpar ? PAGINA_NOVA_IMPAR : PAGINA_NOVA;
  const marcar = (i: number) => {
    if (opcoes.marcarBlocos) l(`#metadata(${i}) <${MARCA_DO_BLOCO}>`);
  };
  // As notas de fim (14d-2): no fim de cada capítulo, antes do título seguinte de nível 1 (e antes da lista do
  // capítulo, ou do que vem depois do texto); no fim do trabalho, antes da lista de referências (ou do primeiro
  // elemento depois do texto). As que vêm depois (num apêndice) saem no fim.
  const fimDoTrabalho = formaDasNotas.lugar === "trabalho";
  const fecharAsNotasDeFim = () => {
    if (!escrita.notasDeFim.entradas.length) return;
    if (fimDoTrabalho && comecaEmPaginaNovaDepoisDoTexto({ tipo: "referencias" }, medidas)) l(paginaNovaDaSecaoPrimaria);
    l(notasDeFimParaTypst(escrita.notasDeFim.entradas, formaDasNotas.titulo, r, !fimDoTrabalho));
    escrita.notasDeFim.entradas = [];
  };
  let notasDoTrabalhoSairam = false;
  for (let i = 0; i < doc.blocos.length; i++) {
    const b = doc.blocos[i];
    const capitulo = b.tipo === "titulo" && b.nivel === 1;
    const depoisDoTexto = b.tipo === "referencias" || b.tipo === "glossario" || b.tipo === "indice" || ehParteDepoisDoTexto(b);
    if (formaDasNotas.lugar === "capitulo" && (capitulo || depoisDoTexto)) fecharAsNotasDeFim();
    if (fimDoTrabalho && depoisDoTexto && !notasDoTrabalhoSairam) {
      fecharAsNotasDeFim();
      notasDoTrabalhoSairam = true;
    }
    // A página nova vem antes da marca da prévia: a marca fica na página do título.
    if (b.tipo === "titulo" && medidas.formasDosTitulos.get(b)?.paginaNova) l(b.nivel === 1 ? paginaNovaDaSecaoPrimaria : PAGINA_NOVA);
    // A numeração das notas que recomeça a cada capítulo (14d-2, ideia 23): no título de nível 1 do texto.
    // O motor também recomeça: a primeira nota de cada obra no capítulo volta a ter a referência completa.
    if (capitulo) motor.novoCapitulo();
    if (capitulo && formaDasNotas.numeracao === "capitulo") {
      if (formaDasNotas.lugar === "pe") l(`#counter(footnote).update(0)`);
      else escrita.notasDeFim.contagem = 0;
    }
    // A lista de referências (quando sai), o glossário, os apêndices e os anexos (etapa 3g).
    // A lista ao fim de cada capítulo (5d-1b) não começa página nova: ela fecha o capítulo.
    const paginaNova = comecaEmPaginaNovaDepoisDoTexto(b, medidas) && (b.tipo !== "referencias" || (escrita.temALista(b) && !escrita.porCapitulo));
    if (paginaNova) l(paginaNovaDaSecaoPrimaria);
    // 3n-1b (ideia 22, reabre a decisão 22): a folha que separa, antes do primeiro apêndice e do primeiro anexo.
    const separa = folhaQueSepara(b, medidas, r);
    if (separa) l(`${paginaNova ? "" : `${paginaNovaDaSecaoPrimaria}\n`}${separa}\n${paginaNovaDaSecaoPrimaria}`);
    // Título na mesma linha do texto (APA, níveis 4 e 5): junta com o parágrafo seguinte.
    const seguinte = doc.blocos[i + 1];
    if (b.tipo === "titulo" && medidas.naMesmaLinha.has(b.nivel) && temConteudo(b.trechos) && seguinte?.tipo === "paragrafo" && temConteudo(seguinte.trechos)) {
      marcar(i);
      marcar(i + 1);
      l(tituloNaMesmaLinha(b, seguinte.trechos, medidas, escrita));
      i++;
      continue;
    }
    const s = blocoParaTypst(b, medidas, escrita);
    if (s) {
      marcar(i);
      l(s);
    }
  }
  fecharAsNotasDeFim();
  if (opcoes.marcarBlocos) {
    // (bloco, página, altura em pt) de cada marca.
    l(`#context [#metadata(query(<${MARCA_DO_BLOCO}>).map(m => { let p = m.location().position(); (m.value, p.page, p.y / 1pt) })) <${MARCA_DAS_POSICOES}>]`);
  }
  return linhas.join("\n") + "\n";
}

/**
 * 3n-1a (ideia 36): a figura ou a tabela que ocupa as duas colunas sai por cima
 * delas, no alto ou no pé da página (o Typst escolhe o mais perto). A tabela
 * precisa caber numa página. Com uma coluna, nada muda.
 */
function nasDuasColunas(b: Figura | Tabela, codigo: string, m: Medidas): string {
  if (!b.duasColunas || !m.duasColunas || !codigo) return codigo;
  return `#place(auto, scope: "parent", float: true, clearance: ${m.passo})[\n${codigo.trimEnd()}\n]\n`;
}

/**
 * 3n-1a: a troca para duas colunas no fim da Abertura. A troca vai logo depois da
 * última parte que fecha a folha; as partes depois dela (a página de título no
 * alto do texto, um resumo sem página nova) ficam em largura cheia, por cima das
 * colunas, no alto da primeira página do texto.
 */
function comAsColunas(partes: string[], colunas: string, m: Medidas): string[] {
  let k = partes.length - 1;
  while (k >= 0 && !/#pagebreak\([^)]*\)\n$/.test(partes[k])) k--;
  let notas = 0;
  const cheia = (parte: string) => {
    if (parte.trimStart().startsWith("#counter(")) return parte;
    const { dentro, fora } = notasForaDoFlutuante(parte.trimEnd(), () => `${ETIQUETA_DA_NOTA_NO_ALTO}-${++notas}`);
    return `#place(top, scope: "parent", float: true, clearance: ${m.passo})[\n${dentro}\n]\n${fora.length ? `#place(hide[${fora.join("")}])\n` : ""}`;
  };
  return [...partes.slice(0, k + 1), colunas, ...partes.slice(k + 1).map(cheia)];
}

/** O rótulo das notas da Abertura que sobe por cima das duas colunas (3n-1a). */
const ETIQUETA_DA_NOTA_NO_ALTO = "apud-nota-no-alto";

/**
 * 3n-1a: o Typst perde a nota de rodapé de dentro de um flutuante que ocupa as
 * duas colunas (`place(scope: "parent", float: true)`): a marca sai, a nota não.
 * Cada nota escrita dentro da parte (`#footnote(...)[...]`, com ou sem rótulo)
 * sai dela; no lugar fica só a marca, `#footnote(<rótulo>, ...)`, e a nota vai
 * para `fora`, escondida no fluxo logo depois do flutuante, onde o Typst a põe
 * no pé da página. As marcas que já são de outra nota (`#footnote(<rótulo>)`)
 * ficam como estão.
 */
export function notasForaDoFlutuante(parte: string, novoRotulo: () => string): { dentro: string; fora: string[] } {
  const fora: string[] = [];
  let dentro = "";
  let i = 0;
  while (true) {
    const achou = parte.indexOf("#footnote", i);
    if (achou < 0) break;
    let j = achou + "#footnote".length;
    let argumentos = "";
    if (parte[j] === "(") {
      const fim = fechamento(parte, j, "(", ")");
      argumentos = parte.slice(j + 1, fim);
      j = fim + 1;
    }
    if (parte[j] !== "[") {
      dentro += parte.slice(i, j);
      i = j;
      continue;
    }
    const fimDoCorpo = fechamento(parte, j, "[", "]");
    const corpo = parte.slice(j, fimDoCorpo + 1);
    j = fimDoCorpo + 1;
    const rotulo = /^<([A-Za-z0-9_.:-]+)>/.exec(parte.slice(j));
    const nome = rotulo ? rotulo[1] : novoRotulo();
    if (rotulo) j += rotulo[0].length;
    dentro += `${parte.slice(i, achou)}#footnote(<${nome}>${argumentos ? `, ${argumentos}` : ""})`;
    fora.push(`#footnote${argumentos ? `(${argumentos})` : ""}${corpo}<${nome}>`);
    i = j;
  }
  return { dentro: dentro + parte.slice(i), fora };
}

/**
 * A posição do fecho do par aberto em `inicio`, pulando o que vem escapado (`\]`).
 * Nos argumentos (`(`), pula também os textos entre aspas; no conteúdo (`[`), a
 * aspa é só uma letra (`escaparTexto` não a escapa).
 */
function fechamento(s: string, inicio: number, abre: string, fecha: string): number {
  let nivel = 0;
  let aspas = false;
  for (let k = inicio; k < s.length; k++) {
    const c = s[k];
    if (c === "\\") {
      k++;
      continue;
    }
    if (c === '"' && abre === "(") aspas = !aspas;
    if (aspas) continue;
    if (c === abre) nivel++;
    else if (c === fecha && --nivel === 0) return k;
  }
  throw new Error(`o conversor não achou o fecho de ${abre} na Abertura`);
}

/**
 * 3n-1a (ideia 25): a imagem de fundo do modelo (o papel timbrado, a moldura da
 * capa), atrás do texto: em todas as páginas, só na capa (a página 1) ou só nas
 * páginas do texto. Na página inteira, ou dentro das margens (em frente e verso,
 * as margens trocam de lado no verso). Sem a imagem no modelo, nada sai.
 */
function imagemDeFundo(doc: Documento, r: Leitor, impressa: PaginaImpressa, margens: Medidas["margens"], temCapa: boolean): string {
  const onde = r.texto("pagina", "imagem de fundo");
  const imagem = r.modelo.dadosDaInstituicao?.imagemDeFundo;
  if (!imagem || onde === "em nenhuma página" || (onde === "só a capa" && !temCapa)) return "";
  const caminho = caminhosDasImagens(doc, r.modelo).get(imagem.id)!;
  const img = `image(${texto(caminho)}, width: 100%, height: 100%, fit: "contain")`;
  const dentro = (esq: string, dir: string) => `pad(left: ${esq}, right: ${dir}, top: ${margens.superior}, bottom: ${margens.inferior}, ${img})`;
  const corpo =
    r.texto("pagina", "imagem de fundo, tamanho") !== "dentro das margens"
      ? img
      : impressa.invertidasNoVerso
        ? `if calc.odd(here().page()) { ${dentro(margens.esquerda, margens.direita)} } else { ${dentro(margens.direita, margens.esquerda)} }`
        : dentro(margens.esquerda, margens.direita);
  if (onde === "só a capa") return `context { if here().page() == 1 { ${corpo} } }`;
  if (onde === "só as páginas do texto") return `context { let i = query(<apud-texto>); if i.len() == 0 or here().page() >= i.first().location().page() { ${corpo} } }`;
  return `context { ${corpo} }`;
}

/**
 * Onde fica o número da página: no canto ou no centro, a uma distância da borda
 * de cima (ou de baixo) e da lateral. A lateral pode ser "na margem": alinhado
 * à margem direita do texto (APA, como o cabeçalho do Word).
 */
/**
 * O título curto no alto da página (APA 7, 2.18): na altura do número da
 * página, à esquerda (ou centralizado), com a letra do Texto e o destaque do
 * Cabeçalho (na APA, maiúsculas). Vazio quando o modelo não pede ou não há
 * título curto (nem título que caiba).
 */
function cabecalhoParaTypst(doc: Documento, r: Leitor, margemEsquerda: string): string {
  const curto = cabecalhoComTituloCurto(r.modelo, doc.dados) ? tituloCurtoDoTrabalho(doc.dados).texto : "";
  const comSecao = r.sim("pagina.cabecalho", "título da seção");
  if (!curto && !comSecao) return "";
  const d = r.destaque("pagina.cabecalho", "destaque");
  const fixo = curto ? aplicarDestaque(d, d.maiusculas ? `#upper[${escaparTexto(curto)}]` : escaparTexto(curto)) : "";
  const vertical = r.medida("pagina.numero", "distância vertical");
  const lugar = r.texto("pagina.cabecalho", "posição") === "centralizado" ? `top + center, dy: ${vertical}` : `top + left, dx: ${margemEsquerda}, dy: ${vertical}`;
  const caixa = (corpo: string) => `place(${lugar}, text(size: ${r.medida("pagina.cabecalho", "tamanho")}, top-edge: "cap-height", bottom-edge: "baseline")[${corpo}])`;
  if (!comSecao) return caixa(fixo);
  // 3n-1a (ideia 21): o título do capítulo (nível 1, no sumário) em que a página está: o último que começa nesta
  // página ou antes dela, do texto em diante. Só o texto do título, sem o número nem as notas.
  const secao = aplicarDestaque(d, d.maiusculas ? "#upper(apud-secao)" : "#apud-secao");
  const comAsDuas = fixo ? `${fixo} – ${secao}` : secao;
  return (
    `{ let apud-texto = query(<apud-texto>); ` +
    `let apud-titulos = query(heading.where(level: 1, outlined: true)).filter(h => h.location().page() <= here().page() and (apud-texto.len() == 0 or h.location().page() >= apud-texto.first().location().page())); ` +
    `if apud-titulos.len() == 0 { ${fixo ? caixa(fixo) : "none"} } else { let apud-secao = { show footnote: none; apud-titulos.last().body }; ${caixa(comAsDuas)} } }`
  );
}

/** Uma medida em cm para o Typst, como o Leitor a escreve ("1.25cm"; zero sai como "0pt"). */
const cmParaTypst = (n: number) => (n === 0 ? "0pt" : `${numero(n)}cm`);

function lugarDoNumero(lugar: LugarDoNumero, margemDireita: string): string {
  const vertical = cmParaTypst(lugar.distanciaVertical);
  const lateral = lugar.distanciaLateral === "na margem" ? margemDireita : cmParaTypst(lugar.distanciaLateral);
  const em = lugar.vertical === "alto" ? "top" : "bottom";
  const dy = lugar.vertical === "alto" ? vertical : `-${vertical}`;
  if (lugar.lado === "centro") return `${em} + center, dy: ${dy}`;
  if (lugar.lado === "direita") return `${em} + right, dx: -${lateral}, dy: ${dy}`;
  return `${em} + left, dx: ${lateral}, dy: ${dy}`;
}

/** O número da página, no lugar e nos algarismos pedidos ("1", "i" ou "I"). */
function placeDoNumero(lugar: string, tamanho: string, formato: string, antes = ""): string {
  // Etapa 3k-1b (MLA): o sobrenome do autor antes do número, do mesmo lado ("Silva 3").
  const numero = antes ? `[${escaparTexto(antes)} #counter(page).display("${formato}")]` : `counter(page).display("${formato}")`;
  return `place(${lugar}, text(size: ${tamanho}, top-edge: "cap-height", bottom-edge: "baseline", ${numero}))`;
}

/** O sinal de cada valor de "marcador da sub-lista" (o "igual ao da lista" usa o molde da lista). */
const SINAL_DA_SUB_LISTA: Record<string, string> = { travessão: "—", "meia-risca": "–", hífen: "-" };

/**
 * O marcador dos itens de lista. O modelo dá um molde para cada tipo de lista:
 * com "a" (a), b), c)), com "1" (1., 2., 3.) ou um sinal fixo (•). A sub-lista
 * usa o mesmo molde ou um traço próprio (ABNT: sub-alínea com travessão; o manual da UNIVALI pede hífen).
 */
function listas(r: Leitor): Medidas["listas"] {
  const emSequencia = r.texto("listas", "marcador em sequência");
  const semSequencia = r.texto("listas", "marcador sem sequência");
  const sub = r.texto("listas", "marcador da sub-lista");
  const pelo = (molde: string, i: number) => (molde.includes("a") ? molde.replace("a", letraDaAlinea(i)) : molde.includes("1") ? molde.replace("1", String(i + 1)) : molde);
  return {
    recuo: r.medida("listas", "recuo à esquerda"),
    // 3n-2c: "sob o texto da alínea" aninha a sub-lista no texto da alínea de cima (listaParaTypst).
    ...(r.texto("listas", "recuo a mais da sub-lista") === SOB_O_TEXTO_DA_ALINEA ? { recuoSub: "0pt", sobOTexto: true } : { recuoSub: r.medida("listas", "recuo a mais da sub-lista"), sobOTexto: false }),
    marcador: (sequencia, nivel, i) => {
      if (nivel > 0 && sub !== "igual ao da lista") return SINAL_DA_SUB_LISTA[sub] ?? "–";
      return pelo(sequencia ? emSequencia : semSequencia, i);
    },
  };
}

/** Espaço entre as linhas para um espaçamento (1 = simples, 1,5, 2 = duplo), como no Word. */
const entreLinhas = (k: number) => `${numero((k - 1) * LINHA_SIMPLES)}em`;

/**
 * Um espaço para o Typst (4a-1): as linhas em passos da linha ("2 * 1.725em"),
 * os pontos como estão ("6pt"). `passo` é a linha que vale ali (a do texto, ou
 * a simples, na lista de referências).
 */
function espacoTypst(t: TamanhoDoEspaco, passo: string): string {
  return "pontos" in t ? `${numero(t.pontos)}pt` : `${numero(t.linhas)} * ${passo}`;
}

/** Espaço antes e depois de um bloco: o espaço normal mais o do modelo (linhas em branco ou pontos). */
const comEspaco = (entre: string, passo: string, t: TamanhoDoEspaco) => (semEspaco(t) ? entre : `${entre} + ${espacoTypst(t, passo)}`);

/**
 * 3n-2c (ideia 15): o espaço antes e o espaço depois dos parágrafos do texto
 * (do Parágrafo, que os herda do Texto, com o "só este" de cada um). Entre dois
 * parágrafos, os dois se somam, como no Word: o espaço da linha, mais o depois
 * do de cima, mais o antes do de baixo. No Typst, dois blocos vizinhos ficam com
 * o maior dos dois espaços (medido em texto-por-dentro.test.ts), então a soma vai
 * inteira no "above" do de baixo. Ao lado de um título, de uma citação longa ou
 * de uma figura, vale o maior, como já vale para eles; no alto da página, o
 * espaço some, como o "above" de qualquer bloco.
 */
function espacosDosParagrafos(doc: Documento, modelo: ModeloResolvido, entre: string, passo: string): Map<Bloco, { acima: string; abaixo: string }> {
  const espacos = new Map<Bloco, { acima: string; abaixo: string }>();
  const espaco = (b: Paragrafo, p: string) => tamanhoDoValor(valorNoBloco(modelo, "paragrafo", p, b.excecoes)!.valor, `“${p}” no Parágrafo`);
  let depoisDoDeCima: TamanhoDoEspaco | undefined;
  for (const b of doc.blocos) {
    if (b.tipo !== "paragrafo") {
      depoisDoDeCima = undefined;
      continue;
    }
    // O parágrafo vazio não sai: os vizinhos dele ficam juntos.
    if (!temConteudo(b.trechos)) continue;
    const antes = espaco(b, "espaço antes");
    const depois = espaco(b, "espaço depois");
    const somados = [depoisDoDeCima, antes].filter((t): t is TamanhoDoEspaco => t !== undefined && !semEspaco(t));
    if (somados.length || !semEspaco(depois)) espacos.set(b, { acima: [entre, ...somados.map((t) => espacoTypst(t, passo))].join(" + "), abaixo: comEspaco(entre, passo, depois) });
    depoisDoDeCima = depois;
  }
  return espacos;
}

/** Citação longa (ABNT) ou em bloco (APA). */
function citacaoLonga(r: Leitor, entre: string, passo: string, excecoes?: Excecoes): Medidas["citacaoLonga"] {
  const ponto = r.texto("citacaoLonga", "ponto final");
  // O alinhamento da citação só é escrito quando é dela: "só esta", ou a Citação longa
  // mudada para todas (etapa 3d; antes, o "Todos os iguais" não chegava ao PDF).
  const proprio = r.texto("citacaoLonga", "alinhamento");
  const alinhamento = (excecoes && Object.keys(excecoes).includes("alinhamento")) || proprio !== r.texto("texto", "alinhamento") ? proprio : undefined;
  return {
    recuo: r.medida("citacaoLonga", "recuo à esquerda"),
    tamanho: r.medida("citacaoLonga", "tamanho"),
    entre: entreLinhas(r.numero("citacaoLonga", "entrelinha")),
    fora: comEspaco(entre, passo, r.espaco("citacaoLonga", "espaço antes")),
    foraDepois: comEspaco(entre, passo, r.espaco("citacaoLonga", "espaço depois")),
    ponto: ponto === "antes da chamada" ? "antes" : ponto === "depois da chamada" ? "depois" : undefined,
    recuoDosSeguintes: r.medida("citacaoLonga", "recuo dos parágrafos seguintes"),
    ...(alinhamento ? { alinhamento } : {}),
  };
}

/** Os nomes das espécies, sem acento e em minúsculas, para achar "Gráfico" pela espécie "grafico". */

function continuidadeDaTabela(r: Leitor, el = "ilustracoes.tabela"): Ilustracoes["continuidade"] {
  if (r.texto(el, "em mais de uma página") !== "número, título e cabeçalho repetidos em cada página") return null;
  const [continua, continuacao, conclusao] = r.lista(el, "indicações");
  return { continua, continuacao, conclusao, direita: r.texto(el, "posição das indicações") !== "à esquerda" };
}

/** Negrito, itálico e sublinhado de um destaque, em volta de um código já escrito. As letras ficam como estão. */
function aplicarDestaque(d: { negrito: boolean; italico: boolean; sublinhado: boolean }, x: string): string {
  let s = x;
  if (d.negrito) s = `#strong[${s}]`;
  if (d.italico) s = `#emph[${s}]`;
  if (d.sublinhado) s = `#underline[${s}]`;
  return s;
}

function ilustracoes(r: Leitor, entre: string, passo: string, margens: { esquerda: string; direita: string }): Ilustracoes {
  const cm = (m: string) => parseFloat(m) * (m.endsWith("mm") ? 0.1 : 1);
  const corpo = r.numero("ilustracoes.tabela", "entrelinha");
  const numero_ = r.destaque("ilustracoes.identificacao", "destaque do número");
  const titulo_ = r.destaque("ilustracoes.identificacao", "destaque do título");
  const rotuloDaNota_ = r.destaque("ilustracoes.fonte", "destaque do rótulo da nota");
  return {
    destaqueDoNumero: (x) => aplicarDestaque(numero_, x),
    destaqueDoTitulo: (x) => aplicarDestaque(titulo_, x),
    tituloNaLinhaDeBaixo: r.sim("ilustracoes.identificacao", "título na linha de baixo"),
    entreDaIdentificacao: entreLinhas(r.numero("ilustracoes.identificacao", "entrelinha")),
    fonteDentroDaNota: r.sim("ilustracoes.fonte", "fonte dentro da nota"),
    destaqueDoRotuloDaNota: (x) => aplicarDestaque(rotuloDaNota_, x),
    naLarguraDaIlustracao: r.texto("ilustracoes", "largura do título e da fonte") === "largura da ilustração",
    tabelaNaLarguraDoConteudo: r.texto("ilustracoes.tabela", "largura") === "largura do conteúdo",
    separador: SINAIS_DOS_SEPARADORES[r.texto("ilustracoes.identificacao", "separador")] ?? " – ",
    rotuloDaFonte: r.texto("ilustracoes.fonte", "rótulo da fonte"),
    fonteSua: r.textoOuVazio("ilustracoes.fonte", "fonte quando é sua"),
    rotuloDaNota: r.texto("ilustracoes.fonte", "rótulo da nota"),
    fora: comEspaco(entre, passo, r.espaco("ilustracoes", "espaço antes")),
    foraDepois: comEspaco(entre, passo, r.espaco("ilustracoes", "espaço depois")),
    centralizada: r.texto("ilustracoes", "posição") !== "à esquerda",
    tamanhoDoRodape: r.medida("ilustracoes.fonte", "tamanho"),
    entreDoRodape: entreLinhas(r.numero("ilustracoes.fonte", "entrelinha")),
    entreDoCorpo: entreLinhas(corpo),
    respiroDaCelula: `${numero(((corpo - 1) * LINHA_SIMPLES) / 2 + 0.15)}em`,
    fios: r.texto("ilustracoes.tabela", "fios") === "acima e abaixo do cabeçalho e no fim, sem fios nas laterais",
    alinhar: r.texto("ilustracoes.tabela", "alinhamento das células") === "cabeçalho ao centro, primeira coluna à esquerda, demais ao centro",
    continuidade: continuidadeDaTabela(r),
    larguraDoTexto: 21 - cm(margens.esquerda) - cm(margens.direita),
    ...formaDaLegenda(r, "ilustracoes"),
  };
}

/**
 * A forma de uma figura ou tabela, lida no elemento dela (Figura ou Tabela),
 * com as exceções "só esta" (etapa 3d): a posição, o espaço antes e depois e,
 * na tabela, os fios, o alinhamento das células, a largura, o espaçamento e o
 * tamanho da letra. O resto (rótulos, identificação) é o de todas.
 */
function ilustracaoDoBloco(b: Figura | Tabela, m: Medidas): Ilustracoes {
  // O quadro feito como tabela (3l-1) lê o elemento dele, que herda da Tabela (os fios, as células, a largura).
  const el = b.tipo === "figura" ? "ilustracoes.figura" : b.especie === "quadro" ? ELEMENTO_DO_QUADRO : "ilustracoes.tabela";
  const r = new LeitorDoBloco(m.modelo, el, b.excecoes ?? {});
  const base = m.ilustracoes;
  const forma: Partial<Ilustracoes> = {
    centralizada: r.texto(el, "posição") !== "à esquerda",
    fora: comEspaco(m.entre, m.passo, r.espaco(el, "espaço antes")),
    foraDepois: comEspaco(m.entre, m.passo, r.espaco(el, "espaço depois")),
    ...formaDaLegenda(r, el),
  };
  if (b.tipo === "tabela") {
    const corpo = r.numero(el, "entrelinha");
    const tamanho = r.medida(el, "tamanho");
    Object.assign(forma, {
      fios: r.texto(el, "fios") === "acima e abaixo do cabeçalho e no fim, sem fios nas laterais",
      alinhar: r.texto(el, "alinhamento das células") === "cabeçalho ao centro, primeira coluna à esquerda, demais ao centro",
      tabelaNaLarguraDoConteudo: r.texto(el, "largura") === "largura do conteúdo",
      ...(el !== "ilustracoes.tabela" ? { continuidade: continuidadeDaTabela(r, el) } : {}),
      entreDoCorpo: entreLinhas(corpo),
      respiroDaCelula: `${numero(((corpo - 1) * LINHA_SIMPLES) / 2 + 0.15)}em`,
      ...(tamanho !== r.medida("texto", "tamanho") ? { tamanhoDaTabela: tamanho } : {}),
    });
  }
  return { ...base, ...forma };
}

/** O filete das notas, numa caixa da altura de meia linha, para não encostar no texto da nota. */
function separadorDasNotas(r: Leitor): string {
  return `box(height: 0.5em, line(length: ${r.medida("nota", "filete")}, stroke: 0.5pt))`;
}

/**
 * Notas de rodapé: o filete, a fonte e o espaço vêm do modelo. Na ABNT, as
 * linhas seguintes ficam sob a primeira letra da nota (o número numa coluna
 * própria); na APA, a nota corre como no Word.
 */
function escreverNotas(l: (s?: string) => void, r: Leitor, justificado: boolean, comExcecao: Map<NotaDeRodape, string>, forma: FormaDasNotas) {
  const tamanho = r.medida("nota", "tamanho");
  const entre = entreLinhas(r.numero("nota", "entrelinha"));
  const sob = r.texto("nota", "linhas seguintes") === "alinhadas sob a primeira letra";
  l(`#set footnote.entry(separator: ${separadorDasNotas(r)}, clearance: ${numero(LINHA_SIMPLES)}em, gap: ${entre}, indent: 0pt)`);
  // "Só esta nota" (etapa 3d): o texto da nota sai no pé da página, longe do
  // número, então a forma dela vai numa tabela pela etiqueta da nota.
  const proprias = [...comExcecao].map(([nota, etiqueta]) => {
    const ln = new LeitorDoBloco(r.modelo, ELEMENTO_DA_NOTA, nota.excecoes ?? {});
    return `${texto(etiqueta)}: (tamanho: ${ln.medida(ELEMENTO_DA_NOTA, "tamanho")}, entre: ${entreLinhas(ln.numero(ELEMENTO_DA_NOTA, "entrelinha"))})`;
  });
  if (proprias.length) l(`#let apud-notas = (${proprias.join(", ")},)`);
  l(`#show footnote.entry: it => {`);
  l(`  let n = numbering(it.note.numbering, ..counter(footnote).at(it.note.location()))`);
  if (proprias.length) {
    l(`  let propria = if it.note.has("label") { apud-notas.at(str(it.note.label), default: none) } else { none }`);
    l(`  let entre = if propria == none { ${entre} } else { propria.entre }`);
    l(`  set text(size: if propria == none { ${tamanho} } else { propria.tamanho })`);
    l(`  set par(justify: ${justificado}, leading: entre, spacing: entre, first-line-indent: 0pt)`);
  } else {
    l(`  set text(size: ${tamanho})`);
    l(`  set par(justify: ${justificado}, leading: ${entre}, spacing: ${entre}, first-line-indent: 0pt)`);
  }
  l(sob ? `  grid(columns: (auto, 1fr), column-gutter: 0.2em, super(n), it.note.body)` : `  [#super(n) #it.note.body]`);
  l(`}`);
  // As expressões latinas (14d-2): valem só na mesma página da nota de que dependem, e sem outra obra do mesmo
  // autor nela. Quem sabe a página é o Typst; a latina é mais curta que a forma de sempre, então só puxa texto
  // para a página, e o resultado não fica trocando ("layout did not converge").
  if (forma.latinas) {
    l(`#let apud-vale(dep, outras) = { let p = here().page(); locate(dep).page() == p and outras.all(o => locate(o).page() != p) }`);
    if (forma.lugar === "pe") l(`#let apud-latina-nota(dep, outras, sim, nao) = context footnote(if apud-vale(dep, outras) { sim } else { nao })`);
    else l(`#let apud-latina(dep, outras, sim, nao) = context { if apud-vale(dep, outras) { sim } else { nao } }`);
  }
  // As notas de fim (14d-2): cada uma na forma das notas de rodapé, o número numa coluna própria (ABNT) ou no começo.
  if (forma.lugar !== "pe") {
    l(`#let apud-nota-de-fim(n, propria, corpo) = {`);
    if (proprias.length) {
      l(`  let p = if propria == none { none } else { apud-notas.at(propria, default: none) }`);
      l(`  let entre = if p == none { ${entre} } else { p.entre }`);
      l(`  set text(size: if p == none { ${tamanho} } else { p.tamanho })`);
    } else {
      l(`  let entre = ${entre}`);
      l(`  set text(size: ${tamanho})`);
    }
    l(`  set par(justify: ${justificado}, leading: entre, spacing: entre, first-line-indent: 0pt)`);
    l(sob ? `  block(spacing: entre, grid(columns: (auto, 1fr), column-gutter: 0.2em, super(n), corpo))` : `  block(spacing: entre, [#super(n) #corpo])`);
    l(`}`);
  }
}

/**
 * A numeração e o lugar das notas (14d-2, ideia 23) e as expressões latinas.
 * As notas de fim têm a numeração contínua ou por capítulo ("a cada página"
 * vale como contínua: a página não tem nota; no fim do trabalho, "a cada
 * capítulo" também, para o número não se repetir no bloco das notas).
 */
interface FormaDasNotas {
  numeracao: "continua" | "capitulo" | "pagina";
  lugar: "pe" | "capitulo" | "trabalho";
  titulo: string;
  /** As expressões latinas no sistema de notas do Apud. */
  latinas: boolean;
  /** As notas levam a etiqueta `<apud-nota-N>` (o número do motor): para as latinas e o "ref." que o Typst conta. */
  etiquetas: boolean;
}

function formaDasNotasNoTypst(r: Leitor, modelo: ModeloResolvido): FormaDasNotas {
  const n = r.texto("nota", "numeração das notas");
  const lugarDoModelo = r.texto("nota", "lugar das notas");
  const lugar = lugarDoModelo === LUGARES_DAS_NOTAS.capitulo ? "capitulo" : lugarDoModelo === LUGARES_DAS_NOTAS.trabalho ? "trabalho" : "pe";
  const numeracao = numeracaoPorCapitulo(modelo) ? "capitulo" : n === NUMERACOES_DAS_NOTAS.pagina && lugar === "pe" ? "pagina" : "continua";
  const emNotas = notasPeloApud(perfilDeCitacoes(modelo));
  const latinas = emNotas && r.citacao("expressões latinas") === EXPRESSOES_LATINAS.emNotas;
  const refContado = emNotas && lugar === "pe" && numeracao !== "continua" && r.citacao("notas, forma das seguintes") === FORMAS_DAS_NOTAS_SEGUINTES.ref;
  return { numeracao, lugar, titulo: r.texto("nota", "título das notas de fim") || palavraNoIdioma(modelo, "Notas"), latinas, etiquetas: latinas || refContado };
}

/**
 * O destaque de um título, como expressão do Typst em volta de `x`: negrito,
 * itálico e sublinhado, e as maiúsculas só quando o Apud pode mexer nas letras
 * ("maiúsculas sozinho"); senão, o título sai com as letras que a pessoa escreveu.
 */
function destaqueDoTituloTypst(d: { negrito: boolean; italico: boolean; sublinhado: boolean }, x: string, maiusculas = false): string {
  let s = maiusculas ? `upper(${x})` : x;
  if (d.negrito) s = `strong(${s})`;
  if (d.italico) s = `emph(${s})`;
  if (d.sublinhado) s = `underline(${s})`;
  return s;
}

/** A posição de um título (APA): centralizado, à esquerda ou com recuo de parágrafo, em volta de `x`. */
function posicaoDoTituloTypst(posicao: string, x: string, m: Medidas): string {
  return posicao === "centralizado" ? `align(center, ${x})` : posicao === "com recuo" ? `pad(left: ${m.recuo}, ${x})` : x;
}

/**
 * A regra que desenha os títulos. `destaque` é a expressão do destaque em
 * volta de `x`, e `posicao`, a da posição em volta de `corpo`: as funções de
 * cada nível, nas regras gerais, ou o valor de um título com exceção.
 */
function regraDosTitulos(destaque: string, posicao: string, antes: TamanhoDoEspaco, depois: TamanhoDoEspaco, m: Medidas): string[] {
  return [
    `#show heading: it => {`,
    // O número, um espaço e o título; as linhas seguintes ficam sob a primeira
    // letra do título. Sem número: só o título.
    `  set par(justify: false, first-line-indent: 0pt)`,
    `  let d(x) = ${destaque}`,
    `  let corpo = if it.numbering == none { d(it.body) } else { grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }`,
    `  block(width: 100%, above: ${m.entre} + ${espacoTypst(antes, m.passo)}, below: ${m.entre} + ${espacoTypst(depois, m.passo)}, sticky: true, ${posicao})`,
    `}`,
  ];
}

/** A regra de destaque de cada nível de título, como função do Typst, e a forma de cada nível. */
function escreverTitulos(l: (s?: string) => void, r: Leitor, m: Medidas) {
  const antes = r.espaco("titulos", "espaço antes");
  const depois = r.espaco("titulos", "espaço depois");
  l(`#let destaque-do-titulo(n, x) = {`);
  for (let nivel = 1; nivel <= 5; nivel++) {
    const x = destaqueDoTituloTypst(r.destaque(`titulos.nivel${nivel}`, "destaque"), "x", vaiEmMaiusculas(r.modelo, nivel as NivelDeTitulo));
    l(`  ${nivel === 1 ? "if" : "else if"} n == ${nivel} { ${x} }`);
  }
  l(`  else { x }`);
  l(`}`);
  // Posição de cada nível (APA): centralizado, à esquerda ou com recuo de parágrafo.
  l(`#let posicao-do-titulo(n, x) = {`);
  for (let nivel = 1; nivel <= 5; nivel++) {
    const x = posicaoDoTituloTypst(r.texto(`titulos.nivel${nivel}`, "posição"), "x", m);
    l(`  ${nivel === 1 ? "if" : "else if"} n == ${nivel} { ${x} }`);
  }
  l(`  else { x }`);
  l(`}`);
  for (const linha of regraDosTitulos("destaque-do-titulo(it.level, x)", "posicao-do-titulo(it.level, corpo)", antes, depois, m)) l(linha);
  // O tamanho dos Títulos (o do texto, se o modelo não diz outro) e, desde a 3n-2c
  // (ideia 16), o de cada nível que o modelo escreve diferente.
  const tamanho = r.medida("titulos", "tamanho");
  l(`#show heading: set text(size: ${tamanho}, weight: "regular")`);
  for (let nivel = 1; nivel <= 5; nivel++) {
    const proprio = r.medida(`titulos.nivel${nivel}`, "tamanho");
    if (proprio !== tamanho) l(`#show heading.where(level: ${nivel}): set text(size: ${proprio})`);
  }
}

/**
 * Um título com exceção de destaque ou de posição: a regra dos títulos com os
 * valores dele, valendo só para ele. (No sumário, o destaque dele também vale:
 * o título leva uma etiqueta, desde a etapa 3d.)
 * Undefined quando o título não tem exceção dessas.
 */
function regraDoTituloComExcecao(nivel: NivelDeTitulo, excecoes: Excecoes | undefined, m: Medidas): string[] | undefined {
  if (!excecoes) return undefined;
  const el = `titulos.nivel${nivel}`;
  // 3n-2c: o tamanho "só este", depois das outras regras (a que vem depois vale).
  const tamanho = excecoes.tamanho !== undefined ? [`#show heading: set text(size: ${new LeitorDoBloco(m.modelo, el, excecoes).medida(el, "tamanho")})`] : [];
  if (!Object.keys(excecoes).some((k) => k === "destaque" || k === "posição" || k === "maiúsculas sozinho")) return tamanho.length ? tamanho : undefined;
  const r = new Leitor(m.modelo);
  const destaque = valorNoBloco(m.modelo, el, "destaque", excecoes)!.valor;
  const posicao = valorNoBloco(m.modelo, el, "posição", excecoes)!.texto;
  if (destaque.tipo !== "destaque") throw new Error(`“destaque” em ${el} precisa ser um destaque`);
  return [...regraDosTitulos(destaqueDoTituloTypst(destaque, "x", vaiEmMaiusculas(m.modelo, nivel, excecoes)), posicaoDoTituloTypst(posicao, "corpo", m), r.espaco("titulos", "espaço antes"), r.espaco("titulos", "espaço depois"), m), ...tamanho];
}

// ---------------------------------------------------------------------------
// Abertura: os elementos antes do texto

/** Aplica negrito, itálico e sublinhado de uma regra de destaque. As letras ficam como estão. */
function comDestaque(r: Leitor, elemento: string, propriedade: string, x: string): string {
  return aplicarDestaque(r.destaque(elemento, propriedade), x);
}

/** O título do trabalho, com o subtítulo depois de dois-pontos. `destacar` vale só para o título. */
function tituloParaTypst(doc: Documento, destacar: (x: string) => string): string {
  const titulo = escaparTexto(doc.dados.titulo.trim());
  const sub = doc.dados.subtitulo?.trim();
  return sub ? `${destacar(titulo)}: ${escaparTexto(sub)}` : destacar(titulo);
}

/**
 * Um rótulo da norma (RESUMO, AGRADECIMENTOS, SUMÁRIO) como título sem número,
 * que não entra no sumário. Na ABNT, os títulos sem número têm o destaque do
 * nível 1: as maiúsculas valem para os rótulos (que são do Apud, não da pessoa).
 */
function rotuloDeSecao(rotulo: string, r: Leitor): string {
  const maiusculas = r.destaque("titulos.semNumero", "destaque").maiusculas;
  return tituloSemNumero(escaparTexto(maiusculas ? rotulo.toLocaleUpperCase("pt-BR") : rotulo), r, false);
}

/** Um título sem número (já em Typst), centralizado se o modelo manda; `noSumario` diz se ele entra no sumário. */
function tituloSemNumero(corpo: string, r: Leitor, noSumario: boolean, etiqueta?: string): string {
  const centralizado = r.texto("titulos.semNumero", "alinhamento") === "centralizado";
  const t = `heading(level: 1, numbering: none, outlined: ${noSumario})[${corpo}]`;
  // Com etiqueta (o sumário a procura), o título vai num bloco de conteúdo: a etiqueta fica presa a ele.
  if (etiqueta) return centralizado ? `#align(center, [#${t} <${etiqueta}>])` : `#${t} <${etiqueta}>`;
  return centralizado ? `#align(center, ${t})` : `#${t}`;
}

/** Linhas como um parágrafo só, separadas por quebra de linha. Linhas vazias saem. */
/** Onde fica o Meio: as partes do espaço que sobra acima e abaixo dele. */
const ESPACO_DO_MEIO: Record<string, [string, string]> = { "no meio": ["1fr", "1fr"], "mais para cima": ["1fr", "2fr"], "mais para baixo": ["2fr", "1fr"] };

/** Uma peça pronta para a folha: o código do texto (ou da logo) e a forma dela. */
interface PecaNaFolha {
  peca: PecaDaFolha;
  /** O código do conteúdo (sem a posição); vazio quando a peça está escondida (versão sem identificação). */
  codigo: string;
  logo: boolean;
  posicao: string;
  afastar: boolean;
  espacoAntes: TamanhoDoEspaco;
  tamanho: string;
  entre: string;
  /** A peça sai sozinha, com a forma dela (a nota do autor: o rótulo e os parágrafos). */
  bloco?: boolean;
  /** 3n-1b: no título, o subtítulo que vem junto vai na linha de baixo. */
  subtituloEmbaixo?: boolean;
  /** O texto já escapado, antes do destaque, e o destaque (para juntar o título e o subtítulo). */
  bruto?: string;
  destaque?: Destaque;
}

type Destaque = { negrito: boolean; italico: boolean; sublinhado: boolean; maiusculas?: boolean };
const mesmoDestaque = (a?: Destaque, b?: Destaque) =>
  !!a && !!b && a.negrito === b.negrito && a.italico === b.italico && a.sublinhado === b.sublinhado && !!a.maiusculas === !!b.maiusculas;

/**
 * A nota do autor da APA (2.7): o rótulo ("Nota do autor") na posição da peça,
 * com o destaque do rótulo, e os parágrafos embaixo, com o alinhamento e o
 * recuo do texto, na ordem da APA (ORCID, vínculo, declarações, contato).
 */
function notaDoAutorParaTypst(paragrafos: string[], l: LeitorDoBloco, el: string, r: Leitor, tamanho?: string): string {
  const rotulo = l.texto(el, "rótulo").trim();
  const d = l.destaque(el, "destaque do rótulo");
  const posicao = ALINHAMENTO_DA_PECA[l.texto(el, "posição")] ?? "center";
  const corpo = paragrafos.map((p) => `[${escaparTexto(p)}]`).join("\n  parbreak()\n  ");
  const comRotulo = rotulo ? `align(${posicao})[${aplicarDestaque(d, d.maiusculas ? `#upper[${escaparTexto(rotulo)}]` : escaparTexto(rotulo))}]\n  ` : "";
  return `{\n  ${tamanho ? `set text(size: ${tamanho})\n  ` : ""}${comRotulo}set par(first-line-indent: (amount: ${r.medida("texto", "recuo da primeira linha")}, all: true), justify: ${r.texto("texto", "alinhamento") === "justificado"})\n  set align(${ALINHAMENTO_DO_TEXTO[r.texto("texto", "alinhamento")] ?? "left"})\n  ${corpo}\n}`;
}

/**
 * A banca da folha de aprovação (NBR 14724; etapa 3j): o rótulo ("Banca
 * examinadora"), com o destaque do modelo, e cada membro com o espaço para a
 * assinatura, a linha e, embaixo dela, a titulação, o nome e a função, e a
 * instituição na linha de baixo. A linha tem a largura do modelo e fica na
 * posição da peça; o texto fica alinhado com ela.
 */
function bancaParaTypst(membros: MembroNaFolha[], l: LeitorDoBloco, el: string, peca: { posicao: string; tamanho: string; entre: string }, m: Medidas): string {
  const rotulo = l.textoOuVazio(el, "rótulo").trim();
  const d = l.destaque(el, "destaque do rótulo");
  const largura = l.medida(el, "largura da linha");
  const espaco = l.espaco(el, "espaço para a assinatura");
  const meioParaDireita = peca.posicao === "do meio para a direita";
  const lado = meioParaDireita ? "left" : (ALINHAMENTO_DA_PECA[peca.posicao] ?? "center");
  const noLugar = (x: string) => (meioParaDireita ? `pad(left: 50%, ${x})` : `align(${lado}, ${x})`);
  const itens: string[] = [`set text(size: ${peca.tamanho})`, `set par(leading: ${peca.entre}, spacing: ${peca.entre}, justify: false, first-line-indent: 0pt)`];
  if (rotulo) itens.push(noLugar(`[${aplicarDestaque(d, d.maiusculas ? `#upper[${escaparTexto(rotulo)}]` : escaparTexto(rotulo))}]`));
  for (const membro of membros) {
    const linhas = [membro.nome, ...membro.deBaixo].filter(Boolean).map(escaparTexto).join(" \\\n");
    if (!semEspaco(espaco)) itens.push(`v(${espacoTypst(espaco, m.passo)})`);
    itens.push(noLugar(`block(width: ${largura}, {\n    set align(${lado})\n    block(below: 0.4em, line(length: 100%, stroke: 0.5pt))\n    [${linhas}]\n  })`));
  }
  return `{\n  ${itens.join("\n  ")}\n}`;
}

/** O alinhamento do texto no Typst ("justificado" é à esquerda com justify). */
const ALINHAMENTO_DO_TEXTO: Record<string, string> = { "à esquerda": "left", justificado: "left", centralizado: "center", "à direita": "right" };

/**
 * A capa ou a folha de rosto, em três faixas (etapa 3c). A folha é uma grade
 * de uma coluna: as peças do Topo em cima, as do Pé embaixo e as do Meio no
 * espaço entre elas ("posição do meio" diz como o espaço que sobra se divide).
 * Uma peça com "afastar" começa um grupo novo, separado do de cima por uma
 * parte do espaço que sobra (o autor na capa). Dentro de um grupo, as peças
 * vão uma embaixo da outra, com o espaço antes de cada uma; peças seguidas
 * com a mesma forma e sem espaço entre elas saem num parágrafo só, uma linha
 * cada. O título seguido do subtítulo sai na mesma linha, depois de
 * dois-pontos. Peças sem dado não saem; o autor escondido na versão sem
 * identificação deixa o lugar vazio.
 */
function folhaEmFaixasParaTypst(folha: FolhaEmFaixas, arrumadas: FaixasDaFolha | undefined, doc: Documento, m: Medidas, e: Escrita, noAlto = false): string {
  const modelo = m.modelo;
  const r = new Leitor(modelo);
  const faixas = faixasDaFolha(modelo, folha, arrumadas, doc.dados);
  const tamanhoDoTexto = r.medida("texto", "tamanho");
  // Etapa 3k-1b: as afiliações da folha, com os números sobrescritos (APA) ou as chamadas das notas (ABNT).
  const afiliacoes = afiliacoesDaFolha(modelo, folha, faixas, doc.dados, doc.abertura.semIdentificacao);
  const notasQueSairam = new Set<number>();
  const pedacoParaTypst = (pd: PedacoDaPeca): string => {
    if ("texto" in pd) return escaparTexto(pd.texto);
    if (afiliacoes?.forma !== "nota de rodapé") return `#super[${pd.marcas.join(",")}]`;
    // A nota de rodapé da afiliação, com a marca dela (*, †...); o segundo autor da mesma afiliação repete a chamada.
    return pd.afiliacoes
      .map((n) => {
        const etiqueta = `${ETIQUETA_DA_AFILIACAO}-${folha}-${n + 1}`;
        const a = afiliacoes.afiliacoes[n];
        const marca = `numbering: (..n) => ${texto(a.marca)}`;
        if (notasQueSairam.has(n)) return `#footnote(<${etiqueta}>, ${marca})`;
        notasQueSairam.add(n);
        return `#footnote(${marca})[${escaparTexto(a.texto)}]<${etiqueta}>`;
      })
      .join("");
  };
  const preparar = (p: PecaDaFolha): PecaNaFolha | undefined => {
    const el = elementoDaPeca(p, folha);
    const l = new LeitorDoBloco(modelo, el, p.excecoes ?? {});
    const base = {
      peca: p,
      posicao: l.texto(el, "posição"),
      afastar: l.sim(el, "afastar"),
      espacoAntes: l.espaco(el, "espaço antes"),
      tamanho: l.medida(el, "tamanho"),
      entre: entreLinhas(l.numero(el, "entrelinha")),
    };
    if (p.tipo === "logo") {
      const achada = e.imagem(p.imagem);
      const largura = l.medida(el, "largura");
      const codigo = achada
        ? `image(${texto(achada.caminho)}, width: ${largura})`
        : `rect(width: ${largura}, height: ${largura}, stroke: 0.5pt + gray, align(center + horizon, text(size: 8pt)[Logo não encontrada no arquivo]))`;
      return { ...base, codigo, logo: true };
    }
    const t = textoDaPeca(p, doc.dados, modelo, doc.abertura.semIdentificacao, folha, afiliacoes, doc.abertura);
    if (t.escondida) return { ...base, codigo: "", logo: false };
    // A afiliação na nota de rodapé (ABNT) não ocupa lugar: ela sai no pé da página, pelas chamadas dos autores.
    if (!t.linhas.length || t.emNota) return undefined;
    if (p.tipo === "dado" && p.campo === "notaDoAutor") {
      return { ...base, codigo: notaDoAutorParaTypst(t.linhas, l, el, r, base.tamanho !== tamanhoDoTexto ? base.tamanho : undefined), logo: false, bloco: true };
    }
    // Etapa 3j: a banca, com a linha da assinatura de cada membro (menos quando a pessoa escreveu diferente só aqui).
    if (p.tipo === "dado" && p.campo === "banca" && !t.soAqui) {
      const membros = membrosDaBanca(doc.dados, modelo, folha);
      return { ...base, codigo: bancaParaTypst(membros, l, el, base, m), logo: false, bloco: true };
    }
    const d = l.destaque(el, "destaque");
    const linhas = (t.pedacos ? t.pedacos.map((ps) => ps.map(pedacoParaTypst).join("")) : t.linhas.map(escaparTexto)).join(" \\\n");
    const comMaiusculas = d.maiusculas ? `#upper[${linhas}]` : linhas;
    // 3n-1b (decisão 38, item 3): o subtítulo na linha de baixo do título, com os dois-pontos no fim do título.
    const subtituloEmbaixo = p.tipo === "dado" && p.campo === "titulo" && l.texto(el, "subtítulo") === "na linha de baixo";
    return { ...base, codigo: aplicarDestaque(d, comMaiusculas), logo: false, bruto: comMaiusculas, destaque: d, ...(subtituloEmbaixo ? { subtituloEmbaixo } : {}) };
  };

  // Um trecho: peças seguidas que saem juntas, com a mesma posição e a mesma letra.
  type Trecho = { pecas: PecaNaFolha[] };
  const juntam = (a: PecaNaFolha, b: PecaNaFolha) =>
    !a.logo && !b.logo && !a.bloco && !b.bloco && semEspaco(b.espacoAntes) && a.posicao === b.posicao && a.tamanho === b.tamanho && a.entre === b.entre;
  const codigoDoTrecho = (t: Trecho): string => {
    const primeira = t.pecas[0];
    let conteudo = "";
    for (const [i, p] of t.pecas.entries()) {
      if (i === 0) conteudo = p.codigo;
      else {
        const anterior = t.pecas[i - 1].peca;
        const tituloESub = anterior.tipo === "dado" && anterior.campo === "titulo" && p.peca.tipo === "dado" && p.peca.campo === "subtitulo";
        const a = t.pecas[i - 1];
        // Título e subtítulo com o mesmo destaque (a APA): o destaque vale para os dois, com os dois-pontos.
        const doisPontos = a.subtituloEmbaixo ? ": \\\n" : ": ";
        if (tituloESub && i === 1 && a.bruto !== undefined && p.bruto !== undefined && mesmoDestaque(a.destaque, p.destaque)) {
          conteudo = aplicarDestaque(a.destaque!, `${a.bruto}${doisPontos}${p.bruto}`);
        } else conteudo += tituloESub ? `${doisPontos}${p.codigo}` : ` \\\n${p.codigo}`;
      }
    }
    if (primeira.bloco) return conteudo;
    if (primeira.logo) {
      if (primeira.posicao === "do meio para a direita") return `pad(left: 50%, ${conteudo})`;
      return `align(${ALINHAMENTO_DA_PECA[primeira.posicao]}, ${conteudo})`;
    }
    const regras = [
      ...(primeira.tamanho !== tamanhoDoTexto ? [`set text(size: ${primeira.tamanho})`] : []),
      ...(primeira.posicao === "do meio para a direita"
        ? [`set par(justify: true, leading: ${primeira.entre})`]
        : primeira.entre !== m.entre
          ? [`set par(leading: ${primeira.entre})`]
          : []),
    ];
    const corpo = regras.length ? `{\n  ${regras.join("\n  ")}\n  [${conteudo}]\n}` : `[${conteudo}]`;
    if (primeira.posicao === "do meio para a direita") return `pad(left: 50%, ${corpo})`;
    return regras.length ? `align(${ALINHAMENTO_DA_PECA[primeira.posicao]}, ${corpo})` : `align(${ALINHAMENTO_DA_PECA[primeira.posicao]})${corpo}`;
  };
  // Um grupo: os trechos uma embaixo do outro, com o espaço antes de cada um.
  const codigoDoGrupo = (pecas: PecaNaFolha[]): string => {
    // A peça escondida (versão sem identificação) deixa o espaço antes dela para a de baixo.
    const visiveis: PecaNaFolha[] = [];
    // Linhas e pontos se comparam pela altura da linha do texto, em pontos (como o Word mede).
    const linha = alturaDaLinhaEmPontos(modelo);
    const altura = (t: TamanhoDoEspaco) => ("pontos" in t ? t.pontos : t.linhas * linha);
    let guardado: TamanhoDoEspaco = { linhas: 0 };
    for (const p of pecas) {
      if (!p.codigo) guardado = altura(p.espacoAntes) > altura(guardado) ? p.espacoAntes : guardado;
      else {
        visiveis.push(altura(guardado) > altura(p.espacoAntes) ? { ...p, espacoAntes: guardado } : p);
        guardado = { linhas: 0 };
      }
    }
    if (!visiveis.length) return "[]";
    const trechos: Trecho[] = [];
    for (const p of visiveis) {
      const ultimo = trechos[trechos.length - 1];
      if (ultimo && juntam(ultimo.pecas[ultimo.pecas.length - 1], p)) ultimo.pecas.push(p);
      else trechos.push({ pecas: [p] });
    }
    const itens: string[] = [];
    for (const [i, t] of trechos.entries()) {
      const antes = t.pecas[0].espacoAntes;
      // Na página de título, a linha em branco entre duas peças é uma linha inteira do texto,
      // somada ao espaço entre as linhas (como a página saía até a etapa 3g).
      if (!semEspaco(antes)) itens.push(i > 0 && folha === "paginaDeTitulo" ? `v(${espacoTypst(antes, m.passo)} + ${m.entre})` : `v(${espacoTypst(antes, m.passo)})`);
      else if (i > 0) itens.push(`v(${m.entre})`);
      itens.push(codigoDoTrecho(t));
    }
    return itens.length === 1 ? itens[0] : `stack(${itens.join(", ")})`;
  };

  // Etapa 3k-1b (MLA): a página de título no alto da primeira página. As peças das três faixas vão uma
  // embaixo da outra, num grupo só (sem o "afastar" nem o espaço do Meio, que dividem a página inteira).
  if (noAlto) return codigoDoGrupo(FAIXAS.flatMap((f) => faixas[f].map(preparar)).filter((p): p is PecaNaFolha => !!p));

  const [acimaDoMeio, abaixoDoMeio] = ESPACO_DO_MEIO[r.texto(ELEMENTO_DA_FOLHA[folha], "posição do meio")];
  const linhas: string[] = [];
  const celulas: string[] = [];
  const vazio = (altura: string) => {
    linhas.push(altura);
    celulas.push("[]");
  };
  for (const faixa of FAIXAS) {
    if (faixa === "meio") vazio(acimaDoMeio);
    if (faixa === "pe") vazio(abaixoDoMeio);
    const grupos: PecaNaFolha[][] = [];
    for (const p of faixas[faixa].map(preparar)) {
      if (!p) continue;
      if (!grupos.length || (p.afastar && grupos[grupos.length - 1].length)) grupos.push([]);
      grupos[grupos.length - 1].push(p);
    }
    for (const [i, g] of grupos.entries()) {
      if (i > 0) vazio("1fr");
      linhas.push("auto");
      celulas.push(codigoDoGrupo(g));
    }
  }
  // Etapa 3k-1b: com as notas das afiliações (ABNT), a folha vai no fluxo da página, com o espaço que sobra em v(1fr):
  // a grade dentro de um bloco da altura da página não deixaria lugar para as notas no pé.
  if (notasQueSairam.size) return linhas.map((altura, i) => (altura === "auto" ? `block(above: 0pt, below: 0pt, ${celulas[i]})` : `v(${altura})`)).join("\n  ");
  return `grid(columns: (100%,), rows: (${linhas.join(", ")}), ${celulas.join(", ")})`;
}

/** A etiqueta das notas de rodapé das afiliações (etapa 3k-1b): "apud-afiliacao-paginaDeTitulo-1". */
const ETIQUETA_DA_AFILIACAO = "apud-afiliacao";

/**
 * Depois de uma folha com as notas das afiliações (ABNT), a contagem das notas
 * volta a zero: as notas do texto continuam começando em 1 (NBR 6022: a
 * chamada das afiliações é própria, diferente da das notas do texto).
 */
function comAContagemDasNotas(parte: string): string {
  return parte.includes(`<${ETIQUETA_DA_AFILIACAO}-`) ? parte.replace(/#pagebreak\(\)\n$/, "#counter(footnote).update(0)\n#pagebreak()\n") : parte;
}

const ALINHAMENTO_DA_PECA: Record<string, string> = { "à esquerda": "left", centralizada: "center", "à direita": "right" };

/**
 * A ficha catalográfica (NBR 14724; etapa 3h): uma página reservada logo
 * depois da folha de rosto. A ficha é da biblioteca: com o arquivo dela, a
 * ficha sai na posição do modelo (no pé da página), na largura do modelo
 * (12,5 cm); uma ficha que já vem numa página A4 inteira ocupa a página toda.
 * Sem o arquivo, a página fica em branco. Com "contada: não", a página não
 * entra na contagem (como a capa).
 */
function fichaParaTypst(ficha: FichaCatalografica, r: Leitor, m: Medidas, e: Escrita, semNumero = false): string {
  const el = "abertura.fichaCatalografica";
  // 3n-1a: em frente e verso, a ficha conta (ela é o verso da folha de rosto).
  const naoConta = paginaNaoContadaSai(r.modelo, r.sim(el, "contada")) ? "\n#counter(page).update(n => n - 1)" : "";
  const achada = ficha.imagem ? e.imagem(ficha.imagem) : undefined;
  let corpo = "";
  if (achada && ehPaginaInteira(achada.imagem)) {
    // A página inteira: da borda do papel, por cima das margens.
    corpo = naPaginaInteira(achada.caminho, m);
  } else if (achada) {
    const lugar = { "no pé da página": "bottom", "no meio da página": "horizon", "no alto da página": "top" }[r.texto(el, "posição na página")] ?? "bottom";
    corpo = `align(${lugar} + center, image(${texto(achada.caminho)}, width: ${r.medida(el, "largura")}))`;
  } else if (ficha.imagem) {
    corpo = `align(bottom + center, rect(width: ${r.medida(el, "largura")}, height: 7.5cm, stroke: 0.5pt + gray, align(center + horizon, text(size: 8pt)[Ficha não encontrada no arquivo])))`;
  }
  // A marca da página sem número (etapa 3k-2), dentro da folha, para cair na mesma página.
  const marca = semNumero ? `[#metadata(none)<${ETIQUETA_SEM_NUMERO}>]\n  ` : "";
  return `#block(width: 100%, height: 100%, {\n  ${marca}${corpo || "[]"}\n})${naoConta}\n#pagebreak()\n`;
}

/**
 * O número da página de um título no sumário. Com os algarismos arábicos no texto (o de sempre), é o do próprio
 * Typst; com romanos, o número da página sai nos mesmos algarismos que a página mostra (etapa 3k-1a).
 */
function paginaNoSumario(modelo: ModeloResolvido): string {
  const formato = numeracaoDasPaginas(modelo).texto.formato;
  return formato === "1" ? "it.page()" : `numbering("${formato}", ..counter(page).at(it.element.location()))`;
}

/** O mesmo para a lista de ilustrações e a de tabelas, que leem a página da etiqueta da ilustração. */
function paginaNaLista(modelo: ModeloResolvido): string {
  const formato = numeracaoDasPaginas(modelo).texto.formato;
  return formato === "1" ? "str(counter(page).at(q.first().location()).first())" : `numbering("${formato}", ..counter(page).at(q.first().location()))`;
}

/**
 * Uma imagem (ou a primeira página de um PDF) na página inteira, da borda do
 * papel, por cima das margens: a ficha que já vem montada numa página. Do
 * tamanho do papel do modelo; em frente e verso, a margem da esquerda é a
 * interna na frente e a externa no verso (3n-1a; antes, 21 × 29,7 cm e a margem
 * da frente, sempre).
 */
function naPaginaInteira(caminho: string, m: Medidas): string {
  const impressa = paginaImpressa(m.modelo);
  const { largura, altura } = impressa.tamanho;
  const imagem = `image(${texto(caminho)}, width: ${numero(largura)}cm, height: ${numero(altura)}cm, fit: "contain")`;
  const lugar = (esquerda: string) => `place(top + left, dx: -${esquerda}, dy: -${m.margens.superior}, ${imagem})`;
  return impressa.invertidasNoVerso ? `context { if calc.odd(here().page()) { ${lugar(m.margens.esquerda)} } else { ${lugar(m.margens.direita)} } }` : lugar(m.margens.esquerda);
}

/** A etiqueta da página que não conta e não leva número (a ficha catalográfica, etapa 3k-2). */
const ETIQUETA_SEM_NUMERO = "apud-sem-numero";

/** Uma imagem com a proporção de uma página A4 em pé (a ficha que a biblioteca manda já montada na página). */
function ehPaginaInteira(i: Imagem): boolean {
  if (!i.largura || !i.altura) return false;
  return Math.abs(i.altura / i.largura - 29.7 / 21) < 0.02;
}

/** O lugar da dedicatória e da epígrafe na folha (3n-1b, ideia 17). Um valor que o Apud não conhece fica no de sempre. */
function posicaoDaFolhaCurta(posicao: string): { vertical: "top" | "horizon" | "bottom"; recuada: boolean } {
  if (posicao === "em cima") return { vertical: "top", recuada: false };
  if (posicao === "no meio") return { vertical: "horizon", recuada: false };
  if (posicao === "embaixo") return { vertical: "bottom", recuada: false };
  return { vertical: "bottom", recuada: true };
}

/**
 * A epígrafe no começo de um capítulo (3n-1b, decisão 38 item 8): na ordem do
 * texto, sem página própria, recuada como a da Abertura (a posição "recuada à
 * direita" recua do meio; as outras ficam na largura do texto), com a autoria à
 * direita (regra "autoria" da Epígrafe). A posição de cima a baixo não vale no texto.
 */
function epigrafeNoTextoParaTypst(b: Epigrafe, m: Medidas, e: Escrita): string {
  const ps = b.paragrafos.filter((p) => p.some((t) => t.texto.trim()));
  if (!ps.length && !b.autoria.trim()) return "";
  const r = new Leitor(m.modelo);
  const justificado = r.texto("texto", "alinhamento") === "justificado";
  const autoria = r.sim("abertura.epigrafe", "autoria") && b.autoria.trim() ? `\n\n#align(right)[${escaparTexto(b.autoria.trim())}]` : "";
  const corpo = `{\n  set par(justify: ${justificado}, leading: ${m.entre}, spacing: ${m.entre}, first-line-indent: 0pt)\n  [${ps.map((p) => trechosParaTypst(p, e)).join("\n\n")}${autoria}]\n}`;
  const { recuada } = posicaoDaFolhaCurta(r.texto("abertura.epigrafe", "posição"));
  return `#block(width: 100%, below: ${m.entre}, ${recuada ? `pad(left: 50%, ${corpo})` : corpo})\n`;
}

/**
 * A página em branco no texto (3n-1b, ideia 22): a página de agora termina, vem uma
 * página vazia de verdade, e o texto segue na seguinte. Sem o número, ela leva a
 * marca da página sem número; "não contar" só vale na impressão só de frente.
 */
function paginaEmBrancoParaTypst(b: PaginaEmBranco, m: Medidas): string {
  const marca = b.mostrarNumero ? "" : `#metadata(none) <${ETIQUETA_SEM_NUMERO}>\n`;
  const naoConta = paginaNaoContadaSai(m.modelo, b.contar !== false) ? "#counter(page).update(n => n - 1)\n" : "";
  // Uma página própria (`page`): duas quebras seguidas o Typst junta numa só, e a página vazia sumiria.
  return `#page[\n${marca}${naoConta}]\n`;
}

function aberturaParaTypst(doc: Documento, elementos: ElementoDaAbertura[], r: Leitor, m: Medidas, e: Escrita, fichaSemNumero = false): string[] {
  const justificado = r.texto("texto", "alinhamento") === "justificado";
  const partes: string[] = [];
  const contarACapa = r.texto("pagina.numero", "contar desde") === "capa";
  const paragrafos = (ps: TrechoDeTexto[][]) =>
    ps.filter((p) => p.some((t) => t.texto.trim())).map((p) => trechosParaTypst(p, e)).join("\n\n");
  // Uma folha inteira, sem recuo de parágrafo; o pagebreak fecha a folha.
  // A folha com as notas das afiliações (etapa 3k-1b) fica no fluxo da página, para as notas caberem no pé dela.
  const folha = (corpo: string) =>
    corpo.includes(`<${ETIQUETA_DA_AFILIACAO}-`)
      ? `#{\n  set par(first-line-indent: 0pt, justify: false)\n  ${corpo}\n}\n#pagebreak()\n`
      : `#block(width: 100%, height: 100%, {\n  set par(first-line-indent: 0pt, justify: false)\n  ${corpo}\n})\n#pagebreak()\n`;

  // Onde começa a parte de cada elemento, para tirar a página nova do fim dela quando o seguinte não a quer.
  const inicioDe: number[] = [];
  // 3n-1b: uma página em branco solta antes da folha de rosto não conta, como a capa. A folha de rosto
  // volta a ser a folha 1 por conta própria, porque em frente e verso o verso da página em branco contaria.
  const rostoDepois = (i: number) => elementos.slice(i + 1).some((x) => x.tipo === "folhaDeRosto");
  let brancaAntesDoRosto = false;
  elementos.forEach((el, i) => {
    inicioDe.push(partes.length);
    switch (el.tipo) {
      case "paginaEmBranco": {
        if (!contarACapa && rostoDepois(i)) brancaAntesDoRosto = true;
        const achada = el.bloco.pdf ? e.imagem(el.bloco.pdf) : undefined;
        const corpo = achada ? naPaginaInteira(achada.caminho, m) : "[]";
        partes.push(`#block(width: 100%, height: 100%, {\n  [#metadata(none)<${ETIQUETA_SEM_NUMERO}>]\n  ${corpo}\n})\n#pagebreak()\n`);
        break;
      }
      case "capa":
      case "folhaDeRosto": {
        if (el.tipo === "folhaDeRosto" && brancaAntesDoRosto) partes.push(`#counter(page).update(1)`);
        // 3n-1b (ideia 2): o PDF pronto sai na página inteira, no lugar das faixas. Se ele sumiu do arquivo,
        // a folha montada volta (as faixas ficam guardadas no bloco).
        const pronto = el.pdf ? e.imagem(el.pdf) : undefined;
        if (pronto) partes.push(`#block(width: 100%, height: 100%, ${naPaginaInteira(pronto.caminho, m)})\n#pagebreak()\n`);
        else partes.push(comAContagemDasNotas(folha(folhaEmFaixasParaTypst(el.tipo, el.faixas, doc, m, e))));
        // A capa não conta: a folha de rosto é a folha 1 (NBR 14724).
        if (el.tipo === "capa" && !contarACapa) partes.push(`#counter(page).update(1)`);
        break;
      }
      case "paginaDeTitulo":
        // Etapa 3h: em faixas, como a capa (a forma das peças vem de Abertura › Página de título › Peças).
        if (paginaDeTituloPropria(m.modelo)) partes.push(comAContagemDasNotas(folha(folhaEmFaixasParaTypst("paginaDeTitulo", el.faixas, doc, m, e))));
        else {
          // Etapa 3k-1b (MLA): no alto da primeira página. O que vem depois fica na mesma página: o texto, ou o
          // elemento seguinte que não pede página nova (a quebra do fim sai mais abaixo).
          const corpo = folhaEmFaixasParaTypst("paginaDeTitulo", el.faixas, doc, m, e, true);
          partes.push(comAContagemDasNotas(`#block(width: 100%, below: ${m.entre}, {\n  set par(first-line-indent: 0pt, justify: false)\n  ${corpo}\n})\n#pagebreak()\n`));
        }
        break;
      case "folhaDeAprovacao":
        // Etapa 3j: em faixas, como a folha de rosto (as peças são as mesmas, mais a data da aprovação e a banca).
        partes.push(comAContagemDasNotas(folha(folhaEmFaixasParaTypst("folhaDeAprovacao", el.faixas, doc, m, e))));
        break;
      case "errata":
        partes.push(errataParaTypst(el.bloco, r, m));
        break;
      case "fichaCatalografica":
        partes.push(fichaParaTypst(el.bloco, r, m, e, fichaSemNumero));
        break;
      case "dedicatoria":
      case "epigrafe": {
        // NBR 14724: no pé da página, do meio para a direita, sem título. Desde a 3n-1b (ideia 17), a posição é
        // regra: em cima, no meio, embaixo, ou embaixo e recuada à direita (a de sempre).
        const el2 = el.bloco;
        const autoria = el.tipo === "epigrafe" && r.sim("abertura.epigrafe", "autoria") && el.bloco.autoria.trim() ? `\n\n#align(right)[${escaparTexto(el.bloco.autoria.trim())}]` : "";
        const corpo = `{\n  set par(justify: ${justificado}, leading: ${m.entre}, spacing: ${m.entre})\n  [${paragrafos(el2.paragrafos)}${autoria}]\n}`;
        const { vertical, recuada } = posicaoDaFolhaCurta(r.texto(`abertura.${el.tipo}`, "posição"));
        partes.push(folha(`align(${vertical}, ${recuada ? `pad(left: 50%, ${corpo})` : corpo})`));
        break;
      }
      case "agradecimentos": {
        const rotulo = r.texto("abertura.agradecimentos", "título");
        partes.push(`${rotuloDeSecao(rotulo, r)}\n${paragrafos(el.bloco.paragrafos)}\n#pagebreak()\n`);
        break;
      }
      case "resumo":
        // 3n-1b (NBR 6022): com o título em outro idioma numa folha, o resumo em outro idioma não o repete.
        partes.push(resumoParaTypst(el.resumo, r, m, e, el.resumo.idioma !== doc.dados.idioma && tituloEmOutroIdiomaNaFolha(doc.abertura, m.modelo, doc.dados)));
        break;
      case "sumario":
        partes.push(sumarioParaTypst(doc, r, m));
        break;
      case "listaDeIlustracoes":
      case "listaDeTabelas":
        partes.push(listaDeIlustracoesParaTypst(el.tipo === "listaDeTabelas" ? "tabelas" : "ilustracoes", r, m, e, el.tipo === "listaDeIlustracoes" ? el.especie : undefined));
        break;
      case "listaDeSiglas":
      case "listaDeSimbolos":
        partes.push(listaDeSiglasParaTypst(el.bloco, r, m));
        break;
    }
  });
  // Um elemento sem página nova ("só este", como dois resumos na mesma página)
  // fica logo depois do anterior: sai a quebra do fim da parte anterior. Só
  // depois de um elemento que não ocupa a folha inteira (paginaNovaPodeSair).
  for (let i = 1; i < elementos.length; i++) {
    const el = elementos[i];
    const excecoes =
      el.tipo === "resumo"
        ? el.resumo.excecoes
        : el.tipo === "agradecimentos"
          ? el.bloco.excecoes
          : el.tipo === "sumario" || el.tipo === "listaDeIlustracoes" || el.tipo === "listaDeTabelas"
            ? el.excecoes
            : el.tipo === "listaDeSiglas" || el.tipo === "listaDeSimbolos"
              ? el.bloco.excecoes
              : undefined;
    if (!paginaNovaPodeSair(elementos[i - 1].tipo, el.tipo, m.modelo) || comecaEmPaginaNovaNaAbertura(m.modelo, el.tipo, excecoes)) continue;
    const k = inicioDe[i] - 1;
    partes[k] = partes[k].replace(/\n?#pagebreak\(\)\n$/, "\n");
  }
  // A página de título no alto do texto (etapa 3k-1b), por último na Abertura: o texto começa logo abaixo dela.
  if (elementos[elementos.length - 1]?.tipo === "paginaDeTitulo" && !paginaDeTituloPropria(m.modelo)) {
    partes[partes.length - 1] = partes[partes.length - 1].replace(/\n?#pagebreak\(\)\n$/, "\n");
  }
  // 3n-1b (decisão 38, item 9): no artigo em ABNT (NBR 6022), o texto começa logo depois do resumo, na mesma página.
  // Só depois de um elemento que não ocupa a folha inteira (o resumo, o sumário...).
  const ultimo = elementos[elementos.length - 1];
  const textoEmPaginaNova = r.texto("abertura", "texto em página nova");
  const semPaginaNova = textoEmPaginaNova === "não" || (textoEmPaginaNova === "menos em artigo" && m.tipoDoTrabalho === "artigo");
  if (ultimo && semPaginaNova && !ocupaAFolha(ultimo.tipo, m.modelo)) {
    partes[partes.length - 1] = partes[partes.length - 1].replace(/\n?#pagebreak\(\)\n$/, "\n");
  }
  // Etapa 3k-1a, frente e verso: cada elemento antes do texto começa no anverso (página ímpar), com uma página em
  // branco no verso quando precisa. A ficha catalográfica fica no verso da folha de rosto (NBR 14724).
  if (emFrenteEVerso(m.modelo)) {
    elementos.forEach((el, i) => {
      if (el.tipo === "folhaDeRosto" && elementos[i + 1]?.tipo === "fichaCatalografica") return;
      const fim = (i + 1 < elementos.length ? inicioDe[i + 1] : partes.length) - 1;
      for (let k = fim; k >= inicioDe[i]; k--) {
        if (!/#pagebreak\(\)\n$/.test(partes[k])) continue;
        partes[k] = partes[k].replace(/#pagebreak\(\)\n$/, '#pagebreak(to: "odd")\n');
        break;
      }
    });
  }
  return partes;
}

/**
 * Um resumo, na própria folha: o título do trabalho no idioma (se houver), o
 * rótulo (RESUMO, ABSTRACT...), o texto num parágrafo só e as palavras-chave.
 * O rótulo de cada idioma vem do modelo (o Em branco tem os de português,
 * inglês, espanhol, francês, italiano e alemão; um idioma sem rótulo usa o do inglês).
 */
function resumoParaTypst(resumo: Resumo, r: Leitor, m: Medidas, e: Escrita, semOTitulo = false): string {
  // Os rótulos do modelo para o idioma, ou os escritos pela pessoa (o resumo em "Outro idioma…", etapa 3j).
  const { rotulo, rotuloDasPalavrasChave: rotuloDasPalavras } = rotulosDoResumo(r.modelo, resumo);
  const k = r.numero("abertura.resumo", "entrelinha");
  const entre = entreLinhas(k);
  const passo = `${numero(k * LINHA_SIMPLES)}em`;
  const recuo = (elemento: string) => r.medida(elemento, "recuo da primeira linha");
  const separador = r.texto("abertura.resumo.palavrasChave", "separador") as "ponto e vírgula" | "vírgula" | "ponto";
  const final = r.texto("abertura.resumo.palavrasChave", "final") as "ponto" | "nenhum";
  const palavras = palavrasChave(resumo.palavrasChave, separador, final);
  // Num idioma que o Apud não conhece, o resumo fica com o idioma do trabalho (as aspas e a hifenização).
  const idioma = idiomaParaTypst(resumo.idioma);
  const justificado = r.texto("texto", "alinhamento") === "justificado";
  const linhas = [
    resumo.titulo?.trim() && !semOTitulo ? `#align(center, block(below: ${m.passo})[#strong[${escaparTexto(resumo.titulo.trim())}]])` : "",
    rotuloDeSecao(rotulo, r),
    `#{`,
    idioma ? `  set text(lang: ${texto(idioma.lang)}${idioma.region ? `, region: ${texto(idioma.region)}` : ""})` : "",
    `  set par(justify: ${justificado}, leading: ${entre}, spacing: ${entre}, first-line-indent: (amount: ${recuo("abertura.resumo")}, all: true))`,
    `  [${trechosParaTypst(resumo.trechos, e)}]`,
  ];
  if (palavras) {
    const n = r.espaco("abertura.resumo.palavrasChave", "espaço antes");
    linhas.push(`  parbreak()`);
    if (!semEspaco(n)) linhas.push(`  v(${espacoTypst(n, passo)})`);
    linhas.push(`  set par(first-line-indent: (amount: ${recuo("abertura.resumo.palavrasChave")}, all: true))`);
    linhas.push(`  [${comDestaque(r, "abertura.resumo.palavrasChave", "destaque do rótulo", escaparTexto(rotuloDasPalavras))} ${escaparTexto(palavras)}]`);
  }
  linhas.push(`}`, `#pagebreak()`, "");
  return linhas.filter((x) => x !== "").join("\n") + "\n";
}

/**
 * Sumário (NBR 6027): os títulos do texto e as referências, com a página
 * inicial; os elementos antes do texto não entram. Os números das seções
 * ficam à esquerda, numa coluna da largura do número mais longo, e os títulos
 * alinhados depois dela, com o mesmo destaque do texto. Desde a 3n-2b (ideia
 * 20), o modelo pode dar a cada nível um destaque próprio no sumário e recuar
 * as entradas de cada nível; com os valores de sempre ("como no título",
 * alinhadas), o código sai igual.
 */
function sumarioParaTypst(doc: Documento, r: Leitor, m: Medidas): string {
  const rotulo = r.texto("abertura.sumario", "título");
  // 3n-2b: o destaque de cada nível no sumário, quando não é "como no título" (as maiúsculas valem como escritas).
  const doNivel = new Map<number, string>();
  for (const n of NIVEIS_DO_SUMARIO) {
    const v = valorEfetivo(m.modelo, "abertura.sumario", `destaque, nível ${n}`)?.valor;
    if (v?.tipo === "destaque") doNivel.set(n, destaqueDoTituloTypst(v, "x", v.maiusculas));
  }
  const base = doNivel.size ? "destaque-no-sumario" : "destaque-do-titulo";
  // Um título com destaque próprio ("só este") sai no sumário com o destaque dele, não o do nível (etapa 3d),
  // menos quando o sumário dá ao nível um destaque próprio (3n-2b).
  const destaqueProprio = (b: Titulo) => {
    if (!m.titulosComDestaque.has(b) || doNivel.has(b.nivel)) return undefined;
    const d = valorNoBloco(m.modelo, `titulos.nivel${b.nivel}`, "destaque", b.excecoes)!.valor;
    if (d.tipo !== "destaque") throw new Error(`“destaque” em titulos.nivel${b.nivel} precisa ser um destaque`);
    return (x: string) => destaqueDoTituloTypst(d, x, vaiEmMaiusculas(m.modelo, b.nivel, b.excecoes));
  };
  const proprios: string[] = [];
  // 3n-2b: o apêndice e o anexo com as maiúsculas só no rótulo saem no sumário como no texto.
  for (const b of doc.blocos) if (ehParteDepoisDoTexto(b) && m.titulosComDestaque.has(b) && !doNivel.has(1)) proprios.push(`${texto(m.titulosComDestaque.get(b)!)}: x => ${destaqueSemMaiusculas(m.modelo, "x")}`);
  const numeros = doc.blocos.flatMap((b) => {
    if (b.tipo !== "titulo" || !temConteudo(b.trechos)) return [];
    const proprio = destaqueProprio(b);
    if (proprio) proprios.push(`${texto(m.titulosComDestaque.get(b)!)}: x => ${proprio("x")}`);
    const { numero: n } = numeroETexto(b, m);
    if (!n) return [];
    return [proprio ? proprio(`[${escaparTexto(n)}]`) : `${base}(${b.nivel}, [${escaparTexto(n)}])`];
  });
  // 3n-2b: as entradas recuadas por nível, um recuo a mais a cada nível (o número continua na coluna dele).
  const recuadas = r.texto("abertura.sumario", "entradas") === "recuadas por nível";
  const naEntrada = (x: string) => (recuadas ? `pad(left: (it.level - 1) * ${r.medida("abertura.sumario", "recuo de cada nível")}, ${x})` : x);
  const ligacao = r.texto("abertura.sumario", "ligação até a página") === "nenhuma" ? "h(1fr)" : "box(width: 1fr, repeat(gap: 0.15em)[.])";
  // Sem títulos de destaque próprio, o destaque de cada linha é o do nível.
  const d = (x: string) => (proprios.length ? `d(${x})` : `${base}(it.level, ${x})`);
  return [
    rotuloDeSecao(rotulo, r),
    `#{`,
    `  set par(first-line-indent: 0pt, justify: false, leading: ${m.entre}, spacing: ${m.entre})`,
    ...(proprios.length ? [`  let proprios = (${proprios.join(", ")},)`] : []),
    ...(doNivel.size ? [`  let destaque-no-sumario(n, x) = ${[...doNivel].map(([n, x]) => `if n == ${n} { ${x} }`).join(" else ")} else { destaque-do-titulo(n, x) }`] : []),
    `  show outline.entry: it => context {`,
    `    let numeros = (${numeros.join(", ")}${numeros.length === 1 ? "," : ""})`,
    ...(proprios.length
      ? [
          `    let chave = if it.element.has("label") { str(it.element.label) } else { "" }`,
          `    let d(x) = if chave in proprios { proprios.at(chave)(x) } else { ${base}(it.level, x) }`,
        ]
      : []),
    `    let largura = calc.max(0pt, ..numeros.map(x => measure(x).width))`,
    `    let numero = if it.element.numbering == none { [] } else { ${d("numbering(it.element.numbering, ..counter(heading).at(it.element.location()))")} }`,
    `    let recuo = if largura == 0pt { 0pt } else { largura + 0.5em }`,
    // O número e um espaço até a largura do mais longo (sem caixa, para ficar na mesma linha de base); as linhas seguintes do título ficam sob a primeira letra.
    `    block(above: ${m.entre}, below: ${m.entre}, ${naEntrada(`link(it.element.location(), par(hanging-indent: recuo)[#numero#h(recuo - measure(numero).width)#${d("it.body()")} ${"#"}${ligacao} #${paginaNoSumario(r.modelo)}])`)})`,
    `  }`,
    `  outline(title: none, depth: ${r.numero("abertura.sumario", "níveis")})`,
    `}`,
    `#pagebreak()`,
    "",
  ].join("\n");
}

/**
 * A lista de ilustrações ou a de tabelas (NBR 14724, etapa 3g): na ordem do
 * texto, cada linha com o nome e o número ("Figura 1 – "), o título, a ligação
 * (pontilhado, como no sumário) e a página. O título começa na mesma coluna em
 * todas as linhas (a largura do "Figura 10 – " mais longo), e as linhas de
 * baixo de um título longo ficam sob a primeira letra dele. A página vem da
 * etiqueta que cada figura e tabela leva; cada linha é um link para ela.
 * Só o texto do título entra (sem as citações e as notas).
 */
function listaDeIlustracoesParaTypst(qual: ListaDaIlustracao, r: Leitor, m: Medidas, e: Escrita, especie?: string): string {
  const el = qual === "tabelas" ? "abertura.listas.tabelas" : "abertura.listas.ilustracoes";
  const ligacao = r.texto("abertura.listas", "ligação até a página") === "nenhuma" ? "h(1fr)" : "box(width: 1fr, repeat(gap: 0.15em)[.])";
  // 3n-2a: a lista de uma espécie só traz só aquela espécie, com o título dela ("Lista de gráficos").
  const itens = [...m.numeros.values()].filter((n) => (qual === "tabelas" ? n.lista === "tabelas" : entraNaListaDeIlustracoes(n, especie)));
  const tituloDaLista = especie ? palavraNoIdioma(m.modelo, tituloDaListaDaEspecie(especie)) : r.texto(el, "título");
  const prefixo = (n: NumeroDaIlustracao) => `[${escaparTexto(`${n.rotulo} ${n.numeroEscrito}`)}${escaparTexto(m.ilustracoes.separador)}]`;
  const titulo = (n: NumeroDaIlustracao) => trechosParaTypst(n.bloco.titulo.filter(ehTexto), { ...e, termos: undefined });
  return [
    rotuloDeSecao(tituloDaLista, r),
    `#{`,
    `  set par(first-line-indent: 0pt, justify: false, leading: ${m.entre}, spacing: ${m.entre})`,
    `  let prefixos = (${itens.map(prefixo).join(", ")}${itens.length === 1 ? "," : ""})`,
    `  let linha(etiqueta, prefixo, titulo) = context {`,
    `    let largura = calc.max(0pt, ..prefixos.map(x => measure(x).width))`,
    `    let q = query(etiqueta)`,
    `    let pagina = if q.len() > 0 { ${paginaNaLista(r.modelo)} } else { "" }`,
    // Como no sumário: o prefixo e um espaço até a largura do mais longo, na mesma linha de base; as linhas seguintes ficam sob o título.
    `    let corpo = par(hanging-indent: largura)[#prefixo#h(largura - measure(prefixo).width)#titulo #${ligacao} #pagina]`,
    `    block(above: ${m.entre}, below: ${m.entre}, if q.len() > 0 { link(q.first().location(), corpo) } else { corpo })`,
    `  }`,
    ...itens.map((n, i) => `  linha(<${m.etiquetas.get(n.bloco)}>, prefixos.at(${i}), [${titulo(n)}])`),
    `}`,
    `#pagebreak()`,
    "",
  ].join("\n");
}

/**
 * A errata (NBR 14724; etapa 3j): o título sem número (ERRATA), a referência
 * do trabalho, escrita pela pessoa, e uma tabela com as colunas do modelo
 * (Folha, Linha, Onde se lê, Leia-se). A folha e a linha ficam estreitas; o
 * que se lê e o que se deve ler dividem o resto. O cabeçalho se repete quando a
 * tabela passa de página. No Word, é uma tabela com as mesmas colunas.
 */
function errataParaTypst(errata: Errata, r: Leitor, m: Medidas): string {
  const el = "abertura.errata";
  const [folha, linha, onde, leia] = r.lista(el, "colunas");
  const todos = r.texto(el, "fios") === "todos os fios";
  const so = (ts: TrechoDeTexto[]) => soTextoParaTypst(ts);
  const celulas = linhasDaErrata(errata).flatMap((l) => [`[${escaparTexto(l.folha.trim())}]`, `[${escaparTexto(l.linha.trim())}]`, `[${so(l.ondeSeLe)}]`, `[${so(l.leiaSe)}]`]);
  const cabecalho = [folha, linha, onde, leia].map((c) => `[${escaparTexto(c ?? "")}]`).join(", ");
  const referencia = errata.referencia.some((t) => t.texto.trim()) ? `#par[${so(errata.referencia)}]\n#v(${m.passo})\n` : "";
  const fios = todos ? "stroke: 0.5pt" : "stroke: none";
  const linhasDeFora = todos ? "" : ", table.hline(y: 0, stroke: 0.5pt), table.hline(y: 1, stroke: 0.5pt), table.hline(stroke: 0.5pt)";
  return [
    rotuloDeSecao(r.texto(el, "título"), r),
    `#{`,
    `  set par(first-line-indent: 0pt, justify: false, leading: ${m.entre}, spacing: ${m.entre})`,
    `  [${referencia}]`,
    `  table(columns: (auto, auto, 1fr, 1fr), ${fios}, inset: (x: 0.4em, y: 0.35em), align: left + top,`,
    `    table.header(${cabecalho})${linhasDeFora},`,
    ...(celulas.length ? [`    ${celulas.join(", ")},`] : []),
    `  )`,
    `}`,
    `#pagebreak()`,
    "",
  ].join("\n");
}

/**
 * A lista de abreviaturas e siglas ou a de símbolos (NBR 14724; etapa 3j): o
 * título sem número e os pares escritos pela pessoa, a sigla (ou o símbolo)
 * numa coluna, da largura da mais longa, e o significado ao lado. A ordem vem
 * do modelo: as siglas em ordem alfabética; os símbolos na ordem em que a
 * pessoa escreveu (a do texto). No Word, é uma tabela sem fios de duas colunas.
 */
function listaDeSiglasParaTypst(lista: ListaDeSiglas, r: Leitor, m: Medidas): string {
  const el = lista.tipo === "listaDeSiglas" ? "abertura.listas.siglas" : "abertura.listas.simbolos";
  const pares = paresEmOrdem(lista, r.texto(el, "ordem") === "alfabética");
  const destaque = r.destaque(el, "destaque do termo");
  const celulas = pares.flatMap((p) => [`[${aplicarDestaque(destaque, soTextoParaTypst(p.termo))}]`, `[${soTextoParaTypst(p.significado)}]`]);
  return [
    rotuloDeSecao(r.texto(el, "título"), r),
    `#{`,
    `  set par(first-line-indent: 0pt, justify: false, leading: ${m.entre}, spacing: ${m.entre})`,
    `  grid(columns: (auto, 1fr), column-gutter: 1.5em, row-gutter: ${m.entre}, ${celulas.join(", ")})`,
    `}`,
    `#pagebreak()`,
    "",
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Referências

/**
 * O título e a lista de referências, onde a pessoa pôs o bloco. O título vem
 * do modelo e tem a forma de um título de nível 1 sem número, centralizado se
 * o modelo manda (ABNT: REFERÊNCIAS; APA: Referências). A lista chega pronta
 * do citeproc-js (citacoes/lista.ts), e cada referência vira um bloco:
 *   - ABNT: espaço simples e uma linha em branco entre as referências;
 *   - APA: o espaço do texto, sem linha em branco, e as linhas seguintes recuadas.
 * A entrelinha é a da própria lista (desde a 4a-2; antes, a simples ou a do texto).
 * Desde a 5c (pedido do uso), a fonte, o tamanho e o alinhamento também são os
 * da própria lista: quando são os do Texto, o código sai como antes.
 */
/**
 * Uma lista de referências: o título e as referências. Desde a 5d-1b, também a
 * das obras consultadas (com o título dela) e a de cada capítulo, que não
 * entra no sumário (o sumário teria um "Referências" em cada capítulo).
 */
function listaDeReferencias(lista: ListaPronta, r: Leitor, forma: { titulo?: string; porCapitulo?: boolean } = {}): string {
  const rotulo = forma.titulo ?? r.texto("referencias", "título");
  const centralizado = r.texto("titulos.semNumero", "alinhamento") === "centralizado";
  const titulo = `heading(level: 1, numbering: none, outlined: ${forma.porCapitulo ? "false" : "true"})[${escaparTexto(rotulo)}]`;
  return [
    centralizado ? `#align(center, ${titulo})` : `#${titulo}`,
    `#{`,
    ...formaDaLista(lista.recuoDoEstilo, r),
    ...lista.referencias.map((ref) => `  ${referenciaParaTypst(ref)}`),
    `}`,
    "",
  ].join("\n");
}

/**
 * O bloco das notas de fim (14d-2): o título sem número, como o da lista de
 * referências (no fim de cada capítulo, fora do sumário, como a lista por
 * capítulo; no fim do trabalho, no sumário), e as notas.
 */
function notasDeFimParaTypst(entradas: string[], rotulo: string, r: Leitor, doCapitulo: boolean): string {
  const centralizado = r.texto("titulos.semNumero", "alinhamento") === "centralizado";
  const titulo = `heading(level: 1, numbering: none, outlined: ${doCapitulo ? "false" : "true"})[${escaparTexto(rotulo)}]`;
  return [centralizado ? `#align(center, ${titulo})` : `#${titulo}`, ...entradas, ""].join("\n");
}

/**
 * O bloco "Referência da obra" (5f-3; decisão 38, item 1): a referência de uma
 * obra no meio do texto (a resenha, a ficha de leitura), na forma da própria
 * lista de referências (fonte, tamanho, entrelinha, alinhamento, recuo das
 * linhas seguintes), com o espaço entre as referências antes e depois.
 */
function referenciaDaObraParaTypst(ref: ReferenciaPronta, recuoDoEstilo: boolean, r: Leitor): string {
  return [`#{`, ...formaDaLista(recuoDoEstilo, r), `  ${referenciaParaTypst(ref)}`, `}`, ""].join("\n");
}

/** As regras da forma da lista de referências, dentro de um bloco do Typst (#{ … }): a lista e o bloco "Referência da obra" (5f-3). */
function formaDaLista(recuoDoEstilo: boolean, r: Leitor): string[] {
  // A entrelinha da própria lista (4a-2): com a peça das citações, a lista da APA (dupla) pode
  // estar num trabalho da ABNT (texto em 1,5). Nos modelos de antes, ela era a simples ou a do texto.
  const k = r.numero("referencias", "entrelinha");
  const simples = k === 1;
  const branco = espacoTypst(r.espaco("referencias", "espaço entre as referências"), `${numero(LINHA_SIMPLES)}em`);
  const entreAsLinhas = simples ? "0em" : entreLinhas(k);
  const entreReferencias = simples ? branco : `${entreAsLinhas} + ${branco}`;
  const alinhamento = r.texto("referencias", "alinhamento");
  const justificar = alinhamento === "justificado";
  // A fonte e o tamanho da própria lista (5c), só quando não são os do Texto.
  const daLetra = [
    r.texto("referencias", "fonte") !== r.texto("texto", "fonte") ? `font: ${fontes(r.texto("referencias", "fonte"))}` : "",
    r.medida("referencias", "tamanho") !== r.medida("texto", "tamanho") ? `size: ${r.medida("referencias", "tamanho")}` : "",
  ].filter(Boolean);
  // Desde a 4a-3, "como no estilo": o recuo que o estilo CSL pede (1,27 cm ou nenhum).
  const recuo = recuoDaListaEmCm(r.modelo, recuoDoEstilo);
  const pendente = recuo === 0 ? "0pt" : `${numero(recuo)}cm`;
  return [
    ...(daLetra.length ? [`  set text(${daLetra.join(", ")})`] : []),
    `  set par(justify: ${justificar}, first-line-indent: 0pt, hanging-indent: ${pendente}, leading: ${entreAsLinhas}, spacing: ${entreReferencias})`,
    ...(alinhamento === "centralizado" || alinhamento === "à direita" ? [`  set align(${ALINHAMENTO_DO_TEXTO[alinhamento]})`] : []),
    `  set block(spacing: ${entreReferencias})`,
    // Em português, o Typst repete na linha de baixo o hífen da quebra ("contra-" /
    // "-pessoas"), como manda a regra para palavras. Num endereço da internet isso
    // muda o endereço: nos endereços, o hífen não se repete.
    `  show link: set text(lang: "en")`,
  ];
}

/**
 * Uma referência pronta como um parágrafo do Typst, num bloco. O parágrafo de
 * verdade (par) é o que faz valer o recuo das linhas seguintes do modelo (APA:
 * 1,27 cm): até a 5a-1, cada referência era um bloco sem parágrafo, o Typst não
 * aplicava o recuo do modelo, e a APA saía com o recuo de 1,5 em que o Typst
 * punha por causa do estilo (0,63 cm). O texto vai como texto do Typst (#"…"),
 * sem passar pela marcação: as aspas, o "*" e o "_" saem como estão.
 */
export function referenciaParaTypst(ref: ReferenciaPronta): string {
  return `block(par[${ref.pedacos.map(pedacoDaListaParaTypst).join("")}])`;
}

/** Um pedaço da referência, com as marcas na mesma ordem em que o Typst as punha. */
function pedacoDaListaParaTypst(p: PedacoDaLista): string {
  let c = `#${texto(p.texto)}`;
  if (p.endereco) c = `#link(${texto(p.endereco)})[${c}]`;
  if (p.italico) c = `#emph[${c}]`;
  if (p.versalete) c = `#smallcaps[${c}]`;
  if (p.negrito) c = `#strong[${c}]`;
  if (p.sublinhado) c = `#underline[${c}]`;
  if (p.sobrescrito) c = `#h(0pt, weak: true)#super[${c}]`;
  if (p.subscrito) c = `#h(0pt, weak: true)#sub[${c}]`;
  return c;
}

// ---------------------------------------------------------------------------
// Texto e citações

interface Escrita {
  motor: Motor;
  /** Dentro da tabela, a citação vai sem a marca invisível (MARCA_DA_OBRA), como antes da 5a. */
  naTabela?: boolean;
  /** O trabalho não tem o bloco da lista: as citações vão sem a marca invisível, como antes da 5a. */
  semLista?: boolean;
  /** A imagem de uma figura e o caminho dela para o motor; undefined se sumiu do arquivo. */
  imagem: (id: string) => { imagem: Imagem; caminho: string } | undefined;
  /** APA: a expressão "[ênfase adicionada]", que vai logo depois do trecho destacado. */
  enfase?: string;
  /** O Typst da lista de referências, para o bloco da lista (e, no último, as consultadas à parte). */
  lista: (b: Bloco) => string;
  /** O Typst de um bloco "Referência da obra" (5f-3): a referência da obra, na forma da lista. */
  referenciaDaObra: (b: ReferenciaDaObra) => string;
  /** Se o bloco da lista vai mostrar uma lista (no fim do trabalho, o primeiro bloco, com obras). */
  temALista: (b: Bloco) => boolean;
  /** As listas saem ao fim de cada capítulo (5d-1b). */
  porCapitulo: boolean;
  /** As etiquetas das notas com "só esta" (etapa 3d), que a regra do rodapé lê. */
  notas?: Map<NotaDeRodape, string>;
  /** O Typst de uma referência cruzada (etapa 3g): "Tabela 2", com o link, ou o aviso de alvo apagado. */
  referencia?: (alvo: string) => string;
  /** As referências completas das notas do Apud (14d, citacoes/notas.ts). */
  referenciasDasNotas?: ReferenciasDasNotas;
  /** Dentro de uma nota de rodapé da pessoa (14d): a citação sai na forma da nota, no lugar. */
  naNota?: boolean;
  /** Num lugar sem nota (14d, textosSemNota): os títulos e a identificação das ilustrações. */
  semNota?: boolean;
  /**
   * As etiquetas dos termos do índice remissivo (3n-2b; documento/indice.ts), quando o trabalho tem o bloco do
   * índice: cada ocorrência deixa uma marca com a etiqueta, e o índice lê as páginas. Sem o mapa, nada sai.
   */
  termos?: Map<string, string>;
  /** A numeração e o lugar das notas, e as notas de fim que ainda não saíram (14d-2). */
  formaDasNotas: FormaDasNotas;
  notasDeFim: NotasDeFim;
}

/** As notas de fim (14d-2): o conversor as numera e junta até o fim do capítulo ou do trabalho. */
interface NotasDeFim {
  contagem: number;
  /** O número que sai de cada nota, pelo número do motor (para o "ref."). */
  numeros: Map<number, number>;
  /** As notas que ainda não saíram, já em Typst. */
  entradas: string[];
}

/** Na APA, o destaque seu vai dentro da citação, depois do trecho em itálico: "[ênfase adicionada]". */
function enfaseDepoisDoDestaque(r: Leitor): string | undefined {
  if (r.citacao("citação, destaque seu, onde") !== "entre colchetes, depois do trecho destacado") return undefined;
  return `[${r.citacao("citação, destaque seu")}]`;
}

/**
 * Põe a expressão de destaque (APA) logo depois do trecho destacado (o último
 * em itálico) de cada citação com grifo. O trecho citado fica entre a citação
 * e a anterior; na citação narrativa sem itálico antes ("Para Smith (2019),
 * “… *cuidado*”"), ele vem depois, até a próxima citação, e é lá que a
 * expressão entra (5g-1: antes, ela sumia). Sem trecho em itálico, nada muda.
 */
export function posicionarEnfase(trechos: Trecho[], enfase: string | undefined): Trecho[] {
  if (!enfase || !trechos.some((t) => ehCitacao(t) && temGrifo(t.citacao))) return trechos;
  const ehItalico = (t: Trecho) => ehTexto(t) && !!t.marcas?.includes("italico");
  const ultimoItalico = (de: number, ate: number) => {
    for (let j = ate - 1; j > de; j--) if (ehItalico(trechos[j])) return j;
    return -1;
  };
  const citacoes = trechos.flatMap((t, i) => (ehCitacao(t) ? [i] : []));
  // Os trechos em itálico que recebem a expressão depois deles.
  const marcados = new Set<number>();
  citacoes.forEach((i, k) => {
    const t = trechos[i];
    if (!ehCitacao(t) || !temGrifo(t.citacao)) return;
    const antes = ultimoItalico(k ? citacoes[k - 1] : -1, i);
    // Só a narrativa vem antes do trecho citado; a entre parênteses vem depois dele (e o itálico de depois é de outra citação).
    const depois = t.citacao.tipo === "narrativa" ? ultimoItalico(i, citacoes[k + 1] ?? trechos.length) : -1;
    const j = antes >= 0 ? antes : depois;
    if (j >= 0) marcados.add(j);
  });
  return trechos.flatMap((t, i) => (marcados.has(i) ? [t, { texto: ` ${enfase}` } as TrechoDeTexto] : [t]));
}

/**
 * A expressão de destaque (APA) nos parágrafos de uma citação longa, vistos
 * como um texto só: a chamada com grifo fica no último parágrafo, e o trecho
 * destacado pode estar num parágrafo antes (5g-1: antes, a expressão sumia).
 * Cada pedaço novo fica no parágrafo do trecho em itálico que ele segue.
 */
export function enfaseNosParagrafos<T extends Trecho>(paragrafos: T[][], enfase: string | undefined): Trecho[][] {
  const todos = paragrafos.flat();
  if (!enfase || !todos.some((t) => ehCitacao(t) && temGrifo(t.citacao))) return paragrafos;
  const doParagrafo = new Map<Trecho, number>(paragrafos.flatMap((p, i) => p.map((t) => [t, i] as const)));
  const saida: Trecho[][] = paragrafos.map(() => []);
  let atual = 0;
  for (const t of posicionarEnfase(todos, enfase)) {
    atual = doParagrafo.get(t) ?? atual;
    saida[atual].push(t);
  }
  return saida;
}

/**
 * O motor das citações do texto: o do Apud, ou, num estilo importado (4a-3b),
 * um que devolve as citações prontas do processador, cada uma achada pela
 * própria citação (as mesmas peças do documento, na ordem de citacoesDoTexto).
 */
function comAsCitacoesProntas(motor: Motor, doc: Documento, prontas: CitacaoMontada[] | undefined): Motor {
  if (motor.origem !== "estilo") return motor;
  const citacoes = citacoesDoTexto(doc.blocos);
  if (!prontas) {
    if (!citacoes.length) return motor;
    throw new Error("faltam as citações prontas do estilo importado (citacoes/do-estilo.ts) para escrever o texto");
  }
  if (prontas.length !== citacoes.length) throw new Error("as citações prontas do estilo importado não batem com as do texto");
  const porCitacao = new Map(citacoes.map((c, i) => [c, prontas[i]]));
  return { ...motor, montar: (c, forma, lugar) => porCitacao.get(c) ?? motor.montar(c, forma, lugar) };
}

/** Os pedaços de uma citação no formato do Typst (num estilo importado, também o negrito, o sobrescrito e o versalete). */
export function pedacosParaTypst(pedacos: Pedaco[]): string {
  return pedacos
    .map((p, i) => {
      let c = escaparTexto(p.texto);
      if (p.italico) c = `#emph[${c}]`;
      if (p.versalete) c = `#smallcaps[${c}]`;
      if (p.negrito) c = `#strong[${c}]`;
      // A chamada que começa sobrescrita (o número, 14a) cola na palavra de antes: o espaço que a
      // pessoa deixou antes da citação sai, como na margem da lista (pedacoDaListaParaTypst).
      if (p.sobrescrito) c = i === 0 ? `#h(0pt, weak: true)#super[${c}]` : `#super[${c}]`;
      if (p.subscrito) c = `#sub[${c}]`;
      return c;
    })
    .join("");
}

/**
 * Uma marca invisível antes de cada obra citada, onde até a 3m ficava a marca
 * que punha a obra na lista do Typst (#cite(…, form: none)). Desde a 5a a lista
 * chega pronta e a marca não põe nada em lista nenhuma, mas ela fica: sem ela,
 * o Typst justifica as linhas que têm citação um pouco diferente (menos de 1
 * ponto), e o PDF dos trabalhos de hoje mudaria. Na tabela, a marca de antes
 * não ia na linha, e sem o bloco da lista não havia marca: ali não vai nenhuma.
 */
const MARCA_DA_OBRA = `#metadata("apud-obra")`;

/** Se há algo escrito (texto ou citação), sem montar as citações. */
const temConteudo = (trechos: Trecho[]) => trechos.some((t) => !ehTexto(t) || t.texto.trim());

/** A forma de cada título com conteúdo, na ordem do texto (a mesma conta do editor). */
function formasDosTitulos(doc: Documento, modelo: ModeloResolvido, dentroDeParte: Set<Bloco>): Map<Bloco, FormaDoTitulo> {
  const titulos = doc.blocos.filter((b): b is Titulo => b.tipo === "titulo" && temConteudo(b.trechos));
  const formas = formaDosTitulos(
    modelo,
    titulos.map((t) => ({ nivel: t.nivel, excecoes: t.excecoes, numaParte: dentroDeParte.has(t) })),
    doc.dados.tipo,
  );
  return new Map(titulos.map((t, i) => [t, formas[i]]));
}

/** As exceções de um título que mudam o destaque dele (e, por isso, como ele aparece no sumário). */
const temDestaqueProprio = (ex: Excecoes | undefined) => !!ex && Object.keys(ex).some((k) => k === "destaque" || k === "maiúsculas sozinho");

/**
 * Os títulos com destaque próprio, cada um com uma etiqueta pela posição dele
 * no texto: os de "só este" e (3n-2b) os apêndices e anexos com as maiúsculas
 * só no rótulo, para o sumário mostrá-los como saem no texto.
 */
function titulosComDestaque(doc: Documento, modelo: ModeloResolvido): Map<Bloco, string> {
  const saida = new Map<Bloco, string>();
  doc.blocos.forEach((b, i) => {
    if (b.tipo === "titulo" && temConteudo(b.trechos) && temDestaqueProprio(b.excecoes)) saida.set(b, `apud-titulo-${i}`);
    if (ehParteDepoisDoTexto(b) && temConteudo(b.trechos) && soNoRotulo(b, modelo)) saida.set(b, `apud-titulo-${i}`);
  });
  return saida;
}

/** 3n-2b: o apêndice ou anexo com as maiúsculas só no rótulo, num modelo em que o título sem número sai em maiúsculas. */
function soNoRotulo(b: ParteDepoisDoTexto, modelo: ModeloResolvido): boolean {
  const el = b.tipo === "apendice" ? "depois.apendice" : "depois.anexo";
  return valorEfetivo(modelo, el, "maiúsculas")?.texto === "só no rótulo" && vaiEmMaiusculas(modelo, 1);
}

/** O destaque do nível 1 sem as maiúsculas (o título do apêndice com as maiúsculas só no rótulo). */
function destaqueSemMaiusculas(modelo: ModeloResolvido, x: string): string {
  const d = valorEfetivo(modelo, "titulos.nivel1", "destaque")!.valor;
  if (d.tipo !== "destaque") throw new Error("“destaque” em titulos.nivel1 precisa ser um destaque");
  return destaqueDoTituloTypst(d, x, false);
}

/** As notas com "só esta", na ordem do texto, cada uma com uma etiqueta. */
function notasComExcecao(doc: Documento): Map<NotaDeRodape, string> {
  const saida = new Map<NotaDeRodape, string>();
  for (const trechos of textosDosBlocos(doc.blocos)) {
    for (const t of trechos) if (ehNota(t) && t.nota.excecoes) saida.set(t.nota, `apud-nota-${saida.size + 1}`);
  }
  return saida;
}

/**
 * O número do título e o texto sem ele. Com a numeração automática, o número
 * é o do Apud, e um número de seção escrito à mão no começo sai do texto (para
 * não sair duas vezes). Sem ela, o número é o que a pessoa escreveu.
 */
function numeroETexto(b: Titulo, m: Medidas): { numero: string; trechos: Trecho[] } {
  // Dentro de um apêndice ou anexo, vale o número que a pessoa escreveu (etapa 3g).
  if (m.dentroDeParte.has(b) || !numeraSozinho(m.modelo, b.nivel, b.excecoes)) return numeroDoTitulo(b.trechos);
  const numero = m.formasDosTitulos.get(b)?.numero ?? "";
  const primeiro = b.trechos[0];
  const escrito = primeiro && ehTexto(primeiro) ? numeroEscritoNoTitulo(primeiro.texto) : undefined;
  return { numero, trechos: escrito ? [{ ...primeiro, texto: escrito.resto }, ...b.trechos.slice(1)] : b.trechos };
}

/** A quebra antes de um título que começa em página nova ("fraca": não deixa página em branco). */
const PAGINA_NOVA = "#pagebreak(weak: true)";
/** A quebra antes da seção primária em frente e verso: a seguinte cai numa página ímpar (a da frente), com uma página em branco no verso se for preciso. */
const PAGINA_NOVA_IMPAR = '#pagebreak(weak: true, to: "odd")';

const mesmaForma = (a: FormaDoParagrafo, b: FormaDoParagrafo) => a.alinhamento === b.alinhamento && a.entrelinha === b.entrelinha && a.recuo === b.recuo;

/**
 * Um parágrafo. Com a forma do Texto, sai como está (as regras gerais valem).
 * Com outra (exceção "só este", ou o Parágrafo mudado para todos), sai com as
 * regras dele, valendo só dentro dele.
 */
function paragrafoComForma(corpo: string, forma: FormaDoParagrafo, m: Medidas): string {
  if (mesmaForma(forma, m.formaDoTexto)) return `${corpo}\n`;
  const entre = `${numero((forma.entrelinha - 1) * LINHA_SIMPLES)}em`;
  const regras = [`#set par(justify: ${forma.alinhamento === "justificado"}, leading: ${entre}, spacing: ${entre}, first-line-indent: (amount: ${forma.recuo}, all: true))`];
  if (forma.alinhamento === "centralizado") regras.push(`#set align(center)`);
  if (forma.alinhamento === "à direita") regras.push(`#set align(right)`);
  return `#[\n${regras.join("\n")}\n${corpo}\n]\n`;
}

function blocoParaTypst(b: Bloco, m: Medidas, e: Escrita): string {
  switch (b.tipo) {
    case "paragrafo": {
      // Parágrafos vazios não viram linhas em branco: o espaço é da norma, não da pessoa.
      if (!temConteudo(b.trechos)) return "";
      const corpo = paragrafoComForma(trechosParaTypst(b.trechos, e), formaDoParagrafo(m.modelo, "paragrafo", b.excecoes), m);
      // 3n-2c (ideia 15): com espaço antes ou depois, o parágrafo vai num bloco com o espaço dele.
      const espaco = m.espacosDosParagrafos.get(b);
      return espaco ? `#block(above: ${espaco.acima}, below: ${espaco.abaixo})[\n${corpo}]\n` : corpo;
    }
    case "titulo": {
      if (!temConteudo(b.trechos)) return "";
      // O número (do Apud ou o escrito pela pessoa) vai como a "numeração" do título:
      // assim ele fica numa coluna própria (para o alinhamento) e também no sumário.
      const { numero, trechos } = numeroETexto(b, m);
      const numeracao = numero ? `(..n) => ${texto(numero)}` : "none";
      const fim = m.naMesmaLinha.has(b.nivel) ? finalDoTitulo(trechos, m) : "";
      // Com destaque próprio, uma etiqueta: o sumário mostra o título como ele sai no texto (etapa 3d).
      const etiqueta = m.titulosComDestaque.get(b);
      // Dentro de um apêndice ou anexo, o título não entra no sumário (etapa 3g).
      const fora = m.dentroDeParte.has(b) ? ", outlined: false" : "";
      const titulo = `#heading(level: ${b.nivel}, numbering: ${numeracao}${fora})[${trechosParaTypst(trechos, { ...e, semNota: true })}${fim}]${etiqueta ? ` <${etiqueta}>` : ""}`;
      // 3n-2b: os termos do índice do título deixam a marca depois do heading (dentro dele, o sumário a repetiria).
      const termos = e.termos ? [...marcasDosTermos(b.trechos, e.termos).values()].join("") : "";
      const regra = regraDoTituloComExcecao(b.nivel, b.excecoes, m);
      return regra ? `#[\n${regra.join("\n")}\n${titulo}${termos}\n]\n` : `${titulo}${termos}\n`;
    }
    case "lista":
      return listaDoBlocoParaTypst(b, m, e) + "\n";
    case "quebra":
      // "weak": duas quebras seguidas não deixam uma página em branco.
      return "#pagebreak(weak: true)\n";
    case "paginaEmBranco":
      return paginaEmBrancoParaTypst(b, m);
    case "epigrafe":
      return epigrafeNoTextoParaTypst(b, m, e);
    case "espaco":
      return espacoParaTypst(b, m);
    case "referencias":
      return e.lista(b);
    case "referenciaDaObra":
      return e.referenciaDaObra(b);
    case "citacaoLonga":
      return b.paragrafos.some(temConteudo) ? citacaoLongaParaTypst(b, m, e) : "";
    case "figura":
      return nasDuasColunas(b, figuraParaTypst(b, m, e), m);
    case "tabela":
      return nasDuasColunas(b, tabelaParaTypst(b, m, e), m);
    case "apendice":
    case "anexo":
      return parteParaTypst(b, m, e);
    case "glossario":
      return glossarioParaTypst(b, m, e);
    case "indice":
      return indiceParaTypst(b, m, e);
  }
}

// ---------------------------------------------------------------------------
// Depois do texto: glossário, apêndices e anexos (etapa 3g)

/**
 * Se o bloco começa numa página nova: a lista de referências (sim, não ou
 * "menos em artigo"), o glossário, o apêndice e o anexo, com o "só este".
 */
function comecaEmPaginaNovaDepoisDoTexto(b: Bloco, m: Medidas): boolean {
  if (b.tipo !== "referencias" && b.tipo !== "glossario" && b.tipo !== "indice" && !ehParteDepoisDoTexto(b)) return false;
  const el = b.tipo === "referencias" ? "referencias" : b.tipo === "glossario" ? "depois.glossario" : b.tipo === "indice" ? "depois.indice" : b.tipo === "apendice" ? "depois.apendice" : "depois.anexo";
  const v = valorNoBloco(m.modelo, el, "página nova", b.excecoes)?.texto;
  return v === "sim" || (v === "menos em artigo" && m.tipoDoTrabalho !== "artigo");
}

/**
 * A folha que separa os apêndices, ou os anexos (3n-1b, ideia 22; reabre a
 * decisão 22): antes do primeiro, uma folha só com a palavra ("APÊNDICES"),
 * no meio da página, com a forma dos títulos sem número. Conta na numeração e
 * fica fora do sumário; o número aparece ou não, pela regra. Vazio quando o
 * bloco não é o primeiro da parte ou quando o modelo não pede a folha.
 */
function folhaQueSepara(b: Bloco, m: Medidas, r: Leitor): string {
  if (!ehParteDepoisDoTexto(b) || m.letras.get(b)?.letra !== "A") return "";
  const el = b.tipo === "apendice" ? "depois.apendice" : "depois.anexo";
  if (!r.sim(el, "folha que separa")) return "";
  const marca = r.texto(el, "folha que separa, número") === "não aparece" ? `[#metadata(none)<${ETIQUETA_SEM_NUMERO}>]\n  ` : "";
  return `#block(width: 100%, height: 100%, {\n  ${marca}align(center + horizon, [\n${rotuloDeSecao(r.texto(el, "folha que separa, texto"), r)}\n])\n})`;
}

/**
 * O título de um apêndice ou anexo, como título sem número que entra no
 * sumário. ABNT: "APÊNDICE A – TÍTULO", centralizado, com o destaque do nível
 * 1. APA: "Apêndice A" e o título na linha de baixo; com um só, sem a letra.
 * O que vem depois (parágrafos, figuras...) é o conteúdo dele.
 */
function parteParaTypst(b: ParteDepoisDoTexto, m: Medidas, e: Escrita): string {
  const r = new Leitor(m.modelo);
  const el = b.tipo === "apendice" ? "depois.apendice" : "depois.anexo";
  const { letra, quantas } = m.letras.get(b) ?? { letra: "A", quantas: 1 };
  const comLetra = quantas > 1 || r.sim(el, "letra quando há um só");
  const rotulo = escaparTexto(`${r.texto(el, "rótulo")}${comLetra ? ` ${letra}` : ""}`);
  const titulo = temConteudo(b.trechos) ? trechosParaTypst(b.trechos, { ...e, semNota: true }) : "";
  const corpo = !titulo ? rotulo : r.sim(el, "título na linha de baixo") ? `${rotulo} \\ ${titulo}` : `${rotulo}${escaparTexto(SINAIS_DOS_SEPARADORES[r.texto(el, "separador")] ?? " – ")}${titulo}`;
  // 3n-2b (decisão 38, item 4): as maiúsculas só no rótulo. O título sai com o destaque do nível 1 sem o upper
  // (o rótulo já vem escrito pelo modelo), numa regra que vale só para ele; a etiqueta leva a mesma forma ao sumário.
  if (titulo && soNoRotulo(b, m.modelo)) {
    const regra = regraDosTitulos(destaqueSemMaiusculas(m.modelo, "x"), "posicao-do-titulo(it.level, corpo)", r.espaco("titulos", "espaço antes"), r.espaco("titulos", "espaço depois"), m);
    return `#[\n${regra.join("\n")}\n${tituloSemNumero(corpo, r, true, m.titulosComDestaque.get(b))}\n]\n`;
  }
  return `${tituloSemNumero(corpo, r, true)}\n`;
}

/**
 * O glossário (NBR 14724): o título e os termos em ordem alfabética, cada um
 * com o destaque do termo, o separador e a definição.
 */
function glossarioParaTypst(b: Glossario, m: Medidas, e: Escrita): string {
  const r = new Leitor(m.modelo);
  const destaque = r.destaque("depois.glossario", "destaque do termo");
  const separador = escaparTexto(SINAIS_DOS_SEPARADORES[r.texto("depois.glossario", "separador do termo")] ?? ": ");
  const termos = termosEmOrdem(b).map((t) => `${aplicarDestaque(destaque, trechosParaTypst(t.termo, { ...e, termos: undefined }))}${separador}${trechosParaTypst(t.definicao, e)}`);
  return [
    tituloSemNumero(escaparTexto(r.texto("depois.glossario", "título")), r, true),
    `#{`,
    `  set par(first-line-indent: 0pt)`,
    `  [${termos.join("\n\n")}]`,
    `}`,
    "",
  ].join("\n");
}

/**
 * O índice remissivo (3n-2b, NBR 6034:2004): o título sem número (no
 * sumário) e as entradas em ordem alfabética, uma por linha, com as páginas
 * onde cada termo sai, que o Typst acha pelas marcas das ocorrências
 * (`<apud-termo-K>`). As páginas seguidas saem juntas ("12, 23-27, 47"), cada
 * número (ou par) um link. O subcabeçalho vem na linha de baixo, recuado; "ver"
 * leva a outro termo, sem páginas, e "Ver também" vem depois das páginas, os
 * dois no destaque das remissivas. No índice geral, os assuntos e depois os
 * nomes, cada grupo com o seu subtítulo. As linhas seguintes de uma entrada
 * longa ficam recuadas, como as do subcabeçalho.
 */
function indiceParaTypst(b: Indice, m: Medidas, e: Escrita): string {
  const r = new Leitor(m.modelo);
  const el = "depois.indice";
  const { assuntos, nomes } = entradasDoIndice(b, e.termos ?? new Map());
  const recuo = r.medida(el, "recuo do subcabeçalho");
  const destaque = r.destaque(el, "destaque das remissivas");
  const formato = numeracaoDasPaginas(m.modelo).texto.formato;
  const pagina = (p: string) => (formato === "1" ? `str(${p}.at(0))` : `numbering("${formato}", ..counter(page).at(${p}.at(1)))`);
  const remissiva = (palavra: string, termos: string[]) => `${aplicarDestaque(destaque, escaparTexto(palavra))} ${escaparTexto(termos.join("; "))}`;
  const linha = (forma: string, etiqueta: string | undefined, ver: string[], verTambem: string[], dentro: boolean) => {
    // "Termo, 23. Ver também X"; sem páginas, "Termo ver X".
    const depois = [ver.length ? remissiva(palavraNoIdioma(m.modelo, etiqueta ? "Ver" : "ver"), ver) : "", verTambem.length ? remissiva(palavraNoIdioma(m.modelo, "Ver também"), verTambem) : ""].filter(Boolean).join(". ");
    const resto = depois ? (etiqueta ? `. ${depois}` : ` ${depois}`) : "";
    return `  entrada(${dentro}, [${escaparTexto(forma)}${etiqueta ? `#paginas(<${etiqueta}>)` : ""}${resto}])`;
  };
  const grupo = (entradas: EntradaDoIndice[]) =>
    entradas.flatMap((x) => [linha(x.forma, x.etiqueta, x.ver, x.verTambem, false), ...x.subs.map((s) => linha(s.forma, s.etiqueta, [], [], true))]);
  const subtitulo = (nome: string) => `  block(above: ${m.entre} * 2, below: ${m.entre}, strong[${escaparTexto(r.texto(el, nome))}])`;
  const corpo =
    b.lista === "todos"
      ? [...(assuntos.length ? [subtitulo("subtítulo dos assuntos"), ...grupo(assuntos)] : []), ...(nomes.length ? [subtitulo("subtítulo dos nomes"), ...grupo(nomes)] : [])]
      : grupo([...assuntos, ...nomes]);
  return [
    tituloSemNumero(escaparTexto(r.texto(el, TITULOS_DO_INDICE[b.lista])), r, true),
    `#{`,
    `  set par(first-line-indent: 0pt, justify: false, leading: ${m.entre}, spacing: ${m.entre})`,
    // As páginas da etiqueta, sem repetir e em ordem; as seguidas, juntas (a mesma conta de documento/indice.ts).
    `  let paginas(etiqueta) = context {`,
    `    let ps = ()`,
    `    for x in query(etiqueta) {`,
    `      let l = x.location()`,
    `      let n = counter(page).at(l).first()`,
    `      if ps.all(p => p.at(0) != n) { ps.push((n, l)) }`,
    `    }`,
    `    let grupos = ()`,
    `    for p in ps.sorted(key: p => p.at(0)) {`,
    `      if ${r.texto(el, "páginas seguidas") === "juntas"} and grupos.len() > 0 and grupos.at(-1).at(1).at(0) + 1 == p.at(0) { grupos.at(-1).at(1) = p } else { grupos.push((p, p)) }`,
    `    }`,
    `    [, ]`,
    `    grupos.map(g => link(g.at(0).at(1), if g.at(0).at(0) == g.at(1).at(0) { ${pagina("g.at(0)")} } else { ${pagina("g.at(0)")} + "-" + ${pagina("g.at(1)")} })).join([, ])`,
    `  }`,
    // Uma entrada por linha; as linhas seguintes de uma entrada longa, recuadas.
    `  let entrada(sub, corpo) = block(above: ${m.entre}, below: ${m.entre}, pad(left: if sub { ${recuo} } else { 0pt }, par(hanging-indent: ${recuo}, corpo)))`,
    ...corpo,
    `}`,
    "",
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Citação longa, figuras e tabelas

/**
 * O Espaço entre blocos (etapa 3m-1, decisão 20): as linhas do Texto somadas
 * ao espaço que já há entre os blocos (o "v" do Typst sem "weak" soma; com
 * "weak", valeria o maior). Ele some no alto de uma página que começa sozinha
 * e fica depois de uma quebra de página posta pela pessoa, como o Word faz.
 */
function espacoParaTypst(b: Espaco, m: Medidas): string {
  return `#v(${espacoTypst(b, m.passo)})\n`;
}

function citacaoLongaParaTypst(b: CitacaoLonga, m: Medidas, e: Escrita): string {
  // Com "só este" (etapa 3b), as medidas são lidas de novo para este bloco, com as exceções dele.
  const c = b.excecoes ? citacaoLonga(new LeitorDoBloco(m.modelo, "citacaoLonga", b.excecoes), m.entre, m.passo, b.excecoes) : m.citacaoLonga;
  // Etapa 3m-1: os parágrafos vazios não saem (como no texto); o ponto final vai no último, onde fica a chamada.
  // O destaque seu (APA) olha a citação inteira: o trecho em itálico pode estar num parágrafo antes do da chamada (5g-1).
  const paragrafos = enfaseNosParagrafos(b.paragrafos.filter(temConteudo), e.enfase);
  const semEnfase: Escrita = { ...e, enfase: undefined };
  const corpo = paragrafos.map((p, i) => trechosParaTypst(i === paragrafos.length - 1 ? pontoDaCitacaoLonga(p, c.ponto) : p, semEnfase)).join("\n\n");
  const alinhar = c.alinhamento
    ? [`#set par(justify: ${c.alinhamento === "justificado"})`, ...(c.alinhamento === "justificado" ? [] : [`#set align(${ALINHAMENTO_TYPST[c.alinhamento] ?? "left"})`])]
    : [];
  // Com vários parágrafos, a primeira linha do segundo em diante entra o recuo dos seguintes:
  // no Typst, "all: false" deixa o primeiro parágrafo do bloco sem recuo (APA 7, 8.27).
  // Com um parágrafo só, ou sem o recuo, o código é o de antes da 3m-1.
  const recuo = paragrafos.length > 1 && c.recuoDosSeguintes !== "0pt" ? `(amount: ${c.recuoDosSeguintes}, all: false)` : "0pt";
  return [
    `#block(above: ${c.fora}, below: ${c.foraDepois}, pad(left: ${c.recuo})[`,
    `#set text(size: ${c.tamanho})`,
    `#set par(first-line-indent: ${recuo}, leading: ${c.entre}, spacing: ${c.entre})`,
    ...alinhar,
    `${corpo}`,
    `])`,
    "",
  ].join("\n");
}

const ALINHAMENTO_TYPST: Record<string, string> = { "à esquerda": "left", centralizado: "center", "à direita": "right" };


/**
 * As linhas de cima (identificação) e de baixo (fonte e nota) de uma figura ou tabela.
 *   ABNT: "Figura 1 – Título"; embaixo, "Fonte: ..." e a nota, em fonte menor e espaço simples.
 *   APA:  "Figura 1" em negrito; o título em itálico na linha de baixo; embaixo, "Nota." em itálico,
 *         com a nota e a fonte (a atribuição) dentro dela.
 *
 * As citações são montadas na ordem de leitura, a mesma do editor (textosDosBlocos):
 * o título, o `meio` (as células da tabela), a fonte e a nota. Uma regra que depende
 * de a obra já ter sido citada (a sigla na primeira citação) sai no mesmo lugar nos dois.
 */
function identificacao(
  b: Figura | Tabela,
  m: Medidas,
  e: Escrita,
  il: Ilustracoes,
  meio?: () => void,
): { acima: string[]; abaixo: string[]; titulo: string; numero: string } {
  // O número é contado antes, na ordem do texto (modelos/ilustracoes.ts). Na APA, toda ilustração é Figura.
  const { rotulo, numeroEscrito: n } = m.numeros.get(b)!;
  // A etiqueta invisível que a lista e a referência cruzada procuram, junto do número (etapa 3g).
  const etiqueta = m.etiquetas.get(b);
  const marca = etiqueta ? `#metadata(none) <${etiqueta}>` : "";
  // A identificação também sai na lista de ilustrações: a citação do sistema de notas fica no lugar (14d).
  const semNota: Escrita = { ...e, semNota: true };
  const titulo = trechosParaTypst(b.titulo, semNota);
  meio?.();
  const fonte = b.fontePropria ? escaparTexto(il.fonteSua) : trechosParaTypst(b.fonte, semNota);
  const nota = b.nota ? trechosParaTypst(b.nota, semNota) : "";
  // 3n-2a: o alinhamento da identificação e o da fonte; à esquerda (o de sempre), nada muda no código.
  // O bloco sem largura fica do tamanho do texto: para alinhar, ele ganha a largura toda.
  const alinhar = (a: string) => (a === "left" ? "" : `#set align(${a}); `);
  const largura = (a: string) => (a === "left" ? "" : ", width: 100%");
  const embaixo = il.identificacaoEmbaixo;
  // Em cima, cada linha fica presa à de baixo; embaixo, a primeira se afasta da imagem ou do último fio
  // como a fonte (3n-2a).
  const linha = (conteudo: string, abaixo: string, primeira = false) =>
    embaixo
      ? `#block(above: ${primeira ? `${il.entreDaIdentificacao} + 0.3em` : il.entreDaIdentificacao}, below: 0pt${largura(il.alinharIdentificacao)})[${alinhar(il.alinharIdentificacao)}${conteudo}]`
      : `#block(above: 0pt, below: ${abaixo}, sticky: true${largura(il.alinharIdentificacao)})[${alinhar(il.alinharIdentificacao)}${conteudo}]`;
  // Um pouco de ar entre a imagem ou o último fio da tabela e a fonte, mesmo em espaço simples.
  const rodape = (conteudo: string) =>
    `#block(above: ${il.entreDoRodape} + 0.3em, below: 0pt${largura(il.alinharFonte)})[#set text(size: ${il.tamanhoDoRodape}); #set par(leading: ${il.entreDoRodape}, spacing: ${il.entreDoRodape}); ${alinhar(il.alinharFonte)}${conteudo}]`;
  // Embaixo: "Nota. ... Fonte" (a fonte dentro da nota), ou "Fonte: ..." e depois a nota.
  const corpoDaNota = [nota, fonte].filter(Boolean).join(" ");
  const daFonte = il.fonteDentroDaNota
    ? corpoDaNota
      ? [rodape(`${il.destaqueDoRotuloDaNota(escaparTexto(il.rotuloDaNota))} ${corpoDaNota}`)]
      : []
    : [...(fonte ? [rodape(`${escaparTexto(il.rotuloDaFonte)} ${fonte}`)] : []), ...(nota ? [rodape(nota)] : [])];
  // "Figura 1" e o título na linha de baixo, ou "Figura 1 – Título" numa linha só. Embaixo
  // da ilustração, a etiqueta fica no começo dela (a página da lista é a do começo da tabela longa).
  const numeroComMarca = (comMarca: boolean) => `${comMarca ? marca : ""}${il.destaqueDoNumero(escaparTexto(`${rotulo} ${n}`))}`;
  const sep = titulo ? escaparTexto(il.separador) : "";
  const linhas = il.tituloNaLinhaDeBaixo
    ? [linha(numeroComMarca(!embaixo), il.entreDaIdentificacao, true), linha(il.destaqueDoTitulo(titulo), il.entreDaIdentificacao)]
    : [linha(`${numeroComMarca(!embaixo)}${sep}${il.destaqueDoTitulo(titulo)}`, il.entreDaIdentificacao, true)];
  const completo = il.tituloNaLinhaDeBaixo ? il.destaqueDoTitulo(titulo) : `${numeroComMarca(!embaixo)}${sep}${il.destaqueDoTitulo(titulo)}`;
  if (embaixo) return { acima: marca ? [marca] : [], abaixo: [...linhas, ...daFonte], titulo: completo, numero: n };
  return { acima: linhas, abaixo: daFonte, titulo: completo, numero: n };
}

function figuraParaTypst(b: Figura, m: Medidas, e: Escrita): string {
  const il = ilustracaoDoBloco(b, m);
  const { acima, abaixo } = identificacao(b, m, e, il);
  const achada = e.imagem(b.imagem);
  const largura = b.largura ?? larguraPadrao(achada?.imagem, il.larguraDoTexto);
  const imagem = achada
    ? `#image(${texto(achada.caminho)}, width: 100%)`
    : `#rect(width: 100%, height: 4cm, stroke: 0.5pt + gray, align(center + horizon, text(size: ${il.tamanhoDoRodape})[Imagem não encontrada no arquivo]))`;
  const lugar = il.centralizada ? "center" : "left";
  // Título, fonte e nota na largura da ilustração (ABNT), ou na largura do texto, com a imagem no meio (APA).
  if (il.naLarguraDaIlustracao) {
    return [
      `#block(above: ${il.fora}, below: ${il.foraDepois}, breakable: false, width: 100%, align(${lugar}, block(width: ${numero(largura)}%)[`,
      `#set align(left)`,
      `#set par(first-line-indent: 0pt, justify: false)`,
      ...acima,
      `#block(above: 0pt, below: 0pt)[${imagem}]`,
      ...abaixo,
      `]))`,
      "",
    ].join("\n");
  }
  return [
    `#block(above: ${il.fora}, below: ${il.foraDepois}, breakable: false, width: 100%)[`,
    `#set par(first-line-indent: 0pt, justify: false)`,
    ...acima,
    `#block(above: 0pt, below: 0pt, width: 100%, align(${lugar}, block(width: ${numero(largura)}%)[${imagem}]))`,
    ...abaixo,
    `]`,
    "",
  ].join("\n");
}

/**
 * Tabela. ABNT (IBGE): a largura do conteúdo, no meio da página, com o título
 * e a fonte na largura da tabela. APA: a largura do texto. Nas duas: fios só
 * no topo, embaixo do cabeçalho e no fim; o cabeçalho se repete quando a
 * tabela passa para a página seguinte.
 *
 * Com a continuidade do IBGE (8.3), o número e o título também se repetem em
 * cada página: vão numa linha do cabeçalho que se repete, e logo abaixo deles
 * a indicação da página, "(continua)", "(continuação)" ou "(conclusão)". Para
 * saber em que página da tabela se está, duas marcas: uma antes da tabela e
 * uma na última linha. Tabela numa página só não leva indicação.
 */
function tabelaParaTypst(b: Tabela, m: Medidas, escrita: Escrita): string {
  const il = ilustracaoDoBloco(b, m);
  const e: Escrita = { ...escrita, naTabela: true };
  // O texto de cada célula, escrito uma vez só, entre o título e a fonte (a ordem do editor,
  // textosDosBlocos): todas as células, também as cobertas por uma junção, como o editor as conta.
  // A grade e a medida da primeira coluna leem daqui, sem montar a citação de novo.
  const daCelula = new Map<Trecho[], string>();
  const escreverAsCelulas = () => b.linhas.forEach((linha) => linha.forEach((c) => daCelula.set(c, trechosParaTypst(c, e))));
  const { acima, abaixo, titulo, numero: n } = identificacao(b, m, e, il, escreverAsCelulas);
  const textoDaCelula = (c: Trecho[]) => daCelula.get(c)!;
  const colunas = b.linhas[0]?.length ?? 1;
  const fio = il.fios ? "table.hline(stroke: 0.5pt)," : "";
  const celula = (c: Trecho[]) => `[${textoDaCelula(c)}],`;
  const cabecalho = b.linhas.slice(0, b.cabecalho);
  const corpo = b.linhas.slice(b.cabecalho);
  // Sem linhas no corpo não há o que continuar (e as marcas não teriam onde ficar).
  const continuidade = corpo.length > 0 ? il.continuidade : null;
  // O quadro feito como tabela (3l-1) tem a contagem dele (Quadro 3.2 e Tabela 3.2 podem existir juntos).
  const inicio = `apud-${b.especie ?? "tabela"}-${n}-inicio`;
  const fim = `apud-${b.especie ?? "tabela"}-${n}-fim`;
  // Com o título dentro da tabela, as linhas do cabeçalho da pessoa começam na segunda.
  const primeira = continuidade ? 1 : 0;
  // Células juntadas, alinhamento de célula e fio de linha (3f): a tabela que
  // não usa nada disso sai com o mesmo código de antes.
  const daGrade = temGradeDaTabela(b);
  const mapa = mapaDaGrade(b.linhas.length, colunas, b.juncoes);
  const juncoes = juncoesPorCelula(b.juncoes);
  const alinhamentos = alinhamentosPorCelula(b.alinhamentos);
  // As marcas vão na primeira célula da primeira e da última linha do corpo:
  // ficam na página em que a tabela começa e na página em que termina. Com
  // células juntadas, é a primeira célula que aparece na linha.
  const celulas = (linhas: Trecho[][][], marcar: boolean) =>
    daGrade
      ? celulasDaGrade(linhas === cabecalho ? 0 : b.cabecalho, linhas.length, marcar)
      : linhas
          .flat()
          .map((c, k, todas) => {
            const marcas = !marcar ? "" : `${k === 0 ? `#metadata(none)<${inicio}>` : ""}${k === todas.length - linhas[linhas.length - 1].length ? `#metadata(none)<${fim}>` : ""}`;
            return marcas ? `[${marcas}${textoDaCelula(c)}],` : celula(c);
          })
          .join(" ");
  const celulasDaGrade = (de: number, quantas: number, marcar: boolean) => {
    const saida: string[] = [];
    for (let l = de; l < de + quantas; l++) {
      let primeiraDaLinha = true;
      b.linhas[l].forEach((c, k) => {
        if (!mapa[l][k].dona) return;
        const marcas = marcar && primeiraDaLinha ? `${l === de ? `#metadata(none)<${inicio}>` : ""}${l === de + quantas - 1 ? `#metadata(none)<${fim}>` : ""}` : "";
        primeiraDaLinha = false;
        const j = juncoes.get(chaveDaCelula(l, k));
        const a = alinhamentos.get(chaveDaCelula(l, k));
        const opcoes = [
          ...(j && j.colunas > 1 ? [`colspan: ${j.colunas}`] : []),
          ...(j && j.linhas > 1 ? [`rowspan: ${j.linhas}`] : []),
          ...(a ? [`align: ${ALINHAMENTO_TYPST[a] ?? "left"}`] : []),
        ];
        const conteudo = `[${marcas}${textoDaCelula(c)}]`;
        saida.push(opcoes.length ? `table.cell(${opcoes.join(", ")})${conteudo},` : `${conteudo},`);
      });
    }
    return saida.join(" ");
  };
  // Os fios embaixo de linhas (3f), com a linha certa da grade do Typst (com o título dentro, uma a mais;
  // sem ele, na medida da largura natural, não).
  // Com todos os fios, eles já estão lá.
  const fiosDasLinhas = (de: number, ate: number) =>
    il.fios
      ? (b.fios ?? [])
          .filter((f) => f >= de && f < ate)
          .map((f) => `table.hline(y: ${f + 1}${continuidade ? " + if topo { 1 } else { 0 }" : ""}, stroke: 0.5pt),`)
          .join(" ")
      : "";
  const alinhamento = il.alinhar ? `align: (x, y) => if y < ${b.cabecalho + primeira} { center } else if x == 0 { left } else { center },` : "";
  let topo = "";
  if (continuidade) {
    const c = continuidade;
    const indicacao = [
      `context {`,
      `  let ini = locate(<${inicio}>).page()`,
      `  let fim = locate(<${fim}>).page()`,
      `  let aqui = here().page()`,
      `  if ini != fim {`,
      `    block(above: ${m.entre}, below: 0pt, width: 100%, align(${c.direita ? "right" : "left"}, if aqui == ini [${escaparTexto(c.continua)}] else if aqui == fim [${escaparTexto(c.conclusao)}] else [${escaparTexto(c.continuacao)}]))`,
      `  }`,
      `}`,
    ].join("\n");
    // Com a letra da tabela menor (etapa 3d), o título que se repete continua com a letra do texto.
    const letraDoTitulo = il.tamanhoDaTabela ? `#set text(size: ${new Leitor(m.modelo).medida("texto", "tamanho")}); ` : "";
    // Com todos os fios (uma tabela "só esta"), o título que se repete fica fora da grade, sem moldura.
    const semMoldura = il.fios ? "" : ", stroke: none";
    topo = il.identificacaoEmbaixo
      ? // 3n-2a: com a identificação embaixo, só a indicação se repete no alto de cada página.
        `..if topo { (table.cell(colspan: ${colunas}, align: left, inset: 0pt, stroke: none)[${letraDoTitulo}#${indicacao}],) } else { () },`
      : `..if topo { (table.cell(colspan: ${colunas}, align: left, inset: (x: 0pt, top: 0pt, bottom: ${m.entre})${semMoldura})[${letraDoTitulo}#set par(leading: ${m.entre}, spacing: ${m.entre}); ${titulo} #${indicacao}],) } else { () },`;
  }
  const fiosDoCabecalho = daGrade ? `${fiosDasLinhas(0, b.cabecalho - 1)} ` : "";
  // A grade, como função do Typst que recebe as larguras das colunas (e, com a
  // continuidade, se leva o título: sem ele, para medir a largura natural).
  const grade = [
    `let grade(colunas, topo: true) = {`,
    ...(il.tamanhoDaTabela ? [`  set text(size: ${il.tamanhoDaTabela})`] : []),
    `  set par(leading: ${il.entreDoCorpo}, spacing: ${il.entreDoCorpo})`,
    // O fio do fim é a borda de baixo da última linha: um fio no fim da tabela o
    // Typst repete no pé de cada página, e o IBGE (8.3) quer o fio só na última.
    // Com células juntadas (3f), o fio do fim é um fio entre a última linha e a
    // linha vazia que fecha a tabela: a borda de baixo da célula só valeria para
    // a célula que começa na última linha, e uma juntada de cima ficaria sem fio.
    il.fios && !daGrade ? `  let ultima = ${b.linhas.length - 1}${continuidade ? " + if topo { 1 } else { 0 }" : ""}` : "",
    `  table(columns: colunas, stroke: ${il.fios ? (daGrade ? "none" : "(x, y) => if y == ultima { (bottom: 0.5pt) } else { none }") : "0.5pt"}, inset: (x: 0.4em, y: ${il.respiroDaCelula}), ${alinhamento}`,
    continuidade
      ? `    table.header(repeat: true, ${topo} ${fio} ${celulas(cabecalho, false)} ${fiosDoCabecalho}${cabecalho.length ? fio : ""}),`
      : `    ${cabecalho.length ? `table.header(repeat: true, ${fio} ${daGrade ? celulasDaGrade(0, cabecalho.length, false) : cabecalho.flat().map(celula).join(" ")} ${fiosDoCabecalho}${fio}),` : fio}`,
    `    ${continuidade ? celulas(corpo, true) : daGrade ? celulasDaGrade(b.cabecalho, corpo.length, false) : corpo.flat().map(celula).join(" ")}`,
    ...(daGrade ? [`    ${fiosDasLinhas(b.cabecalho, b.linhas.length - 1)}`] : []),
    ...(il.fios && daGrade ? [`    table.hline(y: ${b.linhas.length}${continuidade ? " + if topo { 1 } else { 0 }" : ""}, stroke: 0.5pt),`] : []),
    // Uma linha vazia de altura zero fecha a tabela: assim o fio do fim fica entre
    // linhas, e não na borda da tabela (que o Typst repete no pé de cada página).
    il.fios ? `    table.cell(colspan: ${colunas}, inset: 0pt, breakable: false)[],` : "",
    `  )`,
    `}`,
  ].join("\n");
  const partes = (gradeFinal: string, comTitulo = true) =>
    [`#set align(left)`, `#set par(first-line-indent: 0pt, justify: false)`, ...(comTitulo || il.identificacaoEmbaixo ? acima : []), `#block(above: 0pt, below: 0pt, ${gradeFinal})`, ...abaixo].join("\n");
  if (b.larguras?.length === colunas) {
    // A largura de cada coluna guardada na tabela (3l-1), em porcentagem da
    // largura do texto: a tabela fica com a soma, no lugar do modelo (no meio ou
    // à esquerda). Nada é medido: o Word recebe os mesmos valores. O título e a
    // fonte ficam na largura da tabela (ABNT) ou na do texto (APA).
    // A sobra fica dos dois lados (no meio) ou à direita (à esquerda), como um recuo: assim a
    // tabela fica no lugar também nas páginas seguintes, quando passa de página.
    const total = Math.min(100, larguraDaTabela(b.larguras));
    const sobra = 100 - total;
    const recuo = sobra <= 0 ? "" : il.centralizada ? `pad(left: ${numero(sobra / 2)}%, right: ${numero(sobra / 2)}%)` : `pad(right: ${numero(sobra)}%)`;
    const fracoes = `(${b.larguras.map((l) => `${numero(l)}fr`).join(", ")},)`;
    const pedacos =
      il.naLarguraDaIlustracao || continuidade
        ? [`${recuo}[`, partes(`grade(${fracoes})`, !continuidade), `]`]
        : [`[`, partes(recuo ? `${recuo}[#grade(${fracoes})]` : `grade(${fracoes})`), `]`];
    return [`#block(above: ${il.fora}, below: ${il.foraDepois}, width: 100%, {`, grade, `[]`, ...pedacos, `})`, ""].join("\n");
  }
  if (il.tabelaNaLarguraDoConteudo) {
    // A largura do conteúdo, no meio da página. Se o título for mais largo, a
    // tabela se estica até ele, e os fios ficam na largura da identificação.
    const lugar = il.centralizada ? "center" : "left";
    const medir = continuidade ? `grade((auto,) * ${colunas}, topo: false)` : `grade((auto,) * ${colunas})`;
    return [
      `#block(above: ${il.fora}, below: ${il.foraDepois}, width: 100%)[#layout(espaco => {`,
      grade,
      `  let natural = measure(${medir}, width: espaco.width).width`,
      `  let doTitulo = measure([${titulo}], width: espaco.width).width`,
      `  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)`,
      `  let final = if doTitulo > natural { grade((1fr,) * ${colunas}) } else { grade((auto,) * ${colunas}) }`,
      `  align(${lugar}, block(width: largura)[`,
      partes("final", !continuidade),
      `])`,
      `})]`,
      "",
    ].join("\n");
  }
  // Na largura do texto: a primeira coluna no tamanho do conteúdo, as outras divididas (APA).
  //
  // Uma célula juntada que começa na primeira coluna e passa para a seguinte (correção de
  // 02/12/2026, o Francisco: "largura automática do quadro sai bugada com célula mesclada"):
  // o Typst dava à primeira coluna (auto) a largura do texto inteiro dessa célula, e as outras
  // ficavam espremidas, com o texto por cima. Aí a primeira coluna é medida só pelas células
  // dela que não se juntam para o lado, e fica com essa medida (sem passar da largura que
  // deixa as outras com pelo menos 3em cada). Sem essa junção, o código é o de sempre.
  const juntaAPrimeira = colunas > 1 && (b.juncoes ?? []).some((j) => j.coluna === 0 && j.colunas > 1);
  if (juntaAPrimeira) {
    const daPrimeira = b.linhas.flatMap((linha, l) => {
      const j = juncoes.get(chaveDaCelula(l, 0));
      return mapa[l][0].dona && !(j && j.colunas > 1) ? [`[${textoDaCelula(linha[0])}]`] : [];
    });
    const letra = il.tamanhoDaTabela ? `set text(size: ${il.tamanhoDaTabela}); ` : "";
    return [
      `#block(above: ${il.fora}, below: ${il.foraDepois}, width: 100%, layout(espaco => {`,
      grade,
      `  let medir(c) = measure(block(inset: (x: 0.4em), { ${letra}set par(leading: ${il.entreDoCorpo}, spacing: ${il.entreDoCorpo}); c })).width`,
      `  let natural = calc.max(0pt, ..(${daPrimeira.join(", ")},).map(medir))`,
      `  let primeira = calc.min(natural, espaco.width - (${colunas - 1} * 3em).to-absolute())`,
      `  [`,
      partes(`grade((primeira, ..((1fr,) * ${colunas - 1})))`, !continuidade),
      `  ]`,
      `}))`,
      "",
    ].join("\n");
  }
  const larguras = colunas > 1 ? `(auto, ..((1fr,) * ${colunas - 1}))` : `(1fr,)`;
  // Com a continuidade do IBGE (o quadro da ABNT, que fica na largura do texto), o título vai no
  // cabeçalho que se repete em cada página, e não também acima da grade (3l-2).
  return [`#block(above: ${il.fora}, below: ${il.foraDepois}, width: 100%, {`, grade, `[`, partes(`grade(${larguras})`, !continuidade), `]`, `})`, ""].join("\n");
}

/** O ponto que fecha um título na mesma linha (APA), se a pessoa não pôs pontuação. */
function finalDoTitulo(trechos: Trecho[], m: Medidas): string {
  const ultimo = [...trechos].reverse().find((t) => ehTexto(t) && t.texto.trim());
  const termina = ultimo && ehTexto(ultimo) ? /[.?!:]$/.test(ultimo.texto.trim()) : false;
  return m.finalNaMesmaLinha && !termina ? escaparTexto(m.finalNaMesmaLinha) : "";
}

/**
 * Título que continua na mesma linha do texto (APA, níveis 4 e 5): um
 * parágrafo só, começando pelo título com o destaque do nível e o ponto.
 */
function tituloNaMesmaLinha(titulo: Titulo, paragrafo: Trecho[], m: Medidas, e: Escrita): string {
  const { trechos } = numeroETexto(titulo, m);
  const corpo = `${trechosParaTypst(trechos, { ...e, semNota: true })}${finalDoTitulo(trechos, m)}`;
  // Com exceção de destaque ou de maiúsculas, o destaque é o do título; senão, o do nível.
  const ex = titulo.excecoes;
  const proprio = ex && (ex.destaque !== undefined || ex["maiúsculas sozinho"] !== undefined);
  const destaque = proprio ? valorNoBloco(m.modelo, `titulos.nivel${titulo.nivel}`, "destaque", ex)!.valor : undefined;
  const destacado =
    destaque?.tipo === "destaque"
      ? `#${destaqueDoTituloTypst(destaque, `[${corpo}]`, vaiEmMaiusculas(m.modelo, titulo.nivel, ex))}`
      : `#destaque-do-titulo(${titulo.nivel}, [${corpo}])`;
  // 3n-2c (ideia 16): o título que corre no parágrafo tem o tamanho do nível só quando ele é outro que o do texto.
  const el = `titulos.nivel${titulo.nivel}`;
  const tamanho = new LeitorDoBloco(m.modelo, el, ex ?? {}).medida(el, "tamanho");
  const noTamanho = tamanho === new Leitor(m.modelo).medida("texto", "tamanho") ? destacado : `#text(size: ${tamanho})[${destacado}]`;
  return `${noTamanho} ${trechosParaTypst(paragrafo, e)}\n`;
}

/** Tira do começo do título o número que a pessoa escreveu ("1.1 "). */
function numeroDoTitulo(trechos: Trecho[]): { numero: string; trechos: Trecho[] } {
  const primeiro = trechos[0];
  if (!primeiro || !ehTexto(primeiro)) return { numero: "", trechos };
  const { numero, resto } = separarNumero(primeiro.texto);
  if (!numero) return { numero: "", trechos };
  return { numero, trechos: [{ ...primeiro, texto: resto }, ...trechos.slice(1)] };
}

/**
 * Uma lista. Os marcadores e os recuos são os da lista, com as exceções "só
 * esta" (etapa 3d). Com outro espaçamento ou outro alinhamento que o do Texto
 * (exceção, ou as Listas mudadas para todas), a lista sai com as regras dela,
 * valendo só dentro dela, como o parágrafo.
 */
function listaDoBlocoParaTypst(b: Lista, m: Medidas, e: Escrita): string {
  const r = new LeitorDoBloco(m.modelo, "listas", b.excecoes ?? {});
  const ls = b.excecoes ? listas(r) : m.listas;
  const corpo = listaParaTypst(b.itens, b.sequencia, 0, ls, e);
  const alinhamento = r.texto("listas", "alinhamento");
  const entrelinha = r.numero("listas", "entrelinha");
  if (alinhamento === m.formaDoTexto.alinhamento && entrelinha === m.formaDoTexto.entrelinha) return corpo;
  const entre = entreLinhas(entrelinha);
  const regras = [
    `#set par(justify: ${alinhamento === "justificado"}, leading: ${entre}, spacing: ${entre})`,
    ...(alinhamento === "centralizado" || alinhamento === "à direita" ? [`#set align(${ALINHAMENTO_TYPST[alinhamento]})`] : []),
    // O espaço entre os itens é o da lista.
    `#let alinea(recuo, marcador, corpo) = block(above: ${entre}, below: ${entre}, pad(left: recuo, grid(columns: (auto, 1fr), column-gutter: 0.25em, marcador, {`,
    `  set par(first-line-indent: 0pt)`,
    `  corpo`,
    `})))`,
  ];
  return `#[\n${regras.join("\n")}\n${corpo}\n]`;
}

function listaParaTypst(itens: ItemDeLista[], sequencia: boolean, nivel: number, ls: Medidas["listas"], e: Escrita, dentroDaAlinea = false): string {
  // Dentro do texto da alínea de cima ("sob o texto da alínea", 3n-2c), a coluna do texto já dá o recuo.
  const recuo = dentroDaAlinea ? "0pt" : nivel === 0 ? ls.recuo : `${ls.recuo} + ${nivel} * ${ls.recuoSub}`;
  const partes: string[] = [];
  let i = 0;
  for (const item of itens) {
    // Etapa 3m-1: os parágrafos seguintes do item (Shift+Enter) vão no mesmo item, sem marcador,
    // alinhados com o texto dele. Os vazios não saem; um item com um parágrafo só sai como antes.
    const paragrafos = [item.trechos, ...(item.maisParagrafos ?? [])].filter(temConteudo);
    if (paragrafos.length) {
      const corpo = paragrafos.map((p) => trechosParaTypst(p, e)).join("\n\n");
      // 3n-2c (decisão 38, item 7): "sob o texto da alínea" põe a sub-lista dentro do texto do item.
      const sub = ls.sobOTexto && item.subitens?.length ? `\n${listaParaTypst(item.subitens, sequencia, nivel + 1, ls, e, true)}` : "";
      partes.push(`#alinea(${recuo}, [${escaparTexto(ls.marcador(sequencia, nivel, i++))}], [${corpo}${sub}])`);
      if (sub) continue;
    }
    // Sem texto no item (ou com a medida), a sub-lista sai embaixo, com o recuo a mais.
    if (item.subitens?.length) partes.push(listaParaTypst(item.subitens, sequencia, nivel + 1, ls, e, dentroDaAlinea));
  }
  return partes.join("\n");
}

/** a, b, ..., z, aa, ab, ... */
export function letraDaAlinea(i: number): string {
  let s = "";
  let n = i;
  do {
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

/** O texto de um parágrafo, título ou item, com as citações montadas na norma. */
function trechosParaTypst(trechos: Trecho[], e: Escrita): string {
  const lista = posicionarEnfase(trechos, e.enfase);
  // 3n-2b: a marca de cada termo do índice, logo depois do último pedaço dele (os títulos a põem depois do heading).
  const termos = e.termos && !e.semNota ? marcasDosTermos(lista, e.termos) : undefined;
  const partes = lista
    .map((t, i) => {
      if (ehCitacao(t)) {
        const c = e.motor.montar(t.citacao, undefined, e.naNota ? "nota" : e.semNota ? "sem nota" : "texto");
        return (e.naTabela || e.semLista ? "" : c.obras.map(() => MARCA_DA_OBRA).join("")) + pedacosParaTypst(c.pedacos) + (c.nota ? notaDoApudParaTypst(c.nota, e) : "");
      }
      // A forma da nota (fonte, filete, linhas seguintes) está no #show footnote.entry. A nota conta
      // no motor (14d: uma numeração só com as do Apud), antes das citações de dentro dela.
      if (ehNota(t)) {
        const numero = e.motor.notaDaPessoa();
        return notaParaTypst(numero, trechosParaTypst(t.nota.trechos, { ...e, naNota: true }), e, { propria: e.notas?.get(t.nota) });
      }
      if (ehReferenciaCruzada(t)) return e.referencia ? e.referencia(t.referenciaCruzada.alvo) : escaparTexto(REFERENCIA_SEM_ALVO);
      return textoComMarcas(t) + (termos?.get(i) ?? "");
    });
  return comOsIdiomas(lista, partes);
}

/**
 * O trecho em outro idioma (3n-3b): os pedaços de texto vizinhos com o mesmo
 * idioma saem juntos, num `#text(lang: …)[…]` por fora das outras marcas, para o
 * par das aspas e a hifenização ficarem no idioma do trecho. Uma citação, uma
 * nota ou uma referência cruzada cortam o trecho. Sem a marca, o código é o de
 * sempre (os pedaços só se juntam).
 */
function comOsIdiomas(lista: Trecho[], partes: string[]): string {
  let saida = "";
  for (let i = 0; i < lista.length; ) {
    const a = lista[i];
    const idioma = ehTexto(a) ? a.idioma : undefined;
    if (!idioma) {
      saida += partes[i++];
      continue;
    }
    let dentro = "";
    for (; i < lista.length; i++) {
      const b = lista[i];
      if (!ehTexto(b) || b.idioma !== idioma) break;
      dentro += partes[i];
    }
    const d = idiomaDoApud(idioma);
    saida += `#text(lang: ${texto(d.lang)}${d.region ? `, region: ${texto(d.region)}` : ""})[${dentro}]`;
  }
  return saida;
}

/** As marcas dos termos do índice num texto (3n-2b), pela posição do último pedaço de cada ocorrência. */
function marcasDosTermos(trechos: Trecho[], etiquetas: Map<string, string>): Map<number, string> {
  const saida = new Map<number, string>();
  for (const [i, o] of ocorrenciasNoTexto(trechos)) {
    const etiqueta = etiquetaDaOcorrencia(etiquetas, o);
    if (etiqueta) saida.set(i, `#metadata(none)<${etiqueta}>`);
  }
  return saida;
}

/**
 * Uma nota do Apud (14d): numerada, uma nota de rodapé com a forma das notas
 * da pessoa (o mesmo #show footnote.entry), colada na palavra de antes, como a
 * chamada sobrescrita (o espaço que a pessoa deixou antes da citação sai); sem
 * número, o conteúdo no lugar (dentro da nota da pessoa, num título).
 */
function notaDoApudParaTypst(nota: NotaMontada, e: Escrita): string {
  const conteudo = conteudoParaTypst(pedacosDaNota(nota, e.referenciasDasNotas, (n) => numeroDeOutraNota(n, e)));
  if (nota.numero === undefined) return conteudo;
  const latina = nota.latina && e.formaDasNotas.latinas ? { ...nota.latina, conteudo: conteudoParaTypst(pedacosDaLatina(nota)!) } : undefined;
  return `#h(0pt, weak: true)${notaParaTypst(nota.numero, conteudo, e, { latina })}`;
}

/** O número de outra nota no "ref." (14d-2) que o Typst conta, quando a numeração recomeça (um marcador, trocado em conteudoParaTypst). */
const MARCA_DO_NUMERO = "\uE000";

function numeroDeOutraNota(n: number, e: Escrita): PedacoDaLista {
  if (e.formaDasNotas.lugar !== "pe") return { texto: String(e.notasDeFim.numeros.get(n) ?? n) };
  return { texto: e.formaDasNotas.numeracao === "continua" ? String(n) : `${MARCA_DO_NUMERO}${n}` };
}

function conteudoParaTypst(pedacos: PedacoDaLista[]): string {
  return pedacos
    .map((p) => (p.texto.startsWith(MARCA_DO_NUMERO) ? `#context counter(footnote).at(<${etiquetaDaNota(Number(p.texto.slice(1)))}>).first()` : pedacoDaListaParaTypst(p)))
    .join("");
}

/** A etiqueta de uma nota (14d-2), pelo número do motor: a das notas da pessoa e a das do Apud. */
const etiquetaDaNota = (n: number) => `apud-nota-${n}`;

/**
 * Uma nota (da pessoa ou do Apud), no pé da página ou no fim (14d-2). Com as
 * latinas ou o "ref." que o Typst conta, ela leva a etiqueta `<apud-nota-N>`
 * (numa marca vazia logo depois, para a nota da pessoa com "só esta" manter a
 * dela). A latina sai pela página: `apud-latina-nota` no pé, `apud-latina` no fim.
 */
function notaParaTypst(numero: number, conteudo: string, e: Escrita, extra: { propria?: string; latina?: { depende: number; outras: number[]; conteudo: string } }): string {
  const forma = e.formaDasNotas;
  const marca = forma.etiquetas ? `#metadata(none)<${etiquetaDaNota(numero)}>` : "";
  const latina = extra.latina;
  const comALatina = (funcao: string) =>
    `#${funcao}(<${etiquetaDaNota(latina!.depende)}>, (${latina!.outras.map((o) => `<${etiquetaDaNota(o)}>, `).join("")}), [${latina!.conteudo}], [${conteudo}])`;
  if (forma.lugar === "pe") {
    const nota = latina ? comALatina("apud-latina-nota") : `#footnote[${conteudo}]${extra.propria ? `<${extra.propria}>` : ""}`;
    return `${nota}${marca}`;
  }
  const fim = e.notasDeFim;
  const n = ++fim.contagem;
  fim.numeros.set(numero, n);
  const corpo = latina ? comALatina("apud-latina") : conteudo;
  fim.entradas.push(`#apud-nota-de-fim(${texto(String(n))}, ${extra.propria ? texto(extra.propria) : "none"}, [${corpo}${marca}])`);
  return `#super[${n}]`;
}

/** Um pedaço de texto com as marcas (sobrescrito, itálico, negrito). */
function textoComMarcas(t: TrechoDeTexto): string {
  let s = escaparTexto(t.texto);
  const m = t.marcas ?? [];
  if (m.includes("sobrescrito")) s = `#super[${s}]`;
  if (m.includes("italico")) s = `#emph[${s}]`;
  if (m.includes("negrito")) s = `#strong[${s}]`;
  return s;
}

/** Só texto com marcas, sem citações nem notas (a errata, as listas de siglas e de símbolos). As pontas em branco saem. */
function soTextoParaTypst(trechos: TrechoDeTexto[]): string {
  const copia = trechos.map((t) => ({ ...t }));
  if (copia.length) {
    copia[0].texto = copia[0].texto.replace(/^\s+/, "");
    copia[copia.length - 1].texto = copia[copia.length - 1].texto.replace(/\s+$/, "");
  }
  return comOsIdiomas(copia, copia.map(textoComMarcas));
}
