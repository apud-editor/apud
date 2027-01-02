// A Abertura no Word (6b-1b): o conteúdo de cada folha, nas seções que a
// 6b-1a montou (word.ts, secoes.ts). Cada elemento sai como no PDF
// (`aberturaParaTypst`, typst.ts), com os recursos do Word:
//
// - a capa, a folha de rosto, a página de título e a folha de aprovação, em
//   faixas (faixas.ts);
// - a ficha catalográfica na posição do modelo, pelo alinhamento vertical da
//   seção, ou, quando ela já vem numa página inteira, como uma imagem presa à
//   página, do tamanho do papel e atrás do texto;
// - a dedicatória e a epígrafe na posição (em cima, no meio, embaixo, ou
//   embaixo e recuada do meio para a direita), pelo alinhamento vertical;
// - os agradecimentos, os resumos e as listas de siglas e de símbolos e a
//   errata, com o rótulo como título fora do sumário; a errata e as listas
//   são tabelas do Word.
//
// - a capa, a folha de rosto e a página em branco prontas (3n-1b, ideia 2),
//   na página inteira, como a ficha. Desde a 6b-1c, as que vêm de um PDF
//   chegam aqui já desenhadas numa imagem PNG (exportar/pdfs-desenhados.ts);
// - o sumário (6b-1c): o rótulo e o campo Sumário do Word, que a biblioteca
//   `docx` preenche com os títulos do texto e os números das páginas que o
//   paginador estima (word.ts); os estilos das entradas, em estilos.ts.
//
// - as listas de ilustrações e de tabelas (6b-2a): o rótulo e um campo do
//   Word, que a `docx` preenche com as legendas e as páginas (como o sumário);
//   listas.ts arruma as entradas depois de montar.

import { comAspasCurvas } from "../percurso/aspas";
import {
  AlignmentType,
  BorderStyle,
  HorizontalPositionRelativeFrom,
  ImageRun,
  Paragraph,
  LeaderType,
  Table,
  TableCell,
  TableOfContents,
  TableLayoutType,
  TableRow,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
  WidthType,
  type IRunOptions,
  type ITableCellBorders,
  type ParagraphChild,
} from "docx";
import { IDIOMA_OUTRO, paresEmOrdem, type Documento, type Errata, type Imagem, type ListaDeSiglas, type Resumo, type TrechoDeTexto, type TrechoDoResumo } from "../documento/modelo";
import { ehPaginaInteira } from "../conversor/elementos";
import type { FormaResolvida } from "../forma";
import { linhasDaErrata, palavrasChave, rotulosDoResumo, type ElementoDaAbertura } from "../forma/abertura";
import { folhaArrumada } from "../forma/folha-em-faixas";
import { LINHA_SIMPLES, emPontos } from "../forma/medidas";
import { paginaDeTituloPropria } from "../forma/abertura";
import { tituloEmOutroIdiomaNaFolha } from "../forma/pecas";
import { larguraDoTextoNaPagina } from "../forma/tabelas";
import { emMaiusculas } from "../modelos/titulos";
import { idiomaDoApud } from "../modelos/idiomas";
import { entraNaListaDeIlustracoes, tituloDaListaNoModelo, type NumeroDaIlustracao } from "../modelos/ilustracoes";
import { corrido, tituloNoWord, type Escrita } from "./corrido";
import { semEspacosNasPontas, trechosDoTitulo } from "../documento/titulo-com-forma";
import {
  ESTILOS,
  espacoEmTwips,
  idiomaNoWord,
  marcasDoDestaque,
  NIVEL_DA_LISTA,
  NOME_DA_LEGENDA_DA_ILUSTRACAO,
  NOME_DA_LEGENDA_DA_TABELA,
  NOME_DO_TITULO_SEM_NUMERO,
  alinhamentoDaEpigrafe,
} from "./estilos";
import { sequenciaDoRotulo } from "./ilustracoes";
import { folhaEmFaixasNoWord, fracoesDaFolha, PIXELS_POR_CM, type ContextoDaFolha } from "./faixas";
import { imagemNoWord, tamanhoNoArquivo } from "./imagens";
import { entrelinha, faltaEmbaixoDaCitacao, twips, twipsDeCm, twipsDePontos } from "./medidas";
import { semPartir } from "./hifenizacao";
import { ehBlocoPronto, type ParagrafoDoWord } from "./secoes";

/** O alinhamento vertical da seção de uma folha (a ficha, a dedicatória, a epígrafe). */
export type AlinhamentoVertical = "top" | "center" | "bottom";

/** O conteúdo de uma folha: os parágrafos, as tabelas e o sumário, e o alinhamento vertical da seção dela. */
export interface FolhaNoWord {
  filhos: (ParagrafoDoWord | Table | TableOfContents)[];
  vertical?: AlinhamentoVertical;
  /** Nas folhas em faixas, a soma das frações do espaço que sobra (para a medição, medicao.ts). */
  fracoes?: number;
}

export interface ContextoDaAbertura extends ContextoDaFolha {
  doc: Documento;
  escrita: Escrita;
  /** O espaço de cada fração das folhas em faixas (twips), pela posição do elemento (medicao.ts). */
  espacos?: Map<number, number>;
  /** As figuras e tabelas numeradas (o rótulo da lista de uma espécie só). */
  numeros?: NumeroDaIlustracao[];
  /** As posições dos elementos que têm algo embaixo na mesma página: o resumo leva o espaço depois (R27o-2). */
  comAlgoEmbaixo?: ReadonlySet<number>;
}

/** O rótulo da norma (RESUMO, AGRADECIMENTOS) como título fora do sumário; em maiúsculas quando o título sem número as pede (como o PDF). */
export function rotuloDeSecao(texto: string, forma: FormaResolvida): ParagrafoDoWord {
  return { style: ESTILOS.semNumeroForaDoSumario, children: [new TextRun(forma.titulos.semNumero.maiusculas ? emMaiusculas(texto) : texto)] };
}

/** Um parágrafo sem recuo, na entrelinha do texto (o que os elementos curtos usam). */
const semRecuo = (filhos: ParagraphChild[], extra: ParagrafoDoWord = {}): ParagrafoDoWord => ({ indent: { firstLine: 0 }, ...extra, children: filhos });

/** O conteúdo de um elemento da Abertura (`k`: a posição dele entre os elementos que saem). Dos elementos, só o resumo se parte no fim da linha (R23). */
export function elementoNoWord(el: ElementoDaAbertura, k: number, c: ContextoDaAbertura): FolhaNoWord {
  const folha = conteudoDoElemento(el, k, c);
  if (!c.forma.texto.hifenizacao || el.tipo === "resumo") return folha;
  return { ...folha, filhos: folha.filhos.map((x) => (ehBlocoPronto(x) ? x : semPartir(x))) };
}

function conteudoDoElemento(el: ElementoDaAbertura, k: number, c: ContextoDaAbertura): FolhaNoWord {
  const { doc, forma, escrita } = c;
  const abertura = forma.abertura;
  const corridoDe = (ts: TrechoDoResumo[], extra?: IRunOptions) => corrido(ts, escrita, extra);
  const comConteudo = (ps: TrechoDeTexto[][]) => ps.filter((p) => p.some((t) => t.texto.trim()));
  switch (el.tipo) {
    case "capa":
    case "folhaDeRosto":
    case "folhaDeAprovacao":
    case "paginaDeTitulo": {
      // 3n-1b (ideia 2): a capa e a folha de rosto prontas, na página inteira (a de PDF, já desenhada; 6b-1c).
      if ((el.tipo === "capa" || el.tipo === "folhaDeRosto") && el.pdf) return prontaNoWord(el.pdf, el.tipo === "capa" ? "Capa" : "Folha de rosto", c);
      const noAlto = el.tipo === "paginaDeTitulo" && !paginaDeTituloPropria(forma.modelo);
      const arrumada = folhaArrumada(doc, forma, el.tipo, el.faixas, noAlto);
      return { filhos: folhaEmFaixasNoWord(el.tipo, arrumada, c, c.espacos?.get(k) ?? 0), fracoes: fracoesDaFolha(arrumada) };
    }
    case "fichaCatalografica":
      return fichaNoWord(el.bloco.imagem, c);
    case "dedicatoria":
    case "epigrafe": {
      // NBR 14724: no pé da página, do meio para a direita, sem título; desde a 3n-1b, a posição é regra.
      const posicao = abertura[el.tipo].posicao;
      const vertical: AlinhamentoVertical = posicao === "em cima" ? "top" : posicao === "no meio" ? "center" : "bottom";
      const recuada = !["em cima", "no meio", "embaixo"].includes(posicao);
      const recuo = recuada ? { indent: { left: twipsDeCm(larguraDoTextoNaPagina(forma.modelo) / 2), firstLine: 0 } } : {};
      const filhos: ParagrafoDoWord[] = comConteudo(el.bloco.paragrafos).map((p) => ({ style: ESTILOS.epigrafe, ...recuo, ...(el.tipo === "epigrafe" ? alinhamentoDaEpigrafe(abertura.epigrafe).frase : {}), children: corridoDe(p) }));
      const autoria = el.tipo === "epigrafe" && abertura.epigrafe.autoria ? el.bloco.autoria.trim() : "";
      if (autoria) filhos.push({ style: ESTILOS.epigrafe, ...recuo, ...alinhamentoDaEpigrafe(abertura.epigrafe).autoria, children: [new TextRun(comAspasCurvas(autoria, escrita.idioma))] });
      return { filhos: filhos.length ? filhos : [{ children: [] }], vertical };
    }
    case "agradecimentos":
      return { filhos: [rotuloDeSecao(abertura.agradecimentos.titulo, forma), ...comConteudo(el.bloco.paragrafos).map((p) => ({ children: corridoDe(p) }))] };
    case "resumo":
      // 3n-1b (NBR 6022): com o título em outro idioma numa folha, o resumo em outro idioma não o repete.
      return { filhos: resumoNoWord(el.resumo, c, !!c.comAlgoEmbaixo?.has(k), el.resumo.idioma !== doc.dados.idioma && tituloEmOutroIdiomaNaFolha(doc, forma.modelo, doc.dados)) };
    case "errata":
      return { filhos: errataNoWord(el.bloco, c) };
    case "listaDeSiglas":
    case "listaDeSimbolos":
      return { filhos: siglasNoWord(el.bloco, c) };
    case "paginaEmBranco":
      return el.bloco.pdf ? prontaNoWord(el.bloco.pdf, "Página pronta", c) : { filhos: [{ children: [] }] };
    case "sumario":
      return { filhos: [rotuloDeSecao(abertura.sumario.titulo, forma), sumarioNoWord(forma)] };
    case "listaDeIlustracoes":
    case "listaDeTabelas": {
      const especie = el.tipo === "listaDeIlustracoes" ? el.especie : undefined;
      const f = abertura.listas;
      const titulo = especie ? tituloDaListaNoModelo(forma.modelo, especie) : el.tipo === "listaDeTabelas" ? f.tituloDasTabelas : f.tituloDasIlustracoes;
      return { filhos: [rotuloDeSecao(titulo, forma), listaNoWord(el.tipo === "listaDeTabelas", especie, c)] };
    }
  }
}

/** O nome do controle em volta de cada lista (listas.ts o procura e o tira: a lista do Word é um campo solto). */
export const NOME_DA_LISTA = "Lista do Apud";

/**
 * A lista de ilustrações ou a de tabelas (6b-2a): o campo TOC com as legendas
 * do estilo delas (`\t`), que a `docx` preenche como o sumário. A de uma
 * espécie só leva também o rótulo dela (`\c "Fotografia"`, o "Índice de
 * ilustrações" do Word): listas.ts deixa nela só as legendas daquele rótulo e
 * tira o `\t`. A de todas as ilustrações junta rótulos diferentes (Figura,
 * Gráfico, Quadro), o que o `\c` com um rótulo não faz: ela fica pelo estilo
 * da legenda, e listas.ts tira o nível dele (R27p).
 */
function listaNoWord(tabelas: boolean, especie: string | undefined, c: ContextoDaAbertura): TableOfContents {
  const rotuloDaEspecie = especie ? c.numeros?.find((n) => entraNaListaDeIlustracoes(n, especie))?.rotulo : undefined;
  return new TableOfContents(NOME_DA_LISTA, {
    hyperlink: true,
    stylesWithLevels: [{ styleName: tabelas ? NOME_DA_LEGENDA_DA_TABELA : NOME_DA_LEGENDA_DA_ILUSTRACAO, level: NIVEL_DA_LISTA }],
    ...(rotuloDaEspecie ? { captionLabelIncludingNumbers: sequenciaDoRotulo(rotuloDaEspecie) } : {}),
    tabLeader: c.forma.abertura.listas.ligacaoPontilhada ? LeaderType.DOT : LeaderType.NONE,
  });
}

/**
 * O sumário (NBR 6027; 6b-1c): o campo Sumário do Word (TOC), com os títulos 1
 * até o nível do modelo e os títulos sem número que entram nele (as
 * referências), todos ligados ao título (\h). A biblioteca `docx` escreve uma
 * entrada por título, com o número dele, e o número da página que o paginador
 * estima (o jeito 1 da prova do Word): o Word abre sem perguntar nada, e
 * "Atualizar campo" refaz o sumário como o Word o monta. A ligação até a
 * página: o pontilhado ou nada. O estilo do título sem número serve só para a
 * `docx` o achar: no arquivo, o campo o acha pelo nível de estrutura (`\u`;
 * sumario.ts, R27p).
 */
function sumarioNoWord(forma: FormaResolvida): TableOfContents {
  const f = forma.abertura.sumario;
  const niveis = Math.max(1, Math.min(f.niveis, forma.titulos.niveis.length));
  return new TableOfContents("Sumário", {
    hyperlink: true,
    headingStyleRange: `1-${niveis}`,
    stylesWithLevels: [{ styleName: NOME_DO_TITULO_SEM_NUMERO, level: 1 }],
    tabLeader: f.ligacaoPontilhada ? LeaderType.DOT : LeaderType.NONE,
  });
}

/**
 * Uma imagem na página inteira (a ficha que já vem numa página A4, a capa, a
 * folha de rosto e a página em branco prontas): presa à página, atrás do texto,
 * inteira no papel do modelo e centralizada, sem deformar (como o `fit:
 * "contain"` do PDF). Presa à página, ela não depende das margens (em frente e
 * verso, a do verso é outra). Num formato que o Word não aceita (o SVG; o PDF
 * chega desenhado, 6b-1c), a página fica em branco.
 */
function paginaInteiraNoWord(imagem: Imagem, nome: string, c: ContextoDaAbertura): ParagrafoDoWord {
  const noWord = imagemNoWord(imagem);
  if (!noWord) return { children: [] };
  const { largura, altura } = c.forma.pagina.impressa.tamanho;
  const papel = { largura: largura * PIXELS_POR_CM, altura: altura * PIXELS_POR_CM };
  const real = tamanhoNoArquivo(noWord.dados) ?? { largura: papel.largura, altura: papel.altura };
  const escala = Math.min(papel.largura / real.largura, papel.altura / real.altura);
  const tamanho = { width: Math.floor(real.largura * escala), height: Math.floor(real.altura * escala) };
  // A posição em EMU (914400 por polegada; 9525 por pixel).
  const emu = (px: number) => Math.round(px * 9525);
  const run = new ImageRun({
    type: noWord.tipo,
    data: noWord.dados,
    transformation: tamanho,
    altText: { name: nome, description: nome, title: nome },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: emu((papel.largura - tamanho.width) / 2) },
      verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: emu((papel.altura - tamanho.height) / 2) },
      behindDocument: true,
      allowOverlap: true,
      lockAnchor: true,
      wrap: { type: TextWrappingType.NONE },
    },
  });
  return semRecuo([run]);
}

/** A folha pronta (a capa, a folha de rosto, a página em branco com um arquivo), pelo código da imagem (o PDF, já desenhado). */
function prontaNoWord(id: string, nome: string, c: ContextoDaAbertura): FolhaNoWord {
  const imagem = c.imagens.get(id);
  return { filhos: [imagem ? paginaInteiraNoWord(imagem, nome, c) : { children: [] }] };
}

/**
 * A ficha catalográfica (etapa 3h): a imagem na largura do modelo, centralizada,
 * na posição da página (o alinhamento vertical da seção). A ficha que já vem
 * numa página A4 inteira ocupa a página do papel, por cima das margens: uma
 * imagem presa à página em (0, 0), atrás do texto, do tamanho do papel do
 * modelo. Presa à página, ela não depende das margens (em frente e verso, a do
 * verso é outra). A ficha em PDF chega desenhada (6b-1c); sem o arquivo, a página fica em branco.
 */
function fichaNoWord(id: string | undefined, c: ContextoDaAbertura): FolhaNoWord {
  const f = c.forma.abertura.ficha;
  const vertical: AlinhamentoVertical = f.posicaoNaPagina === "no alto da página" ? "top" : f.posicaoNaPagina === "no meio da página" ? "center" : "bottom";
  const imagem = id ? c.imagens.get(id) : undefined;
  const noWord = imagem && imagemNoWord(imagem);
  if (!imagem || !noWord) return { filhos: [{ children: [] }], vertical };
  if (ehPaginaInteira(imagem)) return { filhos: [paginaInteiraNoWord(imagem, "Ficha catalográfica", c)] };
  const larguraCm = (emPontos(f.largura) / 72) * 2.54;
  const larguraPx = larguraCm * PIXELS_POR_CM;
  const alturaPx = noWord.largura && noWord.altura ? (larguraPx * noWord.altura) / noWord.largura : larguraPx;
  const run = new ImageRun({
    type: noWord.tipo,
    data: noWord.dados,
    transformation: { width: Math.round(larguraPx), height: Math.round(alturaPx) },
    altText: { name: "Ficha catalográfica", description: "Ficha catalográfica", title: "Ficha catalográfica" },
  });
  return { filhos: [semRecuo([run], { alignment: AlignmentType.CENTER, spacing: entrelinha(1) })], vertical };
}

/** O idioma de um texto em outra língua (o resumo), para as letras: undefined no idioma do trabalho ou no "Outro idioma…". */
function idiomaDasLetras(idioma: string, doTrabalho: string | undefined): IRunOptions {
  if (idioma === IDIOMA_OUTRO) return {};
  const conhecido = idiomaDoApud(idioma).codigo === idioma || idiomaDoApud(idioma).lang === idioma.split(/[-_]/)[0];
  const valor = conhecido ? idiomaNoWord(idioma) : idioma;
  return valor === idiomaNoWord(doTrabalho) ? {} : { language: { value: valor } };
}

/**
 * Um resumo: o título do trabalho no idioma (centralizado, em negrito, com uma
 * linha depois), o rótulo do idioma, o texto, com a entrelinha
 * e o recuo do resumo, e as palavras-chave, com o espaço antes (na linha do
 * resumo) e o rótulo com o destaque do modelo. As letras levam o idioma dele.
 */
function resumoNoWord(resumo: Resumo, c: ContextoDaAbertura, temAlgoEmbaixo: boolean, semOTitulo: boolean): ParagrafoDoWord[] {
  const { forma, escrita } = c;
  const f = forma.abertura.resumo;
  const { rotulo: rotuloDoResumo, rotuloDasPalavrasChave } = rotulosDoResumo(forma.modelo, resumo);
  const idioma = idiomaDasLetras(resumo.idioma, c.doc.dados.idioma);
  const noIdioma: Escrita = resumo.idioma === IDIOMA_OUTRO ? escrita : { ...escrita, idioma: resumo.idioma };
  const saida: ParagrafoDoWord[] = [];
  const titulo = resumo.titulo?.trim();
  if (titulo && !semOTitulo) {
    saida.push(semRecuo(tituloNoWord(semEspacosNasPontas(trechosDoTitulo(resumo)), noIdioma, { bold: true, ...idioma }), { alignment: AlignmentType.CENTER, spacing: { after: espacoEmTwips({ linhas: 1 }, forma) } }));
  }
  saida.push(rotuloDeSecao(rotuloDoResumo, forma));
  // R27o-8: um parágrafo para cada parte; o resumo só com as palavras-chave guarda o lugar do texto.
  for (const p of resumo.paragrafos.length ? resumo.paragrafos : [[]]) {
    saida.push({ indent: { firstLine: twips(f.recuo) }, spacing: entrelinha(f.entrelinha), children: corrido(p, noIdioma, idioma) });
  }
  const palavras = palavrasChave(resumo.palavrasChave, f.palavrasChave.separador, f.palavrasChave.final);
  if (palavras) {
    const p = f.palavrasChave;
    // O espaço antes, na linha do resumo (a do Typst: o tamanho × a entrelinha do resumo × 1,15).
    const linha = emPontos(forma.texto.tamanho) * f.entrelinha * LINHA_SIMPLES;
    const antes = espacoEmTwips(p.espacoAntes, forma, linha);
    saida.push({
      indent: { firstLine: twips(p.recuo) },
      spacing: { ...(antes ? { before: antes } : {}), ...entrelinha(f.entrelinha) },
      children: [new TextRun({ ...marcasDoDestaque(p.destaqueDoRotulo, p.destaqueDoRotulo.maiusculas), ...idioma, text: rotuloDasPalavrasChave }), new TextRun({ ...idioma, text: comAspasCurvas(` ${palavras}`, noIdioma.idioma) })],
    });
  }
  // R27o-2: o espaço depois, no último parágrafo do resumo. Como embaixo da citação longa, com o que falta da linha do texto.
  const ultimo = saida[saida.length - 1];
  const depois = temAlgoEmbaixo ? espacoEmTwips(f.palavrasChave.espacoDepois, forma, emPontos(forma.texto.tamanho) * f.entrelinha * LINHA_SIMPLES) : 0;
  if (depois) ultimo.spacing = { ...ultimo.spacing, after: Math.max(0, depois + faltaEmbaixoDaCitacao(forma, { entrelinha: f.entrelinha, tamanho: forma.texto.tamanho })) };
  return saida;
}

/** A borda de meio ponto do Word. */
const FIO = { style: BorderStyle.SINGLE, size: 4, color: "auto" } as const;
const SEM_FIO = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;

/** Os espaços de dentro de uma célula (0,4 em dos lados, 0,35 em em cima e embaixo, como o PDF). */
const espacosDaCelula = (forma: FormaResolvida) => {
  const em = emPontos(forma.texto.tamanho);
  const lado = twipsDePontos(0.4 * em);
  const cima = twipsDePontos(0.35 * em);
  return { left: lado, right: lado, top: cima, bottom: cima };
};

/** Um parágrafo de célula: sem recuo, à esquerda, na entrelinha do texto. */
const paragrafoDaCelula = (filhos: ParagraphChild[], forma: FormaResolvida): Paragraph =>
  new Paragraph({
    alignment: AlignmentType.LEFT,
    indent: { firstLine: 0 },
    spacing: entrelinha(forma.texto.entrelinha),
    ...(forma.texto.hifenizacao ? semPartir({}) : {}),
    children: filhos,
  });

/**
 * A errata (etapa 3j): o rótulo, a referência do trabalho (com uma linha
 * depois) e a tabela com as colunas do modelo: Folha e Linha estreitas, as
 * outras duas dividindo o resto; o cabeçalho se repete em cada página. Os fios:
 * todos, ou só em cima e embaixo do cabeçalho e no fim.
 */
function errataNoWord(errata: Errata, c: ContextoDaAbertura): (ParagrafoDoWord | Table)[] {
  const { forma, escrita } = c;
  const f = forma.abertura.errata;
  const saida: (ParagrafoDoWord | Table)[] = [rotuloDeSecao(f.titulo, forma)];
  if (errata.referencia.some((t) => t.texto.trim())) {
    saida.push(semRecuo(corrido(errata.referencia, escrita), { alignment: AlignmentType.LEFT, spacing: { after: espacoEmTwips({ linhas: 1 }, forma) } }));
  }
  const total = twipsDeCm(larguraDoTextoNaPagina(forma.modelo));
  const estreita = twipsDeCm(2);
  const larga = Math.round((total - 2 * estreita) / 2);
  const larguras = [estreita, estreita, larga, larga];
  const celula = (filhos: ParagraphChild[], k: number, borders?: ITableCellBorders) =>
    new TableCell({ width: { size: larguras[k], type: WidthType.DXA }, ...(borders ? { borders } : {}), children: [paragrafoDaCelula(filhos, forma)] });
  const todos = f.todosOsFios;
  const doCabecalho: ITableCellBorders | undefined = todos ? undefined : { top: FIO, bottom: FIO, left: SEM_FIO, right: SEM_FIO };
  const linhas = linhasDaErrata(errata);
  const cabecalho = new TableRow({ tableHeader: true, children: f.colunas.slice(0, 4).map((x, k) => celula([new TextRun(x ?? "")], k, doCabecalho)) });
  const corpo = linhas.map((l, i) => {
    const ultima = i === linhas.length - 1;
    const bordas: ITableCellBorders | undefined = todos ? undefined : { top: SEM_FIO, bottom: ultima ? FIO : SEM_FIO, left: SEM_FIO, right: SEM_FIO };
    return new TableRow({
      children: [[new TextRun(comAspasCurvas(l.folha.trim(), escrita.idioma))], [new TextRun(comAspasCurvas(l.linha.trim(), escrita.idioma))], corrido(l.ondeSeLe, escrita), corrido(l.leiaSe, escrita)].map((filhos, k) => celula(filhos, k, bordas)),
    });
  });
  saida.push(
    new Table({
      rows: [cabecalho, ...corpo],
      width: { size: total, type: WidthType.DXA },
      columnWidths: larguras,
      layout: TableLayoutType.FIXED,
      margins: espacosDaCelula(forma),
      borders: todos
        ? { top: FIO, bottom: FIO, left: FIO, right: FIO, insideHorizontal: FIO, insideVertical: FIO }
        : { top: FIO, bottom: FIO, left: SEM_FIO, right: SEM_FIO, insideHorizontal: SEM_FIO, insideVertical: SEM_FIO },
    }),
  );
  return saida;
}

/**
 * A lista de abreviaturas e siglas ou a de símbolos (etapa 3j): o rótulo e
 * uma tabela sem fios de duas colunas, a sigla (com o destaque do modelo) na
 * largura da mais longa (o AutoAjuste do Word) e o significado ao lado, na
 * ordem do modelo.
 */
function siglasNoWord(lista: ListaDeSiglas, c: ContextoDaAbertura): (ParagrafoDoWord | Table)[] {
  const { forma, escrita } = c;
  const f = lista.tipo === "listaDeSiglas" ? forma.abertura.siglas : forma.abertura.simbolos;
  const pares = paresEmOrdem(lista, f.ordemAlfabetica);
  const saida: (ParagrafoDoWord | Table)[] = [rotuloDeSecao(f.titulo, forma)];
  if (!pares.length) return saida;
  const total = twipsDeCm(larguraDoTextoNaPagina(forma.modelo));
  const em = emPontos(forma.texto.tamanho);
  // O espaço entre as colunas (1,5 em, como o PDF), à direita da sigla.
  const entre = twipsDePontos(1.5 * em);
  const destaque = { ...marcasDoDestaque(f.destaqueDoTermo, f.destaqueDoTermo.maiusculas) };
  const sem = { top: SEM_FIO, bottom: SEM_FIO, left: SEM_FIO, right: SEM_FIO };
  saida.push(
    new Table({
      rows: pares.map(
        (p) =>
          new TableRow({
            children: [
              new TableCell({ borders: sem, margins: { left: 0, right: entre, top: 0, bottom: 0 }, width: { size: 0, type: WidthType.AUTO }, children: [paragrafoDaCelula(corrido(p.termo, escrita, destaque), forma)] }),
              new TableCell({ borders: sem, margins: { left: 0, right: 0, top: 0, bottom: 0 }, children: [paragrafoDaCelula(corrido(p.significado, escrita), forma)] }),
            ],
          }),
      ),
      width: { size: total, type: WidthType.DXA },
      layout: TableLayoutType.AUTOFIT,
      borders: { top: SEM_FIO, bottom: SEM_FIO, left: SEM_FIO, right: SEM_FIO, insideHorizontal: SEM_FIO, insideVertical: SEM_FIO },
    }),
  );
  return saida;
}

