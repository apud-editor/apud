// O conversor do Word (6a-2, decisão 33): o segundo conversor do Apud, ao lado
// do Typst. Ele lê o mesmo documento, a mesma forma resolvida (src/forma/), as
// mesmas listas prontas e as mesmas citações montadas, e escreve um .docx com
// a biblioteca `docx` (MIT). Não lê o modelo (src/forma/sem-leitura.test.ts):
// se faltar um valor, ele entra na forma resolvida.
//
// O que sai (6a-2, o texto): os títulos com os estilos do Word e a numeração
// automática dele (os níveis 4 e 5 da APA pelo separador de estilo), os
// parágrafos com o "só este", o Espaço, a quebra de página, as alíneas, a
// citação longa, a epígrafe no texto, as listas de referências e o bloco
// "Referência da obra", as citações e as notas, o idioma. A página é
// provisória: uma seção, com o papel e as margens do modelo (a numeração, os
// cabeçalhos, a Abertura e o frente e verso são da 6b-1; as figuras, as
// tabelas e as partes depois do texto, da 6b-2).
//
// A Abertura (6b-1b, abertura.ts, faixas.ts): o conteúdo de cada folha, nas
// seções da 6b-1a; o espaço que sobra nas folhas em faixas, medido pelo
// paginador (medicao.ts); a página em branco no texto; e o artigo cuja
// Abertura toma a primeira página inteira (a primeira página diferente, com o
// cabeçalho da Abertura, pendência 18).
//
// As notas (6a-2b): de rodapé ou de fim do Word, com o filete do modelo
// (pos.ts); as notas de fim e a numeração por capítulo pedem seções, cortadas
// onde o PDF fecha as notas; as expressões latinas escolhem pela página que o
// paginador do `docx` estima (notas.ts).
//
// As partes depois do texto (6b-2b): o glossário, o apêndice e o anexo (com a
// folha que separa os apêndices e os anexos, uma seção centrada na vertical) e
// o índice remissivo, com os campos XE e INDEX do Word e as páginas que o
// paginador estima (indice.ts). Os títulos de dentro de um apêndice ficam nele,
// fora do sumário. As seções cortadas fora de um capítulo (a folha que separa, o
// apêndice, as referências em página ímpar) continuam a conta das notas, como
// no PDF, em que ela só recomeça no capítulo.
//
// Um bloco que o conversor não conhece não sai, e a exportação continua
// (decisão 33): quem exporta recebe o aviso (`BLOCOS_DO_WORD`).

import { comTexto, textoDe } from "../documento/lista";
import { ehCapitulo, tituloDoComecoDe } from "../documento/titulo-do-comeco";
import { temAparencia, tituloPorExtensoEmTrechos } from "../documento/titulo-com-forma";
import {
  AlignmentType,
  Bookmark,
  Document,
  EndnotePosition,
  NoteNumberRestart,
  NumberFormat,
  Packer,
  Tab,
  Table,
  TabStopType,
  TextRun,
  UnderlineType,
  type IRunOptions,
  type ISectionOptions,
  type NumberingDefinition,
  type ParagraphChild,
} from "docx";
import { estimatePageNumbersWith, layoutDocument } from "docx/layout";
import {
  tituloNaLista,
  ehCitacao,
  ehFormula,
  ehReferenciaCruzada,
  ehNota,
  ehIlustracao,
  ehParteDepoisDoTexto,
  ehTexto,
  type Bloco,
  type Enunciado,
  type Equacao,
  type CitacaoLonga,
  type Documento,
  type Epigrafe,
  type NaPaginaDeitada,
  type Excecoes,
  type Ilustracao,
  type Figura,
  type Glossario,
  type Indice,
  type ParteDepoisDoTexto,
  type ItemDeLista,
  type Lista,
  type Paragrafo,
  type NivelDeTitulo,
  type Titulo,
  type Trecho,
  termosEmOrdem,
  type Tabela,
} from "../documento/modelo";
import { linhasDoCodigo } from "../documento/equacao";
import { formulaEmTexto } from "../equacoes/texto";
import { letraDoApud } from "../forma/letras";
import { emPontos } from "../forma/medidas";
import { formaDasEquacoes, numerarEquacoes, numeroNaEquacao, paragrafoAntesDaEquacao, semRecuoDepoisDaEquacao } from "../modelos/equacoes";
import { entradasDoIndice, etiquetasDoIndice } from "../documento/indice";
import { letrasDasPartes } from "../documento/partes";
import { formaResolvida, mesmaMedida, SEM_RECUO, type FormaResolvida, type Medida } from "../forma";
import {
  cabecalhoComTituloCurto,
  sobrenomeNoCabecalho,
  tituloCurtoDoTrabalho,
} from "../forma/abertura";
import {
  levaNumeroNasLinhas,
  elementosQueSaem,
  paginasDaAbertura,
} from "../forma/folhas-da-abertura";
import {
  avisoDoBlocoQueNaoSai,
  BLOCOS_DO_WORD,
  type AvisoDoConversor,
} from "../forma/blocos";
import { paragrafosDaCitacaoNoWord } from "../forma/citacoes";
import { dadosParaAsPropriedades, tituloDasPropriedades } from "../forma/pecas";
import { lugaresDoNumero, paginaNaoContadaSai } from "../forma/pagina";
import { larguraDaArea } from "../forma/ilustracoes";
import { larguraDoTextoDeitado, larguraDoTextoNaPagina } from "../forma/tabelas";
import { formaDeitada, formaDeUmaColuna } from "../forma/pagina-deitada";
import {
  alturaDaLinhaSimplesEmPontos,
  espacoDaEntrelinhaEmPontos,
  espacosDoParagrafo,
  formaDoParagrafo,
  mesmaFormaDoParagrafo,
} from "../forma/texto";
import type { FormaDoNivel } from "../forma/titulos";
import { enfaseNosParagrafos } from "../citacoes/enfase";
import type { CitacaoMontada } from "../citacoes/motor";
import type {
  ListaPronta,
  ListasProntas,
  ReferenciaPronta,
} from "../citacoes/lista";
import {
  blocosDasListas,
  comAsMudancas,
  mudancasDoBloco,
  referenciaDoBloco,
  referenciasDasNotas,
} from "../citacoes/lista-a-mao";
import { imagensDoTrabalho, pontoDaCitacaoLonga } from "../conversor/elementos";
import { alvosDoTrabalho, type Alvo } from "../modelos/alvos";
import {
  numeracaoPorCapitulo,
  numerarIlustracoes,
  textoDaReferencia,
  type NumeroDaIlustracao,
} from "../modelos/ilustracoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { semEspaco } from "../modelos/valores";
import { comAspasCurvas, TrocaDeAspas } from "../percurso/aspas";
import { citacoesDoTrabalho } from "../percurso/citacoes";
import {
  blocosDentroDeParte,
  correNoParagrafo,
  finalQueFalta,
  formasDosTitulos,
  semAsSecoesNumeradas,
  numeroETexto,
  semOFinal,
  temConteudo,
  titulosAntesDasTabelas,
} from "../percurso/titulos";
import {
  corrido,
  filhosDoWord,
  pecasDosTrechos,
  marcadorDaIlustracao,
  marcadorDaSecao,
  marcadorDoNumero,
  pecasDaLista,
  tituloNoWord,
  type Escrita,
  COMO_CODIGO,
  codigoDaFormulaNoWord,
  type ReferenciaNoWord,
} from "./corrido";
import { estiloDoEnunciado, estilosDosEnunciados, marcadorDoEnunciado, marcadorDoFim, marcadorDoItem, marcadorDoNumeroDoEnunciado, porOSinalDoFim, rotuloNoWord, sequenciasDosEnunciados, sinalNoWord, type SinalDoFim } from "./enunciados";
import { formaDosEnunciados, type NumeroDoEnunciado } from "../modelos/enunciados";
import { noFimDoTrabalho } from "../percurso/no-fim";
import { prepararEnunciados, ultimoTextoDaLista, ultimoTextoDoBloco, type PapelNoEnunciado } from "../percurso/enunciados";
import { campoDoNumero, equacaoNoWord, EquacoesDoWord, marcadorDaEquacao, sequenciaDasEquacoes } from "./equacoes";
import {
  espacoEmTwips,
  estilosDoWord,
  ESTILOS,
  marcasDoDestaque,
  alinhamentoDaEpigrafe,
} from "./estilos";
import {
  alinhamento,
  entrelinha,
  faltaEmbaixoDaCitacao,
  meiosPontos,
  twips,
  twipsDeCm,
  twipsDePontos,
} from "./medidas";
import {
  LISTA_DOS_TITULOS,
  numeracaoDaLista,
  listaDaParte,
  numeracaoDaParte,
  numeracaoDosTitulos,
  numeracaoDoTitulo,
} from "./numeracao";
import {
  mesmasPaginas,
  NotasDoWord,
  paginasDasNotas,
  type PaginasDasNotas,
} from "./notas";
import { estilosComHifenizacao, hifenizarOsParagrafos } from "./hifenizacao";
import { depoisDeMontar } from "./pos";
import { elementoNoWord, rotuloDeSecao, type ContextoDaAbertura } from "./abertura";
import {
  estimarAsPaginasDosTermos,
  indiceNoWord,
  mesmasPaginasDoIndice,
  remissivasNoWord,
  TermosDoWord,
  type ContextoDoIndice,
  type PaginasDoIndice,
} from "./indice";
import {
  medirAAbertura,
  type AberturaParaMedir,
  type MedidasDaAbertura,
} from "./medicao";
import type { PaginaDoWord, TituloDaSecao } from "./cabecalho";
import { larguraDoTexto } from "./largura-do-texto";
import { larguraDoNumero } from "./sumario";
import { imagemNoWord } from "./imagens";
import { tituloEmTrechos, type ItemDaLista } from "./listas";
import { destaquesDoTrabalho, temLetraDeCodigo } from "../codigo/destaque";
import { numeracaoDoAlgoritmo } from "./algoritmo";
import { temPelaVirgula } from "./numeros-da-tabela";
import { numeracaoDoCodigo } from "./codigo";
import { marcadorDaLinha } from "./marcadores-do-codigo";
import { algoritmoNoWord, codigoNoWord, espacador, figuraNoWord, legendaSozinhaNoWord, sequenciaDoRotulo, tabelaNoWord, type CapituloDaIlustracao, type ContextoDasIlustracoes, type PecaDaIlustracao } from "./ilustracoes";
import {
  ehBlocoPronto,
  quebraMaisForte,
  secoesParaWord,
  type ParagrafoDoWord,
  type QuebraDaSecao,
  type SecaoDoWord,
} from "./secoes";

export interface OpcoesDoWord {
  /** O nome do trabalho, para as propriedades do arquivo. */
  titulo?: string;
  /** As listas de referências prontas (citacoes/lista.ts): obrigatórias quando há lista ou nota do Apud que pede a referência completa. */
  listas?: ListasProntas;
  /** As citações prontas de um estilo importado (citacoes/do-estilo.ts), na ordem do texto. */
  citacoes?: CitacaoMontada[];
  /** Chamada para cada bloco que este conversor não sabe escrever (decisão 33). */
  avisar?(aviso: AvisoDoConversor): void;
}

/** O formato no aviso dos blocos que não saem. */
const FORMATO = "Word";

/** Quantas vezes, no máximo, o paginador estima as páginas das notas (as expressões latinas, 6a-2b). */
const VEZES_DO_PAGINADOR = 3;

/**
 * O documento do Word do trabalho (para gravar: `documentoParaWord`). Com as
 * expressões latinas ou o "ref." da numeração que recomeça a cada página
 * (6a-2b), o Word é montado e o paginador do `docx` estima a página de cada
 * nota; com elas, monta de novo, até as páginas pararem de mudar.
 */
export function documentoDoWord(
  doc: Documento,
  modelo: ModeloResolvido,
  opcoes: OpcoesDoWord = {},
): Document {
  // R18a: o nome do arquivo de cada imagem vai no texto alternativo dela, e pode ter o nome da pessoa.
  if (doc.semIdentificacao)
    doc = { ...doc, imagens: doc.imagens.map(({ nome: _, ...i }) => i) };
  // As montagens para o paginador não avisam: o aviso dos blocos que não saem vem uma vez, da montagem final.
  const semAviso: OpcoesDoWord = { ...opcoes, avisar: undefined };
  // A Abertura medida (6b-1b): o espaço que sobra nas folhas em faixas e a Abertura do artigo que ocupa duas páginas.
  const paraMedir = montar(doc, modelo, semAviso, {
    continua: true,
    soAbertura: true,
  }).paraMedir;
  const abertura = paraMedir ? medirAAbertura(paraMedir) : undefined;
  const primeira = montar(doc, modelo, semAviso, {
    continua: true,
    abertura,
  });
  // R27o-7: o "ref." de uma nota que só sai no fim do trabalho, com a figura ou a tabela dela, precisa do número que ela vai ter.
  const montarNoFim = (como: ComoMontar) => {
    const numeros = primeira.notas.pediuAntes ? montar(doc, modelo, semAviso, como).notas.numeros : undefined;
    return montar(doc, modelo, opcoes, { ...como, final: true, ...(numeros ? { numeros } : {}) }).documento;
  };
  if (!primeira.pedeAsPaginas) return montarNoFim({ abertura });
  let montado = primeira;
  let paginas: PaginasDoTexto | undefined;
  for (let vez = 0; vez < VEZES_DO_PAGINADOR; vez++) {
    // O paginador só desenha as páginas quando as notas ou as páginas em branco pedem; os termos do índice
    // (6b-2b) usam o estimador do sumário, que dá a página de cada marcador.
    const layout =
      montado.notas.pediuAPagina || montado.brancas.length
        ? layoutDocument(montado.documento, { guess: true })
        : undefined;
    const novas: PaginasDoTexto = {
      notas: layout
        ? paginasDasNotas(layout, montado.notas.ordem, montado.notas.fim)
        : { pagina: new Map(), naPagina: new Map() },
      brancas: layout ? inicioDepoisDasBrancas(layout, montado.brancas) : [],
      termos: montado.termos?.algum
        ? estimarAsPaginasDosTermos(
            montado.documento,
            montado.termos,
            NUMEROS_DAS_PAGINAS as never,
          )
        : new Map(),
    };
    if (paginas && mesmasPaginasDoTexto(paginas, novas)) break;
    paginas = novas;
    montado = montar(doc, modelo, semAviso, {
      paginas,
      continua: true,
      abertura,
    });
  }
  return montarNoFim({ paginas, abertura });
}

/**
 * Os números das páginas que o Word mostra sem atualizar (6b-1c): o paginador
 * do `docx` (o mesmo das expressões latinas e da medição da Abertura) estima a
 * página de cada título, e a biblioteca escreve o número no campo da página de
 * cada entrada do sumário (o PAGEREF). Com eles, o sumário sai "limpo": o Word
 * o mostra como está e não pergunta nada ao abrir (o jeito 1 da prova do Word).
 * `guess`: depois do que ele não sabe paginar como o Word, ele estima, em vez
 * de parar.
 */
const NUMEROS_DAS_PAGINAS = estimatePageNumbersWith({ guess: true });

/** As páginas que o paginador estima para o texto: as das notas e o número da página em branco que não conta. */
interface PaginasDoTexto {
  notas: PaginasDasNotas;
  /** O número de cada página em branco que não conta (pela ordem dela no texto): a seção seguinte recomeça nele. */
  brancas: number[];
  /** As páginas dos termos do índice remissivo (6b-2b), pela etiqueta de cada entrada. */
  termos: PaginasDoIndice;
}

const mesmasPaginasDoTexto = (a: PaginasDoTexto, b: PaginasDoTexto) =>
  mesmasPaginas(a.notas, b.notas) &&
  a.brancas.length === b.brancas.length &&
  a.brancas.every((n, k) => b.brancas[k] === n) &&
  mesmasPaginasDoIndice(a.termos, b.termos);

/** O número de um texto de página ("12", "iv", "IV"). */
function numeroDaPagina(texto: string | undefined): number | undefined {
  if (!texto) return undefined;
  if (/^\d+$/.test(texto)) return Number(texto);
  const valores: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 };
  const letras = texto.toLowerCase().split("");
  if (!letras.every((l) => l in valores)) return undefined;
  return letras.reduce((soma, l, k) => {
    const v = valores[l];
    const seguinte = valores[letras[k + 1]] ?? 0;
    return soma + (v < seguinte ? -v : v);
  }, 0);
}

/** O número de cada página em branco que não conta (pela seção dela), pelo paginador. */
function inicioDepoisDasBrancas(
  layout: ReturnType<typeof layoutDocument>,
  secoes: number[],
): number[] {
  return secoes.map((s) => {
    const pagina = layout.pages.find((p) => p.section === s);
    return numeroDaPagina(pagina?.pageNumber) ?? 0;
  });
}

/**
 * O começo do texto, para a medição da Abertura (6c): o título, se o texto começa
 * por um (no estilo dele, que fica com o parágrafo de baixo), e um parágrafo de
 * duas linhas (o Word não deixa uma linha só no pé da página).
 */
function sondaDoTexto(primeiro: Bloco | undefined): ParagrafoDoWord[] {
  return [
    ...(primeiro?.tipo === "titulo" ? [{ style: ESTILOS.titulo(primeiro.nivel), children: [new TextRun("Título")] }] : []),
    { children: [new TextRun("Texto"), new TextRun({ break: 1, text: "Texto" })] },
  ];
}

/** O Word montado uma vez: o documento, as notas e o que o paginador precisa ver nele. */
interface MontagemDoWord {
  documento: Document;
  notas: NotasDoWord;
  /** O paginador precisa estimar as páginas: das notas (as expressões latinas) ou da página em branco que não conta. */
  pedeAsPaginas: boolean;
  /** As seções do Word das páginas em branco que não contam, pela ordem. */
  brancas: number[];
  /** Na montagem só da Abertura: o que a medição lê. */
  paraMedir?: AberturaParaMedir;
  /** As marcas próprias das notas das afiliações (pos.ts). */
  marcas: string[];
  /** Os termos do índice remissivo (6b-2b): os marcadores das ocorrências, para o paginador. */
  termos?: TermosDoWord;
}

/** Como montar: para o paginador (a numeração das notas sem recomeçar, só a Abertura) ou com o que ele estimou. */
interface ComoMontar {
  paginas?: PaginasDoTexto;
  continua?: boolean;
  /** Só as seções da Abertura (a medição, medicao.ts). */
  soAbertura?: boolean;
  abertura?: MedidasDaAbertura;
  /** O número de cada nota, de uma montagem de antes. */
  numeros?: ReadonlyMap<number, number>;
  /** A montagem que vai para o arquivo: só ela calcula os números das páginas do sumário (6b-1c). */
  final?: boolean;
}

/** O Word montado uma vez: o documento e as notas dele. */
function montar(
  original: Documento,
  modeloDoTrabalho: ModeloResolvido,
  opcoes: OpcoesDoWord,
  como: ComoMontar = {},
): MontagemDoWord {
  const { continua = false } = como;
  const paginas = como.paginas?.notas;
  const forma = formaResolvida(modeloDoTrabalho, original.dados.idioma);
  const modelo = forma.modelo;
  // R27c: o rótulo de cada enunciado é, daqui em diante, um parágrafo; quem segue a ordem das citações lê o original.
  const enunciados = prepararEnunciados(textoDe(original), modelo, noFimDoTrabalho(textoDe(original), modelo)?.todas);
  const doc = original.blocos.some((b) => b.tipo === "enunciado") ? comTexto(original, enunciados.blocos) : original;
  const doTexto = textoDe(doc);
  // R27o-7: as figuras e as tabelas que saem no fim do trabalho. O texto em volta se escreve como se elas não estivessem ali.
  const noFim = noFimDoTrabalho(doTexto, modelo);
  const semElas = (blocos: Bloco[]) => (noFim ? blocos.filter((b) => !noFim.todas.has(b)) : blocos);
  const citacoes = citacoesDoTrabalho(original, modelo, opcoes.citacoes);
  const prontas = opcoes.listas;
  if (citacoes.notasPedemReferencias && !prontas)
    throw new Error(
      "falta a lista de referências pronta (citacoes/lista.ts) para escrever as notas",
    );

  // As figuras e tabelas, numeradas (para a referência cruzada): o marcador de cada uma, pela ordem.
  const numeros = numerarIlustracoes(doTexto, modelo);
  const equacoes = new Map(numerarEquacoes(textoDe(original), modelo).map((n, k) => [n.bloco, { ...n, ordem: k + 1 }]));
  const equacoesDoWord = new EquacoesDoWord(emPontos(forma.texto.tamanho), (larguraDaArea({}, forma) * 72) / 2.54);
  const formaDasEquacoesDoModelo = formaDasEquacoes(modelo);
  const semRecuo = semRecuoDepoisDaEquacao(semElas(textoDe(original)), modelo);
  const antesDasEquacoes = formaDasEquacoesDoModelo.comoNoLatex ? paragrafoAntesDaEquacao(semElas(textoDe(original))) : new Map<Bloco, Extract<Bloco, { tipo: "paragrafo" }>>();
  const alvos = alvosDoTrabalho(original, modelo);
  const ordemDoEnunciado = new Map(enunciados.numeros.map((n, k) => [n.rotulo, k + 1]));
  const ordemDaIlustracao = new Map(numeros.map((n, k) => [n.bloco, k + 1]));
  const notas = new NotasDoWord(forma.notas, paginas, continua, como.numeros);
  // 6b-2b: os termos do índice remissivo, só quando o trabalho tem o bloco do índice (como no PDF).
  const termos = doTexto.some((b) => b.tipo === "indice")
    ? new TermosDoWord(etiquetasDoIndice(textoDe(original)), doc.dados.idioma)
    : undefined;
  const escrita: Escrita = {
    notas,
    equacoes: equacoesDoWord,
    citacoes,
    enfase: forma.citacoes.enfase,
    idioma: doc.dados.idioma,
    referencia: (r) => {
      const { texto, alvo } = alvos.daReferencia(r);
      if (!alvo) return { texto };
      if (ehIlustracao(alvo.bloco)) {
        const k = ordemDaIlustracao.get(alvo.bloco)!;
        if (alvo.linhaDoCodigo !== undefined && !alvo.soPeloCodigo && alvo.numero) {
          // R27d-1: "linha 7 do Código 1" são dois campos: o número que o Word põe na linha (\\r) e o do código.
          const daLinha = { texto: alvo.numero, campo: `REF ${marcadorDaLinha(k, alvo.linhaDoCodigo)} \\r \\h` };
          if (r.soNumero || texto === alvo.numero) return daLinha;
          const fim = texto.indexOf(alvo.numero) + alvo.numero.length;
          const { rotulo, numeroEscrito } = numeros[k - 1];
          const doCodigo = `${rotulo} ${numeroEscrito}`;
          return { antes: texto.slice(0, fim - alvo.numero.length), ...daLinha, mais: { antes: texto.slice(fim, -doCodigo.length), texto: doCodigo, campo: `REF ${marcadorDaIlustracao(k)} \\h` } };
        }
        if (alvo.linhaDoCodigo !== undefined) {
          // As linhas deixaram de ter número: não há o que o Word leia nelas. Só o código, que tem o dele, fica num campo.
          const { rotulo, numeroEscrito } = numeros[k - 1];
          const doCodigo = `${rotulo} ${numeroEscrito}`;
          return r.soNumero || !texto.endsWith(doCodigo) ? { texto } : { antes: texto.slice(0, -doCodigo.length), texto: doCodigo, campo: `REF ${marcadorDaIlustracao(k)} \\h` };
        }
        const campo = `REF ${r.soNumero ? marcadorDoNumero(k) : marcadorDaIlustracao(k)} \\h`;
        // A letra da parte (R26b) não está no marcador da figura: vai depois do campo, em texto.
        const letra = alvo.parte?.letra;
        // R27o-3: "Fig. 2" não é o rótulo da figura; o campo lê só o número dela, e a palavra vai antes, em texto.
        const { numeroEscrito } = numeros[k - 1];
        if (!r.soNumero && alvo.noComeco && texto !== alvo.noComeco)
          return { antes: texto.slice(0, texto.length - (letra?.length ?? 0) - numeroEscrito.length), texto: numeroEscrito, campo: `REF ${marcadorDoNumero(k)} \\h`, ...(letra ? { depois: letra } : {}) };
        return letra ? { texto: texto.slice(0, -letra.length), campo, depois: letra } : { texto, campo };
      }
      if (alvo.bloco.tipo === "equacao") return referenciaDaEquacao(alvo, texto);
      if (alvo.bloco.tipo === "enunciado") return referenciaDoEnunciado(alvo.bloco, alvo.numero, texto);
      if (alvo.item) return referenciaDoItem(alvo, texto);
      const marcador = marcadorDaSecao(alvos.secoesApontadas.get(alvo.bloco)!);
      // O número que o Word põe no título é o que o campo lê (\r); o resto ("seção") fica antes, em texto comum.
      if (alvo.numero && alvo.numeroDoApud)
        return { antes: texto.slice(0, -alvo.numero.length), texto: alvo.numero, campo: `REF ${marcador} \\r \\h` };
      return { texto, link: marcador };
    },
    ...(citacoes.notasPedemReferencias
      ? { referenciasDasNotas: referenciasDasNotas(prontas, doTexto) }
      : {}),
    ...(termos ? { termos } : {}),
  };
  // Os textos em que um termo do índice não conta (o termo do glossário, a epígrafe, a Abertura).
  const semTermos: Escrita = { ...escrita, termos: undefined };

  const formasDosTitulosDoTexto = formasDosTitulos(doc, modelo);
  const dentroDeParte = semAsSecoesNumeradas(blocosDentroDeParte(doc), formasDosTitulosDoTexto);
  // O título do trabalho no começo do texto (R14h): fora do sumário, e não é um capítulo.
  const doComeco = tituloDoComecoDe(doc);
  const comAparencia = temAparencia(tituloPorExtensoEmTrechos(doc.dados));
  // A letra de cada apêndice e anexo (6b-2b; a mesma conta do PDF).
  const letras = letrasDasPartes(doTexto);
  const numeracoes: NumberingDefinition[] = [numeracaoDosTitulos(forma)];
  for (const { naParte } of formasDosTitulosDoTexto.values())
    if (naParte && !numeracoes.some((n) => n.reference === listaDaParte(naParte))) numeracoes.push(numeracaoDaParte(naParte, forma));
  if (doTexto.some((b) => b.tipo === "codigo" && b.numerarLinhas)) numeracoes.push(numeracaoDoCodigo(forma));
  if (doTexto.some((b) => b.tipo === "algoritmo" && !b.semNumeros)) numeracoes.push(numeracaoDoAlgoritmo(forma));
  const impressa = forma.pagina.impressa;
  const fimDoTrabalho = forma.notas.lugar === "trabalho";
  let notasDoTrabalhoSairam = false;

  // As seções (6b-1a, secoes.ts). A Abertura: uma seção por folha, na numeração de antes do texto e com as regras
  // da página que o PDF usa; o conteúdo de cada folha (6b-1b, abertura.ts). Os elementos na mesma página entram na de cima.
  const secoes: SecaoDoWord[] = [];
  const daAbertura = paginasDaAbertura(
    elementosQueSaem(doc, modelo),
    forma,
    doc.dados.tipo,
  );
  const marcas: string[] = [];
  const contexto: ContextoDaAbertura = {
    doc,
    forma,
    escrita: semTermos,
    notas,
    imagens: new Map(imagensDoTrabalho(doc, modelo).map((im) => [im.id, im])),
    marcas,
    numeros,
    idioma: doc.dados.idioma,
    comAlgoEmbaixo: new Set(daAbertura.folhas.flatMap((f, k) => (f.temAlgoEmbaixo ? [k] : []))),
    ...(como.abertura ? { espacos: como.abertura.espacos } : {}),
  };
  // As figuras e as tabelas (6b-2a, ilustracoes.ts).
  const ilustracoes: ContextoDasIlustracoes = {
    forma,
    escrita,
    imagens: contexto.imagens,
    numeros: new Map(numeros.map((n) => [n.bloco, n])),
    ordem: ordemDaIlustracao,
    soPeloNumero: alvos.soPeloNumero,
    linhasApontadas: alvos.linhasApontadas,
    capitulos: numeracaoPorCapitulo(modelo)
      ? capitulosDosNumerados(doc, forma, dentroDeParte, noFim?.todas)
      : new Map(),
    foraDaConta: noFim ? foraDaContaDoWord([...semElas(doTexto.slice(0, noFim.lugar)), ...noFim.tabelas, ...noFim.figuras, ...doTexto.slice(noFim.lugar)], numeros, numeracaoPorCapitulo(modelo)) : new Set(),
    titulosAntes: titulosAntesDasTabelas(comTexto(doc, semElas(doTexto))),
  };
  // R27b: as equações têm a contagem delas, e o modelo pode numerá-las por capítulo sem numerar assim as figuras.
  const capitulosDasEquacoes = formaDasEquacoesDoModelo.porCapitulo ? capitulosDosNumerados(doc, forma, dentroDeParte) : new Map<Numerado, CapituloDaIlustracao>();
  // R27c: e os enunciados, a deles.
  const capitulosDosEnunciados = enunciados.numeros.length && formaDosEnunciados(modelo).porCapitulo ? capitulosDosNumerados(original, forma, dentroDeParte) : new Map<Numerado, CapituloDaIlustracao>();
  const sequencias = sequenciasDosEnunciados(enunciados.numeros);
  const marcadores = new Map(enunciados.numeros.map((n, k) => [n, new Bookmark({ id: marcadorDoEnunciado(k + 1), children: [] })]));
  // R27o-7: as que saem no fim ficam na largura da página, mesmo com o texto em duas colunas.
  const ilustracoesNoFim: ContextoDasIlustracoes = forma.pagina.colunas.duas ? { ...ilustracoes, forma: formaDeUmaColuna(forma) } : ilustracoes;
  // R26a: as da página deitada cabem na largura dela.
  const ilustracoesDeitadas: ContextoDasIlustracoes = { ...ilustracoes, forma: formaDeitada(forma) };
  // A seção de cada folha em faixas e a soma das frações dela (para a medição).
  const folhasEmFaixas: { elemento: number; secao: SecaoDoWord; fracoes: number }[] = [];
  // A ficha que não conta: o Word não tira uma página da contagem; a folha seguinte recomeça no número dela.
  let inicioDaSeguinte: number | undefined;
  // R27o-8: as linhas numeradas desde a primeira página. A seção leva os números, e o que não é do título nem de um resumo, não.
  const linhasDaAbertura: { secao: SecaoDoWord; filhos: SecaoDoWord["paragrafos"]; leva: boolean }[] = [];
  daAbertura.folhas.forEach((f, k) => {
    const conteudo = elementoNoWord(f.elemento, k, contexto);
    const daFolha = (secao: SecaoDoWord) => void linhasDaAbertura.push({ secao, filhos: conteudo.filhos, leva: levaNumeroNasLinhas(f.elemento.tipo) });
    if (k > 0 && f.naMesmaPagina) {
      secoes[secoes.length - 1].paragrafos.push(...conteudo.filhos);
      daFolha(secoes[secoes.length - 1]);
      return;
    }
    const inicio = f.recomecaEm1 ? 1 : inicioDaSeguinte;
    inicioDaSeguinte = f.seguinteEm;
    secoes.push({
      parte: "abertura",
      paragrafos: [...conteudo.filhos],
      ...(conteudo.vertical ? { vertical: conteudo.vertical } : {}),
      ...(k
        ? { quebra: f.emPaginaImpar ? ("impar" as const) : ("pagina" as const) }
        : {}),
      ...(inicio !== undefined ? { inicio } : {}),
      ...(f.semNumero ? { semNumero: true } : {}),
      ...(f.elemento.tipo === "capa" ? { capa: true } : {}),
    });
    daFolha(secoes[secoes.length - 1]);
    if (conteudo.fracoes !== undefined)
      folhasEmFaixas.push({
        elemento: k,
        secao: secoes[secoes.length - 1],
        fracoes: conteudo.fracoes,
      });
  });
  if (forma.pagina.numeracaoDasLinhas?.desdeAPrimeiraPagina) {
    // O que fica por cima das duas colunas sai sem número, como no PDF (o Typst não numera ali).
    const porCima = forma.pagina.colunas.duas && !daAbertura.texto.paginaNova ? secoes[secoes.length - 1] : undefined;
    for (const x of linhasDaAbertura) if (x.leva && x.secao !== porCima) x.secao.linhasNumeradas = true;
    // O parágrafo vazio, que o Word conta e o PDF não tem, também fica sem número.
    for (const x of linhasDaAbertura)
      if (x.secao.linhasNumeradas) for (const p of x.filhos) if (!ehBlocoPronto(p) && (!x.leva || !p.children?.length)) p.suppressLineNumbers = true;
  }
  // A Abertura do artigo que divide a segunda página com o texto (pendência 18): a primeira página fica com o
  // cabeçalho da Abertura.
  const ultimaDaAbertura = secoes[secoes.length - 1];
  if (ultimaDaAbertura && !daAbertura.texto.paginaNova && como.abertura?.primeiraComoAbertura)
    ultimaDaAbertura.primeiraComoAbertura = true;
  if (como.soAbertura) {
    const ligada =
      secoes.length && !daAbertura.texto.paginaNova
        ? secoes.length - 1
        : undefined;
    // 6c: a sonda do começo do texto (o primeiro título e duas linhas), depois da folha ligada a ele, diz se o texto
    // cabe na página em que a Abertura termina. Num documento à parte, com cópias das seções (a montagem as muda).
    const sonda =
      ligada !== undefined
        ? documentoDasSecoes(
            [
              ...secoes.map((x) => ({ ...x, paragrafos: x.paragrafos.map((y) => (ehBlocoPronto(y) ? y : { ...y })) })),
              { parte: "texto", quebra: "continua", paragrafos: sondaDoTexto(doComeco && doTexto[0] === doComeco ? semElas(doTexto)[1] : semElas(doTexto)[0]) },
            ],
            {},
          )
        : undefined;
    const documento = documentoDasSecoes(
      secoes.length ? secoes : [{ parte: "texto", paragrafos: [] }],
      {},
    );
    return {
      documento,
      notas,
      pedeAsPaginas: false,
      brancas: [],
      marcas,
      paraMedir: {
        documento,
        forma,
        folhasEmFaixas: folhasEmFaixas.map((x) => ({
          ...x,
          secao: secoes.indexOf(x.secao),
        })),
        ...(ligada !== undefined ? { ultimaLigadaAoTexto: ligada } : {}),
        ...(sonda ? { comOComecoDoTexto: sonda } : {}),
      },
    };
  }
  // O texto: na página seguinte à Abertura (ímpar, em frente e verso), ou na mesma (o artigo depois do resumo); a
  // contagem continua a da Abertura ou recomeça em 1. Com o título da seção, antes do primeiro capítulo, só o título curto.
  const comAbertura = secoes.length > 0;
  const comTituloDaSecao = forma.pagina.cabecalho.tituloDaSecao;
  // R27h: o capítulo que vem logo abaixo do título do trabalho começa na mesma página, e o Word tira o cabeçalho da
  // seção em que a página começa: o campo já vale desde o título. Com algo entre os dois, a página não se sabe. Na folha
  // deitada, ou no artigo que segue a Abertura na mesma página, o campo pegaria páginas sem capítulo, e nelas o Word mostraria o título do trabalho.
  const lugarDoComeco = doComeco ? doTexto.indexOf(doComeco) : -1;
  const abaixoDoTitulo = lugarDoComeco < 0 ? undefined : semElas(doTexto.slice(lugarDoComeco + 1)).find((b) => !(b.tipo === "paragrafo" || b.tipo === "titulo") || temConteudo(b.trechos));
  const capituloJunto =
    comTituloDaSecao && (!comAbertura || daAbertura.texto.paginaNova) && !doTexto[lugarDoComeco]?.deitada && abaixoDoTitulo?.tipo === "titulo" && ehCapitulo(abaixoDoTitulo, doComeco) && !dentroDeParte.has(abaixoDoTitulo) && !abaixoDoTitulo.deitada && !formasDosTitulosDoTexto.get(abaixoDoTitulo)?.paginaNova
      ? abaixoDoTitulo
      : undefined;
  const recomeca =
    (comAbertura &&
      forma.pagina.numeracao.texto.contagem === "recomeça em 1") ||
    daAbertura.texto.recomecaEm1;
  let saida: SecaoDoWord = {
    parte: "texto",
    paragrafos: [],
    ...(comAbertura
      ? {
          quebra: !daAbertura.texto.paginaNova
            ? ("continua" as const)
            : daAbertura.texto.emPaginaImpar
              ? ("impar" as const)
              : ("pagina" as const),
        }
      : {}),
    ...(recomeca
      ? { inicio: 1 }
      : inicioDaSeguinte !== undefined
        ? { inicio: inicioDaSeguinte }
        : {}),
    ...(comTituloDaSecao ? { secao: capituloJunto ? { campo: textoDoTitulo(capituloJunto.trechos, doc.dados.idioma) } : { nenhum: true as const } } : {}),
  };
  secoes.push(saida);
  // R6k-3: os parágrafos e os itens de lista do texto, com o espaço da entrelinha embaixo deles e se têm letra própria
  // (acertarOsVizinhos, no fim).
  const fluxo = new Map<ParagrafoDoWord, { linha: number; propria: boolean }>();
  // O Espaço e a quebra de página ficam esperando o bloco de baixo (o Espaço vira o espaço antes dele, em pontos).
  let espacoPendente = 0;
  let quebraPendente = false;
  // R26a: os blocos deitados que vêm seguidos ficam numa seção em paisagem, e os de baixo, noutra em pé. A seção só vira
  // quando sai alguma coisa nela: uma folha vazia não deixa página em branco.
  let deitar = false;
  /** Já saiu algum texto (ou figura, ou tabela) na folha de agora: uma linha vazia ou uma página em branco não contam. */
  let folhaComecada = false;
  const temFolhaDeitada = semElas(doTexto).some((b) => b.deitada);
  const deitarOuNao = (deitada: boolean) => {
    if (deitar === deitada) return;
    deitar = deitada;
    folhaComecada = false;
    // O Espaço que ficou no pé da página não passa para a outra.
    const ultimo = saida.paragrafos[saida.paragrafos.length - 1];
    if (espacoPendente && ultimo && !ehBlocoPronto(ultimo))
      ultimo.spacing = { ...ultimo.spacing, after: (ultimo.spacing?.after ?? 0) + espacoPendente };
    espacoPendente = 0;
  };
  const virarSePreciso = () => {
    if (!!saida.deitada === deitar) return;
    // Virar já é página nova: a quebra que esperava é a mesma.
    quebraPendente = false;
    if (saida.paragrafos.length) {
      if (notas.fim) saida.semNotasDeFim = true;
      saida = { parte: "texto", paragrafos: [], quebra: "pagina", continuaAsNotas: true, ...(saida.secao ? { secao: saida.secao } : {}) };
      secoes.push(saida);
    } else if (saida.quebra || secoes.length > 1) saida.quebra = quebraMaisForte(saida.quebra ?? "continua", "pagina");
    if (deitar) saida.deitada = true;
    else delete saida.deitada;
  };
  /** As tabelas das equações com número (R27b). */
  const tabelasDeEquacao = new WeakSet<object>();
  const acabaEmEquacao = (s: { paragrafos: readonly object[] }) => s.paragrafos.length > 0 && tabelasDeEquacao.has(s.paragrafos[s.paragrafos.length - 1]);
  const por = (p: ParagrafoDoWord) => {
    virarSePreciso();
    folhaComecada = deitar;
    if (espacoPendente) {
      p.spacing = {
        ...p.spacing,
        before: (p.spacing?.before ?? antesDoEstilo(p.style)) + espacoPendente,
      };
      espacoPendente = 0;
    }
    if (quebraPendente) {
      p.pageBreakBefore = true;
      quebraPendente = false;
    }
    saida.paragrafos.push(p);
  };
  // O espaço antes que o estilo já dá (o Espaço soma com ele).
  const antesDoEstilo = (estilo: string | undefined): number => {
    if (
      forma.titulos.niveis.some((n, i) => !n.naMesmaLinha && (estilo === ESTILOS.titulo((i + 1) as NivelDeTitulo) || estilo === ESTILOS.tituloForaDoSumario((i + 1) as NivelDeTitulo)))
    )
      return espacoEmTwips(forma.titulos.espacoAntes, forma);
    if (
      estilo === ESTILOS.semNumero ||
      estilo === ESTILOS.semNumeroForaDoSumario
    )
      return espacoEmTwips(forma.titulos.espacoAntes, forma);
    if (estilo === ESTILOS.citacaoLonga)
      return espacoEmTwips(forma.citacoes.longa.espacoAntes, forma);
    return 0;
  };

  // As listas de referências (5a, 5d-1b): cada bloco com a sua; as consultadas, com o da última lista.
  const listaDoBloco = new Map<Bloco, ListaPronta>(
    (prontas?.porBloco ?? []).map((l) => [doTexto[l.bloco], l.lista]),
  );
  const ondeAsConsultadas = prontas?.consultadas
    ? doTexto[
        prontas.porBloco[prontas.porBloco.length - 1]?.bloco ??
          doTexto.findIndex((b) => b.tipo === "referencias")
      ]
    : undefined;
  const jaSairam = new Set<Bloco>();
  const temObras = (b: Bloco) =>
    (listaDoBloco.get(b)?.referencias.length ?? 0) > 0 ||
    (b === ondeAsConsultadas &&
      (prontas?.consultadas?.referencias.length ?? 0) > 0);

  // As notas de fim da seção: o título delas, como último parágrafo (o Word põe as notas logo depois). No fim do
  // trabalho, em página nova (ímpar, em frente e verso), numa seção que guarda as notas das seções de antes.
  const fecharAsNotasDeFim = () => {
    if (!notas.fim || !notas.naSecao) return;
    const novaPagina =
      fimDoTrabalho &&
      forma.depois.comecaEmPaginaNova({ tipo: "referencias" }, doc.dados.tipo);
    if (
      novaPagina &&
      (impressa.secaoPrimariaEmPaginaImpar || comTituloDaSecao)
    ) {
      cortar(
        impressa.secaoPrimariaEmPaginaImpar ? "impar" : "pagina",
        comTituloDaSecao ? { texto: forma.notas.titulo } : undefined,
      );
      por({
        style: ESTILOS.semNumero,
        children: [new TextRun(forma.notas.titulo)],
      });
      return;
    }
    por({
      style: fimDoTrabalho ? ESTILOS.semNumero : ESTILOS.semNumeroForaDoSumario,
      ...(novaPagina ? { pageBreakBefore: true } : {}),
      children: [new TextRun(forma.notas.titulo)],
    });
  };
  /**
   * Uma seção nova do texto (secoes.ts), com a quebra antes dela e o título da seção do cabeçalho (sem ele, o da
   * seção de cima). Se a seção de agora ainda está vazia, ela mesma muda. `dasNotas`: o corte onde o PDF fecha as
   * notas (6a-2b); os outros cortes (a página ímpar, o título da seção) não fecham as notas de fim do trabalho,
   * que vão para o fim da seção das notas.
   */
  function cortar(
    quebra: QuebraDaSecao,
    secao?: TituloDaSecao,
    dasNotas = false,
    capitulo = false,
  ) {
    if (!saida.paragrafos.length) {
      if (saida.quebra || secoes.length > 1)
        saida.quebra = quebraMaisForte(saida.quebra ?? "continua", quebra);
      if (secao) saida.secao = secao;
      if (capitulo && saida.continuaAsNotas) {
        delete saida.continuaAsNotas;
        notas.recomecar();
      }
      return;
    }
    if (fimDoTrabalho && !notasDoTrabalhoSairam && !dasNotas)
      saida.semNotasDeFim = true;
    saida = {
      parte: "texto",
      paragrafos: [],
      quebra,
      ...((secao ?? saida.secao) ? { secao: secao ?? saida.secao } : {}),
      ...(saida.deitada ? { deitada: true } : {}),
      // A conta das notas só recomeça no capítulo (6b-2b, pendência 17): no PDF, ela continua no apêndice.
      ...(capitulo ? {} : { continuaAsNotas: true }),
    };
    secoes.push(saida);
    notas.novaSecao(dasNotas || !fimDoTrabalho || notasDoTrabalhoSairam, capitulo);
  }

  /** O título de uma parte depois do texto (o glossário, o apêndice, o anexo, o índice), em página nova como o da lista de referências. */
  function porOTituloDepois(p: ParagrafoDoWord, nova: boolean, textoDaSecao: string) {
    // Em página nova (6b-1a): ímpar em frente e verso; com o título da seção, o título da parte no cabeçalho.
    if (nova && (impressa.secaoPrimariaEmPaginaImpar || comTituloDaSecao))
      cortar(
        impressa.secaoPrimariaEmPaginaImpar ? "impar" : "pagina",
        comTituloDaSecao ? { texto: textoDaSecao } : undefined,
      );
    por({ ...p, ...(nova ? { pageBreakBefore: true } : {}) });
  }

  /**
   * A folha que separa os apêndices, ou os anexos (3n-1b, ideia 22; o PDF: `folhaQueSepara`, typst.ts): uma seção
   * própria, numa página nova (ímpar, em frente e verso), com a palavra no meio da página, na vertical e na
   * horizontal, com a forma dos títulos sem número e fora do sumário. Ela conta; o número aparece ou não pela
   * regra. O cabeçalho continua com o título da seção de antes, como no PDF.
   */
  function folhaQueSepara(folha: { texto: string; numeroAparece: boolean }) {
    quebraPendente = false;
    cortar(impressa.secaoPrimariaEmPaginaImpar ? "impar" : "pagina");
    // Depois de uma folha deitada, ela já está em pé (R26a).
    if (!deitar) delete saida.deitada;
    saida.vertical = "center";
    if (!folha.numeroAparece) saida.semNumero = true;
    saida.paragrafos.push({
      ...rotuloDeSecao(folha.texto, forma),
      alignment: AlignmentType.CENTER,
      indent: { firstLine: 0, left: 0 },
      spacing: { before: 0, after: 0 },
    });
  }

  /** As peças de uma figura ou tabela: os parágrafos (com o Espaço e a quebra de cima no primeiro) e a tabela. */
  function porAsPecas(pecas: PecaDaIlustracao[]) {
    virarSePreciso();
    folhaComecada = deitar;
    for (const p of pecas) {
      if (!ehBlocoPronto(p)) por(p);
      else {
        if (acabaEmEquacao(saida)) por(espacador(0, 0, true));
        saida.paragrafos.push(p);
      }
    }
  }

  /**
   * A figura ou a tabela que ocupa as duas colunas (3n-1a, ideia 36; decisão da 6b-2a): uma seção contínua de uma
   * coluna em volta dela. O Word fecha as colunas de cima (as duas ficam da mesma altura), põe a ilustração na
   * largura do texto e recomeça as duas colunas embaixo. As seções continuam a numeração das notas, e as notas de
   * fim passam adiante (a ilustração não fecha o capítulo).
   */
  function emUmaColuna(escrever: () => void) {
    virarSePreciso();
    if (saida.paragrafos.length) {
      if (notas.fim) saida.semNotasDeFim = true;
      saida = {
        parte: "texto",
        paragrafos: [],
        quebra: "continua",
        continuaAsNotas: true,
        ...(saida.secao ? { secao: saida.secao } : {}),
      };
      secoes.push(saida);
    }
    saida.umaColuna = true;
    if (notas.fim) saida.semNotasDeFim = true;
    escrever();
    saida = {
      parte: "texto",
      paragrafos: [],
      quebra: "continua",
      continuaAsNotas: true,
      ...(saida.secao ? { secao: saida.secao } : {}),
    };
    secoes.push(saida);
  }

  // As seções das páginas em branco que não contam (a seguinte recomeça no número delas, que o paginador estima).
  const secoesBrancas: SecaoDoWord[] = [];
  /**
   * A página em branco no texto (3n-1b, ideia 22), quando ela não mostra o número ou não conta: uma seção própria,
   * com o cabeçalho sem número, e o texto segue numa seção nova. As duas continuam a numeração das notas, e as
   * notas de fim passam adiante (a página não fecha o capítulo).
   */
  function paginaEmBrancoNaSecao(mostrarNumero: boolean, naoConta: boolean) {
    virarSePreciso();
    quebraPendente = false;
    const antes = saida;
    const emFolhaVazia = !saida.paragrafos.length;
    if (emFolhaVazia) {
      if (saida.quebra || secoes.length > 1)
        saida.quebra = quebraMaisForte(saida.quebra ?? "continua", "pagina");
    } else {
      if (notas.fim) antes.semNotasDeFim = true;
      saida = { parte: "texto", paragrafos: [], quebra: "pagina", continuaAsNotas: true, ...(antes.secao ? { secao: antes.secao } : {}), ...(deitar ? { deitada: true } : {}) };
      secoes.push(saida);
    }
    if (!mostrarNumero) saida.semNumero = true;
    if (notas.fim) saida.semNotasDeFim = true;
    saida.paragrafos.push({ children: [] });
    if (naoConta) secoesBrancas.push(saida);
    const branca = saida;
    saida = {
      parte: "texto",
      paragrafos: [],
      quebra: "pagina",
      continuaAsNotas: true,
      ...(branca.secao ? { secao: branca.secao } : {}),
      ...(deitar ? { deitada: true } : {}),
    };
    if (naoConta) {
      const inicio = como.paginas?.brancas[secoesBrancas.length - 1];
      if (inicio !== undefined) saida.inicio = inicio;
    }
    secoes.push(saida);
  }

  // R27o-7: as que saem no fim. Cada uma se escreve aqui, na vez dela (as citações se montam na ordem do texto), e fica guardada até o
  // lugar delas, uma por página. As notas que ela chama só contam lá, onde o Word as numera.
  const guardadas = new Map<Bloco, { pecas: PecaDaIlustracao[]; notas: number[] }>();
  const naVezDelas = [...(noFim?.todas ?? [])].map((b) => doTexto.indexOf(b)).sort((x, y) => x - y);
  const guardarAte = (i: number) => {
    while (naVezDelas.length && naVezDelas[0] < i) {
      const b = doTexto[naVezDelas.shift()!] as (Figura | Tabela) & Bloco;
      const soALegenda = noFim!.soAsLegendas && b.tipo === "figura";
      const contexto = b.deitada && !soALegenda ? ilustracoesDeitadas : ilustracoesNoFim;
      const { saida: pecas, guardadas: suas } = notas.guardarAsDe(() => (b.tipo === "tabela" ? tabelaNoWord(b, contexto) : soALegenda ? legendaSozinhaNoWord(b, contexto) : figuraNoWord(b, contexto)));
      guardadas.set(b, { pecas, notas: suas });
      const papel = enunciados.papeis.get(b);
      if (papel?.ultimo) fecharOEnunciado(b, papel.e);
    }
  };
  /** Uma seção nova, numa página nova, para as do fim ou para o que vem depois delas. */
  const emPaginaNova = (propriedades: Pick<SecaoDoWord, "umaColuna" | "deitada">) => {
    quebraPendente = false;
    espacoPendente = 0;
    deitar = !!propriedades.deitada;
    if (saida.paragrafos.length) {
      saida = { parte: "texto", paragrafos: [], quebra: "pagina", continuaAsNotas: true, ...(saida.secao ? { secao: saida.secao } : {}) };
      secoes.push(saida);
    } else if (saida.quebra || secoes.length > 1) saida.quebra = quebraMaisForte(saida.quebra ?? "continua", "pagina");
    delete saida.deitada;
    Object.assign(saida, propriedades);
  };
  const escreverNoFim = () => {
    if (!noFim) return;
    guardarAte(Infinity);
    deitarOuNao(false);
    // As notas de fim do texto saem antes delas, como no PDF.
    if (forma.notas.lugar === "capitulo" || (fimDoTrabalho && !notasDoTrabalhoSairam)) {
      fecharAsNotasDeFim();
      notasDoTrabalhoSairam = fimDoTrabalho;
      cortar("continua", undefined, true);
    }
    const folhas = [...noFim.tabelas.map((b) => [b]), ...(noFim.soAsLegendas ? [noFim.figuras] : noFim.figuras.map((b) => [b]))].filter((f) => f.length);
    const naFolha = (f: Bloco[]) => !!f[0].deitada && !(noFim.soAsLegendas && f[0].tipo === "figura");
    folhas.forEach((folha, k) => {
      const deitada = naFolha(folha);
      if (!k || deitada !== naFolha(folhas[k - 1])) {
        if (k && notas.fim) saida.semNotasDeFim = true;
        emPaginaNova({ ...(forma.pagina.colunas.duas && !deitada ? { umaColuna: true } : {}), ...(deitada ? { deitada } : {}) });
      } else quebraPendente = true;
      for (const b of folha) {
        const { pecas, notas: suas } = guardadas.get(b)!;
        suas.forEach((n) => notas.registrar(n));
        porAsPecas(pecas);
      }
    });
    // As notas de fim que elas chamam vão no fim da última página delas: o Word não as leva de volta para o texto.
    if (notas.fim && notas.naSecao) {
      fecharAsNotasDeFim();
      notas.novaSecao(true, false);
    }
    emPaginaNova({});
    delete saida.umaColuna;
  };
  const ficam = [...doTexto.keys()].filter((i) => !noFim?.todas.has(doTexto[i]));
  for (let vez = 0; vez < ficam.length; vez++) {
    const i = ficam[vez];
    guardarAte(i);
    if (i === noFim?.lugar) escreverNoFim();
    const b = doTexto[i];
    // Onde o PDF fecha as notas de fim (typst.ts): antes de cada capítulo e do que vem depois do texto (no fim de
    // cada capítulo), ou antes do primeiro elemento depois do texto (no fim do trabalho). A numeração do rodapé
    // que recomeça a cada capítulo também ganha uma seção por capítulo.
    const capitulo = ehCapitulo(b, doComeco);
    const depoisDoTexto =
      b.tipo === "referencias" ||
      b.tipo === "glossario" ||
      b.tipo === "indice" ||
      ehParteDepoisDoTexto(b);
    const porCapitulo =
      forma.notas.lugar === "capitulo"
        ? capitulo || depoisDoTexto
        : forma.notas.lugar === "pe" &&
          forma.notas.numeracao === "capitulo" &&
          capitulo;
    const doTrabalho = fimDoTrabalho && depoisDoTexto && !notasDoTrabalhoSairam;
    // R26a, a ordem do PDF: a folha se fecha antes das notas de fim que a seguem, e se abre depois delas.
    if (!b.deitada) {
      deitarOuNao(false);
      // Uma linha vazia em pé já separa duas folhas, mesmo sem sair.
      virarSePreciso();
    }
    if (porCapitulo || doTrabalho) {
      // Uma folha em que ainda não saiu nada não segura as notas: elas ficam na página de cima, em pé.
      if (!folhaComecada) deitarOuNao(false);
      fecharAsNotasDeFim();
      if (doTrabalho) notasDoTrabalhoSairam = true;
      cortar("continua", undefined, true, capitulo);
    }
    if (b.deitada) deitarOuNao(true);
    if (!BLOCOS_DO_WORD.has(b.tipo)) {
      opcoes.avisar?.(avisoDoBlocoQueNaoSai(enunciados.indices[i], b.tipo, FORMATO));
      continue;
    }
    switch (b.tipo) {
      case "titulo": {
        if (!temConteudo(b.trechos)) break;
        const seguinte = doTexto[ficam[vez + 1]];
        const nivel = forma.titulos.doNivel(b.nivel, b.excecoes);
        // O capítulo (6b-1a): em frente e verso, na página ímpar (uma seção nova do Word); com o título da seção
        // no cabeçalho, uma seção com o campo, a partir do primeiro capítulo.
        if (capitulo && !dentroDeParte.has(b) && !formasDosTitulosDoTexto.get(b)?.naParte) {
          const impar =
            impressa.secaoPrimariaEmPaginaImpar &&
            !!formasDosTitulosDoTexto.get(b)?.paginaNova;
          const campo =
            comTituloDaSecao && !(saida.secao && "campo" in saida.secao);
          if (impar || campo)
            cortar(
              impar ? "impar" : "continua",
              comTituloDaSecao
                ? { campo: textoDoTitulo(b.trechos, doc.dados.idioma) }
                : undefined,
              false,
              true,
            );
        }
        const juntar = correNoParagrafo(nivel.naMesmaLinha && b !== doComeco, b, seguinte);
        if (juntar) guardarAte(ficam[vez + 1]);
        for (const p of tituloParaWord(b, juntar ? seguinte : undefined))
          por(p);
        if (juntar) vez++;
        break;
      }
      case "paragrafo": {
        if (!temConteudo(b.trechos)) break;
        por(enunciados.papeis.has(b) ? paragrafoDoEnunciado(b, enunciados.papeis.get(b)!) : paragrafoParaWord(b.trechos, b.excecoes, semRecuo.has(b)));
        break;
      }
      case "lista":
        listaParaWord(b);
        break;
      case "quebra":
        quebraPendente = true;
        break;
      case "paginaEmBranco": {
        const naoConta = paginaNaoContadaSai(modelo, b.contar !== false);
        // R26a: ao lado de uma folha, o parágrafo vazio seria o último da seção, e o Word não lhe daria uma página.
        if (b.mostrarNumero && !naoConta && !temFolhaDeitada) {
          // Contada e com o número: uma página vazia entre duas quebras.
          if (saida.paragrafos.length) quebraPendente = true;
          por({ children: [] });
          quebraPendente = true;
        } else paginaEmBrancoNaSecao(!!b.mostrarNumero, naoConta);
        break;
      }
      case "espaco":
        espacoPendente += espacoEmTwips(b, forma);
        break;
      case "citacaoLonga":
        citacaoLongaParaWord(b);
        break;
      case "epigrafe":
        epigrafeParaWord(b);
        break;
      case "referencias":
        referenciasParaWord(b);
        break;
      case "equacao":
        porAEquacao(equacaoParaWord(b));
        break;
      case "figura":
      case "tabela":
      case "codigo":
      case "algoritmo": {
        const contexto = b.deitada ? ilustracoesDeitadas : ilustracoes;
        const pecas =
          b.tipo === "figura"
            ? figuraNoWord(b, contexto)
            : b.tipo === "tabela"
              ? tabelaNoWord(b, contexto)
              : b.tipo === "codigo"
                ? codigoNoWord(b, contexto)
                : algoritmoNoWord(b, contexto);
        if (b.duasColunas && contexto.forma.pagina.colunas.duas)
          emUmaColuna(() => porAsPecas(pecas));
        else porAsPecas(pecas);
        break;
      }
      case "apendice":
      case "anexo":
        parteParaWord(b);
        break;
      case "glossario":
        glossarioParaWord(b);
        break;
      case "indice":
        indiceParaWord(b);
        break;
      case "referenciaDaObra": {
        const existe = doc.referencias.some((x) => x.id === b.obra);
        if (existe && !prontas?.daObra)
          throw new Error(
            "falta a referência pronta (citacoes/lista.ts) para escrever o bloco “Referência da obra”",
          );
        const pronta = prontas?.daObra?.[b.obra];
        const { referencia } = referenciaDoBloco(
          existe ? pronta?.referencias[0] : undefined,
          b,
          prontas?.ordem,
        );
        if (!referencia) break;
        // Na forma da lista, com o espaço entre as referências antes e depois (5f-3).
        const p = referenciaParaWord(
          referencia,
          pronta?.recuoDoEstilo ?? false,
        );
        const entre = espacoEmTwips(
          forma.referencias.espacoEntre,
          forma,
          alturaDaLinhaSimplesEmPontos(modelo),
        );
        por({ ...p, spacing: { ...p.spacing, before: entre } });
        break;
      }
    }
    const papel = enunciados.papeis.get(b);
    if (papel?.ultimo) fecharOEnunciado(b, papel.e);
  }
  if (noFim?.lugar === doTexto.length) escreverNoFim();
  deitarOuNao(false);
  // O Espaço no fim do texto vira o espaço depois do último parágrafo (3m-1).
  const ultimo = saida.paragrafos[saida.paragrafos.length - 1];
  if (espacoPendente && ultimo && !ehBlocoPronto(ultimo)) {
    ultimo.spacing = {
      ...ultimo.spacing,
      after: (ultimo.spacing?.after ?? 0) + espacoPendente,
    };
  }
  fecharAsNotasDeFim();
  acertarOsVizinhos(secoes, fluxo);
  // R27b: a tabela de uma equação não fecha o texto; o Word quer um parágrafo depois dela.
  for (const s of secoes) if (acabaEmEquacao(s)) s.paragrafos.push(espacador(0, 0, false));

  // As notas de rodapé que recomeçam (a cada página, a cada capítulo) e as de fim, em algarismos e no fim da seção.
  const restart = continua
    ? undefined
    : forma.notas.numeracao === "pagina"
      ? NoteNumberRestart.EACH_PAGE
      : forma.notas.numeracao === "capitulo"
        ? NoteNumberRestart.EACH_SECTION
        : undefined;
  const propriedadesDasNotas: Pick<
    NonNullable<ISectionOptions["properties"]>,
    "footnoteProperties" | "endnoteProperties"
  > = {
    ...(!notas.fim && restart ? { footnoteProperties: { restart } } : {}),
    ...(notas.fim
      ? {
          endnoteProperties: {
            position: EndnotePosition.SECTION_END,
            numberFormat: { type: NumberFormat.DECIMAL },
            ...(restart ? { restart } : {}),
          },
        }
      : {}),
  };
  // Uma seção do texto vazia (o texto sem nada) não sai, menos quando é a única.
  const comParagrafos = secoes.filter(
    (x) => x.paragrafos.length || x.parte === "abertura",
  );
  const finais = comParagrafos.length
    ? comParagrafos
    : [{ parte: "texto" as const, paragrafos: [] }];
  const documento = documentoDasSecoes(finais, propriedadesDasNotas);
  // As páginas em branco que não contam, pela seção do Word (para o paginador estimar o número delas).
  const brancas = secoesBrancas.map((x) => finais.indexOf(x));
  return {
    documento,
    notas,
    pedeAsPaginas: notas.pediuAPagina || brancas.length > 0 || !!termos?.algum,
    brancas,
    marcas,
    ...(termos ? { termos } : {}),
  };

  /** O documento do Word com estas seções: os estilos, as numerações e as notas do trabalho. */
  function documentoDasSecoes(
    finais: SecaoDoWord[],
    propriedades: Parameters<typeof secoesParaWord>[3],
  ): Document {
    const titulo = tituloDasPropriedades(doc, opcoes.titulo);
    const estilos = estilosDoWord(forma, doc.dados.idioma, {
      glossario: doTexto.some((b) => b.tipo === "glossario"),
      indice: !!termos,
      enunciados: estilosDosEnunciados(enunciados.numeros),
      codigo: temLetraDeCodigo(original),
      algoritmo: original.blocos.some((b) => b.tipo === "algoritmo"),
      numeros: temPelaVirgula(original.blocos),
      titulosForaDoSumario: new Set(doTexto.flatMap((b) => (b.tipo === "titulo" && (dentroDeParte.has(b) || b === doComeco) ? [b.nivel] : []))),
    });
    // R23: com a hifenização, só o texto justificado se parte.
    if (forma.texto.hifenizacao) {
      const doModelo = estilos.paragraphStyles!;
      hifenizarOsParagrafos(finais.flatMap((s) => s.paragrafos.flatMap((p) => (ehBlocoPronto(p) ? [] : [p]))), doModelo);
      Object.assign(estilos, { paragraphStyles: estilosComHifenizacao(doModelo) });
    }
    const documento = new Document({
      ...(titulo ? { title: titulo } : {}),
      // W29: a propriedade "Autores" do arquivo diz os autores do trabalho (o Word junta vários com "; "), menos na
      // versão sem identificação (R18a).
      creator: autoresDoArquivo(dadosParaAsPropriedades(doc).autores),
      // R27o-2: "Modificado por". Sem isto, a biblioteca escreve "Un-named".
      lastModifiedBy: "Apud Editor",
      styles: estilos,
      numbering: { config: numeracoes },
      hyphenation: { autoHyphenation: forma.texto.hifenizacao, ...(forma.texto.hifenizacao ? { doNotHyphenateCaps: true } : {}) },
      ...(como.final ? { pageNumbers: NUMEROS_DAS_PAGINAS } : {}),
      // Em frente e verso, o cabeçalho das páginas pares (o verso) é outro.
      evenAndOddHeaderAndFooters: !!forma.pagina.numeracao.lugarNoVerso,
      sections: secoesParaWord(
        finais,
        forma,
        paginaDoWord(doc, forma, escrita),
        propriedades,
      ),
    });
    SEM_NOTAS_DE_FIM.set(
      documento,
      finais.flatMap((x, k) => (x.semNotasDeFim ? [k] : [])),
    );
    MARCAS_PROPRIAS.set(documento, marcas);
    EQUACOES.set(documento, equacoesDoWord.guardadas);
    ITENS_DAS_LISTAS.set(
      documento,
      numeros.map((n, k) => ({
        marcador: marcadorDaIlustracao(k + 1),
        sequencia: sequenciaDoRotulo(n.rotulo),
        prefixo: `${textoDaReferencia(n)}${forma.ilustracoes.separador}`,
        titulo: tituloEmTrechos(tituloNaLista(n.bloco)),
      })),
    );
    return documento;
  }

  // -------------------------------------------------------------------------
  // Os blocos

  /** O conteúdo de um título, dentro do marcador dele quando uma referência cruzada o aponta (R23). */
  function noMarcador(b: Titulo | ParteDepoisDoTexto, filhos: ParagraphChild[]): ParagraphChild[] {
    const k = alvos.secoesApontadas.get(b);
    return k ? [new Bookmark({ id: marcadorDaSecao(k), children: filhos })] : filhos;
  }

  /**
   * Um título: o estilo do nível, a numeração do Word (ou o número que a
   * pessoa escreveu) e o "só este" como formatação direta. Nos níveis que
   * correm no parágrafo (APA, 4 e 5), o título é um parágrafo com a marca de
   * fim escondida (o "separador de estilo" do Word), e o parágrafo seguinte
   * continua na mesma linha; o ponto do fim vai no começo dele, com o destaque
   * do título, para não entrar no sumário.
   */
  function tituloParaWord(
    b: Titulo,
    seguinte: Paragrafo | undefined,
  ): ParagrafoDoWord[] {
    const juntoCom = seguinte?.trechos;
    const geral = forma.titulos.niveis[b.nivel - 1];
    const nivel = forma.titulos.doNivel(b.nivel, b.excecoes);
    const formaDoTitulo = formasDosTitulosDoTexto.get(b);
    const naParte = formaDoTitulo?.naParte;
    const automatico = !!naParte || (!dentroDeParte.has(b) && nivel.numeraSozinho);
    const { numero, trechos } = numeroETexto(
      b,
      automatico,
      formaDoTitulo,
      doComeco,
    );
    const numeracao = numeracaoDoTitulo(
      b.nivel - 1,
      automatico,
      geral.numeraSozinho,
    );
    const proprio = runDoTituloProprio(geral, nivel);
    const extra: IRunOptions = proprio ?? {};
    const escrito =
      !automatico && numero
        ? [new TextRun({ text: `${numero} `, ...extra })]
        : [];
    const naMesmaLinha = b !== doComeco && (geral.naMesmaLinha || nivel.naMesmaLinha);
    // Junto do parágrafo, o ponto que a pessoa escreveu também sai do título (para o sumário ficar sem ele) e vai para o parágrafo.
    const semPonto =
      juntoCom && naMesmaLinha && forma.titulos.finalNaMesmaLinha
        ? semOFinal(trechos, forma.titulos.finalNaMesmaLinha)
        : undefined;
    const final = semPonto
      ? forma.titulos.finalNaMesmaLinha
      : naMesmaLinha
        ? finalQueFalta(trechos, forma.titulos.finalNaMesmaLinha)
        : "";
    const foraDoSumario = dentroDeParte.has(b) || b === doComeco;
    const base: ParagrafoDoWord = {
      style: foraDoSumario ? ESTILOS.tituloForaDoSumario(b.nivel) : ESTILOS.titulo(b.nivel),
      ...(naParte ? { numbering: { reference: listaDaParte(naParte), level: naParte.nivel } } : numeracao === false || (b === doComeco && numeracao === undefined)
        ? { numbering: false as const }
        : numeracao !== undefined
          ? { numbering: { reference: LISTA_DOS_TITULOS, level: numeracao } }
          : {}),
      ...(formaDoTitulo?.paginaNova ? { pageBreakBefore: true } : {}),
      ...(foraDoSumario ? { outlineLevel: 9 } : {}),
      ...paragrafoDoTituloProprio(geral, nivel),
      ...(naMesmaLinha ? {} : sobOTitulo(nivel, numero, trechos, b)),
      ...(proprio ? { run: proprio } : {}),
    };
    if (!juntoCom) {
      return [
        {
          ...base,
          children: noMarcador(b, [
            ...escrito,
            ...(b === doComeco && comAparencia ? tituloNoWord : corrido)(trechos, escrita, extra),
            ...(final ? [new TextRun({ text: final, ...extra })] : []),
          ]),
        },
      ];
    }
    // O separador de estilo: a marca de fim do título escondida (vanish + specVanish).
    const titulo: ParagrafoDoWord = {
      ...base,
      run: { ...(proprio ?? {}), vanish: true, specVanish: true },
      children: noMarcador(b, [...escrito, ...corrido(semPonto ?? trechos, escrita, extra)]),
    };
    // R6k-3: o ponto do título guarda o tamanho do título, mesmo num parágrafo de letra própria.
    const doParagrafo = formaDoParagrafo(modelo, "paragrafo", seguinte.excecoes);
    const destaqueDoTitulo: IRunOptions = {
      ...marcasDoDestaque(nivel.destaque, nivel.maiusculas),
      ...(mesmaMedida(nivel.tamanho, doParagrafo.tamanho)
        ? {}
        : { size: meiosPontos(nivel.tamanho) }),
    };
    const paragrafo = paragrafoParaWord(juntoCom, seguinte.excecoes);
    // R6k-3: a linha começa no parágrafo do título (o de marca escondida), então o espaço antes do parágrafo vai nele:
    // no parágrafo seguinte, o Word não o põe.
    const antes = paragrafo.spacing?.before;
    if (antes !== undefined) titulo.spacing = { ...titulo.spacing, before: antes };
    return [
      titulo,
      noFluxo(doParagrafo, {
        ...paragrafo,
        children: [
          ...(final
            ? [new TextRun({ text: final, ...destaqueDoTitulo, ...extra })]
            : []),
          new TextRun({ text: " ", ...letraPropria(doParagrafo.tamanho) }),
          ...((paragrafo.children as never[]) ?? []),
        ],
      }),
    ];
  }

  /** As marcas de um título com "só este" de destaque, maiúsculas ou tamanho (todas escritas, para valer por cima do estilo). */
  function runDoTituloProprio(
    geral: FormaDoNivel,
    nivel: FormaDoNivel,
  ): IRunOptions | undefined {
    const d = nivel.destaque;
    const g = geral.destaque;
    const destaque =
      d.negrito !== g.negrito ||
      d.italico !== g.italico ||
      d.sublinhado !== g.sublinhado ||
      nivel.maiusculas !== geral.maiusculas;
    const tamanho = !mesmaMedida(nivel.tamanho, geral.tamanho);
    if (!destaque && !tamanho) return undefined;
    return {
      ...(destaque
        ? {
            bold: nivel.destaque.negrito,
            italics: nivel.destaque.italico,
            underline: {
              type: nivel.destaque.sublinhado
                ? UnderlineType.SINGLE
                : UnderlineType.NONE,
            },
            allCaps: nivel.maiusculas,
          }
        : {}),
      ...(tamanho ? { size: meiosPontos(nivel.tamanho) } : {}),
    };
  }

  /**
   * R27i: as linhas seguintes de um título numerado ficam sob a primeira letra dele, como no PDF. O recuo é formatação
   * direta, porque segue a largura do número ("2.1", "10.12"), e só nos títulos que podem passar de uma linha: a conta é
   * por alto, com folga. O centralizado fica como o Word o centraliza.
   */
  function sobOTitulo(nivel: FormaDoNivel, numero: string, trechos: Trecho[], b: Titulo): ParagrafoDoWord {
    const titulo = textoDoTitulo(trechos, doc.dados.idioma);
    if (!numero || nivel.posicao === "centralizado") return {};
    const { fonte } = nivel;
    const tamanho = emPontos(nivel.tamanho);
    const negrito = nivel.destaque.negrito;
    const doNumero = (negrito && !letraDoApud(fonte) ? larguraDoNumero(numero, fonte, tamanho) : larguraDoTexto(numero, fonte, tamanho, negrito)) + larguraDoTexto(" ", fonte, tamanho, !!letraDoApud(fonte) && negrito);
    const base = nivel.posicao === "com recuo" ? twips(forma.texto.recuo) : 0;
    const coluna = twipsDeCm(larguraDaArea({}, ((b as Bloco).deitada ? ilustracoesDeitadas : ilustracoes).forma)) - base;
    const inteiro = twipsDePontos(doNumero + larguraDoTexto(nivel.maiusculas ? titulo.toUpperCase() : titulo, fonte, tamanho, negrito));
    // Uma citação ou uma referência no título só se escreve depois: com ela, o recuo vai sempre (num título de uma linha, não se vê).
    const semMedida = trechos.some((x) => !ehTexto(x) && !ehFormula(x) && !ehNota(x));
    if (!semMedida && inteiro < coluna * 0.75) return {};
    const recuo = twipsDePontos(doNumero);
    return { indent: { left: base + recuo, hanging: recuo } };
  }

  /** A posição de um título com "só este" de posição, como formatação direta. */
  function paragrafoDoTituloProprio(
    geral: FormaDoNivel,
    nivel: FormaDoNivel,
  ): ParagrafoDoWord {
    if (nivel.naMesmaLinha || nivel.posicao === geral.posicao) return {};
    return {
      alignment:
        nivel.posicao === "centralizado"
          ? AlignmentType.CENTER
          : AlignmentType.LEFT,
      indent: {
        firstLine: 0,
        left: nivel.posicao === "com recuo" ? twips(forma.texto.recuo) : 0,
      },
    };
  }

  /** Um parágrafo do texto: o "só este" (ou o Parágrafo mudado para todos) como formatação direta, e o espaço antes e depois dele. */
  function paragrafoParaWord(
    trechos: Trecho[],
    excecoes: Excecoes | undefined,
    semORecuo = false,
  ): ParagrafoDoWord {
    const doModelo = formaDoParagrafo(modelo, "paragrafo", excecoes);
    const f = semORecuo ? { ...doModelo, recuo: SEM_RECUO } : doModelo;
    const { antes, depois } = espacosDoParagrafo(modelo, { excecoes });
    const espacos = {
      ...(semEspaco(antes) ? {} : { before: espacoEmTwips(antes, forma) }),
      ...(semEspaco(depois) ? {} : { after: espacoEmTwips(depois, forma) }),
    };
    // R6k-3: o tamanho próprio vai como formatação direta, nas letras e na marca do parágrafo; o resto da forma, só se mudou.
    const letra = letraPropria(f.tamanho);
    const propria = !mesmaFormaDoParagrafo({ ...f, tamanho: forma.texto.tamanho }, forma.texto);
    return noFluxo(f, {
      children: corrido(trechos, escrita, letra ?? {}),
      ...(letra ? { run: letra } : {}),
      ...(propria
        ? {
            alignment: alinhamento(f.alinhamento),
            indent: { firstLine: twips(f.recuo) },
          }
        : {}),
      ...(propria || Object.keys(espacos).length
        ? {
            spacing: {
              ...espacos,
              ...(propria ? entrelinha(f.entrelinha) : {}),
            },
          }
        : {}),
    });
  }

  /** Um parágrafo de um enunciado (R27c): o rótulo sozinho na linha, ou o texto, com o rótulo no começo e o sinal no fim, se são dele. */
  function paragrafoDoEnunciado(b: Paragrafo & NaPaginaDeitada, papel: PapelNoEnunciado): ParagrafoDoWord {
    const { e, rotulo } = papel;
    const p = paragrafoParaWord([], b.excecoes, semRecuo.has(b));
    const letra = letraPropria(formaDoParagrafo(modelo, "paragrafo", b.excecoes).tamanho);
    p.style = estiloDoEnunciado(e.rotulo.especie);
    const filhos: ParagraphChild[] = [];
    if (rotulo) {
      const k = ordemDoEnunciado.get(e.rotulo)!;
      const nome = pecasDosTrechos(e.nome, escrita);
      const capitulo = capitulosDosEnunciados.get(e.rotulo);
      filhos.push(
        marcadores.get(e)!.start as unknown as ParagraphChild,
        ...rotuloNoWord(e, k, {
          numero: (como) => campoDoNumero(e.numero!, { sequencia: sequencias.get(e.chave)!, ...(capitulo ? { capitulo } : {}) }, false, como),
          nome: (como, italico) => filhosDoWord(nome, escrita, como, undefined, italico ? "escrito" : undefined),
          nomeEscrito: nome.map((x) => (x.tipo === "texto" && !x.marcas.sobrescrito ? x.texto : "")).join(""),
          ...(letra ? { letra } : {}),
        }),
      );
    }
    if (rotulo === "sozinho") p.keepNext = true;
    else {
      if (rotulo) filhos.push(new TextRun({ text: " ", ...letra }));
      filhos.push(...corrido(b.trechos, escrita, letra ?? {}, undefined, e.textoEmItalico ? "no estilo" : undefined));
    }
    p.children = filhos;
    const fim = papel.ultimo ? sinalDoFim(e) : undefined;
    if (fim) porOSinalDoFim(p, fim, larguraEmTwips(b), letra);
    return p;
  }

  /** O sinal do fim de um enunciado, com o marcador dele; undefined quando não há. */
  function sinalDoFim({ rotulo, fim }: NumeroDoEnunciado): SinalDoFim | undefined {
    return fim ? { sinal: fim, marcador: marcadorDoFim(ordemDoEnunciado.get(rotulo)!) } : undefined;
  }

  /** A largura do texto na página (ou na coluna) do bloco, em twips. */
  function larguraEmTwips(b: NaPaginaDeitada): number {
    return twipsDeCm(larguraDaArea({}, (b.deitada ? ilustracoesDeitadas : ilustracoes).forma));
  }

  /** Depois do último bloco de um enunciado (R27c): o sinal do fim, quando ele não acaba numa linha de texto nem numa equação, e o fim do marcador. */
  function fecharOEnunciado(b: Bloco, e: NumeroDoEnunciado) {
    const fim = sinalDoFim(e);
    if (fim && b.tipo !== "equacao" && !ultimoTextoDoBloco(b)) {
      const deCima = saida.paragrafos[saida.paragrafos.length - 1];
      if (deCima && !ehBlocoPronto(deCima)) deCima.keepNext = true;
      por({ style: estiloDoEnunciado("demonstracao"), alignment: AlignmentType.RIGHT, indent: { firstLine: 0 }, children: [sinalNoWord(fim, { text: fim.sinal })] });
    }
    let ultimo = saida.paragrafos[saida.paragrafos.length - 1];
    if (!ultimo || ehBlocoPronto(ultimo)) por((ultimo = espacador(0, 0, false)));
    ultimo.children = [...(ultimo.children ?? []), marcadores.get(e)!.end as unknown as ParagraphChild];
  }

  /** A referência a um enunciado (R27c): o campo mostra o número dele, e a palavra vai em texto. A forma do número é a da frase, e não a do rótulo. */
  function referenciaDoEnunciado(rotulo: Enunciado, numero: string | undefined, texto: string): ReferenciaNoWord {
    const k = ordemDoEnunciado.get(rotulo);
    if (!k || !numero || !texto.endsWith(numero)) return { texto };
    return { antes: texto.slice(0, -numero.length), texto: numero, campo: `REF ${marcadorDoNumeroDoEnunciado(k)} \\h \\* MERGEFORMAT` };
  }

  /** A referência a um item de lista (R27c): o marcador dele e, quando ele é de um enunciado, a referência ao enunciado. */
  function referenciaDoItem(alvo: Alvo, texto: string): ReferenciaNoWord {
    const k = alvo.item && alvos.enunciadosApontados.get(alvo.item);
    const { numero, rotulo } = alvo;
    if (!k || !numero) return { texto };
    // O campo do Word tira só o ponto do marcador: "a)" sairia com o parêntese, e por isso vai num link; o item de uma sub-lista também.
    const marcador = marcadorDoItem(k);
    const doItem = (antes: string): ReferenciaNoWord => ({ antes, texto: numero, ...(alvo.daSubLista || alvo.marcador?.endsWith(")") ? { link: marcador } : { campo: `REF ${marcador} \\r \\h` }) });
    if (texto === numero) return doItem("");
    const doEnunciado = (t: string) => referenciaDoEnunciado(rotulo!, enunciados.numeros.find((n) => n.rotulo === rotulo)?.numero, t);
    if (rotulo?.especie === "outro") {
      const cabeca = texto.slice(0, texto.lastIndexOf(","));
      return { ...doEnunciado(cabeca), mais: doItem(texto.slice(cabeca.length, -numero.length)) };
    }
    const depois = texto.indexOf(" ") + 1 + numero.length;
    return { ...doItem(texto.slice(0, texto.indexOf(" ") + 1)), ...(texto.length > depois ? { mais: doEnunciado(texto.slice(depois)) } : {}) };
  }

  /** R6k-3: o tamanho de um bloco do texto como formatação direta, quando é outro que o do Texto. */
  function letraPropria(tamanho: Medida): IRunOptions | undefined {
    return mesmaMedida(tamanho, forma.texto.tamanho) ? undefined : { size: meiosPontos(tamanho) };
  }

  /** A equação em linha própria (equacoes.ts). A que o Apud não entende sai como o código dela, com o número do lado. */
  /** A largura da linha logo acima da equação, quando o parágrafo cabe numa linha só: a estimada, com o recuo. */
  function linhaDeCima(b: Equacao): { linhaDeCima?: number } {
    const p = antesDasEquacoes.get(b);
    if (!p) return {};
    const { alinhamento, recuo } = semRecuo.has(p) ? { ...formaDoParagrafo(modelo, "paragrafo", p.excecoes), recuo: undefined } : formaDoParagrafo(modelo, "paragrafo", p.excecoes);
    if (alinhamento === "centralizado" || alinhamento === "à direita") return {};
    // A citação só se escreve uma vez (a conta das notas e das letras passa por ela): a linha com uma não se mede.
    if (p.trechos.some(ehCitacao)) return {};
    const escrito = p.trechos.map((t) => (ehFormula(t) ? formulaEmTexto(t) : ehReferenciaCruzada(t) ? alvos.daReferencia(t.referenciaCruzada).texto : ehTexto(t) ? t.texto : "")).join("");
    const largura = larguraDoTexto(escrito, forma.texto.fonte, emPontos(forma.texto.tamanho)) + (recuo ? emPontos(recuo) : 0);
    return largura < larguraDaArea({}, forma) * PONTOS_POR_CM ? { linhaDeCima: largura } : {};
  }

  function equacaoParaWord(b: Equacao & NaPaginaDeitada): (ParagrafoDoWord | Table)[] {
    const n = equacoes.get(b);
    if (!n) return [];
    const daVez = (b.deitada ? ilustracoesDeitadas : ilustracoes).forma;
    const largura = larguraDaArea({}, daVez);
    const papel = enunciados.papeis.get(b);
    const fim = papel?.ultimo ? sinalDoFim(papel.e) : undefined;
    if (n.leitura.formula) {
      const { tamanho, margens } = daVez.pagina.impressa;
      const capitulo = capitulosDasEquacoes.get(b);
      return equacaoNoWord(n, n.ordem, {
        forma,
        daEquacao: formaDasEquacoesDoModelo,
        equacoes: equacoesDoWord,
        sequencia: sequenciaDasEquacoes(numeros.map((x) => sequenciaDoRotulo(x.rotulo))),
        largura: largura * PONTOS_POR_CM,
        altura: (tamanho.altura - margens.superior - margens.inferior) * PONTOS_POR_CM,
        ...(capitulo ? { capitulo } : {}),
        ...linhaDeCima(b),
        ...(fim ? { fim } : {}),
      });
    }
    const { numeroNaEsquerda, colchetes } = formaDasEquacoesDoModelo;
    const oNumero = n.numero === undefined ? [] : [new TextRun(numeroNaEquacao(n.numero, { colchetes }))];
    const linhas = linhasDoCodigo(b).map(codigoDaFormulaNoWord);
    return linhas.map((codigo, i) => {
      const formula = new TextRun({ text: codigo, ...COMO_CODIGO });
      const numero = i === linhas.length - 1 ? oNumero : [];
      const tab = numero.length ? [new TextRun({ children: [new Tab()] })] : [];
      const doFim = !fim || i < linhas.length - 1 ? [] : [sinalNoWord(fim, numeroNaEsquerda || !numero.length ? { children: [new Tab(), fim.sinal] } : { text: `  ${fim.sinal}` })];
      return noFluxo(formaDoParagrafo(modelo, "paragrafo", undefined), {
        alignment: AlignmentType.LEFT,
        indent: { firstLine: 0 },
        tabStops: [...(numeroNaEsquerda ? [{ type: TabStopType.LEFT, position: twipsDeCm(1.5) }] : []), ...(!numeroNaEsquerda || doFim.length ? [{ type: TabStopType.RIGHT, position: twipsDeCm(largura) }] : [])],
        ...(i < linhas.length - 1 ? { keepNext: true } : {}),
        children: numeroNaEsquerda ? [...numero, ...tab, formula, ...doFim] : [formula, ...tab, ...numero, ...doFim],
      });
    });
  }

  /** A equação no texto. Entre duas tabelas seguidas vai um parágrafo de 1 pt: sem ele, o Word as juntaria numa só. */
  function porAEquacao(pecas: (ParagrafoDoWord | Table)[]) {
    if (!pecas.length) return;
    virarSePreciso();
    folhaComecada = deitar;
    for (const p of pecas) {
      if (!(p instanceof Table)) {
        por(p);
        continue;
      }
      if (quebraPendente || espacoPendente || saida.paragrafos[saida.paragrafos.length - 1] instanceof Table) por(espacador(0, 0, true));
      saida.paragrafos.push(p);
      tabelasDeEquacao.add(p);
    }
  }

  /** A referência a uma equação: o campo mostra o número dela, e "equação (", a letra da linha e o ")" vão em texto. */
  function referenciaDaEquacao(alvo: Alvo, texto: string): ReferenciaNoWord {
    const n = equacoes.get(alvo.bloco as Equacao);
    if (!n?.leitura.formula || !alvo.numero || alvo.equacao?.semNumero) return { texto };
    const linha = n.linhas ? (alvo.equacao?.linha ?? n.linhas.findIndex((l) => l.numero !== undefined)) : undefined;
    const doNumero = n.numero ?? (linha === undefined ? undefined : n.linhas?.[linha]?.numero);
    const onde = doNumero === undefined ? -1 : texto.lastIndexOf(doNumero);
    if (doNumero === undefined || onde < 0) return { texto };
    const marcador = marcadorDaEquacao(n.ordem, n.numero === undefined ? linha : undefined);
    return { antes: texto.slice(0, onde), texto: doNumero, depois: texto.slice(onde + doNumero.length), campo: `REF ${marcador} \\h` };
  }

  /** R6k-3: guarda o espaço da entrelinha do parágrafo e se ele tem letra própria, para acertar os vizinhos no fim. */
  function noFluxo(f: { entrelinha: number; tamanho: Medida }, p: ParagrafoDoWord): ParagrafoDoWord {
    fluxo.set(p, { linha: espacoDaEntrelinhaEmPontos(f), propria: !mesmaMedida(f.tamanho, forma.texto.tamanho) });
    return p;
  }

  /** Uma lista: a numeração do Word própria dela, os itens nos níveis, os parágrafos seguintes de um item no recuo do texto dele. */
  function listaParaWord(b: Lista & NaPaginaDeitada) {
    // R27c: num enunciado, o estilo continua o da lista, e o itálico vai nos pedaços.
    const papel = enunciados.papeis.get(b);
    const italico = papel?.e.textoEmItalico ? ("escrito" as const) : undefined;
    const fim = papel?.ultimo ? sinalDoFim(papel.e) : undefined;
    const ultimo = fim ? ultimoTextoDaLista(b.itens) : undefined;
    const comOFim = (texto: Trecho[], p: ParagrafoDoWord) => {
      if (fim && texto === ultimo) porOSinalDoFim(p, fim, larguraEmTwips(b), letra);
      return p;
    };
    const f = b.excecoes ? forma.listas.daLista(b.excecoes) : forma.listas;
    const referencia = `lista-${numeracoes.length}`;
    const { config, recuos } = numeracaoDaLista(referencia, b, f, forma);
    numeracoes.push(config);
    const propria =
      b.excecoes &&
      (f.alinhamento !== forma.listas.alinhamento ||
        f.entrelinha !== forma.listas.entrelinha);
    // R6k-3: o tamanho de "só esta lista", nas letras e na marca do parágrafo (o marcador vai junto); o das Listas
    // mudadas em "Iguais" está no estilo "Alínea".
    const letra =
      b.excecoes && !mesmaMedida(f.tamanho, forma.listas.tamanho)
        ? { size: meiosPontos(f.tamanho) }
        : undefined;
    const direta: ParagrafoDoWord = {
      ...(propria
        ? {
            alignment: alinhamento(f.alinhamento),
            spacing: entrelinha(f.entrelinha),
          }
        : {}),
      ...(letra ? { run: letra } : {}),
    };
    const itens = (lista: ItemDeLista[], nivel: number) => {
      for (const item of lista) {
        const [primeiro, ...seguintes] = [
          item.trechos,
          ...(item.maisParagrafos ?? []),
        ].filter(temConteudo);
        if (primeiro) {
          const apontado = alvos.enunciadosApontados.get(item);
          const texto = corrido(primeiro, escrita, letra ?? {}, undefined, italico);
          por(
            noFluxo(f, comOFim(primeiro, {
              style: ESTILOS.alinea,
              numbering: { reference: referencia, level: Math.min(nivel, 8) },
              ...direta,
              children: apontado ? [new Bookmark({ id: marcadorDoItem(apontado), children: texto })] : texto,
            })),
          );
          const r = recuos[Math.min(nivel, 8)];
          for (const p of seguintes)
            por(
              noFluxo(f, comOFim(p, {
                style: ESTILOS.alinea,
                ...direta,
                indent: { left: r.texto, firstLine: 0 },
                children: corrido(p, escrita, letra ?? {}, undefined, italico),
              })),
            );
        }
        if (item.subitens?.length) itens(item.subitens, nivel + 1);
      }
    };
    itens(b.itens, 0);
  }

  /** A citação longa: um parágrafo do Word por parágrafo dela, com o estilo "Citação longa"; o "só esta" como formatação direta. */
  function citacaoLongaParaWord(b: CitacaoLonga & NaPaginaDeitada) {
    const papel = enunciados.papeis.get(b);
    const doWord = paragrafosDaCitacaoNoWord(b, modelo);
    if (!doWord.length) return;
    const c = b.excecoes
      ? forma.citacoes.daCitacao(b.excecoes)
      : forma.citacoes.longa;
    const geral = forma.citacoes.longa;
    // O destaque seu (APA) olha a citação inteira (5g-1); o ponto final vai no último parágrafo, onde fica a chamada.
    const paragrafos = enfaseNosParagrafos(
      doWord.map((p) => p.trechos),
      escrita.enfase,
    );
    const semEnfase: Escrita = { ...escrita, enfase: undefined };
    const extra: IRunOptions = mesmaMedida(c.tamanho, geral.tamanho)
      ? {}
      : { size: meiosPontos(c.tamanho) };
    paragrafos.forEach((p, k) => {
      const ultimo = k === paragrafos.length - 1;
      const direta: ParagrafoDoWord = b.excecoes
        ? {
            ...(c.alinhamento ? { alignment: alinhamento(c.alinhamento) } : {}),
            spacing: {
              ...entrelinha(c.entrelinha),
              ...(k === 0
                ? { before: espacoEmTwips(c.espacoAntes, forma) }
                : {}),
              ...(ultimo
                ? { after: Math.max(0, espacoEmTwips(c.espacoDepois, forma) + faltaEmbaixoDaCitacao(forma, c)) }
                : {}),
            },
          }
        : {};
      const paragrafo: ParagrafoDoWord = {
        style: ESTILOS.citacaoLonga,
        ...direta,
        indent: {
          left: twips(c.recuo),
          firstLine: twipsDeCm(doWord[k].primeiraLinha),
        },
        ...(extra.size ? { run: extra } : {}),
        children: corrido(
          ultimo ? pontoDaCitacaoLonga(p, c.ponto) : p,
          semEnfase,
          extra,
          undefined,
          papel?.e.textoEmItalico ? "escrito" : undefined,
        ),
      };
      const fim = ultimo && papel?.ultimo ? sinalDoFim(papel.e) : undefined;
      if (fim) porOSinalDoFim(paragrafo, fim, larguraEmTwips(b), extra);
      por(paragrafo);
    });
  }

  /** A epígrafe no começo de um capítulo (3n-1b): recuada do meio da página (na posição "recuada à direita"), com a autoria à direita. */
  function epigrafeParaWord(b: Epigrafe & NaPaginaDeitada) {
    const ps = b.paragrafos.filter((p) => p.some((t) => t.texto.trim()));
    if (!ps.length && !b.autoria.trim()) return;
    const epigrafe = forma.abertura.epigrafe;
    const alinhamento = alinhamentoDaEpigrafe(epigrafe);
    const recuada = !["em cima", "no meio", "embaixo"].includes(
      epigrafe.posicao,
    );
    const recuo = recuada
      ? {
          indent: {
            left: twipsDeCm((b.deitada ? larguraDoTextoDeitado(modelo) : larguraDoTextoNaPagina(modelo)) / 2),
            firstLine: 0,
          },
        }
      : {};
    for (const p of ps)
      por({ style: ESTILOS.epigrafe, ...recuo, ...alinhamento.frase, children: corrido(p, semTermos) });
    if (epigrafe.autoria && b.autoria.trim())
      por({
        style: ESTILOS.epigrafe,
        ...recuo,
        ...alinhamento.autoria,
        children: [
          new TextRun(
            new TrocaDeAspas().trocar(b.autoria.trim(), doc.dados.idioma),
          ),
        ],
      });
  }

  /**
   * O apêndice ou o anexo (o PDF: `parteParaTypst`, typst.ts): um título sem número que entra no sumário. ABNT:
   * "APÊNDICE A – TÍTULO", com o separador do modelo (um caractere: o travessão ou a meia-risca); APA: "Apêndice A"
   * e o título na linha de baixo (uma quebra de linha no mesmo parágrafo); com um só, sem a letra, quando o modelo
   * pede. Com as maiúsculas só no rótulo (3n-2b), o título fica com as letras que a pessoa escreveu, no texto e no
   * sumário (a marca vai escrita no parágrafo, e o sumário a leva para a entrada; sumario.ts). Antes do primeiro, a
   * folha que separa, quando o modelo pede. O que vem depois é o conteúdo dele.
   */
  function parteParaWord(b: ParteDepoisDoTexto) {
    const f = forma.depois[b.tipo];
    const { letra, quantas } = letras.get(b) ?? { letra: "A", quantas: 1 };
    const rotulo = `${f.rotulo}${quantas > 1 || f.letraQuandoHaUmSo ? ` ${letra}` : ""}`;
    const comTitulo = temConteudo(b.trechos);
    const soNoRotulo = comTitulo && f.soNoRotulo;
    const extra: IRunOptions = soNoRotulo ? { allCaps: false } : {};
    const p: ParagrafoDoWord = {
      style: ESTILOS.semNumero,
      ...(soNoRotulo ? { run: { allCaps: false } } : {}),
      children: noMarcador(b, [
        new TextRun({ text: rotulo, ...extra }),
        ...(comTitulo
          ? [
              f.tituloNaLinhaDeBaixo
                ? new TextRun({ break: 1, ...extra })
                : new TextRun({ text: f.separador, ...extra }),
              // R0c-11 (B-D18): os termos do índice do título contam, como nos outros títulos (o XE não vai ao sumário).
              ...corrido(b.trechos, escrita, extra),
            ]
          : []),
      ]),
    };
    const textoDaSecao = comTitulo
      ? `${rotulo}${f.tituloNaLinhaDeBaixo ? " " : f.separador}${textoDoTitulo(b.trechos, doc.dados.idioma)}`
      : rotulo;
    const folha = letra === "A" ? f.folhaQueSepara : null;
    if (!folha) {
      porOTituloDepois(p, forma.depois.comecaEmPaginaNova(b, doc.dados.tipo), textoDaSecao);
      return;
    }
    folhaQueSepara(folha);
    cortar(
      impressa.secaoPrimariaEmPaginaImpar ? "impar" : "pagina",
      comTituloDaSecao ? { texto: textoDaSecao } : undefined,
    );
    por(p);
  }

  /** O glossário (NBR 14724; o PDF: `glossarioParaTypst`): o título sem número e os termos em ordem alfabética, com o destaque do termo, o separador e a definição. */
  function glossarioParaWord(b: Glossario) {
    const f = forma.depois.glossario;
    porOTituloDepois(
      { style: ESTILOS.semNumero, children: [new TextRun(f.titulo)] },
      forma.depois.comecaEmPaginaNova(b, doc.dados.tipo),
      f.titulo,
    );
    for (const t of termosEmOrdem(b))
      por({
        style: ESTILOS.glossario,
        children: [
          ...corrido(t.termo, semTermos, marcasDoDestaque(f.destaqueDoTermo)),
          new TextRun(f.separador),
          ...corrido(t.definicao, escrita),
        ],
      });
  }

  /**
   * O índice remissivo (3n-2b, NBR 6034:2004; o PDF: `indiceParaTypst`): o título sem número (no sumário), com as
   * remissivas do bloco como campos XE, e os campos INDEX já preenchidos com as páginas do paginador (indice.ts).
   */
  function indiceParaWord(b: Indice) {
    const f = forma.depois.indice;
    const entradas = entradasDoIndice(b, termos?.etiquetas ?? new Map());
    const titulo = f.titulos[b.lista];
    const contextoDoIndice: ContextoDoIndice = {
      forma,
      idioma: doc.dados.idioma,
      ...(como.paginas ? { paginas: como.paginas.termos } : {}),
    };
    porOTituloDepois(
      {
        style: ESTILOS.semNumero,
        children: [
          new TextRun(titulo),
          ...remissivasNoWord([...entradas.assuntos, ...entradas.nomes], contextoDoIndice),
        ],
      },
      forma.depois.comecaEmPaginaNova(b, doc.dados.tipo),
      titulo,
    );
    for (const p of indiceNoWord(b, entradas, contextoDoIndice)) por(p);
  }

  /** Uma referência pronta como um parágrafo do Word, no estilo da lista ("Bibliografia"), com o recuo que o estilo importado pede. */
  function referenciaParaWord(
    ref: ReferenciaPronta,
    recuoDoEstilo: boolean,
  ): ParagrafoDoWord {
    const recuo = forma.referencias.recuoEmCm(recuoDoEstilo);
    const proprio =
      recuo !== forma.referencias.recuoEmCm(false)
        ? { indent: { left: twipsDeCm(recuo), hanging: twipsDeCm(recuo) } }
        : {};
    return {
      style: ESTILOS.referencias,
      ...proprio,
      children: filhosDoWord(pecasDaLista(ref.pedacos), escrita),
    };
  }

  /** O bloco "Lista de referências": a lista dele (com as à mão e as movidas) e, no da última lista, as consultadas. */
  function referenciasParaWord(b: Extract<Bloco, { tipo: "referencias" }>) {
    if (jaSairam.has(b)) return;
    if (!prontas && citacoes.citaObras)
      throw new Error(
        "falta a lista de referências pronta (citacoes/lista.ts) para escrever a lista",
      );
    if (!temObras(b)) return;
    jaSairam.add(b);
    const porCapitulo = !!prontas?.porCapitulo;
    const mudancas = mudancasDoBloco(
      b,
      blocosDasListas(doTexto),
      prontas?.umaPorBloco,
    );
    // A lista ao fim de cada capítulo (5d-1b) não começa página nova: ela fecha o capítulo.
    const paginaNova =
      forma.depois.comecaEmPaginaNova(b, doc.dados.tipo) && !porCapitulo;
    const uma = (
      lista: ListaPronta,
      titulo: string,
      estilo: string,
      nova: boolean,
    ) => {
      // Em página nova (6b-1a): ímpar em frente e verso; com o título da seção, o título da lista no cabeçalho.
      if (nova && (impressa.secaoPrimariaEmPaginaImpar || comTituloDaSecao)) {
        cortar(
          impressa.secaoPrimariaEmPaginaImpar ? "impar" : "pagina",
          comTituloDaSecao && estilo === ESTILOS.semNumero
            ? { texto: titulo }
            : undefined,
        );
      }
      por({
        style: estilo,
        ...(nova ? { pageBreakBefore: true } : {}),
        children: [new TextRun(titulo)],
      });
      for (const ref of comAsMudancas(lista.referencias, mudancas, prontas!.ordem)
        .referencias)
        por(referenciaParaWord(ref, lista.recuoDoEstilo));
    };
    const lista = listaDoBloco.get(b);
    if (lista?.referencias.length)
      uma(
        lista,
        forma.referencias.titulo,
        porCapitulo ? ESTILOS.semNumeroForaDoSumario : ESTILOS.semNumero,
        paginaNova,
      );
    const consultadas =
      b === ondeAsConsultadas ? prontas?.consultadas : undefined;
    if (consultadas?.referencias.length)
      uma(
        consultadas,
        forma.referencias.tituloDasConsultadas,
        ESTILOS.semNumero,
        !lista?.referencias.length && paginaNova,
      );
  }
}

/** O que o Word numera com um campo. */
type Numerado = Ilustracao | Equacao | Enunciado;

/**
 * De onde vem o número do capítulo de cada figura e tabela (e equação e enunciado), na numeração por
 * capítulo (6b-2a; a conta é a de `numerarIlustracoes`): do campo STYLEREF,
 * quando o capítulo de cima é numerado pelo Word; escrito, antes do primeiro
 * capítulo, num apêndice ou anexo e num capítulo com o número escrito.
 */
function capitulosDosNumerados(
  doc: Documento,
  forma: FormaResolvida,
  dentroDeParte: Set<Bloco>,
  /** As que saem no fim do trabalho (R27o-7), longe do capítulo delas: o número dele sai escrito. */
  noFim?: ReadonlySet<Bloco>,
): Map<Numerado, CapituloDaIlustracao> {
  const saida = new Map<Numerado, CapituloDaIlustracao>();
  let parte = false;
  let capitulo = 0;
  let pelaWord = false;
  for (const b of textoDe(doc)) {
    if (b.tipo === "titulo" && b.nivel === 1 && !parte && temConteudo(b.trechos)) {
      const numera = forma.titulos.doNivel(1, b.excecoes).numeraSozinho;
      if (numera) capitulo++;
      pelaWord = numera && !dentroDeParte.has(b);
    } else if (ehParteDepoisDoTexto(b)) {
      parte = true;
      pelaWord = false;
    } else if (b.tipo === "glossario" || b.tipo === "indice" || b.tipo === "referencias") {
      // Depois deles, e antes do capítulo seguinte, a sequência do Word pode ter recomeçado: o número sai escrito.
      parte = false;
      pelaWord = false;
    } else if (ehIlustracao(b) || b.tipo === "equacao" || b.tipo === "enunciado") {
      saida.set(b, !parte && capitulo > 0 && pelaWord && !noFim?.has(b) ? "campo" : "escrito");
    }
  }
  return saida;
}

/**
 * As ilustrações cujo número a conta do Word não daria (R27o-7), porque a ordem delas no arquivo não é a do texto: o campo delas diz o
 * número. Na numeração por capítulo, a sequência recomeça em cada título de nível 1.
 */
function foraDaContaDoWord(naOrdemDoArquivo: readonly Bloco[], numeros: readonly NumeroDaIlustracao[], porCapitulo: boolean): Set<Bloco> {
  const doBloco = new Map<Bloco, NumeroDaIlustracao>(numeros.map((n) => [n.bloco, n]));
  const conta = new Map<string, number>();
  const saida = new Set<Bloco>();
  for (const b of naOrdemDoArquivo) {
    if (porCapitulo && b.tipo === "titulo" && b.nivel === 1) conta.clear();
    const n = doBloco.get(b);
    if (!n) continue;
    const sequencia = sequenciaDoRotulo(n.rotulo);
    if ((conta.get(sequencia) ?? 0) + 1 !== n.numero) saida.add(b);
    conta.set(sequencia, n.numero);
  }
  return saida;
}

/** As seções (pela ordem) cujas notas de fim vão para o fim da seção seguinte (o `w:noEndnote`, que a `docx` não escreve; pos.ts). */
const SEM_NOTAS_DE_FIM = new WeakMap<Document, number[]>();

/** As marcas próprias das notas das afiliações (*, †...), pela ordem das chamadas (pos.ts). */
const MARCAS_PROPRIAS = new WeakMap<Document, string[]>();

/** Os pontos de um centímetro. */
const PONTOS_POR_CM = 72 / 2.54;

/** As equações, no lugar das caixas delas (equacoes.ts, pos.ts). */
const EQUACOES = new WeakMap<Document, readonly string[]>();

/** As legendas que as listas de ilustrações e de tabelas escrevem (listas.ts). */
const ITENS_DAS_LISTAS = new WeakMap<Document, ItemDaLista[]>();

/** O texto de um título, sem as notas (o resultado do campo do título da seção, como o PDF o mostra). */
function textoDoTitulo(trechos: Trecho[], idioma: string): string {
  return comAspasCurvas(
    trechos
      .map((t) => (ehTexto(t) ? t.texto : ehFormula(t) ? formulaEmTexto(t) : ""))
      .join("")
      .replace(/\s+/g, " ")
      .trim(),
    idioma,
  );
}

/** O que vale para o cabeçalho de todas as seções: o título curto, o sobrenome (MLA), a imagem de fundo. */
function paginaDoWord(doc: Documento, forma: FormaResolvida, escrita: Escrita): PaginaDoWord {
  const numeracao = forma.pagina.numeracao;
  const imagem =
    forma.pagina.fundo.onde !== "em nenhuma página"
      ? forma.modelo.dadosDaInstituicao?.imagemDeFundo
      : undefined;
  const fundo = imagem ? imagemNoWord(imagem) : undefined;
  const curto = cabecalhoComTituloCurto(forma.modelo, doc.dados) ? tituloCurtoDoTrabalho(doc.dados) : undefined;
  return {
    forma,
    curto: comAspasCurvas(curto?.texto ?? "", doc.dados.idioma),
    ...(curto?.trechos ? { curtoComAparencia: (run) => tituloNoWord(curto.trechos!, escrita, run) } : {}),
    sobrenome: sobrenomeNoCabecalho(
      forma.modelo,
      doc.dados,
      doc.semIdentificacao,
    ),
    ...(fundo ? { fundo } : {}),
    comRodape: lugaresDoNumero(numeracao).some((l) => l.vertical === "pe"),
  };
}

/** W29: os autores do trabalho para a propriedade "Autores" do .docx; sem autor, o nome do programa. */
function autoresDoArquivo(autores: readonly string[]): string {
  const nomes = autores.map((a) => a.trim()).filter((a) => a !== "");
  return nomes.length > 0 ? nomes.join("; ") : "Apud Editor";
}

/** O .docx do trabalho, pronto para gravar. */
export async function documentoParaWord(
  doc: Documento,
  modelo: ModeloResolvido,
  opcoes: OpcoesDoWord = {},
): Promise<Uint8Array> {
  await destaquesDoTrabalho(doc);
  const documento = documentoDoWord(doc, modelo, opcoes);
  const bytes = await Packer.pack(documento, "uint8array");
  return depoisDeMontar(bytes, formaResolvida(modelo, doc.dados.idioma), {
    semNotasDeFim: SEM_NOTAS_DE_FIM.get(documento) ?? [],
    marcas: MARCAS_PROPRIAS.get(documento) ?? [],
    itens: ITENS_DAS_LISTAS.get(documento) ?? [],
    equacoes: EQUACOES.get(documento) ?? [],
  });
}

/**
 * R6k-3: o espaço entre um bloco de letra própria (um parágrafo ou uma lista de outro tamanho) e os vizinhos, igual
 * ao do PDF. Entre dois parágrafos, o PDF põe o maior dos dois intervalos (o espaço que a entrelinha deixa embaixo de
 * cada linha, na letra de cada um: `espacoDaEntrelinhaEmPontos`); o Word põe o do parágrafo de cima. A diferença vai
 * no espaço depois do bloco de letra própria (ou no espaço antes dele, quando o de cima é do texto). Ao lado de um
 * título, de uma citação ou de uma figura, o Word fica como está, e é o PDF que põe o mesmo espaço (a `sobra` de
 * `linhasEmVolta`, em forma/texto.ts). Sem bloco de letra própria, nada muda.
 */
export function acertarOsVizinhos(
  secoes: readonly SecaoDoWord[],
  fluxo: ReadonlyMap<ParagrafoDoWord, { linha: number; propria: boolean }>,
): void {
  const espaco = (p: SecaoDoWord["paragrafos"][number] | undefined, lado: "before" | "after") => (p && !ehBlocoPronto(p) ? (p.spacing?.[lado] ?? 0) : 0);
  // O Word não soma o espaço depois de um parágrafo ao antes do seguinte: fica o maior dos dois (como o paginador da
  // `docx` mede). Então a diferença vai somada ao maior, no lado que muda.
  const por = (p: ParagrafoDoWord, lado: "before" | "after", entre: number, pontos: number) => {
    if (pontos <= 0) return;
    p.spacing = { ...p.spacing, [lado]: entre + twipsDePontos(pontos) };
  };
  for (const secao of secoes) {
    const ps = secao.paragrafos;
    for (let k = 0; k + 1 < ps.length; k++) {
      const [a, b] = [ps[k], ps[k + 1]];
      const fa = ehBlocoPronto(a) ? undefined : fluxo.get(a);
      const fb = ehBlocoPronto(b) ? undefined : fluxo.get(b);
      const entre = Math.max(espaco(a, "after"), espaco(b, "before"));
      if (fa?.propria && fb && !ehBlocoPronto(a)) por(a, "after", entre, Math.max(fa.linha, fb.linha) - fa.linha);
      else if (fb?.propria && fa && !ehBlocoPronto(b)) por(b, "before", entre, fb.linha - fa.linha);
    }
  }
}
