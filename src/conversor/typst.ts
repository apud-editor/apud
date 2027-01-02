// O conversor: junta o texto do trabalho (blocos) com o modelo da norma e
// escreve o código Typst, que o motor Typst transforma em páginas.
//
// Todas as medidas vêm do modelo (margens, fonte, entrelinhas, recuos, títulos,
// listas, número de página), lidas na árvore de elementos (versão 2, etapa 1c):
// cada valor é o do elemento ou, se ele não diz, o do elemento de cima. Desde a
// 6a-1 (decisão 33), a leitura é a da forma resolvida (src/forma/), a mesma que
// o conversor do Word lê; aqui ficam só os valores escritos em Typst. Nada de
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
  tituloNaLista,
  textoSimples,
  ehCitacao,
  ehNota,
  ehParteDepoisDoTexto,
  ehFormula,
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
  type Algoritmo,
  type Bloco,
  type CitacaoLonga,
  type Codigo,
  type Excecoes,
  type FaixasDaFolha,
  type FolhaEmFaixas,
  type Documento,
  type Figura,
  type Ilustracao,
  type FiguraComPartes,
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
  type ReferenciaCruzada,
  type TrechoDeFormula,
  type Equacao,
  type TipoDeTrabalho,
  type NivelDeTitulo,
  type Tabela,
  type Paragrafo,
  type Titulo,
  type Resumo,
  type Trecho,
  type TrechoDeTexto,
  type TrechoDoTitulo,
  type ReferenciaDaObra,
} from "../documento/modelo";
import { caminhosDasImagens, ehPaginaInteira, imagensDoTrabalho, larguraDaFigura, PNG_EM_BRANCO, pontoDaCitacaoLonga } from "./elementos";
import {
  tituloEmOutroIdiomaNaFolha,
  type MembroNaFolha,
  type PedacoDaPeca,
  dadosParaAsPropriedades,
  tituloDasPropriedades,
} from "../forma/pecas";
import {
  cabecalhoComTituloCurto,
  paginaDeTituloPropria,
  sobrenomeNoCabecalho,
  linhasDaErrata,
  palavrasChave,
  rotulosDoResumo,
  tituloCurtoDoTrabalho,
  type TituloCurto,
  type ElementoDaAbertura,
} from "../forma/abertura";
import { alinhamentosPorCelula, chaveDaCelula, juncoesPorCelula, larguraDaTabela, mapaDaGrade, temGradeDaTabela } from "../documento/tabela";
import { metadesDaCelula, numerosDaTabela, sinalDecimalDoIdioma, type Metade, type SinalDecimal } from "../documento/numero-na-celula";
import { semEspaco } from "../modelos/valores";
import { enderecoQueAbre } from "../documento/texto-limpo";
import { enderecosNoTexto, pontosDeQuebra } from "./enderecos";
import { emPontos, PONTOS_POR_CM, formaResolvida, LINHA_SIMPLES, mesmaMedida, SEM_RECUO, type FormaResolvida, type Medida } from "../forma";
import { espacosDosParagrafos as espacosDaForma, formaDoParagrafo, linhasEmVolta, type LinhasEmVolta, mesmaFormaDoParagrafo, type FormaDoParagrafo } from "../forma/texto";
import { NIVEIS, type FormaDoNivel } from "../forma/titulos";
import type { FormaDaCitacaoLonga } from "../forma/citacoes";
import { larguraDaArea, type FormaDaLegenda, type FormaDasIlustracoes, type FormaDaTabela } from "../forma/ilustracoes";
import { formaDeitada, formaDeUmaColuna } from "../forma/pagina-deitada";
import type { FormaDaLista } from "../forma/listas";
import { AJUDA_DO_ALGORITMO, ajudasDoAlgoritmo, alturaPorCima, NUMEROS_DOS_PASSOS, passosDoAlgoritmo } from "../algoritmo/typst";
import { linhasDoAlgoritmo } from "../modelos/algoritmo";
import { ajudasDoCodigo, ALTURA_DA_LINHA, blocoDeCodigo, NUMEROS_DAS_LINHAS, tamanhoDoCodigo, trechoDeCodigo } from "../codigo/typst";
import { letrasDoTrabalho } from "../forma/letras-do-trabalho";
import { LATIN_MODERN, LATIN_MODERN_DE_12, letraDoApud, nomeNoTypst } from "../forma/letras";
import type { FormaDasNotas } from "../forma/notas";
import type { FormaDaBanca, FormaDaNotaDoAutor } from "../forma/folhas";
import { avisoDoBlocoQueNaoSai, BLOCOS_DO_TYPST, type AvisoDoConversor } from "../forma/blocos";
import { elementosQueSaem, levaNumeroNasLinhas, paginasDaAbertura } from "../forma/folhas-da-abertura";
import { comTexto, textoDe } from "../documento/lista";
import { ehCapitulo, tituloDoComecoDe } from "../documento/titulo-do-comeco";
import { semEspacosNasPontas, temAparencia, tituloPorExtensoEmTrechos, trechosDoTitulo } from "../documento/titulo-com-forma";
import { folhaArrumada, tituloESubtitulo, type PecaVisivel, type TrechoDaFolha } from "../forma/folha-em-faixas";
import { paginaImpressa, paginaNaoContadaSai, type LugarDoNumero, type ParteDaNumeracao } from "../forma/pagina";
import { emMaiusculas, type FormaDoTitulo } from "../modelos/titulos";
import { blocosDentroDeParte, correNoParagrafo, finalQueFalta, formasDosTitulos, titulosAntesDasTabelas, numeroETexto as numeroDoTituloNoPercurso, semAsSecoesNumeradas, semEspacoNoFim, semOFinal, temConteudo } from "../percurso/titulos";
import { perfilDeCitacoes } from "../modelos/ponte";
import { idiomaDoApud, palavraNoIdioma } from "../modelos/idiomas";
import {
  entraNaListaDeIlustracoes,
  marcasDasTabelas,
  numerarIlustracoes,
  tituloDaListaNoModelo,
  type ListaDaIlustracao,
  type NumeroDaIlustracao,
} from "../modelos/ilustracoes";
import { alvosDoTrabalho, semOAlvo, type BlocoApontado } from "../modelos/alvos";
import { fechoDoRotulo, nomePedeParenteses, type NumeroDoEnunciado } from "../modelos/enunciados";
import { noFimDoTrabalho } from "../percurso/no-fim";
import { prepararEnunciados, ultimoTextoDaLista, ultimoTextoDoBloco, type PapelNoEnunciado } from "../percurso/enunciados";
import { formaDasEquacoes, numerarEquacoes, numeroNaEquacao, paragrafoAntesDaEquacao, semRecuoDepoisDaEquacao, type FormaDasEquacoes, type NumeroDaEquacao } from "../modelos/equacoes";
import { codigoInteiro, formulaVazia, lerFormula, semCifroes, type FormulaEscrita, type FormulaLida } from "../equacoes/ler";
import { formulaEmTexto } from "../equacoes/texto";
import { AJUDA_DA_FORMULA_INTEIRA, ajudaDaEquacao, ajudaDaFormulaInteira, ajudasDaFormula, parteNaLinha, celulaDaEquacao, codigoComoTexto, codigoNoTitulo, ajudaDaFormulaNaFrase, formulaAlta, formulaNaFrase } from "../equacoes/typst";
import { escreverFormula, umaLinha } from "../equacoes/latex";
import { arranjoDasPartes, proporcao, type ArranjoDasPartes } from "../forma/figura-com-partes";
import { letraNaFigura } from "../modelos/partes-da-figura";
import { ajudasDasFiguras, marcaDaCitada, marcaDaFigura, marcaDoCapitulo, SAIAM_AS_FIGURAS, MEDIDA_DOS_LUGARES, NO_TEXTO, POR_CIMA_DAS_COLUNAS } from "./lugar-das-figuras";
import { letrasDasPartes, type LetraDaParte } from "../documento/partes";
import { entradasDoIndice, etiquetaDaOcorrencia, etiquetasDoIndice, ocorrenciasNoTexto, type EntradaDoIndice } from "../documento/indice";
import type { ModeloResolvido } from "../modelos/tipos";
import { comAsCitacoesProntas, criarMotor, type CitacaoMontada, type Motor, type Pedaco } from "../citacoes/motor";
import { enfaseNosParagrafos, posicionarEnfase } from "../citacoes/enfase";
import type { ListaPronta, ListasProntas, PedacoDaLista, ReferenciaPronta } from "../citacoes/lista";
import { blocosDasListas, comAsMudancas, mudancasDoBloco, referenciaDoBloco, referenciasDasNotas } from "../citacoes/lista-a-mao";
import { pedacosDaLatina, pedacosDaNota, type NotaMontada, type ReferenciasDasNotas } from "../citacoes/notas";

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
  /**
   * 6a-1 (decisão 33): chamada para cada bloco que este conversor não sabe
   * escrever (um tipo novo, como as equações de depois da V2). O bloco não sai,
   * e a exportação continua.
   */
  avisar?: (aviso: AvisoDoConversor) => void;
}

/** A marca de cada bloco (o valor é a posição do bloco no texto) e a lista de onde elas ficaram. */
export const MARCA_DO_BLOCO = "apud-bloco";
/** O sinal que fecha um título que corre no parágrafo (APA: o ponto), que o sumário esconde (6c). */
const MARCA_DO_FINAL = "apud-final";
export const MARCA_DAS_POSICOES = "apud-posicoes";
/** Só na Prévia (R8d, linha 61): o número impresso em cada folha, onde ele sai, e a lista deles (folha, número). */
const MARCA_DO_NUMERO_DA_FOLHA = "apud-numero-da-folha";
export const MARCA_DOS_NUMEROS = "apud-numeros";

function numero(n: number): string {
  return String(Math.round(n * 1000) / 1000);
}

/** Uma medida da forma resolvida para o Typst: "1.25cm", "12pt". Zero sai como "0pt". */
function medidaTypst(m: Medida): string {
  return m.numero === 0 ? "0pt" : `${numero(m.numero)}${m.unidade}`;
}

/**
 * O código do idioma para o Typst (hifenização, aspas): "pt-BR" → lang "pt",
 * region "BR". Undefined quando o código não é de um idioma (o "Outro
 * idioma…" da etapa 3j, ou um código estragado): o resumo fica com o idioma
 * do trabalho.
 */
export function idiomaParaTypst(idioma: string): { lang: string; region?: string } | undefined {
  const [lang, region] = idioma.split(/[-_]/);
  if (!/^[a-z]{2,3}$/i.test(lang ?? "") || (region !== undefined && !/^[a-z]{2}$/i.test(region))) return undefined;
  return { lang: lang.toLowerCase(), ...(region ? { region: region.toUpperCase() } : {}) };
}

/**
 * A fonte pedida e outra com as mesmas medidas, para quando a pedida não estiver instalada. A Latin Modern (R22) vem com
 * o Apud: a Liberation Serif só entra nos sinais que ela não tem (as letras gregas, "≤").
 */
function fontes(familia: string, tamanho: Medida | string): string {
  const parecidas: Record<string, string> = {
    "times new roman": "Liberation Serif",
    georgia: "Gelasio",
    arial: "Liberation Sans",
    calibri: "Carlito",
    aptos: "Liberation Sans",
  };
  const reserva = parecidas[familia.toLowerCase()] ?? "Liberation Serif";
  return `(${texto(nomeNoTypst(familia, typeof tamanho === "string" ? Number.parseFloat(tamanho) : emPontos(tamanho)))}, ${texto(reserva)})`;
}

/**
 * R27o-3: onde a letra muda de tamanho, a Latin Modern muda de desenho (o de 10 ou o de 12 pt, `LATIN_MODERN_DE_12`): o que
 * se acrescenta ao `text(size: …)`. Nas outras letras, nada.
 */
const comODesenho = (familia: string, tamanho: Medida | string): string => (letraDoApud(familia) === LATIN_MODERN ? `, font: ${fontes(familia, tamanho)}` : "");

/**
 * As regras do trabalho que usa a Latin Modern (R27o-3). O desenho de 12 não tem o negrito com itálico, e o Typst, sem ele, usa o
 * negrito reto, calado: ali, e nos sobrescritos e subscritos (que são pequenos), vale o de 10. O `strong` passa a pôr o peso, e não a somá-lo, e o
 * `emph`, o estilo (o itálico dentro do itálico volta a ser reto), para a regra enxergar os dois.
 */
const REGRAS_DA_LATIN_MODERN = [
  `#let apud-no-desenho-de-10(it) = context if text.font.at(0) == ${texto(LATIN_MODERN_DE_12.noTypst.toLowerCase())} { set text(font: ${`(${texto(LATIN_MODERN.noTypst)}, "Liberation Serif")`}); it } else { it }`,
  `#set strong(delta: 0)`,
  `#show strong: set text(weight: "bold")`,
  `#show emph: it => context { set text(style: if text.style == "italic" { "normal" } else { "italic" }); it.body }`,
  `#show text.where(weight: "bold", style: "italic"): apud-no-desenho-de-10`,
  `#show super: apud-no-desenho-de-10`,
  `#show sub: apud-no-desenho-de-10`,
];

/**
 * A forma de todo sobrescrito, em cada letra (R27o-2): a nota, a citação, a afiliação e o que a pessoa escreve. O Typst, sozinho,
 * usa o desenho pronto da letra quando ela o tem, e a Times e a Arial só têm o do 4 ao 9: as notas 4 a 9 saíam menores e mais
 * baixas que a 1 e a 10. Aqui, a altura e o tamanho são sempre os do 1, do 2 e do 3 de cada letra. Na Times, na Arial e na
 * Latin Modern (e na sem serifa dela) são os que a letra pede; a Calibri e a Georgia tinham os dez desenhos prontos, e as medidas são as deles (na
 * Georgia, com os algarismos da mesma altura, e não os de texto, que sobem e descem).
 */
const SOBRESCRITO_DAS_LETRAS: Record<string, { subida: number; tamanho: number; algarismosIguais?: true }> = {
  "times new roman": { subida: 0.453, tamanho: 0.65 },
  arial: { subida: 0.477, tamanho: 0.65 },
  aptos: { subida: 0.477, tamanho: 0.65 },
  calibri: { subida: 0.424, tamanho: 0.536 },
  georgia: { subida: 0.367, tamanho: 0.69, algarismosIguais: true },
  "latin modern": { subida: 0.35, tamanho: 0.6 },
  "latin modern sans": { subida: 0.35, tamanho: 0.6 },
};

const sobrescritoDaLetra = (familia: string) => SOBRESCRITO_DAS_LETRAS[(letraDoApud(familia)?.nome ?? familia).trim().toLowerCase()];

/** As regras do sobrescrito de uma letra; uma que o Apud não conhece usa as medidas dela, sem o desenho pronto. */
function regrasDoSobrescrito(familia: string): string[] {
  const s = sobrescritoDaLetra(familia);
  if (!s) return [`set super(typographic: false)`];
  return [`set super(typographic: false, baseline: -${numero(s.subida)}em, size: ${numero(s.tamanho)}em)`, ...(s.algarismosIguais ? [`show super: set text(number-type: "lining")`] : [])];
}

/**
 * As propriedades do PDF (título e, no PDF/A, os autores). No PDF comum, o nome
 * do trabalho, como sempre. No PDF/A (6e), o título que a pessoa escreveu nos
 * Dados, com o subtítulo, e os autores (menos na versão sem identificação, R18a); a data o Typst põe sozinho (a da montagem).
 */
export function propriedadesDoPdf(doc: Documento, opcoes: OpcoesDoConversor): string {
  const campos: string[] = [];
  const nome = tituloDasPropriedades(doc, opcoes.titulo);
  const titulo = opcoes.paraPdfa ? [doc.dados.titulo, doc.dados.subtitulo].map((t) => t?.trim()).filter(Boolean).join(": ") || nome : nome;
  if (titulo) campos.push(`title: ${texto(titulo)}`);
  const autores = opcoes.paraPdfa ? dadosParaAsPropriedades(doc).autores.map((a) => a.trim()).filter(Boolean) : [];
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
  /** Os níveis que o sumário do trabalho mostra (sem sumário, nenhum): o título que corre no parágrafo entra nele (6c). */
  noSumario: Set<NivelDeTitulo>;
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
  /** 6a-1: a forma resolvida do modelo (forma/), de onde vêm os valores. */
  forma: FormaResolvida;
  /** A forma do parágrafo nas regras gerais (a do Texto). Um parágrafo diferente sai com a própria. */
  formaDoTexto: FormaDoParagrafo;
  /** O número, a página nova e as maiúsculas de cada título do texto (os vazios não contam). */
  formasDosTitulos: Map<Bloco, FormaDoTitulo>;
  /**
   * 3n-2c (ideia 15): o espaço em cima e embaixo de cada parágrafo do texto que
   * tem espaço antes ou depois (ou vem depois de um que tem). Sem nenhum, o
   * parágrafo sai como antes.
   */
  espacosDosParagrafos: Map<Bloco, { acima: string; abaixo: string; sobra?: number }>;
  /** R6k-3: o espaço da linha em volta dos parágrafos e das listas de letra própria, em pontos (forma/texto.ts). */
  linhasEmVolta: Map<Bloco, LinhasEmVolta>;
  /**
   * Os títulos com destaque próprio ("só este": destaque ou maiúsculas) e a
   * etiqueta de cada um, para o sumário mostrá-los como saem no texto (etapa 3d).
   */
  titulosComDestaque: Map<Bloco, string>;
  /** Os títulos, apêndices e anexos que uma referência cruzada aponta e a etiqueta de cada um (R23): é por ela que o link acha o título. */
  etiquetasDasSecoes: Map<Bloco, string>;
  /** As notas com "só esta" e a etiqueta de cada uma (etapa 3d). */
  notasComExcecao: Map<NotaDeRodape, string>;
  /** O número de cada figura e tabela, na ordem do texto (modelos/ilustracoes.ts, a mesma conta do editor). */
  numeros: Map<Bloco, NumeroDaIlustracao>;
  /** R27c: o que cada bloco é no enunciado dele, e a marca do rótulo ou do item que alguém aponta. */
  enunciados: Map<Bloco, PapelNoEnunciado>;
  /** R27d-1: a marca de cada linha de código que uma referência aponta. */
  linhasDosCodigos: Map<Bloco, Map<number, string>>;
  etiquetasDosEnunciados: Map<BlocoApontado | ItemDeLista, string>;
  /** O número de cada equação em linha própria e a marca dela (R27a-1). */
  equacoes: Map<Bloco, NumeroDaEquacao & { marca: string }>;
  formaDasEquacoes: FormaDasEquacoes;
  /** Os parágrafos sem o recuo da primeira linha por virem logo depois de uma equação (R27a-2). */
  semRecuo: Set<Bloco>;
  /** R27o-3: o parágrafo logo antes de uma equação, com a marca dela, quando o espaço é como no LaTeX. */
  antesDaEquacao: Map<Bloco, string>;
  /** O sinal decimal do idioma do trabalho: por ele se alinha a célula "Pela vírgula" (R27e-2). */
  sinalDecimal: SinalDecimal;
  /** Quantos títulos há logo acima de cada tabela (R27o-7): eles ficam na página dela. */
  titulosAntesDaTabela: Map<Bloco, number>;
  /** O nome da marca de cada tabela, sem repetir (`marcasDasTabelas`). */
  marcasDasTabelas: Map<Bloco, string>;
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
  /** O título do trabalho no começo do texto (R14h): fora do sumário e do cabeçalho, e não é um capítulo. */
  doComeco: Titulo | undefined;
  /** O título do trabalho com o subtítulo depois de dois-pontos, como ele sai no começo do texto. */
  tituloDoTrabalho: string;
  /** Ele tem aparência (R27e-3): os índices dele não mudam de letra nas maiúsculas, como na capa. */
  tituloComAparencia: boolean;
  /** O tipo do trabalho, para a página nova "menos em artigo" da lista de referências. */
  tipoDoTrabalho: TipoDeTrabalho;
}

/** A forma das figuras e tabelas, lida do modelo. */
interface Ilustracoes {
  /** "Figura 1" com o destaque do número; o título com o dele, na mesma linha (com o separador) ou na de baixo. */
  destaqueDoNumero: (x: string) => string;
  destaqueDoTitulo: (x: string) => string;
  tituloNaLinhaDeBaixo: boolean;
  /** As linhas de baixo do título sob a primeira letra dele (R27o-3). */
  linhasSobOTitulo: boolean;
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
  /** Vazio, a nota começa direto no texto dela (R27o-7). */
  rotuloDaNota: string;
  /** A nota segue o título, na mesma linha (R27o-7). */
  notaNoTitulo: boolean;
  /** Espaço antes e depois da figura ou tabela. */
  fora: string;
  foraDepois: string;
  centralizada: boolean;
  /** O tamanho da letra dentro da tabela, só quando é diferente do Texto (etapa 3d). */
  tamanhoDaTabela?: string;
  /** A tabela que cabe numa página não se parte (R27o-7). */
  curtaInteira: boolean;
  /** Tamanho e espaço da fonte e da nota (ABNT: fonte menor, espaço simples). */
  tamanhoDoRodape: string;
  entreDoRodape: string;
  entreDoCorpo: string;
  /** Espaço de cima e de baixo de cada célula: o espaçamento do corpo dividido entre as duas bordas. */
  respiroDaCelula: string;
  fios: boolean;
  alinhar: boolean;
  /** O texto do cabeçalho em negrito (R27o-3). */
  cabecalhoEmNegrito: boolean;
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

/** A legenda (o lugar e os alinhamentos, forma/ilustracoes.ts) para o Typst. */
function legendaTypst(l: FormaDaLegenda): Pick<Ilustracoes, "identificacaoEmbaixo" | "alinharIdentificacao" | "alinharFonte"> {
  return {
    identificacaoEmbaixo: l.identificacaoEmbaixo,
    alinharIdentificacao: ALINHAMENTO_DA_LEGENDA[l.alinhamentoDaIdentificacao] ?? "left",
    alinharFonte: ALINHAMENTO_DA_LEGENDA[l.alinhamentoDaFonte] ?? "left",
  };
}

/** Escreve o código Typst do trabalho. */
export function documentoParaTypst(original: Documento, modeloDoTrabalho: ModeloResolvido, opcoes: OpcoesDoConversor = {}): string {
  // 3n-3a: o texto todo no idioma do trabalho (as palavras do modelo pela tabela do idioma; em português, o próprio modelo).
  // 6a-1: a forma resolvida do modelo, já no idioma do trabalho (3n-3a; em português, o próprio modelo).
  const forma = formaResolvida(modeloDoTrabalho, original.dados.idioma);
  const modelo = forma.modelo;
  // R27c: o rótulo de cada enunciado é, daqui em diante, um parágrafo; quem segue a ordem das citações lê o original.
  const enunciados = prepararEnunciados(textoDe(original), modelo, noFimDoTrabalho(textoDe(original), modelo)?.todas);
  const doc = enunciados.numeros.length || original.blocos.some((b) => b.tipo === "enunciado") ? comTexto(original, enunciados.blocos) : original;
  const idioma = idiomaDoApud(doc.dados.idioma);
  const k = forma.texto.entrelinha;
  const entre = `${numero((k - 1) * LINHA_SIMPLES)}em`;
  const passo = `${numero(k * LINHA_SIMPLES)}em`;
  const justificado = forma.texto.alinhamento === "justificado";
  const fonte = { familia: forma.texto.fonte, tamanho: medidaTypst(forma.texto.tamanho) };
  const margens = {
    esquerda: medidaTypst(forma.pagina.margens.esquerda),
    superior: medidaTypst(forma.pagina.margens.superior),
    direita: medidaTypst(forma.pagina.margens.direita),
    inferior: medidaTypst(forma.pagina.margens.inferior),
  };

  const linhas: string[] = [];
  const l = (s = "") => linhas.push(s);
  // R3g-1: o texto (a lista do trabalho depois da Abertura); os índices dos blocos são os do texto, como no editor.
  const doTexto = textoDe(doc);
  // R27o-7: as figuras e as tabelas que saem no fim do trabalho. O texto em volta se escreve como se elas não estivessem ali.
  const noFim = noFimDoTrabalho(doTexto, modelo);
  const docSemElas = noFim ? comTexto(doc, doTexto.filter((b) => !noFim.todas.has(b))) : doc;
  const originalSemElas = noFim ? textoDe(original).filter((b) => !noFim.todas.has(b)) : textoDe(original);
  // Figuras e tabelas: o número de cada uma, na ordem do texto (etapa 3g). Uma lista sem nada não sai.
  const numeros = numerarIlustracoes(doTexto, modelo);
  // As equações em linha própria (R27a-1): o número e a marca de cada uma.
  const equacoes = new Map(numerarEquacoes(textoDe(original), modelo).map((n, k) => [n.bloco as Bloco, { ...n, marca: `apud-equacao-${k + 1}` }]));
  const elementos = elementosQueSaem(doc, modelo);
  // ABNT: o número só aparece a partir da primeira folha do texto. APA: desde a página de título.
  const esconderAteOTexto = elementos.length > 0 && forma.pagina.numeroSoNoTexto;
  const id = modelo.identificacao;

  l(`// Gerado pelo Apud com o modelo ${id.nome}${id.versao ? ` ${id.versao}` : ""}, revisão ${id.revisao}.`);
  const propriedades = propriedadesDoPdf(doc, opcoes);
  if (propriedades) l(propriedades);
  // Antes da página: o cabeçalho também pode ter um sobrescrito.
  for (const regra of regrasDoSobrescrito(fonte.familia)) l(`#${regra}`);
  if (letrasDoTrabalho(doc, forma).some((f) => letraDoApud(f) === LATIN_MODERN)) for (const regra of REGRAS_DA_LATIN_MODERN) l(regra);

  // Página e número de página
  const impressa = forma.pagina.impressa;
  const numeracao = forma.pagina.numeracao;
  // R27o-7: com figuras e tabelas no fim, o número do “ref.” também é o que o Typst conta.
  const formaDasNotas = noFim && forma.notas.ref ? { ...forma.notas, etiquetas: true } : forma.notas;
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
  const tamanhoDoNumero = medidaTypst(forma.pagina.tamanhoDoNumero);
  const letraDoNumero = `${tamanhoDoNumero}${comODesenho(fonte.familia, tamanhoDoNumero)}`;
  // Etapa 3k-1a: a numeração em partes. Cada parte tem os algarismos e o lugar dela (as duas costumam ser
  // iguais, e então o código é um só). Em frente e verso, o número da página par (o verso) fica do outro lado;
  // a paridade é a da folha de papel (a mesma das margens interna e externa).
  const sobrenome = sobrenomeNoCabecalho(modelo, doc.dados, doc.semIdentificacao);
  const numeroDaParte = (p: ParteDaNumeracao) => {
    // R27o-8: a página sem número (e o verso dela também); a contagem corre, e o sumário a mostra.
    if (p.lugar.vertical === "nenhum") return "none";
    const frente = placeDoNumero(lugarDoNumero(p.lugar, margens.direita), letraDoNumero, p.formato, sobrenome, !!opcoes.marcarBlocos);
    if (!numeracao.lugarNoVerso) return frente;
    return `if calc.odd(here().page()) { ${frente} } else { ${placeDoNumero(lugarDoNumero(numeracao.lugarNoVerso, margens.direita), letraDoNumero, p.formato, sobrenome, !!opcoes.marcarBlocos)} }`;
  };
  const noTexto = `i.len() == 0 or here().page() >= i.first().location().page()`;
  const naParteDoTexto = numeroDaParte(numeracao.texto);
  const naParteDeAntes = numeroDaParte(numeracao.antesDoTexto);
  const duasPartes = elementos.length > 0 && !esconderAteOTexto && naParteDeAntes !== naParteDoTexto;
  const soONumero = duasPartes ? `if ${noTexto} { ${naParteDoTexto} } else { ${naParteDeAntes} }` : naParteDoTexto;
  // Etapa 3h: o título curto no cabeçalho (APA profissional), na altura do número, do lado oposto.
  const cabecalho = cabecalhoParaTypst(doc, forma, margens.esquerda);
  const comNumeroNoCabecalho = cabecalho ? `{ ${soONumero}; ${cabecalho} }` : soONumero;
  // A capa que não conta (ABNT) não leva número, mesmo quando o número aparece desde a primeira página contada.
  const capaSemNumero = !esconderAteOTexto && !numeracao.contarACapa && elementos.some((el) => el.tipo === "capa");
  const comACapa = capaSemNumero ? `{ if here().page() > 1 { ${comNumeroNoCabecalho} } }` : comNumeroNoCabecalho;
  // Etapa 3k-2: a ficha catalográfica que não conta também não leva número (antes, repetia o da página de antes),
  // quando o número aparece desde a primeira página contada. Na ABNT padrão o número só aparece no texto, e nada muda.
  const fichaSemNumero =
    !esconderAteOTexto && elementos.some((el) => el.tipo === "fichaCatalografica") && paginaNaoContadaSai(modelo, forma.abertura.ficha.contada);
  // 3n-1b: a página em branco (a do texto que não mostra o número e a solta da Abertura) e a folha que separa os
  // apêndices ou os anexos sem o número usam a mesma marca da ficha.
  const separaSemNumero = (["apendice", "anexo"] as const).some((tipo) => {
    if (!doTexto.some((b) => b.tipo === tipo)) return false;
    const folha = forma.depois[tipo].folhaQueSepara;
    return folha !== null && !folha.numeroAparece;
  });
  const comPaginaSemNumero =
    fichaSemNumero ||
    separaSemNumero ||
    doTexto.some((b) => b.tipo === "paginaEmBranco" && !b.mostrarNumero) ||
    elementos.some((el) => el.tipo === "paginaEmBranco");
  const numeroDaPagina = comPaginaSemNumero ? `{ if query(<${ETIQUETA_SEM_NUMERO}>).all(x => x.location().page() != here().page()) { ${comACapa} } }` : comACapa;
  // 3n-1a (ideia 25): a imagem de fundo do modelo, atrás do texto.
  const fundo = imagemDeFundo(doc, forma, margens, elementos.some((el) => el.tipo === "capa"));
  if (fundo) l(`  background: ${fundo},`);
  // R27d-1: os números das linhas dos códigos saem na mesma camada, para não irem junto de quem copia o código do PDF.
  // R27d-2: os dos algoritmos também.
  const comLinhasNumeradas = doTexto.some((b) => b.tipo === "codigo" && b.numerarLinhas);
  const comPassosNumerados = doTexto.some((b) => b.tipo === "algoritmo" && !b.semNumeros);
  if (comLinhasNumeradas || comPassosNumerados) {
    const antes = esconderAteOTexto || duasPartes ? `let i = query(<apud-texto>); ` : "";
    l(`  foreground: context { ${[...(comLinhasNumeradas ? [NUMEROS_DAS_LINHAS] : []), ...(comPassosNumerados ? [NUMEROS_DOS_PASSOS] : [])].join("; ")}; ${antes}${esconderAteOTexto ? `if ${noTexto} { ${numeroDaPagina} }` : numeroDaPagina} },`);
  } else if (esconderAteOTexto) {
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
    `#set text(font: ${fontes(fonte.familia, fonte.tamanho)}, size: ${fonte.tamanho}, lang: ${texto(idioma.lang)}${idioma.region ? `, region: ${texto(idioma.region)}` : ""}, top-edge: 0.8em, bottom-edge: -0.35em, hyphenate: false, overhang: false)`,
  );
  const recuo = medidaTypst(forma.texto.recuo);
  l(`#set par(justify: ${justificado}, leading: ${entre}, spacing: ${entre}, first-line-indent: (amount: ${recuo}, all: true))`);
  const depoisDasRegrasDoTexto = linhas.length;

  // A etiqueta de cada figura e tabela, quando alguém precisa dela (etapa 3g).
  const comListas = elementos.some((el) => el.tipo === "listaDeIlustracoes" || el.tipo === "listaDeTabelas");
  // Também a referência que só existe numa nota de rodapé (14c): sem a etiqueta, o Typst não acharia o alvo.
  const alvos = alvosDoTrabalho(original, modelo);
  const etiquetas = new Map<Bloco, string>(comListas || alvos.temReferencias ? numeros.map((n, k) => [n.bloco, `apud-ilustracao-${k + 1}`]) : []);
  const formasDosTitulosDoTexto = formasDosTitulos(doc, modelo);
  const dentroDeParte = semAsSecoesNumeradas(blocosDentroDeParte(doc), formasDosTitulosDoTexto);
  const doComeco = tituloDoComecoDe(doc);

  // Títulos
  const comDestaque: Map<Bloco, string> = elementos.some((el) => el.tipo === "sumario") ? titulosComDestaque(doc, forma, doComeco) : new Map();
  const medidas: Medidas = {
    entre,
    passo,
    recuo,
    margens,
    naMesmaLinha: new Set(NIVEIS.filter((n) => forma.titulos.niveis[n - 1].naMesmaLinha)),
    finalNaMesmaLinha: forma.titulos.finalNaMesmaLinha,
    noSumario: new Set(elementos.some((el) => el.tipo === "sumario") ? NIVEIS.filter((n) => n <= forma.abertura.sumario.niveis) : []),
    listas: listasTypst(forma.listas),
    citacaoLonga: citacaoLongaTypst(forma.citacoes.longa, entre, passo),
    ilustracoes: ilustracoesTypst(forma.ilustracoes, entre, passo),
    duasColunas: forma.pagina.colunas.duas,
    modelo,
    forma,
    formaDoTexto: forma.texto,
    formasDosTitulos: formasDosTitulosDoTexto,
    espacosDosParagrafos: espacosDosParagrafos(docSemElas, modelo, entre, passo),
    linhasEmVolta: linhasEmVolta(docSemElas, modelo),
    // As etiquetas só servem ao sumário: sem ele, os títulos saem como antes.
    titulosComDestaque: comDestaque,
    // Um título só aceita uma etiqueta: o que já tem a do sumário é achado por ela.
    etiquetasDasSecoes: new Map([...alvos.secoesApontadas].map(([b, k]) => [b, comDestaque.get(b) ?? `apud-secao-${k}`])),
    notasComExcecao: notasComExcecao(doc),
    numeros: new Map(numeros.map((n) => [n.bloco, n])),
    equacoes,
    formaDasEquacoes: formaDasEquacoes(modelo),
    semRecuo: semRecuoDepoisDaEquacao(originalSemElas, modelo),
    antesDaEquacao: new Map(formaDasEquacoes(modelo).comoNoLatex ? [...paragrafoAntesDaEquacao(originalSemElas)].map(([equacao, p]) => [p, equacoes.get(equacao)!.marca]) : []),
    enunciados: enunciados.papeis,
    linhasDosCodigos: new Map([...alvos.linhasApontadas].map(([b, quais], k) => [b, new Map([...quais].map((i) => [i, `apud-linha-${k + 1}-${i + 1}`]))])),
    etiquetasDosEnunciados: new Map([...alvos.enunciadosApontados].map(([alvo, k]) => [alvo, `apud-enunciado-${k}`])),
    sinalDecimal: sinalDecimalDoIdioma(doc.dados.idioma),
    titulosAntesDaTabela: titulosAntesDasTabelas(docSemElas),
    marcasDasTabelas: marcasDasTabelas(numeros),
    etiquetas,
    letras: letrasDasPartes(doTexto),
    dentroDeParte,
    doComeco,
    tituloDoTrabalho: tituloParaTypst(doc),
    tituloComAparencia: temAparencia(tituloPorExtensoEmTrechos(doc.dados)),
    tipoDoTrabalho: doc.dados.tipo,
  };
  escreverTitulos(l, medidas, doTexto.filter((b): b is Titulo => b.tipo === "titulo"));
  escreverNotas(l, formaDasNotas, justificado, medidas.notasComExcecao, forma.texto.entrelinha, forma.texto.hifenizacao, fonte.familia);
  const fimDasRegrasDasNotas = linhas.length;

  // Itens de lista: o marcador numa coluna, o texto alinhado ao lado.
  l(`#let alinea(recuo, marcador, corpo) = block(above: ${entre}, below: ${entre}, pad(left: recuo, grid(columns: (auto, 1fr), column-gutter: 0.25em, marcador, {`);
  l(`  set par(first-line-indent: 0pt)`);
  l(`  corpo`);
  l(`})))`);
  l();

  const flutuam = figurasQueFlutuam(doTexto, medidas, (r) => alvos.daReferencia(r).alvo?.bloco as Bloco | undefined, (b) => ehCapitulo(b, doComeco) || ehDepoisDoTexto(b), noFim?.todas);

  // As citações são montadas na ordem do texto (algumas regras dependem da primeira citação).
  // Num estilo importado (4a-3b), elas chegam prontas do processador, e cada uma é achada pela própria citação.
  const motor = comAsCitacoesProntas(criarMotor(original, perfilDeCitacoes(modelo)), original, opcoes.citacoes);
  // As imagens do trabalho e a logo que o modelo traz (4a-4).
  const imagens = imagensDoTrabalho(doc, modelo);
  const caminhos = caminhosDasImagens(doc, modelo);
  // A lista de referências sai onde está o primeiro bloco "Lista de referências".
  // Sem o bloco, o PDF sai sem lista (o editor avisa). Um segundo bloco não repete a lista.
  // Desde a 5d-1b, com a lista ao fim de cada capítulo, cada bloco tem a sua (opcoes.listas
  // diz qual sai em cada bloco), e as consultadas à parte saem depois da última.
  const temLista = doTexto.some((b) => b.tipo === "referencias");
  const prontas = opcoes.listas;
  const listaDoBloco = new Map<Bloco, ListaPronta>((prontas?.porBloco ?? []).map((l) => [doTexto[l.bloco], l.lista]));
  // As consultadas à parte saem com o bloco da última lista (ou no primeiro bloco, se não há lista).
  const ondeAsConsultadas = prontas?.consultadas ? doTexto[prontas.porBloco[prontas.porBloco.length - 1]?.bloco ?? doTexto.findIndex((b) => b.tipo === "referencias")] : undefined;
  const jaSairam = new Set<Bloco>();
  const temObras = (b: Bloco) => (listaDoBloco.get(b)?.referencias.length ?? 0) > 0 || (b === ondeAsConsultadas && (prontas?.consultadas?.referencias.length ?? 0) > 0);
  // As referências completas das notas do Apud (14d): como saem na lista, ou montadas sozinhas.
  if (motor.obrasDasNotas.length && !prontas) throw new Error("falta a lista de referências pronta (citacoes/lista.ts) para escrever as notas");
  const marcaDaPrimeira = (x: ReferenciaCruzada | NotaDeRodape) => (flutuam?.citadas.get(x) ?? []).map(marcaDaCitada).join("");
  const escrita: Escrita = {
    motor,
    marcaDaNota: marcaDaPrimeira,
    ...(motor.obrasDasNotas.length ? { referenciasDasNotas: referenciasDasNotas(prontas, doTexto) } : {}),
    semLista: !temLista,
    imagem: (id) => {
      const imagem = imagens.find((im) => im.id === id);
      return imagem ? { imagem, caminho: caminhos.get(id)! } : undefined;
    },
    enfase: forma.citacoes.enfase,
    notas: medidas.notasComExcecao,
    formaDasNotas,
    notasDeFim: { contagem: 0, numeros: new Map(), entradas: [], foraDeOrdem: !!noFim },
    formulasDosTitulos: [],
    ...(doTexto.some((b) => b.tipo === "indice") ? { termos: etiquetasDoIndice(textoDe(original)) } : {}),
    referencia: (r) => {
      const { texto: escrito, alvo } = alvos.daReferencia(r);
      const t = escaparTexto(escrito);
      // A equação sem fórmula não sai e não tem marca. Cada linha da equação tem a sua.
      const daEquacao = alvo && equacoes.get(alvo.bloco)?.marca;
      const doEnunciado = alvo && medidas.etiquetasDosEnunciados.get(alvo.item ?? alvo.bloco);
      const daLinha = alvo?.linhaDoCodigo !== undefined ? medidas.linhasDosCodigos.get(alvo.bloco)?.get(alvo.linhaDoCodigo) : undefined;
      const etiqueta = doEnunciado ? doEnunciado : daLinha ? daLinha : daEquacao ? `${daEquacao}-${alvo.equacao?.linha ?? 0}` : alvo && (medidas.etiquetasDasSecoes.get(alvo.bloco) ?? etiquetas.get(alvo.bloco));
      // Um link para a figura, a tabela ou o título (a etiqueta pode se repetir na tabela que passa de página: vale a primeira).
      return etiqueta ? `${marcaDaPrimeira(r)}#context link(query(<${etiqueta}>).first().location())[${t}]` : t;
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
      // As referências escritas à mão e as movidas (5d-1b) são do bloco, "só esta"; com uma lista em cada bloco, a escrita à mão vai com a obra.
      const mudancas = mudancasDoBloco(b as Extract<Bloco, { tipo: "referencias" }>, blocosDasListas(doTexto), prontas?.umaPorBloco);
      if (lista?.referencias.length) partes.push(listaDeReferencias({ ...lista, referencias: comAsMudancas(lista.referencias, mudancas, prontas!.ordem).referencias }, medidas, { porCapitulo: prontas!.porCapitulo }));
      const consultadas = b === ondeAsConsultadas ? prontas?.consultadas : undefined;
      if (consultadas?.referencias.length) {
        partes.push(listaDeReferencias({ ...consultadas, referencias: comAsMudancas(consultadas.referencias, mudancas, prontas!.ordem).referencias }, medidas, { titulo: forma.referencias.tituloDasConsultadas }));
      }
      return partes.join("\n");
    },
    referenciaDaObra: (b) => {
      const existe = doc.referencias.some((x) => x.id === b.obra);
      if (existe && !prontas?.daObra) throw new Error("falta a referência pronta (citacoes/lista.ts) para escrever o bloco “Referência da obra”");
      const pronta = prontas?.daObra?.[b.obra];
      const { referencia } = referenciaDoBloco(existe ? pronta?.referencias[0] : undefined, b, prontas?.ordem);
      return referencia ? referenciaDaObraParaTypst(referencia, pronta?.recuoDoEstilo ?? false, medidas) : "";
    },
  };
  // 3n-1a (ideia 36): o texto em duas colunas. A troca vem logo depois da última folha inteira da Abertura (o
  // Typst começa a página seguinte já em duas colunas, sem página em branco); o que fica no alto da primeira página
  // do texto (a página de título do artigo, os resumos sem página nova) sai em largura cheia.
  const colunas = forma.pagina.colunas.duas ? `#set page(columns: 2)\n#set columns(gutter: ${medidaTypst(forma.pagina.colunas.espaco)})\n` : "";
  // 3n-1a (ideia 4): a numeração das linhas, do texto em diante, ou desde o título e o resumo (R27o-8).
  const linhasNumeradas = forma.pagina.numeracaoDasLinhas;
  const numerarAsLinhas = linhasNumeradas
    ? `#set par.line(numbering: n => text(size: ${tamanhoDoNumero}${comODesenho(fonte.familia, tamanhoDoNumero)}, weight: "regular", style: "normal")[#n], numbering-scope: "${linhasNumeradas.aCadaPagina ? "page" : "document"}", number-margin: ${linhasNumeradas.lado === "direito" ? "right" : "left"})`
    : "";
  const semNumeroNasNotas = () => {
    // As notas e o filete delas (que o Typst numeraria como uma linha) ficam sem número.
    l(`#show footnote.entry: set par.line(numbering: none)`);
    l(`#set footnote.entry(separator: { set par.line(numbering: none); ${separadorDasNotas(forma.notas)} })`);
  };
  const linhasDesdeAAbertura = !!linhasNumeradas?.desdeAPrimeiraPagina && elementos.some((el) => levaNumeroNasLinhas(el.tipo));
  if (linhasDesdeAAbertura) semNumeroNasNotas();
  if (elementos.length) {
    const { partes, folgaEmbaixo } = aberturaParaTypst(doc, elementos, medidas, escrita, fichaSemNumero, linhasDesdeAAbertura ? numerarAsLinhas : undefined);
    for (const parte of colunas ? comAsColunas(partes, colunas, medidas, folgaEmbaixo) : partes) l(parte);
    // A marca do começo do texto: daqui em diante o número da página aparece (ABNT).
    l(`#metadata("texto") <apud-texto>`);
    // Etapa 3k-1a: o texto pode recomeçar a contagem em 1 (as páginas de antes, em romanos, por exemplo).
    if (numeracao.texto.contagem === "recomeça em 1") l(`#counter(page).update(1)`);
  } else if (colunas) l(colunas);
  if (linhasNumeradas) {
    l(numerarAsLinhas);
    if (!linhasDesdeAAbertura) semNumeroNasNotas();
  }
  // Etapa 3k-1a: em frente e verso, a seção primária (e as partes depois do texto) começa numa página ímpar.
  const paginaNovaDaSecaoPrimaria = impressa.secaoPrimariaEmPaginaImpar ? PAGINA_NOVA_IMPAR : PAGINA_NOVA;
  const marcar = (i: number) => {
    if (opcoes.marcarBlocos) l(`#metadata(${enunciados.indices[i]}) <${MARCA_DO_BLOCO}>`);
  };
  // R23: com a hifenização, só o texto justificado se parte (`auto` é isto no Typst). Ela começa aqui, depois da
  // Abertura; os títulos, as figuras, as tabelas e a epígrafe voltam a ficar inteiros (`semPartir`), e o resumo e as
  // notas de rodapé, que saem fora daqui, a ligam por conta própria.
  if (forma.texto.hifenizacao) {
    l(`#set text(hyphenate: auto)`);
    l(`#show heading: set text(hyphenate: false)`);
    l(`#${MAIUSCULAS_INTEIRAS}`);
  }
  // As notas de fim (14d-2): no fim de cada capítulo, antes do título seguinte de nível 1 (e antes da lista do
  // capítulo, ou do que vem depois do texto); no fim do trabalho, antes da lista de referências (ou do primeiro
  // elemento depois do texto). As que vêm depois (num apêndice) saem no fim.
  const fimDoTrabalho = formaDasNotas.lugar === "trabalho";
  const fecharAsNotasDeFim = () => {
    if (!escrita.notasDeFim.entradas.length) return;
    if (fimDoTrabalho && forma.depois.comecaEmPaginaNova({ tipo: "referencias" }, doc.dados.tipo)) l(paginaNovaDaSecaoPrimaria);
    if (flutuam) l(marcaDoCapitulo(++capitulos));
    l(notasDeFimParaTypst(escrita.notasDeFim.entradas, formaDasNotas.titulo, medidas, !fimDoTrabalho));
    escrita.notasDeFim.entradas = [];
  };
  let notasDoTrabalhoSairam = false;
  /** Quantos capítulos já começaram: a figura que flutua não sai do dela (R27o-4). */
  let capitulos = 0;
  /** Há figura que flutua desde a última página nova: antes de outra figura ou de outro capítulo, ela sai. */
  let flutuou = false;
  // R26a: os blocos deitados que vêm seguidos saem numa página virada (ou em quantas precisarem), numa coluna só. Ela se abre
  // no primeiro bloco dela que sai, depois da página nova que ele peça (a quebra de antes e a da folha ficam uma só), e se
  // fecha depois do último: o que vem embaixo já começa noutra página. Uma folha vazia não sai, como uma linha vazia.
  const medidasDeitadas = doTexto.some((b) => b.deitada) ? medidasDaDeitada(medidas) : medidas;
  let folhaAberta = false;
  // O Espaço no alto de uma página que a folha fez (a dela, ou a que vem depois dela) espera o bloco de baixo: sozinho, ele
  // seguraria uma página em branco.
  let depoisDaFolha = false;
  let espacos: (() => void)[] = [];
  const escreverNaFolha = (deitada: true | undefined, codigo: () => void) => {
    if (deitada && !folhaAberta) {
      l(`#page(flipped: true, columns: 1)[`);
      flutuou = false;
      folhaAberta = true;
    }
    for (const espaco of espacos) espaco();
    espacos = [];
    depoisDaFolha = false;
    codigo();
  };
  const fecharAFolha = () => {
    if (folhaAberta) l(`]`);
    depoisDaFolha ||= folhaAberta;
    folhaAberta = false;
  };
  // R27o-4: as figuras que ficam onde couber esperam a linha que as cita, na ordem dos números, e saem dali para o alto ou o pé.
  const esperando: { citadaEm: number; codigo: string }[] = [];
  const soltarAte = (i: number) => {
    if (folhaAberta) return;
    for (; esperando.length && esperando[0].citadaEm <= i; flutuou = true) l(esperando.shift()!.codigo);
  };
  /** Nada do que vem embaixo passa na frente das figuras: nem outra figura, nem outro capítulo. */
  const fecharAsFiguras = () => {
    soltarAte(Infinity);
    if (flutuou) l(SAIAM_AS_FIGURAS);
    flutuou = false;
  };
  // R27o-7: as figuras e as tabelas que saem no fim. Cada uma se escreve aqui, na vez dela (as citações e as notas de fim se montam na
  // ordem do texto), e fica guardada até o lugar delas, uma por página.
  const medidasNoFim = noFim && medidas.duasColunas ? medidasDeUmaColuna(medidas) : medidas;
  const guardadas = new Map<Bloco, { codigo: string; notas: number[]; entradas: string[] }>();
  const naVezDelas = [...(noFim?.todas ?? [])].map((b) => doTexto.indexOf(b)).sort((a, b) => a - b);
  const guardarAte = (i: number) => {
    while (naVezDelas.length && naVezDelas[0] < i) {
      const daVez = naVezDelas.shift()!;
      const b = doTexto[daVez];
      const suas = b.deitada && !(noFim!.soAsLegendas && b.tipo === "figura") ? medidasDeitadas : medidasNoFim;
      const fim = escrita.notasDeFim;
      const doTextoAteAqui = fim.entradas;
      const notas: number[] = (fim.guardadas = []);
      fim.entradas = [];
      const s = noFim!.soAsLegendas && b.tipo === "figura" ? legendaSozinha(b, suas, escrita) : blocoParaTypst(b, suas, escrita);
      if (s) guardadas.set(b, { codigo: `${opcoes.marcarBlocos ? `#metadata(${enunciados.indices[daVez]}) <${MARCA_DO_BLOCO}>\n` : ""}${s.trimEnd()}`, notas, entradas: fim.entradas });
      fim.entradas = doTextoAteAqui;
      delete fim.guardadas;
      // A demonstração que só tem o que foi para o fim: o sinal fica no texto.
      const papel = enunciados.papeis.get(b);
      if (papel?.ultimo && papel.e.fim) escreverNaFolha(undefined, () => l(sinalEmbaixo(medidas)));
    }
  };
  /** As notas de fim de uma delas entram na conta quando ela sai, depois das do texto. */
  const contarAsNotasDe = (b: Bloco) => {
    const { notas, entradas } = guardadas.get(b) ?? { notas: [], entradas: [] };
    for (const n of notas) escrita.notasDeFim.numeros.set(n, ++escrita.notasDeFim.contagem);
    escrita.notasDeFim.entradas.push(...entradas);
  };
  const escreverNoFim = () => {
    if (!noFim) return;
    guardarAte(Infinity);
    fecharAFolha();
    fecharAsFiguras();
    if (formaDasNotas.lugar === "capitulo" || (fimDoTrabalho && !notasDoTrabalhoSairam)) fecharAsNotasDeFim();
    const emPagina = (conteudo: string | undefined, deitada?: true) => conteudo && l(`#page(${deitada ? "flipped: true, " : ""}columns: 1)[\n${conteudo}\n]`);
    const folhas: { conteudo: string; deitada?: true }[] = noFim.tabelas.flatMap((b) => (guardadas.has(b) ? [{ conteudo: guardadas.get(b)!.codigo, deitada: b.deitada }] : []));
    if (noFim.soAsLegendas && noFim.figuras.length) folhas.push({ conteudo: noFim.figuras.flatMap((b) => guardadas.get(b)?.codigo ?? []).join("\n") });
    else folhas.push(...noFim.figuras.flatMap((b) => (guardadas.has(b) ? [{ conteudo: guardadas.get(b)!.codigo, deitada: b.deitada }] : [])));
    [...noFim.tabelas, ...noFim.figuras].forEach(contarAsNotasDe);
    // As notas de fim que elas chamam vão embaixo da última, como no Word; com página nova antes das notas, na página seguinte.
    const suas = escrita.notasDeFim.entradas.splice(0);
    const dasNotas = suas.length ? notasDeFimParaTypst(suas, formaDasNotas.titulo, medidasNoFim, !fimDoTrabalho) : "";
    const notasEmPaginaNova = fimDoTrabalho && forma.depois.comecaEmPaginaNova({ tipo: "referencias" }, doc.dados.tipo);
    if (dasNotas && !notasEmPaginaNova && folhas.length) folhas[folhas.length - 1].conteudo += `\n${dasNotas}`;
    for (const f of folhas) emPagina(f.conteudo, f.deitada);
    if (dasNotas && notasEmPaginaNova) emPagina(dasNotas);
    espacos = [];
    depoisDaFolha = true;
  };
  const ficam = [...doTexto.keys()].filter((i) => !noFim?.todas.has(doTexto[i]));
  for (let k = 0; k < ficam.length; k++) {
    const i = ficam[k];
    const b = doTexto[i];
    guardarAte(i);
    if (i === noFim?.lugar) escreverNoFim();
    if (!b.deitada) fecharAFolha();
    soltarAte(i - 1);
    // O que esperava num lado da beirada não passa para o outro.
    if (b.deitada !== doTexto[ficam[k - 1]]?.deitada) espacos = [];
    // 6a-1 (decisão 33): um tipo de bloco que este conversor não sabe escrever (as equações, depois da V2)
    // não sai, e a exportação continua; quem exporta recebe o aviso.
    if (!BLOCOS_DO_TYPST.has(b.tipo)) {
      opcoes.avisar?.(avisoDoBlocoQueNaoSai(enunciados.indices[i], b.tipo, "PDF"));
      l(`// O bloco ${i + 1} (${String(b.tipo).replace(/[^\p{L}\p{N}]/gu, "")}): este conversor ainda não o escreve.`);
      continue;
    }
    const capitulo = ehCapitulo(b, doComeco);
    const depoisDoTexto = ehDepoisDoTexto(b);
    if (flutuam && (capitulo || depoisDoTexto || (b.tipo === "figura" && !flutuam.quais.has(b)))) {
      fecharAsFiguras();
    }
    if (formaDasNotas.lugar === "capitulo" && (capitulo || depoisDoTexto)) fecharAsNotasDeFim();
    if (fimDoTrabalho && depoisDoTexto && !notasDoTrabalhoSairam) {
      fecharAsNotasDeFim();
      notasDoTrabalhoSairam = true;
    }
    // A página nova vem antes da marca da prévia: a marca fica na página do título.
    if (b.tipo === "titulo" && medidas.formasDosTitulos.get(b)?.paginaNova) {
      espacos = [];
      l(capitulo ? paginaNovaDaSecaoPrimaria : PAGINA_NOVA);
    }
    // A numeração das notas que recomeça a cada capítulo (14d-2, ideia 23): no título de nível 1 do texto.
    // O motor também recomeça: a primeira nota de cada obra no capítulo volta a ter a referência completa.
    if (capitulo) motor.novoCapitulo();
    if (capitulo && formaDasNotas.numeracao === "capitulo") {
      if (formaDasNotas.lugar === "pe") l(`#counter(footnote).update(0)`);
      else escrita.notasDeFim.contagem = 0;
    }
    // A lista de referências (quando sai), o glossário, os apêndices e os anexos (etapa 3g).
    // A lista ao fim de cada capítulo (5d-1b) não começa página nova: ela fecha o capítulo.
    const paginaNova = forma.depois.comecaEmPaginaNova(b, doc.dados.tipo) && (b.tipo !== "referencias" || (escrita.temALista(b) && !escrita.porCapitulo));
    if (paginaNova) {
      espacos = [];
      l(paginaNovaDaSecaoPrimaria);
    }
    // 3n-1b (ideia 22, reabre a decisão 22): a folha que separa, antes do primeiro apêndice e do primeiro anexo.
    const separa = folhaQueSepara(b, medidas);
    if (separa) l(`${paginaNova ? "" : `${paginaNovaDaSecaoPrimaria}\n`}${separa}\n${paginaNovaDaSecaoPrimaria}`);
    // A marca do capítulo fica na página do título: antes de uma quebra, ela seguraria uma página em branco.
    const doCapitulo = flutuam && (capitulo || depoisDoTexto) ? marcaDoCapitulo(++capitulos) : "";
    // Título na mesma linha do texto (APA, níveis 4 e 5): junta com o parágrafo seguinte.
    const seguinte = doTexto[ficam[k + 1]];
    if (b.tipo === "titulo" && correNoParagrafo(medidas.naMesmaLinha.has(b.nivel) && b !== doComeco, b, seguinte)) {
      guardarAte(ficam[k + 1]);
      escreverNaFolha(b.deitada, () => {
        if (doCapitulo) l(doCapitulo);
        marcar(i);
        marcar(ficam[k + 1]);
        l(tituloNaMesmaLinha(b, seguinte, medidas, escrita));
      });
      k++;
      continue;
    }
    const s = comOFimEmbaixo(blocoParaTypst(b, b.deitada ? medidasDeitadas : medidas, escrita), b, medidas);
    if (s && flutuam && b.tipo === "figura") {
      const n = flutuam.ordem.get(b)!;
      const flutua = flutuam.quais.get(b);
      if (flutua) {
        const il = ilustracaoDoBloco(b, medidas);
        const marca = opcoes.marcarBlocos ? `#metadata(${enunciados.indices[i]}) <${MARCA_DO_BLOCO}>\n` : "";
        esperando.push({ citadaEm: flutua.citadaEm, codigo: `#apud-flutua(${n}, ${capitulos}, ${flutua.qual}, ${il.fora}, ${il.foraDepois})[\n${marca}${s.trimEnd()}\n]\n` });
        continue;
      }
      escreverNaFolha(b.deitada, () => l(marcaDaFigura(n, capitulos, b.duasColunas && medidas.duasColunas ? POR_CIMA_DAS_COLUNAS : NO_TEXTO)));
    }
    // No começo da folha, a quebra é a que ela já faz, e a página em branco já é uma página inteira: dentro da folha, as duas
    // deixariam outra página em branco antes delas.
    const jaMudaDePagina = !folhaAberta && (b.tipo === "quebra" || b.tipo === "paginaEmBranco");
    if (s && b.tipo === "espaco" && (b.deitada ? !folhaAberta : depoisDaFolha))
      espacos.push(() => {
        marcar(i);
        l(s);
      });
    else if (s) {
      if (jaMudaDePagina) espacos = [];
      // Logo depois da folha, a quebra é a que já houve: a página continua por começar.
      const porComecar: boolean = depoisDaFolha && b.tipo === "quebra";
      escreverNaFolha(jaMudaDePagina ? undefined : b.deitada, () => {
        // O rótulo que sai no começo do parágrafo está na mesma página que ele.
        if (doCapitulo) l(doCapitulo);
        const papel = enunciados.papeis.get(b);
        if (papel?.rotulo === "no começo") marcar(enunciados.indices.indexOf(papel.e.indice));
        marcar(i);
        l(s);
      });
      // A quebra já põe no lugar as que esperavam.
      if (jaMudaDePagina) flutuou = false;
      depoisDaFolha = porComecar;
    }
  }
  fecharAFolha();
  fecharAsFiguras();
  if (noFim?.lugar === doTexto.length) escreverNoFim();
  fecharAsNotasDeFim();
  // Antes das outras ajudas, que empurram as linhas.
  if (linhas.some((x) => x.includes("apud-tabela("))) linhas.splice(fimDasRegrasDasNotas, 0, REGRA_DAS_COLUNAS);
  if (linhas.some((x) => x.includes(`<${NOTAS_JUNTAS}-`))) linhas.splice(fimDasRegrasDasNotas, 0, ...regraDasNotasJuntas(entreLinhas(formaDasNotas.entrelinha)));
  if (flutuam) {
    l(MEDIDA_DOS_LUGARES);
    linhas.splice(depoisDasRegrasDoTexto, 0, ...ajudasDasFiguras(flutuam.quais.size));
  }
  if (opcoes.marcarBlocos) {
    // (bloco, página, altura em pt) de cada marca.
    l(`#context [#metadata(query(<${MARCA_DO_BLOCO}>).map(m => { let p = m.location().position(); (m.value, p.page, p.y / 1pt) })) <${MARCA_DAS_POSICOES}>]`);
    // (folha, número impresso) de cada folha que leva o número (R8d, linha 61).
    l(`#context [#metadata(query(<${MARCA_DO_NUMERO_DA_FOLHA}>).map(m => (m.location().page(), m.value))) <${MARCA_DOS_NUMEROS}>]`);
  }
  const usa = (funcao: string) => linhas.some((x) => x.includes(`#${funcao}`));
  if (usa(SUBLINHADO)) {
    linhas.splice(depoisDasRegrasDoTexto, 0, ...regrasDoSublinhado(fonte.familia), ...(usa(SUBLINHADO_BAIXO) ? [REGRA_DO_SUBLINHADO_BAIXO] : []));
  }
  if (enunciados.numeros.length) linhas.splice(depoisDasRegrasDoTexto, 0, ...ajudasDosEnunciados(enunciados.numeros));
  if (usa(SUBSCRITO)) linhas.splice(depoisDasRegrasDoTexto, 0, REGRA_DO_SUBSCRITO);
  if (cabecalho.includes(`#${SUBSCRITO}`)) linhas.splice(1, 0, REGRA_DO_SUBSCRITO);
  // R27a-1: as letras de matemática e as ajudas só entram no trabalho que tem fórmula (o motor carrega as letras por elas).
  if (equacoes.size || linhas.some((x) => x.includes("apud-formula"))) {
    const ajudas = {
      fonte: fontes(fonte.familia, fonte.tamanho),
      ...(letraDoApud(fonte.familia) === LATIN_MODERN ? { fonte: fontes(fonte.familia, `${LATIN_MODERN_DE_12.aPartirDe}pt`), fontePequena: fontes(fonte.familia, "0pt") } : {}),
      matematica: letraDoApud(fonte.familia) === LATIN_MODERN ? ("Latin Modern Math" as const) : ("STIX Two Math" as const),
      fora: `${entre} + ${FOLGA_DA_EQUACAO}`,
      ...(medidas.formaDasEquacoes.comoNoLatex ? { latex: { entre } } : {}),
      ...medidas.formaDasEquacoes,
    };
    // R27c: o sinal do fim da demonstração na linha da equação. Sem ele, a ajuda é a de antes.
    const comFim = enunciados.numeros.some((e) => e.fim);
    // R27o-1: a fórmula do título do trabalho.
    const inteiras = [...linhas, ...escrita.formulasDosTitulos].some((x) => x.includes(AJUDA_DA_FORMULA_INTEIRA)) ? [ajudaDaFormulaInteira(forma.ilustracoes.larguraDoTexto)] : [];
    linhas.splice(depoisDasRegrasDoTexto, 0, ...ajudasDaFormula(ajudas), ...inteiras, ...(equacoes.size ? [ajudaDaEquacao({ ...ajudas, comFim })] : []), ...escrita.formulasDosTitulos);
    // A página é escrita antes do texto: o cabeçalho com uma fórmula precisa das ajudas ali (R27e-3).
    if (cabecalho.includes("apud-formula")) linhas.splice(1, 0, ...ajudasDaFormula(ajudas), ...(cabecalho.includes(AJUDA_DA_FORMULA_INTEIRA) ? inteiras : []));
  }
  // R27d-2: as do algoritmo, também antes da página.
  if (usa(AJUDA_DO_ALGORITMO)) linhas.splice(1, 0, ...ajudasDoAlgoritmo(emPontos(forma.texto.tamanho), comODesenho(forma.texto.fonte, "0pt")));
  // R27d-1: as letras e as ajudas do código, só no trabalho que o tem (o motor carrega as letras por elas). Vêm antes da página, que
  // chama a dos números das linhas.
  if (usa("apud-codigo") || usa("apud-trecho")) {
    linhas.splice(1, 0, ...ajudasDoCodigo({ latinModern: letraDoApud(fonte.familia) === LATIN_MODERN, tamanho: tamanhoDoCodigo(emPontos(forma.texto.tamanho)), comNumeros: comLinhasNumeradas }));
  }
  const codigo = linhas.join("\n") + "\n";
  return noFim ? comOsNumerosDasNotas(codigo, escrita.notasDeFim.numeros) : codigo;
}

/** O bloco fecha o texto: a lista de referências, o glossário, o índice, os apêndices e os anexos. */
const ehDepoisDoTexto = (b: Bloco): boolean => b.tipo === "referencias" || b.tipo === "glossario" || b.tipo === "indice" || ehParteDepoisDoTexto(b);

/** As medidas de quem está numa página deitada (R26a): a largura do texto da página virada, numa coluna só. */
function medidasDaDeitada(m: Medidas): Medidas {
  const forma = formaDeitada(m.forma);
  return { ...m, forma, duasColunas: false, ilustracoes: ilustracoesTypst(forma.ilustracoes, m.entre, m.passo) };
}

/** As medidas das figuras e das tabelas no fim de um trabalho em duas colunas (R27o-7): cada uma na página inteira, numa coluna só. */
function medidasDeUmaColuna(m: Medidas): Medidas {
  const forma = formaDeUmaColuna(m.forma);
  return { ...m, forma, duasColunas: false, ilustracoes: ilustracoesTypst(forma.ilustracoes, m.entre, m.passo) };
}

/**
 * 3n-1a (ideia 36): a figura ou a tabela que ocupa as duas colunas sai por cima
 * delas, no alto ou no pé da página (o Typst escolhe o mais perto). A tabela
 * precisa caber numa página. Com uma coluna, nada muda.
 */
function nasDuasColunas(b: Ilustracao, codigo: string, m: Medidas): string {
  if (!b.duasColunas || !m.duasColunas || !codigo) return codigo;
  return `#place(auto, scope: "parent", float: true, clearance: ${m.passo})[\n${codigo.trimEnd()}\n]\n`;
}

/** As figuras na ordem dos números, e as que ficam no alto ou no pé da página (R27o-4). */
interface FigurasQueFlutuam {
  /** A posição de cada figura do texto, na ordem dos números. */
  ordem: Map<Bloco, number>;
  /** As que flutuam: a posição entre elas e o bloco em que o texto as cita pela primeira vez (é dali em diante que elas saem). */
  quais: Map<Bloco, { qual: number; citadaEm: number }>;
  /** A primeira referência a cada uma (ou a chamada da nota que a cita), que leva a marca da página. */
  citadas: Map<ReferenciaCruzada | NotaDeRodape, number[]>;
}

/**
 * As figuras com "onde couber melhor". A de uma página deitada, a de um teorema e a que já ocupa as duas colunas ficam como
 * sempre, e as que vão para o fim do trabalho (`noFim`, R27o-7) não contam. A referência que vem depois do capítulo da figura não a
 * segura: ela não pode passar dele.
 */
function figurasQueFlutuam(doTexto: readonly Bloco[], m: Medidas, alvoDe: (r: ReferenciaCruzada) => Bloco | undefined, ehLimite: (b: Bloco) => boolean, noFim?: ReadonlySet<Bloco>): FigurasQueFlutuam | null {
  const ordem = new Map<Bloco, number>();
  for (const b of doTexto) if (b.tipo === "figura" && !noFim?.has(b)) ordem.set(b, ordem.size);
  const quais: FigurasQueFlutuam["quais"] = new Map();
  doTexto.forEach((b, i) => {
    if (b.tipo !== "figura" || noFim?.has(b) || b.deitada || (b.duasColunas && m.duasColunas) || m.enunciados.has(b) || !m.forma.ilustracoes.doBloco(b).ondeCouber) return;
    quais.set(b, { qual: quais.size, citadaEm: i });
  });
  if (!quais.size) return null;
  const citadas: FigurasQueFlutuam["citadas"] = new Map();
  const vistas = new Set<Bloco>();
  doTexto.forEach((b, i) => {
    if (b.tipo === "figura" || noFim?.has(b)) return;
    for (const { trecho, naNota } of textosDosBlocos([b]).flatMap((ts) => trechosNaOrdemDeLeitura(ts))) {
      const alvo = ehReferenciaCruzada(trecho) ? alvoDe(trecho.referenciaCruzada) : undefined;
      const figura = alvo && quais.get(alvo);
      if (!alvo || !figura || vistas.has(alvo)) continue;
      vistas.add(alvo);
      const dela = figura.citadaEm;
      // Citada numa página deitada, ela sai depois dessa página.
      let onde = i;
      while (doTexto[onde].deitada && doTexto[onde + 1]?.deitada) onde++;
      if (onde > dela && doTexto.slice(dela + 1, onde + 1).some((x) => ehLimite(x) || (x.tipo === "figura" && !quais.has(x) && !noFim?.has(x)))) continue;
      // Dentro de uma nota, a página é a da chamada: a nota pode sair só no fim do capítulo ou do trabalho.
      const quem = naNota ?? (trecho as { referenciaCruzada: ReferenciaCruzada }).referenciaCruzada;
      citadas.set(quem, [...(citadas.get(quem) ?? []), ordem.get(alvo)!]);
      figura.citadaEm = Math.max(dela, onde);
    }
  });
  return { ordem, quais, citadas };
}

/**
 * 3n-1a: a troca para duas colunas no fim da Abertura. A troca vai logo depois da
 * última parte que fecha a folha; as partes depois dela (a página de título no
 * alto do texto, um resumo sem página nova) ficam em largura cheia, por cima das
 * colunas, no alto da primeira página do texto. O espaço de baixo se perde no fim
 * do flutuante: `folgaEmbaixo` diz a folga das partes que pedem mais que uma linha.
 */
function comAsColunas(partes: string[], colunas: string, m: Medidas, folgaEmbaixo: ReadonlyMap<number, string>): string[] {
  let k = partes.length - 1;
  while (k >= 0 && !/#pagebreak\([^)]*\)\n$/.test(partes[k])) k--;
  let notas = 0;
  const cheia = (parte: string, i: number) => {
    if (parte.trimStart().startsWith("#counter(")) return parte;
    const { dentro, fora } = notasForaDoFlutuante(parte.trimEnd(), () => `${ETIQUETA_DA_NOTA_NO_ALTO}-${++notas}`);
    return `#place(top, scope: "parent", float: true, clearance: ${folgaEmbaixo.get(k + 1 + i) ?? m.passo})[\n${dentro}\n]\n${fora.length ? `#place(hide[${fora.join("")}])\n` : ""}`;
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
function imagemDeFundo(doc: Documento, forma: FormaResolvida, margens: Medidas["margens"], temCapa: boolean): string {
  const { onde, dentroDasMargens } = forma.pagina.fundo;
  const impressa = forma.pagina.impressa;
  const imagem = forma.modelo.dadosDaInstituicao?.imagemDeFundo;
  if (!imagem || onde === "em nenhuma página" || (onde === "só a capa" && !temCapa)) return "";
  const caminho = caminhosDasImagens(doc, forma.modelo).get(imagem.id)!;
  const img = `image(${texto(caminho)}, width: 100%, height: 100%, fit: "contain")`;
  const dentro = (esq: string, dir: string) => `pad(left: ${esq}, right: ${dir}, top: ${margens.superior}, bottom: ${margens.inferior}, ${img})`;
  const corpo =
    !dentroDasMargens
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
function cabecalhoParaTypst(doc: Documento, forma: FormaResolvida, margemEsquerda: string): string {
  const { texto: curto, trechos }: Pick<TituloCurto, "texto" | "trechos"> = cabecalhoComTituloCurto(forma.modelo, doc.dados) ? tituloCurtoDoTrabalho(doc.dados) : { texto: "" };
  const escrito = trechos ? tituloComAparencia(trechos) : escaparTexto(curto);
  const c = forma.pagina.cabecalho;
  const comSecao = c.tituloDaSecao;
  if (!curto && !comSecao) return "";
  const d = c.destaque;
  const fixo = curto ? aplicarDestaque(d, d.maiusculas ? `#upper[${escrito}]` : escrito) : "";
  const vertical = medidaTypst(c.distanciaVertical);
  const lugar = c.centralizado ? `top + center, dy: ${vertical}` : `top + left, dx: ${margemEsquerda}, dy: ${vertical}`;
  const caixa = (corpo: string) => `place(${lugar}, text(size: ${medidaTypst(c.tamanho)}${comODesenho(forma.texto.fonte, c.tamanho)}, top-edge: "cap-height", bottom-edge: "baseline")[${corpo}])`;
  if (!comSecao) return caixa(fixo);
  // 3n-1a (ideia 21): o título do capítulo (nível 1, no sumário) em que a página está: o último que começa nesta
  // página ou antes dela, do texto em diante. Só o texto do título, sem o número nem as notas.
  const secao = aplicarDestaque(d, d.maiusculas ? "#upper(apud-secao)" : "#apud-secao");
  const comAsDuas = fixo ? `${fixo} – ${secao}` : secao;
  return (
    `{ let apud-texto = query(<apud-texto>); ` +
    `let apud-titulos = query(heading.where(level: 1, outlined: true)).filter(h => ${temSecaoNoNivel1(doc, forma.modelo) ? `h.supplement != ${MARCA_DA_SECAO_DA_PARTE} and ` : ""}h.location().page() <= here().page() and (apud-texto.len() == 0 or h.location().page() >= apud-texto.first().location().page())); ` +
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
function placeDoNumero(lugar: string, tamanho: string, formato: string, antes = "", marcar = false): string {
  // Etapa 3k-1b (MLA): o sobrenome do autor antes do número, do mesmo lado ("Silva 3").
  const numero = antes ? `[${escaparTexto(antes)} #counter(page).display("${formato}")]` : `counter(page).display("${formato}")`;
  const place = `place(${lugar}, text(size: ${tamanho}, top-edge: "cap-height", bottom-edge: "baseline", ${numero}))`;
  // Na Prévia, uma marca diz que esta folha leva o número, e qual (R8d, linha 61). No PDF, nada muda.
  return marcar ? `{ ${place}; [#metadata(counter(page).display("${formato}")) <${MARCA_DO_NUMERO_DA_FOLHA}>] }` : place;
}

/** As listas (forma/listas.ts) para o Typst: os recuos como medidas do Typst. */
function listasTypst(f: FormaDaLista): Medidas["listas"] {
  return { recuo: medidaTypst(f.recuo), recuoSub: f.sobOTexto ? "0pt" : medidaTypst(f.recuoSub), sobOTexto: f.sobOTexto, marcador: f.marcador };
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
 * 3n-2c (ideia 15): o espaço em cima e embaixo dos parágrafos, da forma
 * resolvida (forma/texto.ts, que soma os dois entre parágrafos, como no Word).
 * No Typst, dois blocos vizinhos ficam com o maior dos dois espaços (medido em
 * texto-por-dentro.test.ts), então a soma vai inteira no "above" do de baixo.
 * Ao lado de um título, de uma citação longa ou de uma figura, vale o maior,
 * como já vale para eles; no alto da página, o espaço some, como o "above" de
 * qualquer bloco.
 */
function espacosDosParagrafos(doc: Documento, modelo: ModeloResolvido, entre: string, passo: string): Map<Bloco, { acima: string; abaixo: string; sobra?: number }> {
  const espacos = new Map<Bloco, { acima: string; abaixo: string; sobra?: number }>();
  // R6k-3: perto de um parágrafo de letra própria, o espaço da linha vai em pontos (o maior dos dois vizinhos).
  const emPt = (pt: number | undefined) => (pt === undefined ? entre : `${numero(pt)}pt`);
  for (const [b, { acima, abaixo, linhaAcima, linhaAbaixo, sobra }] of espacosDaForma(doc, modelo)) {
    espacos.set(b, { acima: [emPt(linhaAcima), ...acima.map((t) => espacoTypst(t, passo))].join(" + "), abaixo: comEspaco(emPt(linhaAbaixo), passo, abaixo), ...(sobra ? { sobra } : {}) });
  }
  return espacos;
}

/** A citação longa (forma/citacoes.ts) para o Typst: ABNT, ou em bloco (APA). */
function citacaoLongaTypst(c: FormaDaCitacaoLonga, entre: string, passo: string): Medidas["citacaoLonga"] {
  return {
    recuo: medidaTypst(c.recuo),
    tamanho: medidaTypst(c.tamanho),
    entre: entreLinhas(c.entrelinha),
    fora: comEspaco(entre, passo, c.espacoAntes),
    foraDepois: comEspaco(entre, passo, c.espacoDepois),
    ponto: c.ponto,
    recuoDosSeguintes: medidaTypst(c.recuoDosSeguintes),
    ...(c.alinhamento ? { alinhamento: c.alinhamento } : {}),
  };
}

/** Negrito, itálico e sublinhado de um destaque, em volta de um código já escrito. As letras ficam como estão. */
function aplicarDestaque(d: { negrito: boolean; italico: boolean; sublinhado: boolean }, x: string): string {
  let s = x;
  if (d.negrito) s = `#strong[${s}]`;
  if (d.italico) s = `#emph[${s}]`;
  if (d.sublinhado) s = `#underline[${s}]`;
  return s;
}

/** O corpo de uma tabela (forma/ilustracoes.ts) para o Typst: a entrelinha e o respiro das células. */
function tabelaTypst(t: FormaDaTabela): Pick<Ilustracoes, "fios" | "alinhar" | "cabecalhoEmNegrito" | "curtaInteira" | "tabelaNaLarguraDoConteudo" | "continuidade" | "entreDoCorpo" | "respiroDaCelula"> {
  return {
    fios: t.fiosDoIBGE,
    alinhar: t.alinharCelulas,
    cabecalhoEmNegrito: t.cabecalhoEmNegrito,
    tabelaNaLarguraDoConteudo: t.naLarguraDoConteudo,
    curtaInteira: t.curtaInteira,
    continuidade: t.continuidade,
    entreDoCorpo: entreLinhas(t.entrelinha),
    respiroDaCelula: `${numero(((t.entrelinha - 1) * LINHA_SIMPLES) / 2 + 0.15)}em`,
  };
}

/** A forma das figuras e tabelas (forma/ilustracoes.ts) para o Typst. */
function ilustracoesTypst(f: FormaDasIlustracoes, entre: string, passo: string): Ilustracoes {
  return {
    destaqueDoNumero: (x) => aplicarDestaque(f.destaqueDoNumero, x),
    destaqueDoTitulo: (x) => aplicarDestaque(f.destaqueDoTitulo, x),
    tituloNaLinhaDeBaixo: f.tituloNaLinhaDeBaixo,
    linhasSobOTitulo: f.linhasSobOTitulo,
    entreDaIdentificacao: entreLinhas(f.entrelinhaDaIdentificacao),
    fonteDentroDaNota: f.fonteDentroDaNota,
    destaqueDoRotuloDaNota: (x) => aplicarDestaque(f.destaqueDoRotuloDaNota, x),
    naLarguraDaIlustracao: f.naLarguraDaIlustracao,
    separador: f.separador,
    rotuloDaFonte: f.rotuloDaFonte,
    fonteSua: f.fonteSua,
    rotuloDaNota: f.rotuloDaNota,
    notaNoTitulo: f.notaNoTitulo,
    fora: comEspaco(entre, passo, f.espacoAntes),
    foraDepois: comEspaco(entre, passo, f.espacoDepois),
    centralizada: f.centralizada,
    tamanhoDoRodape: medidaTypst(f.tamanhoDoRodape),
    entreDoRodape: entreLinhas(f.entrelinhaDoRodape),
    ...tabelaTypst(f.tabela),
    larguraDoTexto: f.larguraDoTexto,
    ...legendaTypst(f.legenda),
  };
}

/**
 * A forma de uma figura ou tabela, lida no elemento dela (Figura, Tabela ou
 * Quadro), com as exceções "só esta" (etapa 3d): a posição, o espaço antes e
 * depois e, na tabela, os fios, o alinhamento das células, a largura, o
 * espaçamento e o tamanho da letra. O resto (rótulos, identificação) é o de todas.
 */
function ilustracaoDoBloco(b: Ilustracao, m: Medidas): Ilustracoes {
  const f = m.forma.ilustracoes.doBloco(b);
  const forma: Partial<Ilustracoes> = {
    centralizada: f.centralizada,
    fora: comEspaco(m.entre, m.passo, f.espacoAntes),
    foraDepois: comEspaco(m.entre, m.passo, f.espacoDepois),
    ...legendaTypst(f.legenda),
  };
  if (f.tabela) {
    Object.assign(forma, {
      ...tabelaTypst(f.tabela),
      ...(!mesmaMedida(f.tabela.tamanho, m.forma.texto.tamanho) ? { tamanhoDaTabela: medidaTypst(f.tabela.tamanho) } : {}),
    });
  }
  return { ...m.ilustracoes, ...forma };
}

/**
 * O espaço entre o texto e o filete das notas (R0d-1), para a página com nota
 * caber as mesmas linhas do Word. No Word, acima das notas, a última linha do
 * texto leva o espaço que a entrelinha põe abaixo dela ((entrelinha − 1) linha
 * simples: ele não entra nas notas, como entra na margem de baixo de uma página
 * sem nota), e o filete fica num parágrafo de uma linha simples. O Typst conta
 * a última linha sem esse espaço e o filete numa caixa de meia linha
 * (`separadorDasNotas`): o afastamento é o que falta para somar o mesmo, a
 * entrelinha do texto inteira menos a caixa do filete.
 */
function afastamentoDasNotas(entrelinhaDoTexto: number): string {
  return `${numero(Math.max(0, entrelinhaDoTexto * LINHA_SIMPLES - ALTURA_DO_FILETE))}em`;
}

/** A altura da caixa do filete das notas, em vezes o tamanho da letra. */
const ALTURA_DO_FILETE = 0.5;

/** O filete das notas, numa caixa da altura de meia linha, para não encostar no texto da nota. */
function separadorDasNotas(forma: FormaDasNotas): string {
  return `box(height: ${numero(ALTURA_DO_FILETE)}em, line(length: ${medidaTypst(forma.filete)}, stroke: 0.5pt))`;
}

/**
 * Notas de rodapé: o filete, a fonte e o espaço vêm do modelo. Na ABNT, as
 * linhas seguintes ficam sob a primeira letra da nota (o número numa coluna
 * própria); na APA, a nota corre como no Word.
 */
function escreverNotas(l: (s?: string) => void, forma: FormaDasNotas, justificado: boolean, comExcecao: Map<NotaDeRodape, string>, entrelinhaDoTexto: number, hifenizacao: boolean, fonte: string) {
  const tamanho = medidaTypst(forma.tamanho);
  const deLatinModern = letraDoApud(fonte) === LATIN_MODERN;
  // R23: as notas de rodapé ficam fora do "set" do texto, e dizem por si que se partem (só quando justificadas).
  const partir = hifenizacao ? `, hyphenate: auto` : "";
  const entre = entreLinhas(forma.entrelinha);
  const sob = forma.sobAPrimeiraLetra;
  l(`#set footnote.entry(separator: ${separadorDasNotas(forma)}, clearance: ${afastamentoDasNotas(entrelinhaDoTexto)}, gap: ${entre}, indent: 0pt)`);
  // "Só esta nota" (etapa 3d): o texto da nota sai no pé da página, longe do
  // número, então a forma dela vai numa tabela pela etiqueta da nota.
  const proprias = [...comExcecao].map(([nota, etiqueta]) => {
    const propria = forma.daNota(nota.excecoes ?? {});
    return `${texto(etiqueta)}: (tamanho: ${medidaTypst(propria.tamanho)}, entre: ${entreLinhas(propria.entrelinha)}${deLatinModern ? `, letra: ${fontes(fonte, propria.tamanho)}` : ""})`;
  });
  if (proprias.length) l(`#let apud-notas = (${proprias.join(", ")},)`);
  l(`#show footnote.entry: it => {`);
  l(`  let n = numbering(it.note.numbering, ..counter(footnote).at(it.note.location()))`);
  if (proprias.length) {
    l(`  let propria = if it.note.has("label") { apud-notas.at(str(it.note.label), default: none) } else { none }`);
    l(`  let entre = if propria == none { ${entre} } else { propria.entre }`);
    l(`  set text(size: if propria == none { ${tamanho} } else { propria.tamanho }${deLatinModern ? `, font: if propria == none { ${fontes(fonte, tamanho)} } else { propria.letra }` : ""}${partir})`);
    l(`  set par(justify: ${justificado}, leading: entre, spacing: entre, first-line-indent: 0pt)`);
  } else {
    l(`  set text(size: ${tamanho}${comODesenho(fonte, tamanho)}${partir})`);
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
      l(`  set text(size: if p == none { ${tamanho} } else { p.tamanho }${deLatinModern ? `, font: if p == none { ${fontes(fonte, tamanho)} } else { p.letra }` : ""}${partir})`);
    } else {
      l(`  let entre = ${entre}`);
      l(`  set text(size: ${tamanho}${comODesenho(fonte, tamanho)}${partir})`);
    }
    l(`  set par(justify: ${justificado}, leading: entre, spacing: entre, first-line-indent: 0pt)`);
    l(sob ? `  block(spacing: entre, grid(columns: (auto, 1fr), column-gutter: 0.2em, super(n), corpo))` : `  block(spacing: entre, width: 100%, [#super(n) #corpo])`);
    l(`}`);
  }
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
 * cada nível, nas regras gerais, ou o valor de um título com exceção. `noMeio` (R27o-3) é a condição, no Typst, de um
 * título numerado e centralizado: ali, o número e o título são uma linha só, como no Word (numa coluna própria, o
 * número ficava na margem, longe do título).
 */
function regraDosTitulos(destaque: string, posicao: string, antes: TamanhoDoEspaco, depois: TamanhoDoEspaco, m: Medidas, tamanhos: Medida[] = [], noMeio = ""): string[] {
  // R0d-1: dentro da regra, o "em" é a letra do título. O espaço em cima (o que a linha de antes põe abaixo dela e as
  // linhas em branco) e as linhas em branco embaixo são linhas do texto, como no Word; com um título de letra maior que
  // a do texto, eles vão em pontos, na letra do texto. O espaço logo abaixo do título é o da linha dele (em da letra dele).
  const doTexto = tamanhos.some((t) => !mesmaMedida(t, m.forma.texto.tamanho)) ? naLetraDoTexto(m) : (x: string) => x;
  return [
    `#show heading: it => {`,
    // O número, um espaço e o título; as linhas seguintes ficam sob a primeira
    // letra do título. Sem número: só o título.
    `  set par(justify: false, first-line-indent: 0pt)`,
    `  let d(x) = ${destaque}`,
    `  let corpo = if it.numbering == none { d(it.body) } else ${noMeio ? `if ${noMeio} { d(counter(heading).display(it.numbering)); h(0.25em); d(it.body) } else ` : ""}{ grid(columns: (auto, 1fr), column-gutter: 0.25em, d(counter(heading).display(it.numbering)), d(it.body)) }`,
    `  block(width: 100%, above: ${doTexto(m.entre)} + ${espacoTypst(antes, doTexto(m.passo))}, below: ${m.entre} + ${espacoTypst(depois, doTexto(m.passo))}, sticky: true, ${posicao})`,
    `}`,
  ];
}

/** Uma medida em "em" (as de `Medidas`) em pontos, na letra do texto: para usar onde a letra é outra. */
function naLetraDoTexto(m: Medidas): (x: string) => string {
  const tamanho = emPontos(m.forma.texto.tamanho);
  return (x) => {
    const em = x.match(/^(-?[\d.]+)em$/);
    if (!em) throw new Error(`medida sem "em": ${x}`);
    return `${numero(Number(em[1]) * tamanho)}pt`;
  };
}

/** A regra de destaque de cada nível de título, como função do Typst, e a forma de cada nível. */
function escreverTitulos(l: (s?: string) => void, m: Medidas, titulos: readonly Titulo[]) {
  const t = m.forma.titulos;
  l(`#let destaque-do-titulo(n, x) = {`);
  for (const [i, nivel] of t.niveis.entries()) l(`  ${i === 0 ? "if" : "else if"} n == ${i + 1} { ${destaqueDoTituloTypst(nivel.destaque, "x", nivel.maiusculas)} }`);
  l(`  else { x }`);
  l(`}`);
  // Posição de cada nível (APA): centralizado, à esquerda ou com recuo de parágrafo.
  l(`#let posicao-do-titulo(n, x) = {`);
  for (const [i, nivel] of t.niveis.entries()) l(`  ${i === 0 ? "if" : "else if"} n == ${i + 1} { ${posicaoDoTituloTypst(nivel.posicao, "x", m)} }`);
  l(`  else { x }`);
  l(`}`);
  // Só nos níveis centralizados que têm um título com número (R27o-3 nos apêndices; R27o-4 no texto): nos outros, a regra não precisa dele.
  const niveisNoMeio = [1, 2, 3, 4, 5].filter((n) => t.niveis[n - 1].posicao === "centralizado" && titulos.some((b) => b.nivel === n && temConteudo(b.trechos) && numeroETexto(b, m).numero));
  const noMeio = niveisNoMeio.length ? `it.level in (${niveisNoMeio.join(", ")},)` : "";
  for (const linha of regraDosTitulos("destaque-do-titulo(it.level, x)", "posicao-do-titulo(it.level, corpo)", t.espacoAntes, t.espacoDepois, m, [t.tamanho, ...t.niveis.map((n) => n.tamanho)], noMeio)) l(linha);
  // O tamanho dos Títulos (o do texto, se o modelo não diz outro) e, desde a 3n-2c
  // (ideia 16), o de cada nível que o modelo escreve diferente.
  l(`#show heading: set text(size: ${medidaTypst(t.tamanho)}, weight: "regular")`);
  for (const [i, nivel] of t.niveis.entries()) {
    if (!mesmaMedida(nivel.tamanho, t.tamanho)) l(`#show heading.where(level: ${i + 1}): set text(size: ${medidaTypst(nivel.tamanho)})`);
  }
  // R27o-3: a letra de cada nível (e a dos títulos sem número), só quando o desenho dela é outro que o do texto.
  const doTexto = letraDoTexto(m);
  for (const [i, nivel] of t.niveis.entries()) {
    if (fontes(nivel.fonte, nivel.tamanho) !== doTexto) for (const regra of regrasDaLetraDoTitulo(`heading.where(level: ${i + 1})`, nivel.fonte, nivel.tamanho, m)) l(regra);
  }
  if (semNumeroTemLetra(m)) for (const regra of regrasDaLetraDoTitulo(`heading.where(supplement: ${MARCA_DO_SEM_NUMERO})`, t.semNumero.fonte, t.niveis[0].tamanho, m)) l(regra);
}

/** A letra do Texto, no desenho do tamanho dele. */
const letraDoTexto = (m: Medidas) => fontes(m.forma.texto.fonte, m.forma.texto.tamanho);

/** A letra de um título (R27o-3), com a forma do sobrescrito dela quando não é a letra do texto. */
function regrasDaLetraDoTitulo(quais: string, fonte: string, tamanho: Medida, m: Medidas): string[] {
  const outra = nomeNoTypst(fonte) !== nomeNoTypst(m.forma.texto.fonte);
  return [`#show ${quais}: set text(font: ${fontes(fonte, tamanho)})`, ...(outra ? regrasDoSobrescrito(fonte).map((r) => (r.startsWith("set ") ? `#show ${quais}: ${r}` : `#show ${quais}: it => { ${r}; it }`)) : [])];
}

/** O título sem número tem letra própria, e não a do nível 1 (R27o-3)? Só então ele leva a marca, no complemento (que o PDF não mostra). */
const semNumeroTemLetra = (m: Medidas) => nomeNoTypst(m.forma.titulos.semNumero.fonte) !== nomeNoTypst(m.forma.titulos.niveis[0].fonte);
const MARCA_DO_SEM_NUMERO = "[apud-sem-numero]";
const comAMarcaDoSemNumero = (m: Medidas) => (semNumeroTemLetra(m) ? `, supplement: ${MARCA_DO_SEM_NUMERO}` : "");

/**
 * Um título com exceção de destaque ou de posição: a regra dos títulos com os
 * valores dele, valendo só para ele. (No sumário, o destaque dele também vale:
 * o título leva uma etiqueta, desde a etapa 3d.)
 * Undefined quando o título não tem exceção dessas.
 */
function regraDoTituloComExcecao(nivel: NivelDeTitulo, excecoes: Excecoes | undefined, m: Medidas, comNumero = false): string[] | undefined {
  if (!excecoes) return undefined;
  const t = m.forma.titulos;
  const proprio = t.doNivel(nivel, excecoes);
  // 3n-2c: o tamanho "só este", depois das outras regras (a que vem depois vale).
  const tamanho = excecoes.tamanho !== undefined ? [`#show heading: set text(size: ${medidaTypst(proprio.tamanho)}${comODesenho(proprio.fonte, proprio.tamanho)})`] : [];
  if (!Object.keys(excecoes).some((k) => k === "destaque" || k === "posição" || k === "maiúsculas sozinho")) return tamanho.length ? tamanho : undefined;
  return [...regraDosTitulos(destaqueDoTituloTypst(proprio.destaque, "x", proprio.maiusculas), posicaoDoTituloTypst(proprio.posicao, "corpo", m), t.espacoAntes, t.espacoDepois, m, [t.tamanho, proprio.tamanho, ...t.niveis.map((n) => n.tamanho)], comNumero && proprio.posicao === "centralizado" ? "true" : ""), ...tamanho];
}

// ---------------------------------------------------------------------------
// Abertura: os elementos antes do texto

/** O título do trabalho, com o subtítulo depois de dois-pontos. */
function tituloParaTypst(doc: Documento): string {
  const titulo = escaparTexto(doc.dados.titulo.trim());
  const sub = doc.dados.subtitulo?.trim();
  return sub ? `${titulo}: ${escaparTexto(sub)}` : titulo;
}

/** O título do começo do texto está como o programa o escreveu: um pedaço só, sem formatação. */
const soOTituloEscrito = (b: Titulo): boolean => b.trechos.length === 1 && ehTexto(b.trechos[0]) && Object.keys(b.trechos[0]).length === 1;

/**
 * Um rótulo da norma (RESUMO, AGRADECIMENTOS, SUMÁRIO) como título sem número,
 * que não entra no sumário. Na ABNT, os títulos sem número têm o destaque do
 * nível 1: as maiúsculas valem para os rótulos (que são do Apud, não da pessoa).
 */
function rotuloDeSecao(rotulo: string, m: Medidas): string {
  return tituloSemNumero(escaparTexto(m.forma.titulos.semNumero.maiusculas ? emMaiusculas(rotulo) : rotulo), m, false);
}

/** Um título sem número (já em Typst), centralizado se o modelo manda; `noSumario` diz se ele entra no sumário. */
function tituloSemNumero(corpo: string, m: Medidas, noSumario: boolean, etiqueta?: string): string {
  const centralizado = m.forma.titulos.semNumero.centralizado;
  const t = `heading(level: 1, numbering: none, outlined: ${noSumario}${comAMarcaDoSemNumero(m)})[${corpo}]`;
  // Com etiqueta (o sumário a procura), o título vai num bloco de conteúdo: a etiqueta fica presa a ele.
  if (etiqueta) return centralizado ? `#align(center, [#${t} <${etiqueta}>])` : `#${t} <${etiqueta}>`;
  return centralizado ? `#align(center, ${t})` : `#${t}`;
}

type Destaque = { negrito: boolean; italico: boolean; sublinhado: boolean; maiusculas?: boolean };
const mesmoDestaque = (a?: Destaque, b?: Destaque) =>
  !!a && !!b && a.negrito === b.negrito && a.italico === b.italico && a.sublinhado === b.sublinhado && !!a.maiusculas === !!b.maiusculas;

/**
 * A nota do autor da APA (2.7): o rótulo ("Nota do autor") na posição da peça,
 * com o destaque do rótulo, e os parágrafos embaixo, com o alinhamento e o
 * recuo do texto, na ordem da APA (ORCID, vínculo, declarações, contato).
 */
function notaDoAutorParaTypst(paragrafos: string[], nota: FormaDaNotaDoAutor, posicaoDaPeca: string, m: Medidas, tamanho?: string): string {
  const rotulo = nota.rotulo;
  const d = nota.destaqueDoRotulo;
  const posicao = ALINHAMENTO_DA_PECA[posicaoDaPeca] ?? "center";
  const corpo = paragrafos.map((p) => `[${escaparTexto(p)}]`).join("\n  parbreak()\n  ");
  const comRotulo = rotulo ? `align(${posicao})[${aplicarDestaque(d, d.maiusculas ? `#upper[${escaparTexto(rotulo)}]` : escaparTexto(rotulo))}]\n  ` : "";
  return `{\n  ${tamanho ? `set text(size: ${tamanho}${comODesenho(m.forma.texto.fonte, tamanho)})\n  ` : ""}${comRotulo}set par(first-line-indent: (amount: ${medidaTypst(m.forma.texto.recuo)}, all: true), justify: ${m.forma.texto.alinhamento === "justificado"})\n  set align(${ALINHAMENTO_DO_TEXTO[m.forma.texto.alinhamento] ?? "left"})\n  ${corpo}\n}`;
}

/**
 * A banca da folha de aprovação (NBR 14724; etapa 3j): o rótulo ("Banca
 * examinadora"), com o destaque do modelo, e cada membro com o espaço para a
 * assinatura, a linha e, embaixo dela, a titulação, o nome e a função, e a
 * instituição na linha de baixo. A linha tem a largura do modelo e fica na
 * posição da peça; o texto fica alinhado com ela.
 */
function bancaParaTypst(membros: MembroNaFolha[], banca: FormaDaBanca, peca: { posicao: string; tamanho: string; entre: string }, m: Medidas): string {
  const rotulo = banca.rotulo;
  const d = banca.destaqueDoRotulo;
  const largura = medidaTypst(banca.larguraDaLinha);
  const espaco = banca.espacoParaAssinatura;
  const meioParaDireita = peca.posicao === "do meio para a direita";
  const lado = meioParaDireita ? "left" : (ALINHAMENTO_DA_PECA[peca.posicao] ?? "center");
  const noLugar = (x: string) => (meioParaDireita ? `pad(left: 50%, ${x})` : `align(${lado}, ${x})`);
  const itens: string[] = [`set text(size: ${peca.tamanho}${comODesenho(m.forma.texto.fonte, peca.tamanho)})`, `set par(leading: ${peca.entre}, spacing: ${peca.entre}, justify: false, first-line-indent: 0pt)`];
  if (rotulo) itens.push(noLugar(`[${aplicarDestaque(d, d.maiusculas ? `#upper[${escaparTexto(rotulo)}]` : escaparTexto(rotulo))}]`));
  for (const membro of membros) {
    // R27o-4: a titulação e o nome com o destaque deles; a função e a instituição da mesma linha, não.
    const nome = aplicarDestaque(banca.destaqueDoNome, banca.destaqueDoNome.maiusculas && membro.nome ? `#upper[${escaparTexto(membro.nome)}]` : escaparTexto(membro.nome));
    const linhas = [`${membro.nome ? nome : ""}${escaparTexto(membro.resto)}`, ...membro.deBaixo.map(escaparTexto)].filter(Boolean).join(" \\\n");
    if (!semEspaco(espaco)) itens.push(`v(${espacoTypst(espaco, m.passo)})`);
    itens.push(noLugar(`block(width: ${largura}, {\n    set align(${lado})\n    block(below: 0.4em, line(length: 100%, stroke: 0.5pt))\n    [${linhas}]\n  })`));
  }
  return `{\n  ${itens.join("\n  ")}\n}`;
}

/** O alinhamento do texto no Typst ("justificado" é à esquerda com justify). */
const ALINHAMENTO_DO_TEXTO: Record<string, string> = { "à esquerda": "left", justificado: "left", centralizado: "center", "à direita": "right" };

/**
 * A capa ou a folha de rosto, em três faixas (etapa 3c). A regra (os grupos, os
 * trechos, as frações do espaço que sobra) mora em forma/folha-em-faixas.ts e
 * vale também para o Word (6b-1b); aqui, a folha vira uma grade do Typst.
 */
function folhaEmFaixasParaTypst(folha: FolhaEmFaixas, arrumadas: FaixasDaFolha | undefined, doc: Documento, m: Medidas, e: Escrita, noAlto = false): string {
  const tamanhoDoTexto = medidaTypst(m.forma.texto.tamanho);
  const arrumada = folhaArrumada(doc, m.forma, folha, arrumadas, noAlto);
  // Etapa 3k-1b: as afiliações da folha, com os números sobrescritos (APA) ou as chamadas das notas (ABNT).
  const afiliacoes = arrumada.afiliacoes;
  const notasQueSairam = new Set<number>();
  const pedacoParaTypst = (pd: PedacoDaPeca): string => {
    if ("texto" in pd) return escaparTexto(pd.texto);
    if ("trecho" in pd) return tituloComAparencia([pd.trecho]);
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
  const tamanhoDe = (p: PecaVisivel) => medidaTypst(p.tamanho);
  const entreDe = (p: PecaVisivel) => entreLinhas(p.entrelinha);
  // O código do conteúdo de uma peça (sem a posição); o texto também antes do destaque, para juntar o título e o subtítulo.
  const codigoDaLogo = (id: string, largura: string) => {
    const achada = e.imagem(id);
    return achada
      ? `image(${texto(achada.caminho)}, width: ${largura})`
      : `rect(width: ${largura}, height: ${largura}, stroke: 0.5pt + gray, align(center + horizon, text(size: 8pt)[Logo não encontrada no arquivo]))`;
  };
  const codigoDaPeca = (p: PecaVisivel): { codigo: string; bruto?: string } => {
    if (p.tipo === "logo") return { codigo: codigoDaLogo(p.imagem, medidaTypst(p.largura)) };
    if (p.tipo === "logos") return { codigo: linhaDeLogosParaTypst(p, codigoDaLogo, m) };
    if (p.tipo === "notaDoAutor") return { codigo: notaDoAutorParaTypst(p.paragrafos, p.nota, p.posicao, m, tamanhoDe(p) !== tamanhoDoTexto ? tamanhoDe(p) : undefined) };
    if (p.tipo === "banca") return { codigo: bancaParaTypst(p.membros, p.banca, { posicao: p.posicao, tamanho: tamanhoDe(p), entre: entreDe(p) }, m) };
    const d = p.destaque;
    const linhas = p.linhas.map((ps) => ps.map(pedacoParaTypst).join("")).join(" \\\n");
    const comMaiusculas = d.maiusculas ? `#upper[${linhas}]` : linhas;
    return { codigo: aplicarDestaque(d, comMaiusculas), bruto: comMaiusculas };
  };

  const codigoDoTrecho = (t: TrechoDaFolha): string => {
    const primeira = t.pecas[0];
    const codigos = t.pecas.map(codigoDaPeca);
    let conteudo = "";
    for (const [i, p] of t.pecas.entries()) {
      if (i === 0) conteudo = codigos[0].codigo;
      else {
        const a = t.pecas[i - 1];
        const tituloESub = tituloESubtitulo(a.peca, p.peca);
        // Título e subtítulo com o mesmo destaque (a APA): o destaque vale para os dois, com os dois-pontos.
        const doisPontos = a.tipo === "texto" && a.subtituloEmbaixo ? ": \\\n" : ": ";
        const bA = codigos[i - 1].bruto;
        const bP = codigos[i].bruto;
        if (tituloESub && i === 1 && a.tipo === "texto" && p.tipo === "texto" && bA !== undefined && bP !== undefined && mesmoDestaque(a.destaque, p.destaque)) {
          conteudo = aplicarDestaque(a.destaque, `${bA}${doisPontos}${bP}`);
        } else conteudo += tituloESub ? `${doisPontos}${codigos[i].codigo}` : ` \\\n${codigos[i].codigo}`;
      }
    }
    if (primeira.tipo === "notaDoAutor" || primeira.tipo === "banca" || primeira.tipo === "logos") return conteudo;
    if (primeira.tipo === "logo") {
      if (primeira.posicao === "do meio para a direita") return `pad(left: 50%, ${conteudo})`;
      return `align(${ALINHAMENTO_DA_PECA[primeira.posicao]}, ${conteudo})`;
    }
    const tamanho = tamanhoDe(primeira);
    const entre = entreDe(primeira);
    const regras = [
      ...(tamanho !== tamanhoDoTexto ? [`set text(size: ${tamanho})`] : []),
      // R27o-3: a letra da peça (o título da capa), quando não é a do texto.
      ...(fontes(primeira.fonte, tamanho) !== letraDoTexto(m) ? [`set text(font: ${fontes(primeira.fonte, tamanho)})`] : []),
      ...(nomeNoTypst(primeira.fonte) !== nomeNoTypst(m.forma.texto.fonte) ? regrasDoSobrescrito(primeira.fonte) : []),
      ...(primeira.posicao === "do meio para a direita" ? [`set par(justify: true, leading: ${entre})`] : entre !== m.entre ? [`set par(leading: ${entre})`] : []),
    ];
    const corpo = regras.length ? `{\n  ${regras.join("\n  ")}\n  [${conteudo}]\n}` : `[${conteudo}]`;
    if (primeira.posicao === "do meio para a direita") return `pad(left: 50%, ${corpo})`;
    return regras.length ? `align(${ALINHAMENTO_DA_PECA[primeira.posicao]}, ${corpo})` : `align(${ALINHAMENTO_DA_PECA[primeira.posicao]})${corpo}`;
  };
  // Um grupo: os trechos uma embaixo do outro, com o espaço antes de cada um.
  const codigoDoGrupo = (trechos: TrechoDaFolha[]): string => {
    if (!trechos.length) return "[]";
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

  if (noAlto) return codigoDoGrupo((arrumada.linhas[0] as { grupo: TrechoDaFolha[] }).grupo);

  const linhas: string[] = [];
  const celulas: string[] = [];
  for (const l of arrumada.linhas) {
    if ("fracao" in l) {
      linhas.push(`${l.fracao}fr`);
      celulas.push("[]");
    } else {
      linhas.push("auto");
      celulas.push(codigoDoGrupo(l.grupo));
    }
  }
  // Etapa 3k-1b: com as notas das afiliações (ABNT), a folha vai no fluxo da página, com o espaço que sobra em v(1fr):
  // a grade dentro de um bloco da altura da página não deixaria lugar para as notas no pé.
  if (notasQueSairam.size) return linhas.map((altura, i) => (altura === "auto" ? `block(above: 0pt, below: 0pt, ${celulas[i]})` : `v(${altura})`)).join("\n  ");
  return `grid(columns: (100%,), rows: (${linhas.join(", ")}), ${celulas.join(", ")})`;
}

/**
 * Uma linha de logos (R27o-4): cada uma no lugar que a forma deu, com o meio de todas na mesma altura. Perto da beira da
 * folha, a linha sai das margens, e no alto da folha só ocupa o que passa da margem de cima. A caixa em volta da imagem
 * guarda a altura dela: num lugar mais baixo que a imagem, o Typst a cortaria.
 */
function linhaDeLogosParaTypst(p: Extract<PecaVisivel, { tipo: "logos" }>, logo: (id: string, largura: string) => string, m: Medidas): string {
  const impressa = paginaImpressa(m.modelo);
  const naBeira = p.daBeira !== undefined;
  const esquerda = !naBeira ? "0cm" : impressa.invertidasNoVerso ? `if calc.odd(here().page()) { ${m.margens.esquerda} } else { ${m.margens.direita} }` : m.margens.esquerda;
  const sobe = p.noAlto ? `${m.margens.superior} - ${numero(p.daBeira!)}cm` : "0cm";
  return `context {
  let logos = (${p.logos.map((l) => `(${numero(l.x)}cm, ${logo(l.imagem, `${numero(l.largura)}cm`)})`).join(", ")},)
  let alturas = logos.map(l => measure(l.at(1)).height)
  let altura = calc.max(..alturas)
  let esquerda = ${esquerda}
  let sobe = ${sobe}
  block(width: 100%, height: calc.max(0pt, altura - sobe), logos.zip(alturas).map(((l, a)) => place(top + left, dx: l.at(0) - esquerda, dy: (altura - a) / 2 - sobe, box(height: a, l.at(1)))).join())
}`;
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
function fichaParaTypst(ficha: FichaCatalografica, m: Medidas, e: Escrita, semNumero = false): string {
  const f = m.forma.abertura.ficha;
  // 3n-1a: em frente e verso, a ficha conta (ela é o verso da folha de rosto).
  const naoConta = paginaNaoContadaSai(m.modelo, f.contada) ? "\n#counter(page).update(n => n - 1)" : "";
  const achada = ficha.imagem ? e.imagem(ficha.imagem) : undefined;
  let corpo = "";
  if (achada && ehPaginaInteira(achada.imagem)) {
    // A página inteira: da borda do papel, por cima das margens.
    corpo = naPaginaInteira(achada.caminho, m);
  } else if (achada) {
    const lugar = { "no pé da página": "bottom", "no meio da página": "horizon", "no alto da página": "top" }[f.posicaoNaPagina] ?? "bottom";
    corpo = `align(${lugar} + center, image(${texto(achada.caminho)}, width: ${medidaTypst(f.largura)}))`;
  } else if (ficha.imagem) {
    corpo = `align(bottom + center, rect(width: ${medidaTypst(f.largura)}, height: 7.5cm, stroke: 0.5pt + gray, align(center + horizon, text(size: 8pt)[Ficha não encontrada no arquivo])))`;
  }
  // A marca da página sem número (etapa 3k-2), dentro da folha, para cair na mesma página.
  const marca = semNumero ? `[#metadata(none)<${ETIQUETA_SEM_NUMERO}>]\n  ` : "";
  return `#block(width: 100%, height: 100%, {\n  ${marca}${corpo || "[]"}\n})${naoConta}\n#pagebreak()\n`;
}

/**
 * O número da página de um título no sumário. Com os algarismos arábicos no texto (o de sempre), é o do próprio
 * Typst; com romanos, o número da página sai nos mesmos algarismos que a página mostra (etapa 3k-1a).
 */
function paginaNoSumario(m: Medidas): string {
  const formato = m.forma.pagina.numeracao.texto.formato;
  return formato === "1" ? "it.page()" : `numbering("${formato}", ..counter(page).at(it.element.location()))`;
}

/** O mesmo para a lista de ilustrações e a de tabelas, que leem a página da etiqueta da ilustração. */
function paginaNaLista(m: Medidas): string {
  const formato = m.forma.pagina.numeracao.texto.formato;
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

/** O lugar da dedicatória e da epígrafe na folha (3n-1b, ideia 17). Um valor que o Apud não conhece fica no de sempre. */
function posicaoDaFolhaCurta(posicao: string): { vertical: "top" | "horizon" | "bottom"; recuada: boolean } {
  if (posicao === "em cima") return { vertical: "top", recuada: false };
  if (posicao === "no meio") return { vertical: "horizon", recuada: false };
  if (posicao === "embaixo") return { vertical: "bottom", recuada: false };
  return { vertical: "bottom", recuada: true };
}

/** O alinhamento da frase da epígrafe (o que alguém escolheu nela ou, sem escolha, o do texto) e o lado da autoria (R27o-4). */
function alinhamentoDaEpigrafe(m: Medidas): { justificado: boolean; alinhar: string; lado: string } {
  const { alinhamento, alinhamentoDaAutoria } = m.forma.abertura.epigrafe;
  const lado = alinhamento && ALINHAMENTO_DO_TEXTO[alinhamento];
  return {
    justificado: (alinhamento ?? m.forma.texto.alinhamento) === "justificado",
    alinhar: lado === "center" || lado === "right" ? `  set align(${lado})\n` : "",
    lado: ALINHAMENTO_DO_TEXTO[alinhamentoDaAutoria] ?? "right",
  };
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
  const epigrafe = m.forma.abertura.epigrafe;
  const { justificado, alinhar, lado } = alinhamentoDaEpigrafe(m);
  const autoria = epigrafe.autoria && b.autoria.trim() ? `\n\n#align(${lado})[${escaparTexto(b.autoria.trim())}]` : "";
  const corpo = `{\n  set par(justify: ${justificado}, leading: ${m.entre}, spacing: ${m.entre}, first-line-indent: 0pt)\n${alinhar}  [${ps.map((p) => trechosParaTypst(p, e)).join("\n\n")}${autoria}]\n}`;
  const { recuada } = posicaoDaFolhaCurta(epigrafe.posicao);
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
  return `#page${(b as Bloco).deitada ? "(flipped: true)" : ""}[\n${marca}${naoConta}]\n`;
}

function aberturaParaTypst(doc: Documento, elementos: ElementoDaAbertura[], m: Medidas, e: Escrita, fichaSemNumero = false, numerarAsLinhas?: string): { partes: string[]; folgaEmbaixo: Map<number, string> } {
  const abertura = m.forma.abertura;
  const justificado = m.forma.texto.alinhamento === "justificado";
  const partes: string[] = [];
  const folgaEmbaixo = new Map<number, string>();
  const paragrafos = (ps: TrechoDeTexto[][]) =>
    ps.filter((p) => p.some((t) => t.texto.trim())).map((p) => trechosParaTypst(p, e)).join("\n\n");
  // Uma folha inteira, sem recuo de parágrafo; o pagebreak fecha a folha.
  // A folha com as notas das afiliações (etapa 3k-1b) fica no fluxo da página, para as notas caberem no pé dela.
  const folha = (corpo: string) =>
    corpo.includes(`<${ETIQUETA_DA_AFILIACAO}-`)
      ? `#{\n  set par(first-line-indent: 0pt, justify: false)\n  ${corpo}\n}\n#pagebreak()\n`
      : `#block(width: 100%, height: 100%, {\n  set par(first-line-indent: 0pt, justify: false)\n  ${corpo}\n})\n#pagebreak()\n`;

  // Onde começa a parte de cada elemento, para tirar a página nova do fim dela quando o seguinte não a quer.
  // As regras da página (a página nova, a ímpar, a contagem) são as mesmas do Word (forma/folhas-da-abertura.ts).
  const inicioDe: number[] = [];
  const paginas = paginasDaAbertura(elementos, m.forma, m.tipoDoTrabalho);
  elementos.forEach((el, i) => {
    inicioDe.push(partes.length);
    // A capa não conta (a folha seguinte é a 1, NBR 14724); a página em branco solta antes da folha de rosto também não.
    if (paginas.folhas[i].recomecaEm1) partes.push(`#counter(page).update(1)`);
    switch (el.tipo) {
      case "paginaEmBranco": {
        const achada = el.bloco.pdf ? e.imagem(el.bloco.pdf) : undefined;
        const corpo = achada ? naPaginaInteira(achada.caminho, m) : "[]";
        partes.push(`#block(width: 100%, height: 100%, {\n  [#metadata(none)<${ETIQUETA_SEM_NUMERO}>]\n  ${corpo}\n})\n#pagebreak()\n`);
        break;
      }
      case "capa":
      case "folhaDeRosto": {
        // 3n-1b (ideia 2): o PDF pronto sai na página inteira, no lugar das faixas. Se ele sumiu do arquivo,
        // a folha montada volta (as faixas ficam guardadas no bloco).
        const pronto = el.pdf ? e.imagem(el.pdf) : undefined;
        if (pronto) partes.push(`#block(width: 100%, height: 100%, ${naPaginaInteira(pronto.caminho, m)})\n#pagebreak()\n`);
        else partes.push(comAContagemDasNotas(folha(folhaEmFaixasParaTypst(el.tipo, el.faixas, doc, m, e))));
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
        partes.push(errataParaTypst(el.bloco, m));
        break;
      case "fichaCatalografica":
        partes.push(fichaParaTypst(el.bloco, m, e, fichaSemNumero));
        break;
      case "dedicatoria":
      case "epigrafe": {
        // NBR 14724: no pé da página, do meio para a direita, sem título. Desde a 3n-1b (ideia 17), a posição é
        // regra: em cima, no meio, embaixo, ou embaixo e recuada à direita (a de sempre).
        const el2 = el.bloco;
        const daEpigrafe = el.tipo === "epigrafe" ? alinhamentoDaEpigrafe(m) : { justificado, alinhar: "", lado: "" };
        const autoria = el.tipo === "epigrafe" && abertura.epigrafe.autoria && el.bloco.autoria.trim() ? `\n\n#align(${daEpigrafe.lado})[${escaparTexto(el.bloco.autoria.trim())}]` : "";
        const corpo = `{\n  set par(justify: ${daEpigrafe.justificado}, leading: ${m.entre}, spacing: ${m.entre})\n${daEpigrafe.alinhar}  [${paragrafos(el2.paragrafos)}${autoria}]\n}`;
        const { vertical, recuada } = posicaoDaFolhaCurta(abertura[el.tipo].posicao);
        partes.push(folha(`align(${vertical}, ${recuada ? `pad(left: 50%, ${corpo})` : corpo})`));
        break;
      }
      case "agradecimentos": {
        const rotulo = abertura.agradecimentos.titulo;
        partes.push(`${rotuloDeSecao(rotulo, m)}\n${paragrafos(el.bloco.paragrafos)}\n#pagebreak()\n`);
        break;
      }
      case "resumo":
        // 3n-1b (NBR 6022): com o título em outro idioma numa folha, o resumo em outro idioma não o repete.
        if (paginas.folhas[i].temAlgoEmbaixo) {
          const folga = folgaDepoisDoResumo(m);
          if (folga) folgaEmbaixo.set(partes.length, folga);
        }
        partes.push(resumoParaTypst(el.resumo, m, e, paginas.folhas[i].temAlgoEmbaixo, el.resumo.idioma !== doc.dados.idioma && tituloEmOutroIdiomaNaFolha(doc, m.modelo, doc.dados)));
        break;
      case "sumario":
        partes.push(sumarioParaTypst(doc, m));
        break;
      case "listaDeIlustracoes":
      case "listaDeTabelas":
        partes.push(listaDeIlustracoesParaTypst(el.tipo === "listaDeTabelas" ? "tabelas" : "ilustracoes", m, e, el.tipo === "listaDeIlustracoes" ? el.especie : undefined));
        break;
      case "listaDeSiglas":
      case "listaDeSimbolos":
        partes.push(listaDeSiglasParaTypst(el.bloco, m));
        break;
    }
    // R27o-8: o título e os resumos levam número. A parte que sobe por cima das duas colunas, não: o Typst não numera ali.
    if (numerarAsLinhas) partes[partes.length - 1] = `${levaNumeroNasLinhas(el.tipo) ? numerarAsLinhas : "#set par.line(numbering: none)"}\n${partes[partes.length - 1]}`;
  });
  // Um elemento sem página nova ("só este", como dois resumos na mesma página) fica logo depois do anterior: sai a
  // quebra do fim da parte anterior. O texto pode seguir o último elemento na mesma página (a página de título no
  // alto da página; o artigo em ABNT, NBR 6022, logo depois do resumo).
  const semAQuebra = (k: number) => (partes[k] = partes[k].replace(/\n?#pagebreak\(\)\n$/, "\n"));
  for (let i = 1; i < elementos.length; i++) if (paginas.folhas[i].naMesmaPagina) semAQuebra(inicioDe[i] - 1);
  if (elementos.length && !paginas.texto.paginaNova) semAQuebra(partes.length - 1);
  // Etapa 3k-1a, frente e verso: cada elemento antes do texto começa no anverso (página ímpar), com uma página em
  // branco no verso quando precisa. A ficha catalográfica fica no verso da folha de rosto (NBR 14724).
  elementos.forEach((_, i) => {
    if (!(i + 1 < elementos.length ? paginas.folhas[i + 1].emPaginaImpar : paginas.texto.emPaginaImpar)) return;
    const fim = (i + 1 < elementos.length ? inicioDe[i + 1] : partes.length) - 1;
    for (let k = fim; k >= inicioDe[i]; k--) {
      if (!/#pagebreak\(\)\n$/.test(partes[k])) continue;
      partes[k] = partes[k].replace(/#pagebreak\(\)\n$/, '#pagebreak(to: "odd")\n');
      break;
    }
  });
  if (paginas.texto.recomecaEm1) partes.push(`#counter(page).update(1)`);
  return { partes, folgaEmbaixo };
}

/** O espaço depois do resumo (R27o-2) quando ele sai por cima das duas colunas: a folga embaixo, se passa da de sempre (uma linha do texto). */
function folgaDepoisDoResumo(m: Medidas): string | undefined {
  const { entrelinha, palavrasChave } = m.forma.abertura.resumo;
  const t = palavrasChave.espacoDepois;
  const folga = Number.parseFloat(m.entre) + ("pontos" in t ? t.pontos / emPontos(m.forma.texto.tamanho) : t.linhas * entrelinha * LINHA_SIMPLES);
  return folga > Number.parseFloat(m.passo) + 1e-6 ? `${numero(folga)}em` : undefined;
}

/**
 * Um resumo: o título do trabalho no idioma (se houver), o
 * rótulo (RESUMO, ABSTRACT...), o texto num parágrafo só e as palavras-chave.
 * O rótulo de cada idioma vem do modelo (o Em branco tem os de português,
 * inglês, espanhol, francês, italiano e alemão; um idioma sem rótulo usa o do inglês).
 * Com algo embaixo na mesma página (`temAlgoEmbaixo`), sai o espaço depois das palavras-chave, ou do texto quando não
 * há palavras-chave (R27o-2). Como o da citação longa, ele fica com o maior, ao lado do espaço antes de um título.
 */
function resumoParaTypst(resumo: Resumo, m: Medidas, e: Escrita, temAlgoEmbaixo: boolean, semOTitulo = false): string {
  const f = m.forma.abertura.resumo;
  // Os rótulos do modelo para o idioma, ou os escritos pela pessoa (o resumo em "Outro idioma…", etapa 3j).
  const { rotulo, rotuloDasPalavrasChave: rotuloDasPalavras } = rotulosDoResumo(m.modelo, resumo);
  const k = f.entrelinha;
  const entre = entreLinhas(k);
  const passo = `${numero(k * LINHA_SIMPLES)}em`;
  const palavras = palavrasChave(resumo.palavrasChave, f.palavrasChave.separador, f.palavrasChave.final);
  // Num idioma que o Apud não conhece, o resumo fica com o idioma do trabalho (as aspas e a hifenização).
  const idioma = idiomaParaTypst(resumo.idioma);
  const justificado = m.forma.texto.alinhamento === "justificado";
  const depois = temAlgoEmbaixo ? f.palavrasChave.espacoDepois : undefined;
  // O último parágrafo leva o espaço embaixo num bloco (o `parbreak` faz o texto continuar um parágrafo, com o recuo dele).
  const ultimo = (x: string) => (depois && !semEspaco(depois) ? `  block(width: 100%, above: ${entre}, below: ${comEspaco(m.entre, passo, depois)}, [${x}#parbreak()])` : `  [${x}]`);
  // R27o-8: um parágrafo para cada parte do resumo (o de costume é um só).
  const doTexto = resumo.paragrafos.map((p) => trechosParaTypst(p, e));
  const corpo = palavras || doTexto.length < 2 ? [`  [${doTexto.join("\n\n")}]`] : [`  [${doTexto.slice(0, -1).join("\n\n")}]`, `  parbreak()`, ultimo(doTexto[doTexto.length - 1])];
  const linhas = [
    resumo.titulo?.trim() && !semOTitulo ? `#align(center, block(below: ${m.passo})[#strong[${tituloComAparencia(semEspacosNasPontas(trechosDoTitulo(resumo)))}]])` : "",
    rotuloDeSecao(rotulo, m),
    `#{`,
    m.forma.texto.hifenizacao ? `  set text(hyphenate: auto)\n  ${MAIUSCULAS_INTEIRAS}` : "",
    idioma ? `  set text(lang: ${texto(idioma.lang)}${idioma.region ? `, region: ${texto(idioma.region)}` : ""})` : "",
    `  set par(justify: ${justificado}, leading: ${entre}, spacing: ${entre}, first-line-indent: (amount: ${medidaTypst(f.recuo)}, all: true))`,
    ...(!palavras && doTexto.length === 1 && doTexto[0].trim() ? [ultimo(doTexto[0])] : corpo),
  ];
  if (palavras) {
    const n = f.palavrasChave.espacoAntes;
    linhas.push(`  parbreak()`);
    if (!semEspaco(n)) linhas.push(`  v(${espacoTypst(n, passo)})`);
    linhas.push(`  set par(first-line-indent: (amount: ${medidaTypst(f.palavrasChave.recuo)}, all: true))`);
    linhas.push(ultimo(`${aplicarDestaque(f.palavrasChave.destaqueDoRotulo, escaparTexto(rotuloDasPalavras))} ${escaparTexto(palavras)}`));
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
function sumarioParaTypst(doc: Documento, m: Medidas): string {
  const doTexto = textoDe(doc);
  const f = m.forma.abertura.sumario;
  const rotulo = f.titulo;
  // 3n-2b: o destaque de cada nível no sumário, quando não é "como no título" (as maiúsculas valem como escritas).
  const doNivel = new Map<number, string>();
  for (const [n, d] of f.destaquesPorNivel) doNivel.set(n, destaqueDoTituloTypst(d, "x", d.maiusculas));
  const base = doNivel.size ? "destaque-no-sumario" : "destaque-do-titulo";
  // Um título com destaque próprio ("só este") sai no sumário com o destaque dele, não o do nível (etapa 3d),
  // menos quando o sumário dá ao nível um destaque próprio (3n-2b).
  const destaqueProprio = (b: Titulo) => {
    if (!m.titulosComDestaque.has(b) || doNivel.has(b.nivel)) return undefined;
    const proprio = m.forma.titulos.doNivel(b.nivel, b.excecoes);
    return (x: string) => destaqueDoTituloTypst(proprio.destaque, x, proprio.maiusculas);
  };
  // R27o-3: cada entrada com a letra do título dela, no tamanho do texto, também na ligação e na página (como no LaTeX e no Word).
  const { niveis, semNumero } = m.forma.titulos;
  const naLetra = (fonte: string, x: string) => (nomeNoTypst(fonte) === nomeNoTypst(m.forma.texto.fonte) ? x : `text(font: ${fontes(fonte, m.forma.texto.tamanho)}, ${x})`);
  const comLetra = niveis.some((n) => naLetra(n.fonte, "x") !== "x") || naLetra(semNumero.fonte, "x") !== "x";
  const proprios: string[] = [];
  // 3n-2b: o apêndice e o anexo com as maiúsculas só no rótulo saem no sumário como no texto.
  for (const b of doTexto) if (ehParteDepoisDoTexto(b) && m.titulosComDestaque.has(b) && !doNivel.has(1)) proprios.push(`${texto(m.titulosComDestaque.get(b)!)}: x => ${destaqueSemMaiusculas(m, "x")}`);
  const numeros = doTexto.flatMap((b) => {
    if (b.tipo !== "titulo" || !temConteudo(b.trechos)) return [];
    const proprio = destaqueProprio(b);
    if (proprio) proprios.push(`${texto(m.titulosComDestaque.get(b)!)}: x => ${proprio("x")}`);
    // R0c-11 (B-D17): a coluna mede só os números que o sumário mostra: não os dos níveis que ele não traz, nem os
    // dos títulos de dentro de um apêndice ou anexo (fora do sumário). O título que corre no parágrafo também
    // leva o número dele (R27o-4).
    if (b.nivel > f.niveis || m.dentroDeParte.has(b) || b === m.doComeco) return [];
    const { numero: n } = numeroETexto(b, m);
    if (!n) return [];
    return [naLetra(niveis[b.nivel - 1].fonte, proprio ? proprio(`[${escaparTexto(n)}]`) : `${base}(${b.nivel}, [${escaparTexto(n)}])`)];
  });
  // 3n-2b: as entradas recuadas por nível, um recuo a mais a cada nível (o número continua na coluna dele).
  const naEntrada = (x: string) => (f.entradasRecuadas ? `pad(left: (it.level - 1) * ${medidaTypst(f.recuoDeCadaNivel)}, ${x})` : x);
  const ligacao = f.ligacaoPontilhada ? "box(width: 1fr, repeat(gap: 0.15em)[.])" : "h(1fr)";
  // R27o-3: o espaço antes de cada nível 1, menos na primeira entrada e nas seções de um apêndice (elas são da parte).
  const comEspacoNoNivel1 = !semEspaco(f.espacoAntesDoNivel1);
  // Sem títulos de destaque próprio, o destaque de cada linha é o do nível.
  const d = (x: string) => (proprios.length ? `d(${x})` : `${base}(it.level, ${x})`);
  const doTitulo = (x: string) => (comLetra ? `letra(${x})` : x);
  return [
    rotuloDeSecao(rotulo, m),
    `#{`,
    `  set par(first-line-indent: 0pt, justify: false, leading: ${m.entre}, spacing: ${m.entre})`,
    ...(proprios.length ? [`  let proprios = (${proprios.join(", ")},)`] : []),
    ...(doNivel.size ? [`  let destaque-no-sumario(n, x) = ${[...doNivel].map(([n, x]) => `if n == ${n} { ${x} }`).join(" else ")} else { destaque-do-titulo(n, x) }`] : []),
    // 6c: o título 4 ou 5 da APA entra no sumário sem o ponto do fim.
    ...([...m.naMesmaLinha].some((n) => m.noSumario.has(n)) ? [`  show <${MARCA_DO_FINAL}>: none`] : []),
    // R0c-11 (A-M2 = B-M1): a largura do número mais longo, medida uma vez, e não de novo em cada entrada.
    `  context {`,
    `  let numeros = (${numeros.join(", ")}${numeros.length === 1 ? "," : ""})`,
    `  let largura = calc.max(0pt, ..numeros.map(x => measure(x).width))`,
    `  let recuo = if largura == 0pt { 0pt } else { largura + 0.5em }`,
    ...(comEspacoNoNivel1 ? [`  let primeira = query(heading.where(outlined: true)).filter(h => h.level <= ${f.niveis}).map(h => h.location()).at(0, default: none)`] : []),
    `  show outline.entry: it => context {`,
    ...(proprios.length
      ? [
          `    let chave = if it.element.has("label") { str(it.element.label) } else { "" }`,
          `    let d(x) = if chave in proprios { proprios.at(chave)(x) } else { ${base}(it.level, x) }`,
        ]
      : []),
    ...(comLetra
      ? [
          `    let letra(x) = ${semNumeroTemLetra(m) ? `if it.element.supplement == ${MARCA_DO_SEM_NUMERO} { ${naLetra(semNumero.fonte, "x")} } else ` : ""}${niveis.map((n, i) => `if it.level == ${i + 1} { ${naLetra(n.fonte, "x")} }`).join(" else ")} else { x }`,
        ]
      : []),
    `    let numero = if it.element.numbering == none { [] } else { ${doTitulo(d("numbering(it.element.numbering, ..counter(heading).at(it.element.location()))"))} }`,
    // R27o-1: o número da página vai preso à ligação (o sinal que não deixa partir, como no sumário do próprio Typst, e o "~"): sozinho na
    // linha de baixo, ele ficava à esquerda.
    // O número e um espaço até a largura do mais longo (sem caixa, para ficar na mesma linha de base); as linhas seguintes do título ficam sob a primeira letra.
    `    block(above: ${comEspacoNoNivel1 ? `${m.entre} + if it.level == 1 and it.element.location() != primeira${temSecaoNoNivel1(doc, m.modelo) ? ` and it.element.supplement != ${MARCA_DA_SECAO_DA_PARTE}` : ""} { ${espacoTypst(f.espacoAntesDoNivel1, m.passo)} } else { 0pt }` : m.entre}, below: ${m.entre}, ${naEntrada(doTitulo(`link(it.element.location(), par(hanging-indent: recuo)[#numero#h(recuo - measure(numero).width)#${d("it.body()")} ${"#"}${ligacao}#sym.wj~#${paginaNoSumario(m)}])`))})`,
    `  }`,
    `  outline(title: none, depth: ${f.niveis})`,
    `  }`,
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
function listaDeIlustracoesParaTypst(qual: ListaDaIlustracao, m: Medidas, e: Escrita, especie?: string): string {
  const f = m.forma.abertura.listas;
  const ligacao = f.ligacaoPontilhada ? "box(width: 1fr, repeat(gap: 0.15em)[.])" : "h(1fr)";
  // 3n-2a: a lista de uma espécie só traz só aquela espécie, com o título dela ("Lista de gráficos").
  const itens = [...m.numeros.values()].filter((n) => (qual === "tabelas" ? n.lista === "tabelas" : entraNaListaDeIlustracoes(n, especie)));
  const tituloDaLista = especie ? tituloDaListaNoModelo(m.modelo, especie) : qual === "tabelas" ? f.tituloDasTabelas : f.tituloDasIlustracoes;
  const prefixo = (n: NumeroDaIlustracao) => `[${escaparTexto(`${n.rotulo} ${n.numeroEscrito}`)}${escaparTexto(m.ilustracoes.separador)}]`;
  const titulo = (n: NumeroDaIlustracao) => trechosParaTypst(tituloNaLista(n.bloco), { ...e, termos: undefined });
  return [
    rotuloDeSecao(tituloDaLista, m),
    `#{`,
    `  set par(first-line-indent: 0pt, justify: false, leading: ${m.entre}, spacing: ${m.entre})`,
    `  let prefixos = (${itens.map(prefixo).join(", ")}${itens.length === 1 ? "," : ""})`,
    // R0c-11 (A-M2 = B-M1): a largura do prefixo mais longo, medida uma vez, e não de novo em cada linha.
    `  context {`,
    // R27o-1: medido sozinho, o prefixo perde o espaço do fim, e a primeira linha começava esse espaço à direita das outras.
    `  let medida(x) = measure(x + [|]).width - measure([|]).width`,
    `  let largura = calc.max(0pt, ..prefixos.map(medida))`,
    `  let linha(etiqueta, prefixo, titulo) = context {`,
    `    let q = query(etiqueta)`,
    `    let pagina = if q.len() > 0 { ${paginaNaLista(m)} } else { "" }`,
    // Como no sumário: o prefixo e um espaço até a largura do mais longo, na mesma linha de base; as linhas seguintes ficam sob o título.
    // A página vai presa à ligação, como no sumário.
    `    let corpo = par(hanging-indent: largura)[#prefixo#h(largura - medida(prefixo))#titulo #${ligacao}#sym.wj~#pagina]`,
    `    block(above: ${m.entre}, below: ${m.entre}, if q.len() > 0 { link(q.first().location(), corpo) } else { corpo })`,
    `  }`,
    ...itens.map((n, i) => `  linha(<${m.etiquetas.get(n.bloco)}>, prefixos.at(${i}), [${titulo(n)}])`),
    `  }`,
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
function errataParaTypst(errata: Errata, m: Medidas): string {
  const f = m.forma.abertura.errata;
  const [folha, linha, onde, leia] = f.colunas;
  const todos = f.todosOsFios;
  const so = (ts: TrechoDeTexto[]) => soTextoParaTypst(ts);
  const celulas = linhasDaErrata(errata).flatMap((l) => [`[${escaparTexto(l.folha.trim())}]`, `[${escaparTexto(l.linha.trim())}]`, `[${so(l.ondeSeLe)}]`, `[${so(l.leiaSe)}]`]);
  const cabecalho = [folha, linha, onde, leia].map((c) => `[${escaparTexto(c ?? "")}]`).join(", ");
  const referencia = errata.referencia.some((t) => t.texto.trim()) ? `#par[${so(errata.referencia)}]\n#v(${m.passo})\n` : "";
  const fios = todos ? "stroke: 0.5pt" : "stroke: none";
  const linhasDeFora = todos ? "" : ", table.hline(y: 0, stroke: 0.5pt), table.hline(y: 1, stroke: 0.5pt), table.hline(stroke: 0.5pt)";
  return [
    rotuloDeSecao(f.titulo, m),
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
function listaDeSiglasParaTypst(lista: ListaDeSiglas, m: Medidas): string {
  const f = lista.tipo === "listaDeSiglas" ? m.forma.abertura.siglas : m.forma.abertura.simbolos;
  const pares = paresEmOrdem(lista, f.ordemAlfabetica);
  const destaque = f.destaqueDoTermo;
  const celulas = pares.flatMap((p) => [`[${aplicarDestaque(destaque, soTextoParaTypst(p.termo))}]`, `[${soTextoParaTypst(p.significado)}]`]);
  return [
    rotuloDeSecao(f.titulo, m),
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
function listaDeReferencias(lista: ListaPronta, m: Medidas, forma: { titulo?: string; porCapitulo?: boolean } = {}): string {
  const rotulo = forma.titulo ?? m.forma.referencias.titulo;
  const centralizado = m.forma.titulos.semNumero.centralizado;
  const titulo = `heading(level: 1, numbering: none, outlined: ${forma.porCapitulo ? "false" : "true"}${comAMarcaDoSemNumero(m)})[${escaparTexto(rotulo)}]`;
  return [
    centralizado ? `#align(center, ${titulo})` : `#${titulo}`,
    `#{`,
    ...formaDaLista(lista.recuoDoEstilo, m),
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
function notasDeFimParaTypst(entradas: string[], rotulo: string, m: Medidas, doCapitulo: boolean): string {
  const centralizado = m.forma.titulos.semNumero.centralizado;
  const titulo = `heading(level: 1, numbering: none, outlined: ${doCapitulo ? "false" : "true"}${comAMarcaDoSemNumero(m)})[${escaparTexto(rotulo)}]`;
  return [centralizado ? `#align(center, ${titulo})` : `#${titulo}`, ...entradas, ""].join("\n");
}

/**
 * O bloco "Referência da obra" (5f-3; decisão 38, item 1): a referência de uma
 * obra no meio do texto (a resenha, a ficha de leitura), na forma da própria
 * lista de referências (fonte, tamanho, entrelinha, alinhamento, recuo das
 * linhas seguintes), com o espaço entre as referências antes e depois.
 */
function referenciaDaObraParaTypst(ref: ReferenciaPronta, recuoDoEstilo: boolean, m: Medidas): string {
  return [`#{`, ...formaDaLista(recuoDoEstilo, m), `  ${referenciaParaTypst(ref)}`, `}`, ""].join("\n");
}

/** As regras da forma da lista de referências, dentro de um bloco do Typst (#{ … }): a lista e o bloco "Referência da obra" (5f-3). */
function formaDaLista(recuoDoEstilo: boolean, m: Medidas): string[] {
  const f = m.forma.referencias;
  // A entrelinha da própria lista (4a-2): com a peça das citações, a lista da APA (dupla) pode
  // estar num trabalho da ABNT (texto em 1,5). Nos modelos de antes, ela era a simples ou a do texto.
  const k = f.entrelinha;
  const simples = k === 1;
  const branco = espacoTypst(f.espacoEntre, `${numero(LINHA_SIMPLES)}em`);
  const entreAsLinhas = simples ? "0em" : entreLinhas(k);
  const entreReferencias = simples ? branco : `${entreAsLinhas} + ${branco}`;
  const alinhamento = f.alinhamento;
  const justificar = alinhamento === "justificado";
  // A fonte e o tamanho da própria lista (5c), só quando não são os do Texto.
  const daLetra = [
    fontes(f.fonte, f.tamanho) !== letraDoTexto(m) ? `font: ${fontes(f.fonte, f.tamanho)}` : "",
    !mesmaMedida(f.tamanho, m.forma.texto.tamanho) ? `size: ${medidaTypst(f.tamanho)}` : "",
  ].filter(Boolean);
  // Desde a 4a-3, "como no estilo": o recuo que o estilo CSL pede (1,27 cm ou nenhum).
  const recuo = f.recuoEmCm(recuoDoEstilo);
  const pendente = recuo === 0 ? "0pt" : `${numero(recuo)}cm`;
  return [
    ...(daLetra.length ? [`  set text(${daLetra.join(", ")})`] : []),
    ...(f.fonte !== m.forma.texto.fonte ? regrasDoSobrescrito(f.fonte).map((regra) => `  ${regra}`) : []),
    `  set par(justify: ${justificar}, first-line-indent: 0pt, hanging-indent: ${pendente}, leading: ${entreAsLinhas}, spacing: ${entreReferencias})`,
    ...(alinhamento === "centralizado" || alinhamento === "à direita" ? [`  set align(${ALINHAMENTO_DO_TEXTO[alinhamento]})`] : []),
    // R27k: justificada, a referência ocupa a largura toda; sem isso, o bloco dela tem a largura da linha natural mais comprida.
    `  set block(spacing: ${entreReferencias}${justificar ? ", width: 100%" : ""})`,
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
 * sem passar pela marcação: o "*" e o "_" saem como estão. As aspas retas viram
 * a aspa do Typst (`#smartquote`), que as curva pela regra e pelo idioma do
 * texto, como no resto do trabalho e no Word (R0c-6, A-D12). O citeproc já curva
 * as dos campos da obra; sobravam as da referência escrita à mão.
 */
export function referenciaParaTypst(ref: ReferenciaPronta): string {
  return `block(par[${pedacosDaListaParaTypst(ref.pedacos)}])`;
}

/** Os pedaços de uma referência (ou de uma nota montada), com os endereços em caixas que não se partem (R0d-5). */
function pedacosDaListaParaTypst(pedacos: PedacoDaLista[], escrito: (p: PedacoDaLista) => string | undefined = () => undefined): string {
  const feitos = comEnderecos(
    pedacos.map((p) => p.texto),
    pedacos.map((p) => !!enderecoQueAbre(p.endereco)),
    comAspasDoTypst,
  );
  return pedacos.map((p, k) => escrito(p) ?? (p.formula !== undefined ? pedacoDaListaParaTypst(p, formulaNaFraseParaTypst({ formula: p.formula })) : undefined) ?? `${feitos[k].antes}${pedacoDaListaParaTypst(p, feitos[k].conteudo)}`).join("");
}

/** Um pedaço de endereço mais longo que isto vai sem caixa: numa coluna estreita, ele pode não caber numa linha. */
const MAIS_LONGO_NUMA_CAIXA = 35;

/**
 * Os textos (os pedaços de uma referência, ou o texto de um trecho) com os endereços da internet em caixas
 * (R0d-5; enderecos.ts): uma caixa por pedaço entre dois pontos em que a APA 7 deixa o endereço partir, e o Typst
 * só parte entre as caixas. Um endereço é o pedaço com link (`ligados`: o pedaço inteiro, também o DOI sem o
 * "https://doi.org/") ou o que o texto mostra começando por "http://", "https://" ou "www."; os pedaços vizinhos se
 * juntam, e o endereço que começa num pedaço e acaba no seguinte (o "https://doi.org/" em texto e o resto no link)
 * leva, na emenda que não é um ponto de quebra, o "word joiner" (U+2060), que o Typst não parte e o PDF não mostra.
 * Sem endereço, cada texto sai como `escrever` o escreve, como antes.
 */
function comEnderecos(textos: string[], ligados: boolean[], escrever: (s: string) => string): { antes: string; conteudo: string }[] {
  const tudo = textos.join("");
  const faixas: [number, number][] = [...enderecosNoTexto(tudo)];
  let pos = 0;
  textos.forEach((t, k) => {
    if (ligados[k] && t) faixas.push([pos, pos + t.length]);
    pos += t.length;
  });
  if (!faixas.length) return textos.map((t) => ({ antes: "", conteudo: escrever(t) }));
  // As faixas que se tocam ou se cobrem viram uma só (o "https://doi.org/" e o link que vem colado nele).
  faixas.sort((a, b) => a[0] - b[0]);
  const juntas: [number, number][] = [];
  for (const f of faixas) {
    const ultima = juntas[juntas.length - 1];
    if (ultima && f[0] <= ultima[1]) ultima[1] = Math.max(ultima[1], f[1]);
    else juntas.push([f[0], f[1]]);
  }
  const quebras = new Set(juntas.flatMap(([de, ate]) => pontosDeQuebra(tudo.slice(de, ate)).map((i) => de + i)));
  const faixaEm = (i: number) => juntas.find(([de, ate]) => de <= i && i < ate);
  pos = 0;
  return textos.map((t) => {
    const de = pos;
    const ate = (pos += t.length);
    if (!t) return { antes: "", conteudo: escrever(t) };
    // Onde o texto deste pedaço se corta: o começo e o fim de cada endereço e os pontos de quebra dentro dele.
    const cortes = [...new Set([de, ...juntas.flat(), ...quebras, ate])].filter((i) => i >= de && i <= ate).sort((a, b) => a - b);
    let conteudo = "";
    let solto = "";
    for (let k = 0; k < cortes.length - 1; k++) {
      const pedaco = tudo.slice(cortes[k], cortes[k + 1]);
      if (!faixaEm(cortes[k])) {
        solto += pedaco;
        continue;
      }
      if (solto) conteudo += escrever(solto);
      solto = "";
      conteudo += pedaco.length > MAIS_LONGO_NUMA_CAIXA ? escrever(pedaco) : `#box[${escrever(pedaco)}]`;
    }
    if (solto) conteudo += escrever(solto);
    const faixa = faixaEm(de);
    const emenda = !!faixa && faixa[0] < de && !quebras.has(de);
    return { antes: emenda ? "#sym.wj" : "", conteudo };
  });
}

/** Um texto do Typst (#"…") com cada aspa reta no lugar de uma aspa do Typst, que o Typst curva como no texto. */
function comAspasDoTypst(s: string): string {
  return (
    s
      .split(/(["'])/)
      .filter(Boolean)
      .map((x) => (x === '"' ? "#smartquote(double: true)" : x === "'" ? "#smartquote(double: false)" : `#${texto(x)}`))
      .join("") || `#${texto("")}`
  );
}

/** Um pedaço da referência, com as marcas na mesma ordem em que o Typst as punha. */
function pedacoDaListaParaTypst(p: PedacoDaLista, conteudo = comAspasDoTypst(p.texto)): string {
  let c = conteudo;
  // Só http, https e mailto viram link (R0c-1): outro começo (como "javascript:") sai como texto.
  const endereco = enderecoQueAbre(p.endereco);
  if (endereco) c = `#link(${texto(endereco)})[${c}]`;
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
  referencia?: (r: ReferenciaCruzada) => string;
  /** O que vai antes da chamada de uma nota que é a primeira a citar uma figura que flutua (R27o-4). */
  marcaDaNota?: (n: NotaDeRodape) => string;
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
  /** O trecho está num título (R27a-1): as maiúsculas e os marcadores do PDF pedem cuidado com a fórmula. */
  noTitulo?: boolean;
  /** O título do trabalho com aparência (R27e-3): as maiúsculas não mudam as letras dos índices, e a fórmula curta não se parte. */
  indicesComoEscritos?: boolean;
  /** Por fórmula de título, na ordem: a regra que a desenha no lugar do texto legível. */
  formulasDosTitulos: string[];
  /** Dentro de uma tabela (R27o-7): o texto de cada nota de rodapé que ela chama, para medir se cabem na página dela. */
  corposDasNotas?: string[];
}

/** As notas de fim (14d-2): o conversor as numera e junta até o fim do capítulo ou do trabalho. */
interface NotasDeFim {
  contagem: number;
  /** O número que sai de cada nota, pelo número do motor (para o "ref."). */
  numeros: Map<number, number>;
  /** As notas que ainda não saíram, já em Typst. */
  entradas: string[];
  /** Há figuras ou tabelas que saem no fim do trabalho (R27o-7): a ordem das notas na página não é a do motor. */
  foraDeOrdem: boolean;
  /** Enquanto se escreve uma delas: as notas dela, pelo número do motor. */
  guardadas?: number[];
}

/** Os pedaços de uma citação no formato do Typst (num estilo importado, também o negrito, o sobrescrito e o versalete). */
export function pedacosParaTypst(pedacos: Pedaco[], e?: Escrita): string {
  return pedacos
    .map((p, i) => {
      let c = p.formula === undefined ? escaparTexto(p.texto) : e ? formulaParaTypst({ formula: p.formula }, e) : formulaNaFraseParaTypst({ formula: p.formula });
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

/** As exceções de um título que mudam o destaque dele (e, por isso, como ele aparece no sumário). */
const temDestaqueProprio = (ex: Excecoes | undefined) => !!ex && Object.keys(ex).some((k) => k === "destaque" || k === "maiúsculas sozinho");

/**
 * Os títulos com destaque próprio, cada um com uma etiqueta pela posição dele
 * no texto: os de "só este" e (3n-2b) os apêndices e anexos com as maiúsculas
 * só no rótulo, para o sumário mostrá-los como saem no texto. O do trabalho, no
 * começo do texto, não vai ao sumário nem entra na conta das posições (R14h).
 */
function titulosComDestaque(doc: Documento, forma: FormaResolvida, doComeco: Titulo | undefined): Map<Bloco, string> {
  const doTexto = textoDe(doc).filter((b) => b !== doComeco);
  const saida = new Map<Bloco, string>();
  doTexto.forEach((b, i) => {
    if (b.tipo === "titulo" && temConteudo(b.trechos) && temDestaqueProprio(b.excecoes)) saida.set(b, `apud-titulo-${i}`);
    if (ehParteDepoisDoTexto(b) && temConteudo(b.trechos) && forma.depois[b.tipo].soNoRotulo) saida.set(b, `apud-titulo-${i}`);
  });
  return saida;
}

/** O destaque do nível 1 sem as maiúsculas (o título do apêndice com as maiúsculas só no rótulo). */
function destaqueSemMaiusculas(m: Medidas, x: string): string {
  return destaqueDoTituloTypst(m.forma.titulos.niveis[0].destaque, x, false);
}

/** As notas com "só esta", na ordem do texto, cada uma com uma etiqueta. */
function notasComExcecao(doc: Documento): Map<NotaDeRodape, string> {
  const doTexto = textoDe(doc);
  const saida = new Map<NotaDeRodape, string>();
  for (const trechos of textosDosBlocos(doTexto)) {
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
  const forma = m.formasDosTitulos.get(b);
  const automatico = !!forma?.naParte || (!m.dentroDeParte.has(b) && m.forma.titulos.doNivel(b.nivel, b.excecoes).numeraSozinho);
  return numeroDoTituloNoPercurso(b, automatico, forma, m.doComeco);
}

/** R27o-3: a seção de um apêndice escrita no nível 1 e com número ("A.1") está no sumário, mas não é um capítulo: o título da seção no cabeçalho continua o do apêndice. */
const MARCA_DA_SECAO_DA_PARTE = "[apud-secao-da-parte]";
const temSecaoNoNivel1 = (doc: Documento, modelo: ModeloResolvido) => [...formasDosTitulos(doc, modelo)].some(([b, f]) => f.naParte && b.tipo === "titulo" && b.nivel === 1);

/** A quebra antes de um título que começa em página nova ("fraca": não deixa página em branco). */
const PAGINA_NOVA = "#pagebreak(weak: true)";
/** A quebra antes da seção primária em frente e verso: a seguinte cai numa página ímpar (a da frente), com uma página em branco no verso se for preciso. */
const PAGINA_NOVA_IMPAR = '#pagebreak(weak: true, to: "odd")';

/**
 * Um parágrafo. Com a forma do Texto, sai como está (as regras gerais valem).
 * Com outra (exceção "só este", ou o Parágrafo mudado para todos), sai com as
 * regras dele, valendo só dentro dele.
 */
function paragrafoComForma(corpo: string, forma: FormaDoParagrafo, m: Medidas): string {
  if (mesmaFormaDoParagrafo(forma, m.formaDoTexto)) return `${corpo}\n`;
  const entre = `${numero((forma.entrelinha - 1) * LINHA_SIMPLES)}em`;
  // R6k-3: o tamanho próprio do parágrafo. A entrelinha e o intervalo, em "em", acompanham a letra dele; o recuo, em cm, não muda.
  const letra = mesmaMedida(forma.tamanho, m.formaDoTexto.tamanho) ? [] : [`#set text(size: ${medidaTypst(forma.tamanho)}${comODesenho(m.forma.texto.fonte, forma.tamanho)})`];
  const regras = [...letra, `#set par(justify: ${forma.alinhamento === "justificado"}, leading: ${entre}, spacing: ${entre}, first-line-indent: (amount: ${medidaTypst(forma.recuo)}, all: true))`];
  if (forma.alinhamento === "centralizado") regras.push(`#set align(center)`);
  if (forma.alinhamento === "à direita") regras.push(`#set align(right)`);
  return `#[\n${regras.join("\n")}\n${corpo}\n]\n`;
}

function blocoParaTypst(b: Bloco, m: Medidas, e: Escrita): string {
  switch (b.tipo) {
    case "paragrafo": {
      // Parágrafos vazios não viram linhas em branco: o espaço é da norma, não da pessoa.
      if (!temConteudo(b.trechos)) return "";
      const doModelo = formaDoParagrafo(m.modelo, "paragrafo", b.excecoes);
      const forma = m.semRecuo.has(b) ? { ...doModelo, recuo: SEM_RECUO } : doModelo;
      const papel = m.enunciados.get(b);
      const rotulo = papel?.rotulo ? rotuloParaTypst(papel.e, m, e) : "";
      // O rótulo sozinho na linha fica preso ao que vem embaixo.
      if (papel?.rotulo === "sozinho") return noBlocoDoParagrafo(b, forma, `#block(above: ${m.entre}, below: ${m.entre}, width: 100%, sticky: true)[\n${paragrafoComForma(`#par[${rotulo}]`, forma, m)}]\n`, m);
      return noBlocoDoParagrafo(b, forma, paragrafoComForma(`${rotulo && `${rotulo} `}${noEnunciado(trechosParaTypst(b.trechos, e), b, m, b.trechos)}${restoDaLinha(b, forma.alinhamento, m)}`, forma, m), m);
    }
    case "titulo": {
      if (!temConteudo(b.trechos)) return "";
      // O número (do Apud ou o escrito pela pessoa) vai como a "numeração" do título:
      // assim ele fica numa coluna própria (para o alinhamento) e também no sumário.
      const { numero, trechos } = numeroETexto(b, m);
      const numeracao = numero ? `(..n) => ${texto(numero)}` : "none";
      // Nos níveis que correm no parágrafo, o sinal do fim (o da pessoa ou o que falta) vai numa marca que o sumário
      // esconde: o título entra nele sem o ponto, como no Word (decisão do Claude, 09/12/2026).
      // Sem sumário que mostre o nível, o código fica o de antes.
      const corre = m.naMesmaLinha.has(b.nivel) && b !== m.doComeco;
      const marcado = corre && m.noSumario.has(b.nivel);
      const semFinal = marcado ? semOFinal(trechos, m.finalNaMesmaLinha) : undefined;
      const sinal = semFinal ? m.finalNaMesmaLinha : corre ? finalQueFalta(trechos, m.finalNaMesmaLinha) : "";
      const fim = !sinal ? "" : marcado ? `#[${escaparTexto(sinal)}]<${MARCA_DO_FINAL}>` : escaparTexto(sinal);
      // Com destaque próprio, uma etiqueta: o sumário mostra o título como ele sai no texto (etapa 3d).
      const etiqueta = m.titulosComDestaque.get(b) ?? m.etiquetasDasSecoes.get(b);
      // Dentro de um apêndice ou anexo, o título não entra no sumário (etapa 3g); o do trabalho no começo do texto também não.
      const naParte = b.nivel === 1 && m.formasDosTitulos.get(b)?.naParte ? `, supplement: ${MARCA_DA_SECAO_DA_PARTE}` : "";
      const fora = m.dentroDeParte.has(b) || b === m.doComeco ? ", outlined: false" : naParte;
      const titulo = `#heading(level: ${b.nivel}, numbering: ${numeracao}${fora})[${b === m.doComeco && soOTituloEscrito(b) ? m.tituloDoTrabalho : trechosParaTypst(semFinal ?? trechos, { ...e, semNota: true, noTitulo: true, ...(b === m.doComeco && m.tituloComAparencia ? { indicesComoEscritos: true } : {}) })}${fim}]${etiqueta ? ` <${etiqueta}>` : ""}`;
      // 3n-2b: os termos do índice do título deixam a marca depois do heading (dentro dele, o sumário a repetiria).
      const termos = e.termos ? [...marcasDosTermos(b.trechos, e.termos).values()].join("") : "";
      const regra = regraDoTituloComExcecao(b.nivel, b.excecoes, m, !!numero);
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
      return semPartir(epigrafeNoTextoParaTypst(b, m, e), m);
    case "espaco":
      return espacoParaTypst(b, m);
    case "referencias":
      return e.lista(b);
    case "referenciaDaObra":
      return e.referenciaDaObra(b);
    case "citacaoLonga":
      return b.paragrafos.some(temConteudo) ? citacaoLongaParaTypst(b, m, e) : "";
    case "figura":
      return nasDuasColunas(b, semPartir(figuraParaTypst(b, m, e), m), m);
    case "equacao":
      return equacaoParaTypst(b, m);
    // R27c: o rótulo já virou um parágrafo (percurso/enunciados.ts).
    case "enunciado":
      return "";
    case "tabela":
      return nasDuasColunas(b, semPartir(tabelaInteira(b, m, e), m), m);
    case "codigo":
      return codigoParaTypst(b, m, e);
    case "algoritmo":
      return algoritmoParaTypst(b, m, e);
    case "apendice":
    case "anexo":
      return parteParaTypst(b, m, e);
    case "glossario":
      return glossarioParaTypst(b, m, e);
    case "indice":
      return indiceParaTypst(b, m, e);
  }
}

/** O que a equação em linha própria tem de espaço em volta, além do que há entre dois parágrafos. */
const FOLGA_DA_EQUACAO = "0.6em";

/**
 * O que sobra na última linha do parágrafo antes de uma equação (R27o-3): uma caixa sem nada que ocupa o resto da linha e guarda a
 * largura dele. Por ela, o espaço como no LaTeX sabe se a linha é curta, em qualquer página ou coluna. Presa à última palavra, ela
 * não faz uma linha nova; o sinal que a prende vai noutro tamanho, para a letra que não o tem não trocar a última letra de desenho.
 */
function restoDaLinha(b: Bloco, alinhamento: string, m: Medidas): string {
  // A linha no centro ou à direita não tem um fim a medir: a caixa a levaria para a esquerda.
  const marca = alinhamento === "centralizado" || alinhamento === "à direita" ? undefined : m.antesDaEquacao.get(b);
  return marca ? `#text(size: 0.1pt, sym.wj)#box(width: 1fr, layout(resto => [#metadata(resto.width)#label("${marca}-resto")]))` : "";
}

/** A equação em linha própria (R27a-1; equacoes/typst.ts tem o desenho). A sem fórmula não sai, como um parágrafo vazio. */
function equacaoParaTypst(b: Equacao, m: Medidas): string {
  const n = m.equacoes.get(b);
  if (!n) return "";
  const comParenteses = (numero: string | undefined) => (numero === undefined ? "none" : `[${escaparTexto(numeroNaEquacao(numero, m.formaDasEquacoes))}]`);
  const { formula } = n.leitura;
  const papel = m.enunciados.get(b);
  const fim = papel?.ultimo && papel.e.fim ? `[${FIM_DA_DEMONSTRACAO}]` : "";
  if (!formula) {
    // O código, como a pessoa o escreveu, com o número que a equação já tinha.
    const codigo = `[${codigoComoTexto(b.formula)}]`;
    const naEsquerda = m.formaDasEquacoes.numeroNaEsquerda;
    const celulas = n.numero === undefined ? [codigo] : naEsquerda ? [comParenteses(n.numero), codigo] : [codigo, comParenteses(n.numero)];
    if (fim) celulas.push(fim);
    const colunas = n.numero === undefined ? (fim ? "(1fr, auto)" : "1") : `${naEsquerda ? "(auto, 1fr" : "(1fr, auto"}${fim ? ", auto" : ""})`;
    const fora = `${m.entre} + ${m.formaDasEquacoes.comoNoLatex ? "1em" : FOLGA_DA_EQUACAO}`;
    return `#block(width: 100%, above: ${fora}, below: ${fora})[#metadata(none)#label("${n.marca}-0")#set par(justify: false, first-line-indent: 0pt); #grid(columns: ${colunas}, column-gutter: 1em, ${celulas.join(", ")})]\n`;
  }
  const { alinhada } = formula;
  const linhas = formula.linhas.map((l, i) => `(codigo: ${texto(l.codigo)}, numero: ${comParenteses(n.linhas?.[i]?.numero)}, celulas: (${l.celulas.map((c, k) => `$${celulaDaEquacao(c, k, alinhada)}$, `).join("")}))`);
  const doConjunto = n.linhas || n.numero === undefined ? "" : `, numero: ${comParenteses(n.numero)}`;
  return `#apud-equacao(${texto(n.marca)}, (${linhas.map((l) => `${l}, `).join("")})${doConjunto}${alinhada ? "" : ", alinhada: false"}${fim && `, fim: ${fim}`}${m.formaDasEquacoes.comoNoLatex && n.linhas && linhas.length > 1 ? ", numero-proprio: false" : ""}, bloco: ${n.indice})\n`;
}

// ---------------------------------------------------------------------------
// Os enunciados (R27c)

/** O sinal do fim da demonstração, encostado na margem: a definição dele está nas ajudas do documento. */
const FIM_DA_DEMONSTRACAO = "#apud-fim";

/**
 * As ajudas dos enunciados, no começo do documento. O quadrado do fim é desenhado, e não uma letra: nem toda letra do trabalho tem
 * "□", e a de matemática só entra com fórmula. No texto em itálico, os números, os parênteses e os colchetes ficam retos.
 */
function ajudasDosEnunciados(numeros: readonly NumeroDoEnunciado[]): string[] {
  const fim = numeros.find((e) => e.fim)?.fim;
  const quadrado = (como: string) => `box(width: 0.62em, height: 0.62em, ${como})`;
  return [
    `#let apud-italico(corpo) = { set text(style: "italic"); show regex("[0-9()\\[\\]]+"): set text(style: "normal"); corpo }`,
    ...(fim ? [`#let apud-fim = { set text(style: "normal", weight: "regular"); ${fim === "□" ? quadrado("stroke: (thickness: 0.045em, join: \"miter\")") : fim === "■" ? quadrado("fill: black") : `box[${escaparTexto(fim)}]`} }`] : []),
  ];
}

/** O texto de um bloco como ele sai no enunciado: em itálico, quando o tipo pede, e com o sinal do fim no último texto. */
function noEnunciado(corpo: string, b: Bloco, m: Medidas, ultimo: Trecho[] | undefined): string {
  const papel = m.enunciados.get(b);
  if (!papel) return corpo;
  const texto = papel.e.textoEmItalico ? `#apud-italico[${corpo}]` : corpo;
  // O espaço mínimo não deixa o sinal colar no ponto; quando a linha está cheia, a última palavra desce com ele.
  return papel.ultimo && papel.e.fim && ultimo ? `${texto}#h(0.7em)#h(1fr)${FIM_DA_DEMONSTRACAO}` : texto;
}

/** "Teorema 2.1 (Banach)." com a marca que as referências acham. */
function rotuloParaTypst(n: NumeroDoEnunciado, m: Medidas, e: Escrita): string {
  const etiqueta = m.etiquetasDosEnunciados.get(n.rotulo);
  const nome = n.nome.length ? trechosParaTypst(n.nome, e) : "";
  const parenteses = nomePedeParenteses(n, nome.split(MARCA_DA_OBRA).join("").replace(/^#h\(0pt, weak: true\)#.*$/su, "").replace(/\\/g, ""));
  const cabeca = escaparTexto(`${n.palavra}${n.numero ? ` ${n.numero}` : ""}`);
  const comODestaque = (s: string) => (n.rotuloEmItalico ? `#apud-italico[${s}]` : `#strong[${s}]`);
  const fecho = escaparTexto(fechoDoRotulo(n));
  const rotulo = !nome
    ? comODestaque(cabeca + fecho)
    : n.nomeEntreParenteses
      ? `${comODestaque(cabeca)} ${parenteses ? `(${nome})` : nome}${fecho}`
      : comODestaque(`${cabeca} ${nome}${fecho}`);
  return `${etiqueta ? `#metadata(none)<${etiqueta}>` : ""}${m.forma.texto.hifenizacao ? `#text(hyphenate: false)[${rotulo}]` : rotulo}`;
}

/** A demonstração que acaba numa figura, numa tabela ou em outra coisa sem linha de texto: o sinal vai na linha de baixo, preso a ela. */
function comOFimEmbaixo(s: string, b: Bloco, m: Medidas): string {
  const papel = m.enunciados.get(b);
  if (!s || !papel?.ultimo || !papel.e.fim || b.tipo === "equacao" || ultimoTextoDoBloco(b)) return s;
  // A tabela curta (R27o-7) já vem com a medida dela em volta.
  return `${s.replace(/#block\(above: |block\(breakable: partir, /, (x) => x.replace("block(", "block(sticky: true, "))}${sinalEmbaixo(m)}`;
}
const sinalEmbaixo = (m: Medidas) => `#block(width: 100%, above: ${m.entre}, below: ${m.entre}, align(right)[${FIM_DA_DEMONSTRACAO}])\n`;

/** A fórmula na frase (R27a-1): desenhada, ou o código dela quando o Apud não a entende. */
function formulaNaFraseParaTypst(t: TrechoDeFormula): string {
  if (formulaVazia(t.formula)) return "";
  const { formula } = lerFormula(t);
  return formula ? `#${ajudaDaFormulaNaFrase(formula)}(${texto(semCifroes(codigoInteiro(t)))}, $${formulaNaFrase(formula)}$)` : codigoComoTexto(t.formula);
}

function formulaParaTypst(t: TrechoDeFormula, e: Escrita): string {
  if (!e.noTitulo || formulaVazia(t.formula)) return formulaNaFraseParaTypst(t);
  const { formula } = lerFormula(t);
  // Num título, o que se escreve é o texto legível: os marcadores do PDF só aceitam texto. Uma regra põe a fórmula no lugar dele em
  // todo canto em que o título aparece (o texto, o sumário, o cabeçalho). A letra dela volta ao tamanho do título: a do `raw` é menor.
  const marca = `apud-formula-${e.formulasDosTitulos.length + 1}`;
  const desenho = formula ? formulaDoTituloParaTypst(t, e.indicesComoEscritos).slice(1) : codigoNoTitulo(t.formula);
  e.formulasDosTitulos.push(`#show <${marca}>: it => text(size: 1.25em, ${desenho})`);
  return `#[#raw(${texto(formulaEmTexto(t))}) <${marca}>]`;
}

/** A fórmula de um título, desenhada em letras que as maiúsculas da norma não mudam. `inteira`: a que cabe numa linha não se parte. */
function formulaDoTituloParaTypst(t: FormulaEscrita, inteira = false): string {
  const { formula } = lerFormula(t);
  const ajuda = (f: FormulaLida) => `${ajudaDaFormulaNaFrase(f)}(${texto(semCifroes(codigoInteiro(t)))}, $${formulaNaFrase(f, true)}$)`;
  if (formula && inteira && parteNaLinha(formula)) return `#${AJUDA_DA_FORMULA_INTEIRA}(${ajuda(formula)})`;
  return formula ? `#${ajuda(formula)}` : `#apud-formula(${texto(semCifroes(t.formula))}, ${codigoNoTitulo(t.formula)})`;
}

// ---------------------------------------------------------------------------
// Depois do texto: glossário, apêndices e anexos (etapa 3g)

/**
 * A folha que separa os apêndices, ou os anexos (3n-1b, ideia 22; reabre a
 * decisão 22): antes do primeiro, uma folha só com a palavra ("APÊNDICES"),
 * no meio da página, com a forma dos títulos sem número. Conta na numeração e
 * fica fora do sumário; o número aparece ou não, pela regra. Vazio quando o
 * bloco não é o primeiro da parte ou quando o modelo não pede a folha.
 */
function folhaQueSepara(b: Bloco, m: Medidas): string {
  if (!ehParteDepoisDoTexto(b) || m.letras.get(b)?.letra !== "A") return "";
  const folha = m.forma.depois[b.tipo].folhaQueSepara;
  if (!folha) return "";
  const marca = !folha.numeroAparece ? `[#metadata(none)<${ETIQUETA_SEM_NUMERO}>]\n  ` : "";
  return `#block(width: 100%, height: 100%, {\n  ${marca}align(center + horizon, [\n${rotuloDeSecao(folha.texto, m)}\n])\n})`;
}

/**
 * O título de um apêndice ou anexo, como título sem número que entra no
 * sumário. ABNT: "APÊNDICE A – TÍTULO", centralizado, com o destaque do nível
 * 1. APA: "Apêndice A" e o título na linha de baixo; com um só, sem a letra.
 * O que vem depois (parágrafos, figuras...) é o conteúdo dele.
 */
function parteParaTypst(b: ParteDepoisDoTexto, m: Medidas, e: Escrita): string {
  const f = m.forma.depois[b.tipo];
  const { letra, quantas } = m.letras.get(b) ?? { letra: "A", quantas: 1 };
  const comLetra = quantas > 1 || f.letraQuandoHaUmSo;
  const rotulo = escaparTexto(`${f.rotulo}${comLetra ? ` ${letra}` : ""}`);
  const titulo = temConteudo(b.trechos) ? trechosParaTypst(b.trechos, { ...e, semNota: true, noTitulo: true }) : "";
  const corpo = !titulo ? rotulo : f.tituloNaLinhaDeBaixo ? `${rotulo} \\ ${titulo}` : `${rotulo}${escaparTexto(f.separador)}${titulo}`;
  // R0c-11 (B-D18): os termos do índice do título deixam a marca depois dele, como os dos outros títulos (dentro, o
  // sumário a repetiria).
  const termos = e.termos ? [...marcasDosTermos(b.trechos, e.termos).values()].join("") : "";
  // 3n-2b (decisão 38, item 4): as maiúsculas só no rótulo. O título sai com o destaque do nível 1 sem o upper
  // (o rótulo já vem escrito pelo modelo), numa regra que vale só para ele; a etiqueta leva a mesma forma ao sumário.
  if (titulo && f.soNoRotulo) {
    const regra = regraDosTitulos(destaqueSemMaiusculas(m, "x"), "posicao-do-titulo(it.level, corpo)", m.forma.titulos.espacoAntes, m.forma.titulos.espacoDepois, m);
    return `#[\n${regra.join("\n")}\n${tituloSemNumero(corpo, m, true, m.titulosComDestaque.get(b) ?? m.etiquetasDasSecoes.get(b))}${termos}\n]\n`;
  }
  return `${tituloSemNumero(corpo, m, true, m.etiquetasDasSecoes.get(b))}${termos}\n`;
}

/**
 * O glossário (NBR 14724): o título e os termos em ordem alfabética, cada um
 * com o destaque do termo, o separador e a definição.
 */
function glossarioParaTypst(b: Glossario, m: Medidas, e: Escrita): string {
  const f = m.forma.depois.glossario;
  const destaque = f.destaqueDoTermo;
  const separador = escaparTexto(f.separador);
  const termos = termosEmOrdem(b).map((t) => `${aplicarDestaque(destaque, trechosParaTypst(t.termo, { ...e, termos: undefined }))}${separador}${trechosParaTypst(t.definicao, e)}`);
  return [
    tituloSemNumero(escaparTexto(f.titulo), m, true),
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
  const f = m.forma.depois.indice;
  const { assuntos, nomes } = entradasDoIndice(b, e.termos ?? new Map());
  const recuo = medidaTypst(f.recuoDoSubcabecalho);
  const destaque = f.destaqueDasRemissivas;
  const formato = m.forma.pagina.numeracao.texto.formato;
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
  const subtitulo = (texto: string) => `  block(above: ${m.entre} * 2, below: ${m.entre}, strong[${escaparTexto(texto)}])`;
  const corpo =
    b.lista === "todos"
      ? [...(assuntos.length ? [subtitulo(f.subtituloDosAssuntos), ...grupo(assuntos)] : []), ...(nomes.length ? [subtitulo(f.subtituloDosNomes), ...grupo(nomes)] : [])]
      : grupo([...assuntos, ...nomes]);
  return [
    tituloSemNumero(escaparTexto(f.titulos[b.lista]), m, true),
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
    `      if ${f.paginasSeguidasJuntas} and grupos.len() > 0 and grupos.at(-1).at(1).at(0) + 1 == p.at(0) { grupos.at(-1).at(1) = p } else { grupos.push((p, p)) }`,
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
  const c = b.excecoes ? citacaoLongaTypst(m.forma.citacoes.daCitacao(b.excecoes), m.entre, m.passo) : m.citacaoLonga;
  // Etapa 3m-1: os parágrafos vazios não saem (como no texto); o ponto final vai no último, onde fica a chamada.
  // O destaque seu (APA) olha a citação inteira: o trecho em itálico pode estar num parágrafo antes do da chamada (5g-1).
  const paragrafos = enfaseNosParagrafos(b.paragrafos.filter(temConteudo), e.enfase);
  const semEnfase: Escrita = { ...e, enfase: undefined };
  const corpo = paragrafos
    .map((p, i) => {
      const ultimo = i === paragrafos.length - 1;
      return noEnunciado(trechosParaTypst(ultimo ? pontoDaCitacaoLonga(p, c.ponto) : p, semEnfase), b, m, ultimo ? p : undefined);
    })
    .join("\n\n");
  const alinhar = c.alinhamento
    ? [`#set par(justify: ${c.alinhamento === "justificado"})`, ...(c.alinhamento === "justificado" ? [] : [`#set align(${ALINHAMENTO_TYPST[c.alinhamento] ?? "left"})`])]
    : [];
  // Com vários parágrafos, a primeira linha do segundo em diante entra o recuo dos seguintes:
  // no Typst, "all: false" deixa o primeiro parágrafo do bloco sem recuo (APA 7, 8.27).
  // Com um parágrafo só, ou sem o recuo, o código é o de antes da 3m-1.
  const recuo = paragrafos.length > 1 && c.recuoDosSeguintes !== "0pt" ? `(amount: ${c.recuoDosSeguintes}, all: false)` : "0pt";
  return [
    `#block(above: ${c.fora}, below: ${c.foraDepois}, width: 100%, pad(left: ${c.recuo})[`,
    `#set text(size: ${c.tamanho}${comODesenho(m.forma.texto.fonte, c.tamanho)})`,
    `#set par(first-line-indent: ${recuo}, leading: ${c.entre}, spacing: ${c.entre})`,
    ...alinhar,
    `${corpo}`,
    `])`,
    "",
  ].join("\n");
}

const ALINHAMENTO_TYPST: Record<string, string> = { "à esquerda": "left", centralizado: "center", "à direita": "right", "pela vírgula": "center" };


/**
 * As linhas de cima (identificação) e de baixo (fonte e nota) de uma figura ou tabela.
 *   ABNT: "Figura 1 – Título"; embaixo, "Fonte: ..." e a nota, em fonte menor e espaço simples.
 *   APA:  "Figura 1" em negrito; o título em itálico na linha de baixo; embaixo, "Nota." em itálico,
 *         com a nota e a fonte (a atribuição) dentro dela.
 *   Com a nota na linha do título (a legenda corrida, R27o-7): "Fig. 1 | Título. A nota segue aqui". O ponto que falta ao título é
 *   dele; a nota vai sem o destaque do título. `titulo`, que mede a tabela e que se repete nas páginas dela, a traz em `comANota`.
 *
 * As citações são montadas na ordem de leitura, a mesma do editor (textosDosBlocos):
 * o título, o `meio` (as células da tabela, as legendas das partes da figura), a fonte e a nota. Uma regra que depende
 * de a obra já ter sido citada (a sigla na primeira citação) sai no mesmo lugar nos dois.
 */
function identificacao(
  b: Ilustracao,
  m: Medidas,
  e: Escrita,
  il: Ilustracoes,
  meio?: () => void,
): { acima: string[]; abaixo: string[]; titulo: string; tituloSemRecuo: string; comANota: string; numero: string } {
  // O número é contado antes, na ordem do texto (modelos/ilustracoes.ts). Na APA, toda ilustração é Figura.
  const { rotulo, numeroEscrito: n } = m.numeros.get(b)!;
  // A etiqueta invisível que a lista e a referência cruzada procuram, junto do número (etapa 3g).
  const etiqueta = m.etiquetas.get(b);
  const marca = etiqueta ? `#metadata(none) <${etiqueta}>` : "";
  // A identificação também sai na lista de ilustrações: a citação do sistema de notas fica no lugar (14d).
  const semNota: Escrita = { ...e, semNota: true };
  // Na legenda corrida (R27o-7), o ponto e a nota vêm colados no título: sem o espaço que sobrou no fim dele.
  const titulo = trechosParaTypst(il.notaNoTitulo ? semEspacoNoFim(b.titulo) : b.titulo, semNota);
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
    `#block(above: ${il.entreDoRodape} + 0.3em, below: 0pt${largura(il.alinharFonte)})[#set text(size: ${il.tamanhoDoRodape}${comODesenho(m.forma.texto.fonte, il.tamanhoDoRodape)}); #set par(leading: ${il.entreDoRodape}, spacing: ${il.entreDoRodape}); ${alinhar(il.alinharFonte)}${conteudo}]`;
  // Embaixo: "Nota. ... Fonte" (a fonte dentro da nota), ou "Fonte: ..." e depois a nota.
  const corpoDaNota = [nota, fonte].filter(Boolean).join(" ");
  const comORotulo = [il.rotuloDaNota && il.destaqueDoRotuloDaNota(escaparTexto(il.rotuloDaNota)), corpoDaNota].filter(Boolean).join(" ");
  const notaInteira = il.fonteDentroDaNota ? corpoDaNota && comORotulo : nota;
  const corrida = il.notaNoTitulo ? notaInteira : "";
  const daFonte = [...(fonte && !il.fonteDentroDaNota ? [rodape(`${escaparTexto(il.rotuloDaFonte)} ${fonte}`)] : []), ...(notaInteira && !corrida ? [rodape(notaInteira)] : [])];
  // "Figura 1" e o título na linha de baixo, ou "Figura 1 – Título" numa linha só. Embaixo
  // da ilustração, a etiqueta fica no começo dela (a página da lista é a do começo da tabela longa).
  const numeroComMarca = (comMarca: boolean) => `${comMarca ? marca : ""}${il.destaqueDoNumero(escaparTexto(`${rotulo} ${n}`))}`;
  const sep = titulo || corrida ? escaparTexto(il.separador) : "";
  const tituloEscrito = il.destaqueDoTitulo(titulo + (corrida && titulo ? escaparTexto(finalQueFalta(b.titulo, ".")) : ""));
  const depoisDoTitulo = corrida && (titulo ? ` ${corrida}` : corrida);
  const semRecuo = (depois: string) => `${numeroComMarca(!embaixo)}${sep}${tituloEscrito}${depois}`;
  const numaLinha = (depois: string) =>
    il.linhasSobOTitulo && il.alinharIdentificacao === "left" && (titulo || corrida)
      ? // A largura do número e do separador, com o espaço do fim (medido sozinho, ele se perde), como na lista de ilustrações.
        `#context { let prefixo = [${numeroComMarca(false)}${sep}]; par(hanging-indent: measure(prefixo + [|]).width - measure([|]).width)[${embaixo ? "" : marca}#{prefixo}${tituloEscrito}${depois}] }`
      : semRecuo(depois);
  const linhas = il.tituloNaLinhaDeBaixo
    ? [linha(numeroComMarca(!embaixo), il.entreDaIdentificacao, true), linha(tituloEscrito + depoisDoTitulo, il.entreDaIdentificacao)]
    : [linha(numaLinha(depoisDoTitulo), il.entreDaIdentificacao, true)];
  const completo = (depois: string) => (il.tituloNaLinhaDeBaixo ? tituloEscrito + depois : numaLinha(depois));
  const inteiro = { titulo: completo(""), tituloSemRecuo: il.tituloNaLinhaDeBaixo ? tituloEscrito : semRecuo(""), comANota: completo(depoisDoTitulo), numero: n };
  if (embaixo) return { acima: marca ? [marca] : [], abaixo: [...linhas, ...daFonte], ...inteiro };
  return { acima: linhas, abaixo: daFonte, ...inteiro };
}

/** A figura que sai no fim do trabalho só com a legenda (R27o-7): o número, o título, a legenda de cada parte, a fonte e a nota, como uma lista. */
function legendaSozinha(b: Figura, m: Medidas, e: Escrita): string {
  const il: Ilustracoes = { ...ilustracaoDoBloco(b, m), identificacaoEmbaixo: false, alinharIdentificacao: "left", alinharFonte: "left" };
  const partes: string[] = [];
  const escrever = () =>
    b.partes?.forEach((p, i) => {
      const legenda = p.legenda ? trechosParaTypst(p.legenda, { ...e, semNota: true }) : "";
      if (legenda) partes.push(`#block(above: 0pt, below: ${il.entreDaIdentificacao})[${escaparTexto(letraNaFigura(m.forma.ilustracoes.partes, i))} ${legenda}]`);
    });
  const { acima, abaixo } = identificacao(b, m, e, il, escrever);
  return semPartir([`#block(above: ${m.passo}, below: ${m.passo}, width: 100%)[`, `#set par(first-line-indent: 0pt, justify: false)`, ...acima, ...partes, ...abaixo, `]`, ""].join("\n"), m);
}

/** A página do PDF que a figura mostra (R27e-2), quando não é a primeira. */
const daPagina = (imagem: Imagem): string => (imagem.pagina ? `, page: ${imagem.pagina}` : "");
/** A frase no lugar da imagem de uma figura: ela não está no arquivo ou, no PDF/A, o PDF dela não se desenhou. Vazia quando há imagem. */
const semDesenho = (imagem: Imagem | undefined): string => (!imagem ? "Imagem não encontrada no arquivo" : imagem.dados === PNG_EM_BRANCO ? "Não foi possível desenhar este PDF" : "");

/**
 * As imagens de uma figura com partes (R26b), numa grade: em cada linha, as imagens alinhadas pelo pé e, embaixo (ou em
 * cima, se o modelo pede), a letra e a legenda de cada uma, alinhadas pelo alto. As medidas vêm de forma/figura-com-partes.ts,
 * as mesmas do Word.
 */
function partesParaTypst(b: FiguraComPartes, legendas: string[], arranjo: ArranjoDasPartes, m: Medidas, e: Escrita, il: Ilustracoes): string {
  const { partes } = m.forma.ilustracoes;
  const cm = (n: number) => `${numero(Math.round(n * 1000) / 1000)}cm`;
  const imagens = b.partes.map((p, i) => {
    const achada = e.imagem(p.imagem);
    const alt = [letraNaFigura(partes, i), textoSimples(p.legenda ?? []).trim()].filter(Boolean).join(" ");
    const falta = semDesenho(achada?.imagem);
    return achada && !falta
      ? `image(${texto(achada.caminho)}${daPagina(achada.imagem)}, width: ${cm(arranjo.imagem)}, alt: ${texto(alt)})`
      : `rect(width: ${cm(arranjo.imagem)}, height: ${cm(arranjo.imagem * proporcao(undefined))}, stroke: 0.5pt + gray, align(center + horizon, text(size: ${il.tamanhoDoRodape}${comODesenho(m.forma.texto.fonte, il.tamanhoDoRodape)})[${falta}]))`;
  });
  const linhas: string[] = [];
  for (let i = 0; i < b.partes.length; i += arranjo.colunas) {
    const daLinha = [...Array(arranjo.colunas).keys()].map((k) => i + k);
    const dasImagens = daLinha.map((k) => (imagens[k] ? `align(bottom + center, ${imagens[k]}),` : `[],`)).join(" ");
    const dasLegendas = daLinha.map((k) => (legendas[k] === undefined ? `[],` : `align(top + center)[${legendas[k]}],`)).join(" ");
    linhas.push(...(partes.emCima ? [dasLegendas, dasImagens] : [dasImagens, dasLegendas]));
  }
  const vaos = linhas.slice(1).map((_, k) => (k % 2 ? cm(arranjo.entreAsLinhas) : "0.5em"));
  return [
    `#block(above: 0pt, below: 0pt)[#set text(size: ${il.tamanhoDoRodape}${comODesenho(m.forma.texto.fonte, il.tamanhoDoRodape)}); #set par(leading: ${il.entreDoRodape}, spacing: ${il.entreDoRodape}); #grid(columns: (${`${cm(arranjo.coluna)}, `.repeat(arranjo.colunas)}), column-gutter: ${cm(arranjo.vao)}, row-gutter: (${vaos.map((v) => `${v}, `).join("")}),`,
    ...linhas,
    `)]`,
  ].join("\n");
}

function figuraParaTypst(b: Figura, m: Medidas, e: Escrita): string {
  const il = ilustracaoDoBloco(b, m);
  if (b.partes) {
    const legendas: string[] = [];
    const daLetra = (i: number) => escaparTexto(letraNaFigura(m.forma.ilustracoes.partes, i));
    const escrever = () => b.partes.forEach((p, i) => legendas.push([daLetra(i), p.legenda && trechosParaTypst(p.legenda, { ...e, semNota: true })].filter(Boolean).join(" ")));
    const { acima, abaixo } = identificacao(b, m, e, il, escrever);
    const arranjo = arranjoDasPartes(b, b.partes.map((p) => e.imagem(p.imagem)?.imagem), m.forma);
    return figuraMontada(acima, partesParaTypst(b, legendas, arranjo, m, e, il), abaixo, arranjo.porcentagem, il);
  }
  const { acima, abaixo } = identificacao(b, m, e, il);
  const achada = e.imagem(b.imagem);
  // A largura padrão é o tamanho natural da imagem, sem passar da largura de onde ela fica (a coluna, em duas; 6c).
  const largura = larguraDaFigura(b, achada?.imagem, m.forma);
  const falta = semDesenho(achada?.imagem);
  const imagem = achada && !falta
    ? `#image(${texto(achada.caminho)}${daPagina(achada.imagem)}, width: 100%)`
    : `#rect(width: 100%, height: 4cm, stroke: 0.5pt + gray, align(center + horizon, text(size: ${il.tamanhoDoRodape}${comODesenho(m.forma.texto.fonte, il.tamanhoDoRodape)})[${falta}]))`;
  return figuraMontada(acima, `#block(above: 0pt, below: 0pt)[${imagem}]`, abaixo, largura, il, imagem);
}

/** O código (R27d-1): a identificação, as linhas entre dois fios e a fonte, na largura de onde ele fica. Passa de página como a tabela. */
function codigoParaTypst(b: Codigo, m: Medidas, e: Escrita): string {
  const il = ilustracaoDoBloco(b, m);
  const { acima, abaixo } = identificacao(b, m, e, il);
  const tamanho = tamanhoDoCodigo(emPontos(m.forma.texto.tamanho));
  const montar = (naLarguraToda: boolean) =>
    blocoDeCodigo(
      {
        codigo: b.codigo,
        linguagem: b.linguagem,
        numerar: !!b.numerarLinhas,
        destaque: m.forma.ilustracoes.destaqueDoCodigo,
        largura: larguraDaArea(naLarguraToda ? { duasColunas: true } : {}, m.forma) * PONTOS_POR_CM,
        tamanho,
        latinModern: letraDoApud(m.forma.texto.fonte) === LATIN_MODERN,
        marcas: m.linhasDosCodigos.get(b),
      },
      texto,
      abaixo.length > 0,
    );
  // O que sai por cima das duas colunas não passa de uma página para a outra: o resto do código sumiria. O que não cabe numa página (com
  // uma folga para o título, a fonte e a nota) fica na coluna, e continua nas seguintes.
  const altura = alturaDaPagina(m);
  let codigo = montar(!!b.duasColunas);
  const noAlto = !!b.duasColunas && m.duasColunas && codigo.linhas * tamanho * ALTURA_DA_LINHA < altura * 0.85;
  if (b.duasColunas && m.duasColunas && !noAlto) codigo = montar(false);
  const pronto = semPartir([`#block(above: ${il.fora}, below: ${il.foraDepois}, width: 100%)[`, `#set par(first-line-indent: 0pt, justify: false)`, ...acima, codigo.typst, ...abaixo, `]`, ""].join("\n"), m);
  return noAlto ? nasDuasColunas(b, pronto, m) : pronto;
}

/**
 * O algoritmo (R27d-2): um fio em cima do título, um embaixo dele e um no fim. Com a identificação embaixo, os dois fios ficam só em volta
 * das linhas. O que cabe numa página não se parte; o que não cabe deixa duas linhas, pelo menos, de cada lado.
 */
function algoritmoParaTypst(b: Algoritmo, m: Medidas, e: Escrita): string {
  const il = ilustracaoDoBloco(b, m);
  const linhas = linhasDoAlgoritmo(b, m.modelo);
  const corpos: string[] = [];
  const { acima, abaixo } = identificacao(b, m, e, il, () => corpos.push(...linhas.map((l) => trechosParaTypst(l.trechos, e))));
  const tamanho = emPontos(m.forma.texto.tamanho);
  const altura = alturaDaPagina(m);
  const medida = (naLarguraToda: boolean) => ({ linhas, corpos, numerar: !b.semNumeros, largura: larguraDaArea(naLarguraToda ? { duasColunas: true } : {}, m.forma) * PONTOS_POR_CM, tamanho, marcas: m.linhasDosCodigos.get(b) });
  // Por cima das duas colunas, o que passa da página sumiria (como no código): o que pode não caber fica na coluna.
  const noAlto = !!b.duasColunas && m.duasColunas && alturaPorCima(medida(true)) < altura * 0.75;
  const fio = (opcoes: string) => `#block(width: 100%, ${opcoes}, line(length: 100%, stroke: 0.5pt))`;
  const emCima = !il.identificacaoEmbaixo;
  const corpo = [
    `#set align(left)`,
    `#set par(first-line-indent: 0pt, hanging-indent: 0pt, justify: false)`,
    ...(emCima ? [fio(`above: 0pt, below: 0.5em, sticky: true`)] : []),
    ...acima,
    fio(`above: ${emCima ? "0.3em" : "0pt"}, below: 0.3em, sticky: true`),
    `#[`,
    `#set par(leading: 0pt, spacing: 0pt)`,
    ...passosDoAlgoritmo(medida(noAlto || !m.duasColunas), texto),
    `]`,
    // A última linha, o fio e a fonte ficam na mesma página.
    fio(`above: 0.3em, below: 0pt, sticky: ${abaixo.length > 0}`),
    ...abaixo,
  ].join("\n");
  // A fonte e o título são de quem escreve, e podem ocupar várias linhas: a medida é a do bloco inteiro.
  const pronto = semPartir([`#layout(espaco => { let corpo = [`, corpo, `]; block(above: ${il.fora}, below: ${il.foraDepois}, inset: (top: 0.35em), width: 100%, breakable: measure(block(width: espaco.width, corpo)).height > ${numero(Math.floor(altura * 0.98))}pt, corpo) })`, ""].join("\n"), m);
  return noAlto ? nasDuasColunas(b, pronto, m) : pronto;
}

/** A figura inteira, sem se partir entre páginas: a identificação, a imagem (ou as partes) e a fonte. `solta`: a imagem sem o bloco em volta. */
function figuraMontada(acima: string[], imagem: string, abaixo: string[], largura: number, il: Ilustracoes, solta = imagem): string {
  const lugar = il.centralizada ? "center" : "left";
  // Título, fonte e nota na largura da ilustração (ABNT), ou na largura do texto, com a imagem no meio (APA).
  if (il.naLarguraDaIlustracao) {
    return [
      `#block(above: ${il.fora}, below: ${il.foraDepois}, breakable: false, width: 100%, align(${lugar}, block(width: ${numero(largura)}%)[`,
      `#set align(left)`,
      `#set par(first-line-indent: 0pt, justify: false)`,
      ...acima,
      imagem,
      ...abaixo,
      `]))`,
      "",
    ].join("\n");
  }
  return [
    `#block(above: ${il.fora}, below: ${il.foraDepois}, breakable: false, width: 100%)[`,
    `#set par(first-line-indent: 0pt, justify: false)`,
    ...acima,
    `#block(above: 0pt, below: 0pt, width: 100%, align(${lugar}, block(width: ${numero(largura)}%)[${solta}]))`,
    ...abaixo,
    `]`,
    "",
  ].join("\n");
}

/** Uma metade de um número "Pela vírgula": os trechos dela e, quando o corte cai numa fórmula, o pedaço da árvore. */
function metadeParaTypst(metade: Metade, e: Escrita): string {
  let saida = "";
  let trechos: Trecho[] = [];
  const escrever = () => {
    if (trechos.length) saida += trechosParaTypst(trechos, e);
    trechos = [];
  };
  for (const t of metade) {
    if (!("pedaco" in t)) {
      trechos.push(t);
      continue;
    }
    escrever();
    const pedaco = umaLinha(t.pedaco);
    saida += `#${ajudaDaFormulaNaFrase(pedaco)}(${texto(escreverFormula(pedaco))}, $${formulaNaFrase(pedaco)}$)`;
  }
  escrever();
  return saida;
}

/** Até quantas letras antes dela uma fórmula ainda deve estar na primeira linha da célula. */
const LETRAS_DA_PRIMEIRA_LINHA = 40;
/** As fórmulas altas da primeira linha das células de uma linha da tabela, já escritas: são elas que descem o texto vizinho. */
function formulasAltasDoComeco(linha: Trecho[][], e: Escrita): string[] {
  return linha.flatMap((c) => {
    let letras = 0;
    return c.flatMap((t) => {
      if (letras > LETRAS_DA_PRIMEIRA_LINHA) return [];
      letras += ehTexto(t) ? t.texto.length : 1;
      const formula = ehFormula(t) ? lerFormula(t).formula : undefined;
      return formula && formulaAlta(formula) ? [formulaParaTypst(t as TrechoDeFormula, e).slice(1)] : [];
    });
  });
}

/**
 * A tabela que cabe numa página não se parte (R27o-7). A medida é a da tabela inteira, com o título, a fonte e a nota, na largura de
 * onde ela fica, mais as notas de rodapé que ela chama; a que não cabe se parte como sempre. O Typst olha só o começo da primeira nota
 * para decidir se um bloco cabe na página, e mandaria as outras para a página seguinte: na tabela inteira, as notas vão juntas no pé
 * (`NOTAS_JUNTAS`).
 */
function tabelaInteira(b: Tabela, m: Medidas, e: Escrita): string {
  const notas: string[] = [];
  const il = ilustracaoDoBloco(b, m);
  const escrito = tabelaParaTypst(b, m, { ...e, corposDasNotas: notas });
  // A nota com uma etiqueta dela ("só esta nota") e a que troca de forma pela página não se juntam. A do título e a da última linha
  // aparecem mais de uma vez no código (o que se mede e o que sai), sempre com a mesma vez.
  const juntar = notas.length > 0 && new Set([...escrito.matchAll(NOTA_DA_TABELA)].map(([, vez]) => vez)).size === notas.length;
  const comAsNotas = (escrever: (nota: string, vez: string) => string) => escrito.replace(NOTA_DA_TABELA, (_, vez: string, corpo: string) => escrever(`#footnote[${corpo}]`, vez));
  const codigo = comAsNotas((nota) => nota);
  const altura = alturaDaPagina(m);
  const umaLinha = emPontos(m.forma.ilustracoes.doBloco(b).tabela!.tamanho);
  // A que ocupa as duas colunas já não se parte, e a que tem linhas de mais para uma página não precisa de medida.
  if (!il.curtaInteira || (b.duasColunas && m.duasColunas) || b.linhas.length * umaLinha > altura) return codigo;
  const inicio = "#block(";
  const presa = juntar ? comAsNotas((nota, vez) => `#if partir [${nota}] else [${nota}<${NOTAS_JUNTAS}-${m.numeros.get(b)!.indice}-${vez}-${notas.length}>]`) : codigo;
  if (!presa.startsWith(inicio)) throw new Error("a tabela não começa por um bloco");
  // Os títulos logo acima vão junto: com eles, ela também tem de caber.
  const dosTitulos = m.titulosAntesDaTabela.get(b) ?? 0;
  const disponivel = `${numero(Math.floor(altura))}pt${dosTitulos ? ` - ${dosTitulos} * 3 * (${m.passo}).to-absolute()` : ""}`;
  const deNota = m.forma.notas;
  const medirNotas = notas.length
    ? [
        `  let nota(corpo) = measure(width: largura, { set text(size: ${medidaTypst(deNota.tamanho)}); set par(leading: ${entreLinhas(deNota.entrelinha)}, spacing: ${entreLinhas(deNota.entrelinha)}); [#super[00] #corpo] }).height + (${entreLinhas(deNota.entrelinha)}).to-absolute()`,
        `  let notas = ${notas.map((n) => `nota([${n}])`).join(" + ")} + 2em.to-absolute()`,
      ]
    : [];
  const soma = notas.length ? "altura + notas" : "altura";
  return [
    `#context {`,
    `  let largura = ${numero(Math.round(larguraDaArea(b, m.forma) * 1000) / 1000)}cm`,
    `  let tabela(partir) = block(breakable: partir, ${presa.slice(inicio.length).trimEnd()}`,
    `  let altura = measure(width: largura, tabela(false)).height`,
    ...medirNotas,
    `  tabela(not (${soma} <= ${disponivel}))`,
    `}`,
    "",
  ].join("\n");
}

/** Uma nota de rodapé de uma tabela, enquanto não se sabe se a tabela vai ficar inteira: a vez e o corpo dela entre dois sinais que nenhum texto tem. */
const NOTA_DA_TABELA = /\u0001(\d+) ([^\u0001\u0002]*)\u0002/g;
/** O começo da etiqueta das notas que vão juntas: a tabela, a vez da nota e quantas são. */
const NOTAS_JUNTAS = "apud-junta";
/**
 * As notas de uma tabela inteira, no pé da página, são um bloco só que não se parte, no lugar da primeira: se ele não cabe, a tabela vai
 * para a página seguinte com todas. Cada uma continua com o número e a forma dela; as outras entradas ficam vazias.
 */
const regraDasNotasJuntas = (entre: string): string[] => [
  `#show footnote.entry: it => {`,
  `  let nome = if it.note.has("label") { str(it.note.label) } else { "" }`,
  `  if it.indent != 0pt or not nome.starts-with("${NOTAS_JUNTAS}-") { return it }`,
  `  let (.., tabela, _, quantas) = nome.split("-")`,
  `  let notas = range(int(quantas)).map(k => query(label("${NOTAS_JUNTAS}-" + tabela + "-" + str(k) + "-" + quantas))).join()`,
  `  if notas.len() == 0 { return it }`,
  `  let em-ordem = notas.sorted(key: n => counter(footnote).at(n.location()).first())`,
  `  if em-ordem.first().location() != it.note.location() { return v(-(${entre})) }`,
  `  block(breakable: false, stack(spacing: ${entre}, ..em-ordem.map(n => footnote.entry(n, indent: 0.01pt))))`,
  `}`,
];

/**
 * R27r: nenhuma palavra da tabela passa para a coluna vizinha. Se tudo cabe nas colunas de sempre, a tabela sai como sempre. Se alguma
 * palavra não cabe (como a tabela automática do Word e a do navegador):
 *   1. cada coluna fica com o tamanho do conteúdo dela e um pedaço igual da sobra;
 *   2. sem sobra, cada uma tem ao menos a maior palavra, e o que resta vai para as que têm mais texto;
 *   3. se nem as maiores palavras cabem lado a lado, as que não cabem se partem em sílabas, com hífen (como no LaTeX): as
 *      colunas mais largas encolhem até a mesma medida, e as outras ficam inteiras. A que não tem sílabas (um número comprido) se
 *      parte onde a linha acaba, como no Word.
 * As larguras que a pessoa escolheu ficam como estão: só as palavras se partem.
 * A palavra que só entra no respiro da própria célula, sem encostar na vizinha, conta como a que cabe.
 * O Typst não troca mais do que umas 500 palavras num parágrafo só (ele para com erro): na célula enorme, só as mais compridas se partem
 * (`menorPalavraAPartir`).
 * O Typst diz se um texto cabe pela medida: o que passa do lugar mede o lugar inteiro, e nunca menos.
 */
const PALAVRAS_A_PARTIR = 150;
/** O tamanho, em letras, das palavras de uma célula que podem se partir: todas, ou só as mais compridas, até PALAVRAS_A_PARTIR. */
function menorPalavraAPartir(codigo: string): number {
  const tamanhos = codigo.split(/[\s#[\]()"]+/).map((p) => p.length).filter(Boolean).sort((a, b) => b - a);
  return tamanhos.length <= PALAVRAS_A_PARTIR ? 1 : tamanhos[PALAVRAS_A_PARTIR] + 1;
}
const REGRA_DAS_COLUNAS = String.raw`#let apud-cabe(corpo, largura) = measure(width: largura + 0.01pt, corpo).width <= largura + 0.005pt
#let apud-letras(it) = it.text.clusters().join(h(0.001pt))
#let apud-partida(nivel, largura, minima, corpo) = {
  set text(hyphenate: true)
  // As caixas são os pedaços de um endereço: o hífen pareceria dele.
  show box: set text(hyphenate: false)
  // O Typst só parte em sílabas o que é todo de letras: um espaço invisível, que não deixa a linha quebrar, separa a chamada da nota.
  show super: it => text(size: 0.1pt, "\u{a0}") + it
  let palavra = regex("\S{" + str(minima) + ",}")
  if nivel == 1 { corpo } else if nivel == 2 {
    show palavra: it => context if apud-cabe(it, largura) { it } else { apud-letras(it) }
    corpo
  } else {
    show palavra: apud-letras
    corpo
  }
}
#let apud-colunas(colunas, largura, recuo, respiro, cabecalho, celulas, escolhidas: false) = {
  let n = colunas.len()
  let soma(larguras) = larguras.sum(default: 0pt)
  let da-celula(larguras, c) = soma(larguras.slice(c.x, c.x + c.colunas)) - recuo
  // As mais largas primeiro: as outras da coluna quase sempre cabem na medida delas, sem medir de novo.
  let celulas = celulas.map(c => c + (natural: measure(c.corpo).width)).sorted(key: c => (c.colunas, -c.natural))
  let cabe(c, lugar) = c.natural <= lugar + 0.005pt or apud-cabe(c.corpo, lugar)
  // Quanto a palavra mais larga da célula entra nos respiros, à esquerda e à direita; 'none': ela passa da coluna.
  let sobras(c, lugar) = {
    if lugar > 0pt and cabe(c, lugar) { return (0pt, 0pt) }
    let (de, ate) = (lugar, lugar + recuo / 2 / calc.max(..c.lados))
    if lugar <= 0pt or not cabe(c, ate) { return none }
    while ate - de > 0.3pt {
      let meio = (de + ate) / 2
      if cabe(c, meio) { ate = meio } else { de = meio }
    }
    c.lados.map(lado => (ate - lugar) * lado)
  }
  // As células que passam da coluna delas, e as que se encostam nas vizinhas.
  let apertadas(larguras) = {
    let medidas = ()
    for c in celulas {
      medidas.push(c + (sobras: sobras(c, da-celula(larguras, c))))
      // Para as larguras automáticas, uma basta: todas as colunas se refazem.
      if not escolhidas and medidas.last().sobras == none { return medidas }
    }
    medidas.filter(c => c.sobras != (0pt, 0pt) and (
      c.sobras == none
        or medidas.any(v => v.sobras != none and v.y < c.y + c.linhas and c.y < v.y + v.linhas and (
          (v.x == c.x + c.colunas and c.sobras.at(1) + v.sobras.at(0) > 0.75 * recuo)
            or (c.x == v.x + v.colunas and v.sobras.at(1) + c.sobras.at(0) > 0.75 * recuo)))))
  }
  let atuais = (0pt,) * n
  let autos = range(n).filter(k => colunas.at(k) == auto)
  for k in autos {
    for c in celulas {
      if autos.filter(a => a >= c.x and a < c.x + c.colunas).at(-1, default: none) != k { continue }
      let falta = (if c.natural <= largura - recuo { c.natural } else { measure(width: largura - recuo, c.corpo).width }) - da-celula(atuais, c)
      if falta > 0pt { atuais.at(k) += falta }
    }
  }
  if soma(atuais) > largura {
    let (resto, grandes, igual) = (largura, autos, 0pt)
    while grandes.len() > 0 {
      igual = resto / grandes.len()
      let menores = grandes.filter(k => atuais.at(k) <= igual)
      if menores.len() == 0 { break }
      resto -= soma(menores.map(k => atuais.at(k)))
      grandes = grandes.filter(k => atuais.at(k) > igual)
    }
    for k in grandes { atuais.at(k) = igual }
  } else if autos.len() == n and celulas.all(c => c.natural <= largura - recuo) { return (colunas, (:), true) }
  let fracoes = colunas.map(c => if type(c) == fraction { c / 1fr } else { 0 })
  let resto = largura - soma(atuais) - soma(colunas.filter(c => type(c) == length))
  for k in range(n) {
    if type(colunas.at(k)) == length { atuais.at(k) = colunas.at(k) }
    if fracoes.at(k) > 0 { atuais.at(k) = calc.max(0pt, resto) * fracoes.at(k) / fracoes.sum() }
  }
  let erradas = apertadas(atuais)
  if erradas.len() == 0 { return (colunas, (:), true) }
  let por-coluna(precisa) = {
    let larguras = (0pt,) * n
    for c in celulas {
      let falta = precisa(c, da-celula(larguras, c)) - da-celula(larguras, c)
      if falta > 0pt { for k in range(c.x, c.x + c.colunas) { larguras.at(k) += falta / c.colunas } }
    }
    larguras
  }
  let menor(vestir) = (c, tem) => {
    if c.inteira or c.natural <= tem { return c.natural }
    if tem >= 0pt and apud-cabe(vestir(tem, c), tem) { return tem }
    let (de, ate) = (calc.max(0pt, tem), c.natural)
    while ate - de > 0.3pt {
      let meio = (de + ate) / 2
      if apud-cabe(vestir(meio, c), meio) { ate = meio } else { de = meio }
    }
    ate
  }
  if not escolhidas {
    let naturais = por-coluna((c, _) => c.natural)
    let palavras = por-coluna(menor((_, c) => c.corpo))
    if soma(naturais) <= largura {
      atuais = naturais.map(l => l + (largura - soma(naturais)) / n)
    } else if soma(palavras) <= largura {
      let parte = (largura - soma(palavras)) / (soma(naturais) - soma(palavras))
      atuais = range(n).map(k => palavras.at(k) + (naturais.at(k) - palavras.at(k)) * parte)
    } else {
      // As maiores colunas descem juntas até caber; nenhuma fica menor do que a maior sílaba dela, se der.
      let nivelar(minimas, maximas) = {
        let em(teto) = range(n).map(k => calc.max(minimas.at(k), calc.min(teto, maximas.at(k))))
        let (de, ate) = (0pt, largura)
        while ate - de > 0.01pt {
          let meio = (de + ate) / 2
          if soma(em(meio)) <= largura { de = meio } else { ate = meio }
        }
        em(de)
      }
      let silabas = por-coluna(menor((lugar, c) => apud-partida(1, lugar, c.minima, c.corpo)))
      atuais = if soma(silabas) <= largura { nivelar(silabas, palavras) } else { nivelar((0pt,) * n, silabas) }
    }
  }
  let partidas = (:)
  for c in if escolhidas { erradas } else { celulas } {
    let lugar = da-celula(atuais, c)
    if lugar <= 0pt or cabe(c, lugar) { continue }
    let nivel = range(1, 4).find(nivel => apud-cabe(apud-partida(nivel, lugar, c.minima, c.corpo), lugar))
    partidas.insert(str(c.y) + "," + str(c.x), (if nivel == none { 2 } else { nivel }, lugar, c.minima))
  }
  // Um cabeçalho que ficou alto demais não se repete em cada página: sobraria pouco lugar para as linhas, e o Typst pode parar com erro.
  let altura = range(cabecalho).map(y => calc.max(0pt, ..celulas.filter(c => c.y == y and c.linhas == 1).map(c => {
    let lugar = da-celula(atuais, c)
    let partida = partidas.at(str(c.y) + "," + str(c.x), default: none)
    measure(width: calc.max(0pt, lugar), if partida == none { c.corpo } else { apud-partida(..partida, c.corpo) }).height
  })) + 2 * respiro).sum(default: 0pt)
  (if escolhidas { colunas } else { atuais }, partidas, altura <= 0.35 * page.height)
}
#let apud-tabela(partidas, primeira, tabela) = if partidas.len() == 0 { tabela } else {
  show table.cell: it => {
    let partida = partidas.at(str(it.y - primeira) + "," + str(it.x), default: none)
    if partida == none { it } else { apud-partida(..partida, it) }
  }
  tabela
}`;

/** A altura do texto na página, em pontos. */
function alturaDaPagina(m: Medidas): number {
  const { tamanho, margens } = m.forma.pagina.impressa;
  return (tamanho.altura - margens.superior - margens.inferior) * PONTOS_POR_CM;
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
  // "Pela vírgula" (R27e-2): o número de cada célula, partido na vírgula. As duas metades também se escrevem uma vez só.
  const numeros = numerosDaTabela(b, m.sinalDecimal);
  const metades = new Map<string, readonly [antes: string, depois: string]>();
  const escreverAsCelulas = () =>
    b.linhas.forEach((linha, l) =>
      linha.forEach((c, k) => {
        const n = numeros.get(chaveDaCelula(l, k));
        // A célula com uma citação ou uma nota não se escreve duas vezes: o motor das citações as contaria em dobro.
        const umaVez = !!n && c.some((t) => ehCitacao(t) || ehNota(t) || (ehTexto(t) && !!t.indice));
        const texto = umaVez ? "" : trechosParaTypst(c, e);
        if (!umaVez) daCelula.set(c, il.cabecalhoEmNegrito && l < b.cabecalho && texto ? `#strong[${texto}]` : texto);
        if (!n) return;
        const [antes, depois] = metadesDaCelula(c, n);
        const partida = [metadeParaTypst(antes, e), metadeParaTypst(depois, e)] as const;
        metades.set(chaveDaCelula(l, k), partida);
        if (umaVez) daCelula.set(c, partida.join(""));
      }),
    );
  const { acima, abaixo, titulo, tituloSemRecuo, comANota } = identificacao(b, m, e, il, escreverAsCelulas);
  const colunas = b.linhas[0]?.length ?? 1;
  const cabecalho = b.linhas.slice(0, b.cabecalho);
  const corpo = b.linhas.slice(b.cabecalho);
  // A fonte e a nota não ficam sozinhas na página seguinte (R27e-2): elas vão na linha que fecha a tabela, presa à última linha.
  const presa = corpo.length > 0 && abaixo.length > 0;
  // Com a coluna a mais, os fios acabam na última coluna de verdade: sem isto, sobraria um ponto na ponta direita.
  const ateAqui = presa ? `end: ${colunas}, ` : "";
  const fio = il.fios ? `table.hline(${ateAqui}stroke: 0.5pt),` : "";
  // A linha com uma fórmula alta (R27e-2): uma haste no começo de cada célula põe os textos na mesma altura.
  const hastes = b.linhas.map((linha) => formulasAltasDoComeco(linha, e));
  /** O conteúdo da célula (l, k), entre colchetes; `marcas` vai na frente. */
  const conteudoDaCelula = (l: number, k: number, marcas = "") => {
    const c = b.linhas[l][k];
    const inteira = daCelula.get(c)!;
    const haste = hastes[l].length && c.length ? `#haste-${l};` : "";
    return metades.has(chaveDaCelula(l, k)) ? `[#numero-${k}("${l}", [${marcas}], ${haste ? `haste-${l}` : "none"}, [${haste}${inteira}])]` : `[${marcas}${haste}${inteira}]`;
  };
  /**
   * A coluna a mais, sem largura, que prende a última linha à fonte: uma célula vazia no fim de cada linha e, na última, uma que
   * ocupa também a linha da fonte e não se parte. Ela não tem fio: num quadro, o da direita da tabela sai à parte.
   */
  const semFio = il.fios ? "" : ", stroke: none";
  const fimDaLinha = (l: number) => (!presa ? "" : l === b.linhas.length - 1 ? ` table.cell(inset: 0pt${semFio}, rowspan: if junta { 2 } else { 1 }, breakable: not junta)[],` : ` table.cell(inset: 0pt${semFio})[],`);
  // Sem linhas no corpo não há o que continuar (e as marcas não teriam onde ficar).
  const continuidade = corpo.length > 0 ? il.continuidade : null;
  // O quadro feito como tabela (3l-1) tem a contagem dele (Quadro 3.2 e Tabela 3.2 podem existir juntos).
  const inicio = `apud-${m.marcasDasTabelas.get(b)!}-inicio`;
  const fim = `apud-${m.marcasDasTabelas.get(b)!}-fim`;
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
  const celulas = (linhas: Trecho[][][], marcar: boolean) => {
    const de = linhas === cabecalho ? 0 : (b.cabecalho ?? 0);
    if (daGrade) return celulasDaGrade(de, linhas.length, marcar);
    return linhas
      .map((linha, i) => {
        const marcas = !marcar ? "" : `${i === 0 ? `#metadata(none)<${inicio}>` : ""}${i === linhas.length - 1 ? `#metadata(none)<${fim}>` : ""}`;
        return linha.map((_, k) => `${conteudoDaCelula(de + i, k, k ? "" : marcas)},`).join(" ") + fimDaLinha(de + i);
      })
      .join(" ");
  };
  const celulasDaGrade = (de: number, quantas: number, marcar: boolean) => {
    const saida: string[] = [];
    for (let l = de; l < de + quantas; l++) {
      let primeiraDaLinha = true;
      b.linhas[l].forEach((_, k) => {
        if (!mapa[l][k].dona) return;
        const marcas = marcar && primeiraDaLinha ? `${l === de ? `#metadata(none)<${inicio}>` : ""}${l === de + quantas - 1 ? `#metadata(none)<${fim}>` : ""}` : "";
        primeiraDaLinha = false;
        const j = juncoes.get(chaveDaCelula(l, k));
        const a = alinhamentos.get(chaveDaCelula(l, k));
        const opcoes = [
          ...(j && j.colunas > 1 ? [`colspan: ${j.colunas}`] : []),
          ...(j && j.linhas > 1 ? [`rowspan: ${j.linhas}`] : []),
          // "Pela vírgula" no cabeçalho não muda nada: ele fica como estava.
          ...(a && !(a === "pela vírgula" && l < b.cabecalho) ? [`align: ${ALINHAMENTO_TYPST[a] ?? "left"}`] : []),
        ];
        const conteudo = conteudoDaCelula(l, k, marcas);
        saida.push(opcoes.length ? `table.cell(${opcoes.join(", ")})${conteudo},` : `${conteudo},`);
      });
      if (presa) saida.push(fimDaLinha(l).trim());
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
          .map((f) => `table.hline(y: ${f + 1}${continuidade ? " + if topo { 1 } else { 0 }" : ""}, ${ateAqui}stroke: 0.5pt),`)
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
    const letraDoTitulo = il.tamanhoDaTabela ? `#set text(size: ${medidaTypst(m.forma.texto.tamanho)}${comODesenho(m.forma.texto.fonte, m.forma.texto.tamanho)}); ` : "";
    // Com todos os fios (uma tabela "só esta"), o título que se repete fica fora da grade, sem moldura.
    const semMoldura = il.fios ? "" : ", stroke: none";
    // Ele ocupa uma linha da grade: com a coluna a mais, também ganha a célula vazia do fim.
    const fimDoTopo = presa ? " table.cell(inset: 0pt, stroke: none)[]" : "";
    topo = il.identificacaoEmbaixo
      ? // 3n-2a: com a identificação embaixo, só a indicação se repete no alto de cada página.
        `..if topo { (table.cell(colspan: ${colunas}, align: left, inset: 0pt, stroke: none)[${letraDoTitulo}#${indicacao}],${fimDoTopo}) } else { () },`
      : `..if topo { (table.cell(colspan: ${colunas}, align: left, inset: (x: 0pt, top: 0pt, bottom: ${m.entre})${semMoldura})[${letraDoTitulo}#set par(leading: ${m.entre}, spacing: ${m.entre}); ${comANota} #${indicacao}],${fimDoTopo}) } else { () },`;
  }
  const fiosDoCabecalho = daGrade ? `${fiosDasLinhas(0, b.cabecalho - 1)} ` : "";
  // As contas que a grade faz antes de se desenhar: as metades dos números de cada coluna, e a haste de cada linha com fórmula alta.
  const contas: string[] = [];
  if (hastes.some((h) => h.length))
    contas.push(
      `let por-cima(corpo) = { let poste = 20em.to-absolute(); measure(corpo).height - measure({ box(width: 0pt, height: poste); corpo }).height + poste }`,
      // O sinal que não deixa a linha quebrar depois da haste vai noutro tamanho: junto da palavra, ele entraria no texto copiado do PDF.
      ...hastes.flatMap((h, l) => (h.length ? [`let haste-${l} = box(width: 0pt, height: calc.max(0pt, ..(${h.map((f) => `${f},`).join(" ")}).map(por-cima))) + text(size: 0.1pt, sym.wj)`] : [])),
    );
  if (metades.size) {
    // A largura de uma metade, também quando ela começa por um espaço.
    contas.push(`let largura-de(corpo) = measure({ box(width: 0pt); corpo }).width`);
    for (let k = 0; k < colunas; k++) {
      const daColuna = [...metades].filter(([chave]) => chave.endsWith(`,${k}`));
      if (!daColuna.length) continue;
      contas.push(
        `let metades-${k} = (${daColuna.map(([chave, [antes, depois]]) => `"${chave.split(",")[0]}": ([${antes}], [${depois}]),`).join(" ")})`,
        `let antes-${k} = calc.max(..metades-${k}.values().map(p => largura-de(p.at(0))))`,
        `let depois-${k} = calc.max(..metades-${k}.values().map(p => largura-de(p.at(1))))`,
        // As duas metades vão numa caixa com a maior de cada lado da coluna. Se ela não cabe, a célula fica como sem o alinhamento.
        `let numero-${k}(linha, marcas, haste, inteira) = layout(lugar => { let (a, b) = metades-${k}.at(linha); marcas; if antes-${k} + depois-${k} <= lugar.width + 0.01pt { box({ haste; h(antes-${k} - largura-de(a)); a; b; h(depois-${k} - largura-de(b)) }) } else { inteira } })`,
      );
    }
  }
  // A grade, como função do Typst que recebe as larguras das colunas (e, com a
  // continuidade, se leva o título: sem ele, para medir a largura natural).
  const inset = `inset: (x: 0.4em, y: ${il.respiroDaCelula})`;
  // R27r: as células como o Typst as mede, para nenhuma palavra passar para a coluna vizinha. A que se alinha pela vírgula não se parte.
  // Para que lados sai a palavra que passa do lugar: metade para cada um (no meio), ou toda para o outro lado do alinhamento.
  const ladosDaSobra = (l: number, k: number) => {
    const a = alinhamentos.get(chaveDaCelula(l, k));
    const lado = a && !(a === "pela vírgula" && l < b.cabecalho) ? (ALINHAMENTO_TYPST[a] ?? "left") : il.alinhar && (l < b.cabecalho || k > 0) ? "center" : "left";
    return lado === "center" ? "(0.5, 0.5)" : lado === "right" ? "(1, 0)" : "(0, 1)";
  };
  const aMedir = b.linhas.flatMap((linha, l) =>
    linha.flatMap((c, k) =>
      mapa[l][k].dona && c.length ? [`(x: ${k}, y: ${l}, colunas: ${juncoes.get(chaveDaCelula(l, k))?.colunas ?? 1}, linhas: ${juncoes.get(chaveDaCelula(l, k))?.linhas ?? 1}, lados: ${ladosDaSobra(l, k)}, inteira: ${metades.has(chaveDaCelula(l, k))}, minima: ${menorPalavraAPartir(daCelula.get(c)!)}, corpo: vestir(${conteudoDaCelula(l, k)})),`] : [],
    ),
  );
  const letra = il.tamanhoDaTabela ? `set text(size: ${il.tamanhoDaTabela}${comODesenho(m.forma.texto.fonte, il.tamanhoDaTabela)}); ` : "";
  const escolhidas = b.larguras?.length === colunas;
  const medirColunas = aMedir.length
    ? [
        `  let vestir(corpo) = { ${letra}set par(first-line-indent: 0pt, justify: false, leading: ${il.entreDoCorpo}, spacing: ${il.entreDoCorpo}); corpo }`,
        `  let (colunas, partidas, repete) = apud-colunas(colunas, lugar.width, 0.8 * ${il.tamanhoDaTabela ? `(${il.tamanhoDaTabela}).to-absolute()` : "text.size"}, (${il.respiroDaCelula}).to-absolute(), ${b.cabecalho}, (${aMedir.join(" ")})${escolhidas ? ", escolhidas: true" : ""})`,
      ]
    : ["  let (partidas, repete) = ((:), true)"];
  // A última linha e a fonte, medidas antes: presas, elas não se partem, e juntas têm de caber com folga em qualquer página. Na APA
  // com as larguras guardadas, a fonte tem a largura do texto, e a tabela é mais estreita: ela começa antes da tabela.
  const naLarguraDoTexto = !!b.larguras && b.larguras.length === colunas && !(il.naLarguraDaIlustracao || continuidade);
  const total = naLarguraDoTexto ? Math.min(100, larguraDaTabela(b.larguras!)) : 100;
  const ultima = b.linhas.length - 1;
  const daUltima = b.linhas[ultima]
    .flatMap((c, k) => {
      const { dona, linha } = mapa[ultima][k];
      // O lugar coberto por uma junção que vem de cima fica vazio; o coberto pela do lado não é célula.
      return dona ? [`table.cell(colspan: ${juncoes.get(chaveDaCelula(ultima, k))?.colunas ?? 1})[${daCelula.get(c)!}],`] : linha < ultima ? ["[],"] : [];
    })
    .join(" ");
  const prender = presa
    ? [
        `  let largo = lugar.width${total < 100 ? ` * ${numero(100 / total)}` : ""}`,
        `  let embaixo = block(width: largo, above: 0pt, below: 0pt, { set text(size: fora.at(0)); set par(leading: fora.at(1), spacing: fora.at(2)); block(height: 0pt, above: 0pt, below: 0pt); [`,
        ...abaixo,
        `  ] })`,
        `  let junta = measure(embaixo).height + measure(apud-tabela(partidas, -${ultima}, table(columns: colunas, stroke: none, ${inset}, ${daUltima})), width: lugar.width).height <= 0.45 * calc.min(page.width, page.height)`,
      ]
    : [];
  const recuoDaFonte = total < 100 && il.centralizada ? (100 - total) / 2 : 0;
  const linhaDaFonte = `    table.cell(colspan: ${colunas}, inset: 0pt, align: left${il.fios ? "" : ", stroke: (top: 0.5pt, rest: none)"})[#block(width: 0pt, above: 0pt, below: 0pt, ${recuoDaFonte ? `move(dx: largo * -${numero(recuoDaFonte / 100)}, embaixo)` : "embaixo"})], ..if junta { () } else { (table.cell(inset: 0pt, stroke: none)[],) },`;
  // O cabeçalho alto demais (R27r) não se repete: sai como linhas comuns.
  const cabeca = (linhas: string) => `    ..{ let cabeca = (${linhas}); if repete { (table.header(repeat: true, ..cabeca),) } else { cabeca } },`;
  const grade = [
    `let grade(colunas, topo: true) = layout(lugar => {`,
    ...(presa ? [`  let fora = (text.size, par.leading, par.spacing)`] : []),
    ...(il.tamanhoDaTabela ? [`  set text(size: ${il.tamanhoDaTabela}${comODesenho(m.forma.texto.fonte, il.tamanhoDaTabela)})`] : []),
    `  set par(leading: ${il.entreDoCorpo}, spacing: ${il.entreDoCorpo})`,
    ...contas.map((c) => `  ${c}`),
    ...medirColunas,
    ...prender,
    // O fio do fim é a borda de baixo da última linha: um fio no fim da tabela o
    // Typst repete no pé de cada página, e o IBGE (8.3) quer o fio só na última.
    // Com células juntadas (3f), o fio do fim é um fio entre a última linha e a
    // linha vazia que fecha a tabela: a borda de baixo da célula só valeria para
    // a célula que começa na última linha, e uma juntada de cima ficaria sem fio.
    il.fios && !daGrade ? `  let ultima = ${b.linhas.length - 1}${continuidade ? " + if topo { 1 } else { 0 }" : ""}` : "",
    `  let tabela = table(columns: ${presa ? "(..colunas, 0pt)" : "colunas"}, stroke: ${il.fios ? (daGrade ? "none" : `(x, y) => if y == ultima${presa ? ` and x < ${colunas}` : ""} { (bottom: 0.5pt) } else { none }`) : "0.5pt"}, ${inset}, ${alinhamento}`,
    continuidade
      ? cabeca(`${topo} ${fio} ${celulas(cabecalho, false)} ${fiosDoCabecalho}${cabecalho.length ? fio : ""}`)
      : cabecalho.length ? cabeca(`${fio} ${celulas(cabecalho, false)} ${fiosDoCabecalho}${fio}`) : `    ${fio}`,
    `    ${celulas(corpo, !!continuidade)}`,
    ...(daGrade ? [`    ${fiosDasLinhas(b.cabecalho, b.linhas.length - 1)}`] : []),
    ...(il.fios && daGrade ? [`    table.hline(y: ${b.linhas.length}${continuidade ? " + if topo { 1 } else { 0 }" : ""}, ${ateAqui}stroke: 0.5pt),`] : []),
    // Uma linha vazia de altura zero fecha a tabela: assim o fio do fim fica entre
    // linhas, e não na borda da tabela (que o Typst repete no pé de cada página).
    ...(presa && !il.fios ? [`    table.vline(x: ${colunas}, start: ${continuidade ? "if topo { 1 } else { 0 }" : "0"}, end: ${b.linhas.length}${continuidade ? " + if topo { 1 } else { 0 }" : ""}, stroke: 0.5pt),`] : []),
    presa ? linhaDaFonte : il.fios ? `    table.cell(colspan: ${colunas}, inset: 0pt, breakable: false)[],` : "",
    `  )`,
    `  apud-tabela(partidas, ${continuidade ? "if topo { 1 } else { 0 }" : "0"}, tabela)`,
    `})`,
  ].join("\n");
  const partes = (gradeFinal: string, comTitulo = true) =>
    [`#set align(left)`, `#set par(first-line-indent: 0pt, justify: false)`, ...(comTitulo || il.identificacaoEmbaixo ? acima : []), `#block(above: 0pt, below: 0pt, ${gradeFinal})`, ...(presa ? [] : abaixo)].join("\n");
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
  /** A largura natural de uma coluna, pelas células que são só dela. "Pela vírgula", ela precisa da maior metade de cada lado. */
  const medirCelula = `  let medir(c) = measure(block(inset: (x: 0.4em), { ${il.tamanhoDaTabela ? `set text(size: ${il.tamanhoDaTabela}${comODesenho(m.forma.texto.fonte, il.tamanhoDaTabela)}); ` : ""}set par(leading: ${il.entreDoCorpo}, spacing: ${il.entreDoCorpo}); c })).width`;
  const naturalDaColuna = (k: number) => {
    const soDela = b.linhas.flatMap((linha, l) => (mapa[l][k].dona && (juncoes.get(chaveDaCelula(l, k))?.colunas ?? 1) === 1 ? [`[${daCelula.get(linha[k])!}]`] : []));
    const daVirgula = [...metades].filter(([chave]) => chave.endsWith(`,${k}`)).map(([, m]) => m);
    const lado = (qual: 0 | 1) => `calc.max(..(${daVirgula.map((m) => `[${m[qual]}],`).join(" ")}).map(medir))`;
    return `calc.max(0pt, ..(${soDela.join(", ")},).map(medir)${daVirgula.length ? `, ${lado(0)} + ${lado(1)} - medir([])` : ""})`;
  };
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
      // Medido com o recuo das linhas de baixo, o título de uma linha só ganha a largura do número, e a tabela saía mais larga que ele (R27s).
      // Com a nota na linha do título, a legenda quase sempre tem mais linhas, e o recuo é delas.
      ...(titulo === tituloSemRecuo || comANota !== titulo ? [] : [`  let numaLinha = measure([${tituloSemRecuo}]).width`, `  if numaLinha <= espaco.width { doTitulo = numaLinha }`]),
      `  let largura = calc.min(calc.max(natural, doTitulo), espaco.width)`,
      // Colunas iguais poderiam ficar estreitas para os números alinhados: aí a sobra é que se divide por igual.
      ...(metades.size ? [medirCelula, `  let naturais = (${Array.from({ length: colunas }, (_, k) => naturalDaColuna(k)).join(", ")},)`, `  let sobra = (largura - naturais.sum()) / ${colunas}`] : []),
      `  let final = if doTitulo > natural { grade(${metades.size ? "naturais.map(l => l + sobra)" : `(1fr,) * ${colunas}`}) } else { grade((auto,) * ${colunas}) }`,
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
    return [
      `#block(above: ${il.fora}, below: ${il.foraDepois}, width: 100%, layout(espaco => {`,
      grade,
      medirCelula,
      `  let natural = ${naturalDaColuna(0)}`,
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

/** R23: com a hifenização, a sigla e a palavra toda em maiúsculas ficam inteiras, como no Word (doNotHyphenateCaps). Só se parte a que não cabe na coluna da tabela (R27r, `true`; a do trabalho é `auto`). */
const MAIUSCULAS_INTEIRAS = `show regex("\\b\\p{Lu}{2,}\\b"): it => context if text.hyphenate == true { it } else { text(hyphenate: false, it) }`;
/** R23: o bloco que fica com as palavras inteiras, com a hifenização do trabalho ligada. */
const semPartir = (corpo: string, m: Medidas): string => (corpo && m.forma.texto.hifenizacao ? `#[\n#set text(hyphenate: false)\n${corpo}\n]\n` : corpo);

/** O ponto que fecha um título na mesma linha (APA), se a pessoa não pôs pontuação. */
function finalDoTitulo(trechos: Trecho[], m: Medidas): string {
  return escaparTexto(finalQueFalta(trechos, m.finalNaMesmaLinha));
}

/**
 * Título que continua na mesma linha do texto (APA, níveis 4 e 5): um
 * parágrafo só, começando pelo título com o destaque do nível e o ponto.
 */
function tituloNaMesmaLinha(titulo: Titulo, paragrafo: Paragrafo, m: Medidas, e: Escrita): string {
  const { numero: escrito, trechos } = numeroETexto(titulo, m);
  // O número (o do programa ou o escrito à mão) vem antes, com o mesmo destaque, como no Word: R27o-3 nas seções de um
  // apêndice, R27o-4 no texto.
  const doTitulo = `${escrito ? `${escaparTexto(escrito)} ` : ""}${trechosParaTypst(trechos, { ...e, semNota: true, noTitulo: true })}${finalDoTitulo(trechos, m)}`;
  // Com exceção de destaque ou de maiúsculas, o destaque é o do título; senão, o do nível.
  const ex = titulo.excecoes;
  const nivel: FormaDoNivel = m.forma.titulos.doNivel(titulo.nivel, ex);
  const proprio = ex && (ex.destaque !== undefined || ex["maiúsculas sozinho"] !== undefined);
  const destaque = proprio ? `#${destaqueDoTituloTypst(nivel.destaque, `[${doTitulo}]`, nivel.maiusculas)}` : `#destaque-do-titulo(${titulo.nivel}, [${doTitulo}])`;
  // R23: um título não se parte, mesmo quando corre num parágrafo que se parte.
  const destacado = m.forma.texto.hifenizacao ? `#text(hyphenate: false)[${destaque}]` : destaque;
  // R6k-3: o parágrafo leva a forma dele (o "só este" e o Parágrafo mudado em "Iguais"), como no Word; até a R6k-3,
  // só o texto dele chegava aqui.
  const forma = formaDoParagrafo(m.modelo, "paragrafo", paragrafo.excecoes);
  // 3n-2c (ideia 16): o título que corre no parágrafo tem o tamanho do nível só quando ele é outro que o do parágrafo
  // (o do texto, sem tamanho próprio): o título guarda o tamanho e o destaque dele.
  // R6k-3: com o título maior que a letra do parágrafo, a linha do título fica mais alta, como no Word (que mede o
  // espaço da entrelinha pela maior letra da linha): a borda de baixo do título desce o que a entrelinha acrescenta.
  const maior = emPontos(nivel.tamanho) - emPontos(forma.tamanho);
  const embaixo = maior > 0 && forma.entrelinha !== 1 ? `, bottom-edge: -${numero(Math.round((0.35 * emPontos(nivel.tamanho) + (forma.entrelinha - 1) * LINHA_SIMPLES * maior) * 100) / 100)}pt` : "";
  // R27o-3: e a letra do nível, quando o desenho dela é outro que o do parágrafo.
  const desenho = fontes(nivel.fonte, nivel.tamanho);
  const letra = desenho === fontes(m.forma.texto.fonte, forma.tamanho) ? "" : `font: ${desenho}`;
  const tamanho = mesmaMedida(nivel.tamanho, forma.tamanho) ? "" : `size: ${medidaTypst(nivel.tamanho)}${embaixo}`;
  const noTamanho = letra || tamanho ? `#text(${[tamanho, letra].filter(Boolean).join(", ")})[${destacado}]` : destacado;
  // 6c: quando o sumário mostra o nível, um título escondido no começo do parágrafo, sem o ponto, leva o título ao
  // sumário com a página do parágrafo (como o Word, onde o título é um parágrafo de título com a marca escondida).
  const fora = m.dentroDeParte.has(titulo) ? ", outlined: false" : "";
  const noSumario = m.noSumario.has(titulo.nivel)
    ? `#place(hide(heading(level: ${titulo.nivel}, numbering: ${escrito ? `(..n) => ${texto(escrito)}` : "none"}${fora})[${trechosParaTypst(semOFinal(trechos, m.finalNaMesmaLinha) ?? trechos, { ...e, semNota: true, noTitulo: true })}]))`
    : "";
  // R23: a referência cruzada leva ao título que se vê, e não ao escondido.
  const etiqueta = m.etiquetasDasSecoes.get(titulo);
  const alvo = etiqueta ? `#metadata(none)<${etiqueta}>` : "";
  return noBlocoDoParagrafo(paragrafo, forma, paragrafoComForma(`${noSumario}${alvo}${noTamanho} ${trechosParaTypst(paragrafo.trechos, e)}`, forma, m), m);
}

/**
 * O parágrafo no bloco que dá o espaço em volta dele: com espaço antes ou depois (3n-2c, ideia 15), o bloco com o
 * espaço; com letra própria (R6k-3), o bloco com o espaço da linha em pontos (`linhasEmVolta`), o mesmo do Word.
 * Sem nenhum dos dois, o parágrafo sai como está.
 * R27k: os blocos têm a largura toda (`width: 100%`). Sem ela, o Typst dá ao bloco a largura da linha natural mais
 * comprida, e o texto justificado para antes da margem direita. E a linha vazia no fim faz do texto um parágrafo: um
 * bloco só com texto corrido não é parágrafo para o Typst, e perde o recuo da primeira linha.
 */
function noBlocoDoParagrafo(b: Paragrafo, forma: FormaDoParagrafo, corpo: string, m: Medidas): string {
  const espaco = m.espacosDosParagrafos.get(b);
  if (espaco) return `#block(above: ${espaco.acima}, below: ${espaco.abaixo}, width: 100%)[\n${corpo}\n${comSobra(espaco.sobra)}]\n`;
  return comLinhasEmVolta(b, forma, corpo, m);
}

/**
 * R6k-3: a sobra da linha antes de outro bloco (`LinhasEmVolta`), no fim do bloco: um espaço firme (negativo, com letra
 * menor), que o Typst soma ao espaço do bloco seguinte (dois espaços de blocos vizinhos ficam com o maior; este não).
 */
const comSobra = (sobra: number | undefined) => (sobra ? `#v(${numero(sobra)}pt)\n` : "");

/** R6k-3: um bloco de letra própria (parágrafo ou lista) num bloco com o espaço da linha em volta, em pontos. */
function comLinhasEmVolta(b: Bloco, forma: { tamanho: Medida }, corpo: string, m: Medidas): string {
  const linhas = m.linhasEmVolta.get(b);
  if (!linhas || mesmaMedida(forma.tamanho, m.formaDoTexto.tamanho)) return corpo;
  return `#block(above: ${numero(linhas.acima)}pt, below: ${numero(linhas.abaixo)}pt, width: 100%)[\n${corpo.replace(/\n$/, "")}\n${comSobra(linhas.sobra)}]\n`;
}

/**
 * Uma lista. Os marcadores e os recuos são os da lista, com as exceções "só
 * esta" (etapa 3d). Com outro espaçamento ou outro alinhamento que o do Texto
 * (exceção, ou as Listas mudadas para todas), a lista sai com as regras dela,
 * valendo só dentro dela, como o parágrafo.
 */
function listaDoBlocoParaTypst(b: Lista, m: Medidas, e: Escrita): string {
  const f = b.excecoes ? m.forma.listas.daLista(b.excecoes) : m.forma.listas;
  const ls = b.excecoes ? listasTypst(f) : m.listas;
  const ultimo = ultimoTextoDaLista(b.itens);
  const corpo = listaParaTypst(b.itens, b.sequencia, 0, ls, e, (p, item) => {
    // R27c: o item que uma referência aponta deixa a marca no começo dele.
    const etiqueta = p === [item.trechos, ...(item.maisParagrafos ?? [])].find(temConteudo) ? m.etiquetasDosEnunciados.get(item) : undefined;
    return `${etiqueta ? `#metadata(none)<${etiqueta}>` : ""}${noEnunciado(trechosParaTypst(p, e), b, m, p === ultimo ? ultimo : undefined)}`;
  });
  const { alinhamento, entrelinha, tamanho } = f;
  const mesmaLetra = mesmaMedida(tamanho, m.formaDoTexto.tamanho);
  if (alinhamento === m.formaDoTexto.alinhamento && entrelinha === m.formaDoTexto.entrelinha && mesmaLetra) return corpo;
  const entre = entreLinhas(entrelinha);
  const regras = [
    // R6k-3: o tamanho próprio da lista: o marcador, as sub-listas e os parágrafos seguintes de um item vão junto.
    ...(mesmaLetra ? [] : [`#set text(size: ${medidaTypst(tamanho)}${comODesenho(m.forma.texto.fonte, tamanho)})`]),
    `#set par(justify: ${alinhamento === "justificado"}, leading: ${entre}, spacing: ${entre})`,
    ...(alinhamento === "centralizado" || alinhamento === "à direita" ? [`#set align(${ALINHAMENTO_TYPST[alinhamento]})`] : []),
    // O espaço entre os itens é o da lista.
    `#let alinea(recuo, marcador, corpo) = block(above: ${entre}, below: ${entre}, pad(left: recuo, grid(columns: (auto, 1fr), column-gutter: 0.25em, marcador, {`,
    `  set par(first-line-indent: 0pt)`,
    `  corpo`,
    `})))`,
  ];
  return comLinhasEmVolta(b, f, `#[\n${regras.join("\n")}\n${corpo}\n]`, m).replace(/\n$/, "");
}

function listaParaTypst(itens: ItemDeLista[], sequencia: boolean, nivel: number, ls: Medidas["listas"], e: Escrita, doTexto: (p: Trecho[], item: ItemDeLista) => string, dentroDaAlinea = false): string {
  // Dentro do texto da alínea de cima ("sob o texto da alínea", 3n-2c), a coluna do texto já dá o recuo.
  const recuo = dentroDaAlinea ? "0pt" : nivel === 0 ? ls.recuo : `${ls.recuo} + ${nivel} * ${ls.recuoSub}`;
  const partes: string[] = [];
  let i = 0;
  for (const item of itens) {
    // Etapa 3m-1: os parágrafos seguintes do item (Shift+Enter) vão no mesmo item, sem marcador,
    // alinhados com o texto dele. Os vazios não saem; um item com um parágrafo só sai como antes.
    const paragrafos = [item.trechos, ...(item.maisParagrafos ?? [])].filter(temConteudo);
    if (paragrafos.length) {
      const corpo = paragrafos.map((p) => doTexto(p, item)).join("\n\n");
      // 3n-2c (decisão 38, item 7): "sob o texto da alínea" põe a sub-lista dentro do texto do item.
      const sub = ls.sobOTexto && item.subitens?.length ? `\n${listaParaTypst(item.subitens, sequencia, nivel + 1, ls, e, doTexto, true)}` : "";
      partes.push(`#alinea(${recuo}, [${escaparTexto(ls.marcador(sequencia, nivel, i++))}], [${corpo}${sub}])`);
      if (sub) continue;
    }
    // Sem texto no item (ou com a medida), a sub-lista sai embaixo, com o recuo a mais.
    if (item.subitens?.length) partes.push(listaParaTypst(item.subitens, sequencia, nivel + 1, ls, e, doTexto, dentroDaAlinea));
  }
  return partes.join("\n");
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
        return (e.naTabela || e.semLista ? "" : c.obras.map(() => MARCA_DA_OBRA).join("")) + pedacosParaTypst(c.pedacos, e) + (c.nota ? notaDoApudParaTypst(c.nota, e) : "");
      }
      // A forma da nota (fonte, filete, linhas seguintes) está no #show footnote.entry. A nota conta
      // no motor (14d: uma numeração só com as do Apud), antes das citações de dentro dela.
      if (ehNota(t)) {
        const numero = e.motor.notaDaPessoa();
        return (e.marcaDaNota?.(t.nota) ?? "") + notaParaTypst(numero, trechosParaTypst(t.nota.trechos, { ...e, naNota: true }), e, { propria: e.notas?.get(t.nota) });
      }
      if (ehReferenciaCruzada(t)) return e.referencia ? e.referencia(t.referenciaCruzada) : escaparTexto(semOAlvo(t.referenciaCruzada.alvo));
      if (ehFormula(t)) return formulaParaTypst(t, e);
      return textoComMarcas(t, e.noTitulo, e.indicesComoEscritos) + (termos?.get(i) ?? "");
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

/**
 * O número de outra nota no "ref." (14d-2) que o Typst conta, quando a numeração recomeça: o pedaço que
 * `numeroDeOutraNota` devolve, com o número do motor (trocado em conteudoParaTypst). R0c-11 (A-S8): a marca é o
 * próprio pedaço, e não um caractere no texto (um U+E000 no começo de um texto da pessoa virava a marca).
 */
const NUMEROS_QUE_O_TYPST_CONTA = new WeakMap<PedacoDaLista, number>();

/** O número que sai de uma nota de fim, enquanto não se sabe (`comOsNumerosDasNotas`): o do motor entre dois sinais que nenhum texto tem. */
const numeroASaber = (n: number) => `\u0003${n}\u0003`;
/** Num texto entre aspas do Typst, o sinal sai escrito `\u{3}`. */
const comOsNumerosDasNotas = (codigo: string, numeros: ReadonlyMap<number, number>) => codigo.replace(/(?:\u0003|\\u\{3\})(\d+)(?:\u0003|\\u\{3\})/g, (_, n: string) => String(numeros.get(Number(n)) ?? n));

function numeroDeOutraNota(n: number, e: Escrita): PedacoDaLista {
  // R27o-7: com figuras e tabelas no fim, o número de uma nota de fim só se sabe depois de tudo escrito.
  if (e.formaDasNotas.lugar !== "pe") return { texto: e.notasDeFim.foraDeOrdem ? numeroASaber(n) : String(e.notasDeFim.numeros.get(n) ?? n) };
  if (!e.formaDasNotas.etiquetas || (e.formaDasNotas.numeracao === "continua" && !e.notasDeFim.foraDeOrdem)) return { texto: String(n) };
  const pedaco = { texto: String(n) };
  NUMEROS_QUE_O_TYPST_CONTA.set(pedaco, n);
  return pedaco;
}

function conteudoParaTypst(pedacos: PedacoDaLista[]): string {
  return pedacosDaListaParaTypst(pedacos, (p) => {
    const n = NUMEROS_QUE_O_TYPST_CONTA.get(p);
    return n !== undefined ? `#context counter(footnote).at(<${etiquetaDaNota(n)}>).first()` : undefined;
  });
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
    e.corposDasNotas?.push(conteudo);
    const nota = latina ? comALatina("apud-latina-nota") : e.corposDasNotas && !extra.propria ? `\u0001${e.corposDasNotas.length - 1} ${conteudo}\u0002` : `#footnote[${conteudo}]${extra.propria ? `<${extra.propria}>` : ""}`;
    return `${nota}${marca}`;
  }
  const fim = e.notasDeFim;
  // As de uma figura ou de uma tabela que sai no fim só contam quando ela sai.
  const n = fim.guardadas ? numeroASaber(numero) : String(++fim.contagem);
  if (fim.guardadas) fim.guardadas.push(numero);
  else fim.numeros.set(numero, fim.contagem);
  const corpo = latina ? comALatina("apud-latina") : conteudo;
  fim.entradas.push(`#apud-nota-de-fim(${texto(n)}, ${extra.propria ? texto(extra.propria) : "none"}, [${corpo}${marca}])`);
  return `#super[${n}]`;
}

/** As funções do sublinhado da pessoa (R15a) no código do PDF. */
const SUBLINHADO = "apud-sublinhado";
const SUBLINHADO_ALTO = "apud-sublinhado-alto";
const SUBLINHADO_BAIXO = "apud-sublinhado-baixo";

/**
 * O sublinhado que a pessoa põe no texto (R15a): um traço só, na mesma altura e da mesma grossura no texto comum, no
 * negrito, no itálico e no sobrescrito, sem parar na perna do "g". O do Typst, sozinho, para nas pernas, engrossa no
 * negrito e sobe com o sobrescrito. No sobrescrito, o traço desce o que a letra subiu (a subida de cada letra, R27o-2); no subscrito (R23), é o contrário. Dentro de um título que o modelo já sublinha, só o traço do
 * modelo sai.
 * Um trabalho sem sublinhado não leva nada disto: o código dele é o de antes.
 */
const regrasDoSublinhado = (familia: string): string[] => {
  const { subida } = sobrescritoDaLetra(familia) ?? { subida: 0.477 };
  return [
    `#let ${SUBLINHADO}(x) = underline(evade: false, offset: 0.12em, stroke: 0.05em, x)`,
    `#let ${SUBLINHADO_ALTO}(x) = { set super(baseline: -${numero(subida)}em); underline(evade: false, offset: ${numero(subida + 0.12)}em, stroke: 0.05em, x) }`,
    `#show underline.where(evade: true): it => { show underline.where(evade: false): dentro => dentro.body; it }`,
  ];
};

/**
 * O subscrito da pessoa (R23). Umas letras têm o "₂" pronto e outras não, e nenhuma tem o alfabeto inteiro: "H₂O" e "xₙ"
 * sairiam com tamanhos e alturas diferentes. Aqui o tamanho e a descida são sempre estes, em qualquer letra.
 * Só entra no código de quem usa o subscrito.
 */
const SUBSCRITO = "apud-subscrito";
const REGRA_DO_SUBSCRITO = `#let ${SUBSCRITO}(x) = sub(typographic: false, baseline: 0.16em, size: 0.65em, x)`;
/** O sublinhado de um subscrito: o traço sobe o que a letra desceu. */
const REGRA_DO_SUBLINHADO_BAIXO = `#let ${SUBLINHADO_BAIXO}(x) = underline(evade: false, offset: -0.04em, stroke: 0.05em, x)`;

/** Um pedaço de texto com as marcas (sobrescrito, subscrito, itálico, negrito, sublinhado). */
function textoComMarcas(t: TrechoDeTexto, noTitulo = false, indicesComoEscritos = false): string {
  // O endereço escrito no texto ou na nota, em caixas que não se partem (R0d-5).
  const m = t.marcas ?? [];
  // R27d-1: o código no meio da frase tem o negrito e o itálico dele, e nada do que está dentro muda.
  const codigo = m.includes("codigo");
  let s = codigo ? trechoDeCodigo(t.texto, { negrito: m.includes("negrito"), italico: m.includes("italico"), noTitulo }, texto) : indicesComoEscritos && (m.includes("sobrescrito") || m.includes("subscrito")) ? comAsLetrasEscritas(t.texto) : comEnderecos([t.texto], [false], escaparTexto)[0].conteudo;
  if (m.includes("sobrescrito")) s = `#super[${s}]`;
  else if (m.includes("subscrito")) s = `#${SUBSCRITO}[${s}]`;
  if (m.includes("italico") && !codigo) s = `#emph[${s}]`;
  if (m.includes("negrito") && !codigo) s = `#strong[${s}]`;
  if (m.includes("sublinhado")) s = `#${m.includes("sobrescrito") ? SUBLINHADO_ALTO : m.includes("subscrito") ? SUBLINHADO_BAIXO : SUBLINHADO}[${s}]`;
  return s;
}

/**
 * O título do trabalho com a aparência dele (R27e-3), fora dos títulos do texto: na capa, no cabeçalho, no resumo. As maiúsculas da
 * norma mudam o texto, e não o que muda de sentido com elas: a fórmula e os índices. A fórmula que cabe numa linha não se parte.
 */
const tituloComAparencia = (trechos: readonly TrechoDoTitulo[]): string => trechos.map((t) => (ehTexto(t) ? textoComMarcas(t, false, true) : formulaDoTituloParaTypst(t, true))).join("");

/** Um texto que as maiúsculas em volta não mudam: para o Typst, a ordem de dentro vale por cima da de fora. */
const comAsLetrasEscritas = (s: string): string =>
  (s.match(/\p{Ll}+|\p{Lu}+|[^\p{Ll}\p{Lu}]+/gu) ?? []).map((x) => (/^\p{Ll}/u.test(x) ? `#lower[${escaparTexto(x)}]` : /^\p{Lu}/u.test(x) ? `#upper[${escaparTexto(x)}]` : escaparTexto(x))).join("");

/** Só texto com marcas, sem citações nem notas (a errata, as listas de siglas e de símbolos). As pontas em branco saem. */
function soTextoParaTypst(trechos: TrechoDeTexto[]): string {
  const copia = trechos.map((t) => ({ ...t }));
  if (copia.length) {
    copia[0].texto = copia[0].texto.replace(/^\s+/, "");
    copia[copia.length - 1].texto = copia[copia.length - 1].texto.replace(/\s+$/, "");
  }
  return comOsIdiomas(copia, copia.map((t) => textoComMarcas(t)));
}
