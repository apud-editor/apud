// As seções do Word (6b-1a): cada folha da Abertura, a parte do texto e os
// cortes que o texto pede viram uma seção do Word, com a numeração das
// páginas (os algarismos e o começo da contagem), o cabeçalho e o rodapé, a
// numeração das linhas, as colunas e as propriedades das notas.
//
// Onde o texto se corta (word.ts): onde o PDF fecha as notas de fim e onde a
// numeração das notas recomeça a cada capítulo (6a-2b); em frente e verso,
// antes de cada seção primária em página ímpar (a quebra "página ímpar" do
// Word, no lugar da folha em branco que o PDF escreve); e onde o título da
// seção do cabeçalho muda de jeito (antes do primeiro capítulo, nas
// referências). Os blocos deitados (R26a) ficam numa seção em paisagem.

import { LineNumberRestartFormat, NoteNumberRestart, NumberFormat, PageOrientation, Paragraph, SectionType, Table, TableOfContents, VerticalAlignSection, type IParagraphOptions, type ISectionOptions } from "docx";
import type { FormaResolvida } from "../forma";
import { lugaresDoNumero, type FormatoDoNumero } from "../forma/pagina";
import { cabecalhosDaSecao, chaveDoCabecalho, type CabecalhoDaSecao, type PaginaDoWord, type TituloDaSecao } from "./cabecalho";
import { twips, twipsDeCm } from "./medidas";

/** Um parágrafo antes de virar Word (o espaço antes ainda pode crescer com o Espaço de cima). */
export type ParagrafoDoWord = { -readonly [K in keyof IParagraphOptions]: IParagraphOptions[K] } & { spacing?: { before?: number; after?: number; line?: number; lineRule?: "auto" | "exact" | "atLeast" } };

/** Um bloco já pronto para o Word: uma tabela (a errata, as siglas; 6b-1b) ou o campo Sumário (6b-1c). */
export type BlocoProntoDoWord = Table | TableOfContents;

/** O bloco já é do Word (e não um parágrafo por montar). */
export const ehBlocoPronto = (x: ParagrafoDoWord | BlocoProntoDoWord): x is BlocoProntoDoWord => x instanceof Table || x instanceof TableOfContents;

/** A quebra antes de uma seção: contínua (na mesma página), página nova ou página ímpar. */
export type QuebraDaSecao = "continua" | "pagina" | "impar";

const FORCA: Record<QuebraDaSecao, number> = { continua: 0, pagina: 1, impar: 2 };

/** A quebra mais forte das duas (uma página ímpar já é uma página nova). */
export const quebraMaisForte = (a: QuebraDaSecao, b: QuebraDaSecao): QuebraDaSecao => (FORCA[a] >= FORCA[b] ? a : b);

/** Uma seção do Word, enquanto o documento é montado. */
export interface SecaoDoWord {
  parte: "abertura" | "texto";
  /** Os parágrafos e, na Abertura, as tabelas (a errata, as listas de siglas e de símbolos; 6b-1b) e o sumário (6b-1c). */
  paragrafos: (ParagrafoDoWord | BlocoProntoDoWord)[];
  /** O alinhamento vertical das páginas (6b-1b: a ficha, a dedicatória e a epígrafe na posição do modelo). */
  vertical?: "top" | "center" | "bottom";
  /**
   * A primeira página da seção fica com o cabeçalho da Abertura (sem número), e as outras com o do texto (6b-1b,
   * pendência 18): a Abertura do artigo que ocupa duas páginas e divide a segunda com o texto.
   */
  primeiraComoAbertura?: boolean;
  /** A quebra antes dela (a primeira seção não tem). */
  quebra?: QuebraDaSecao;
  /** A contagem das páginas recomeça neste número. */
  inicio?: number;
  /** As páginas dela não mostram o número (a capa que não conta, a página em branco da Abertura). */
  semNumero?: boolean;
  /** Na Abertura: as linhas dela levam número (o título e os resumos, quando a contagem começa na primeira página; R27o-8). */
  linhasNumeradas?: boolean;
  /** É a folha da capa (a imagem de fundo "só a capa"). */
  capa?: boolean;
  /** O título da seção no cabeçalho (nas seções do texto, quando o modelo o pede). */
  secao?: TituloDaSecao;
  /** As notas de fim desta seção saem no fim da seção seguinte (as notas no fim do trabalho, cortado em seções). */
  semNotasDeFim?: boolean;
  /** A numeração das notas continua a da seção de cima (a seção da página em branco e a que vem depois dela). */
  continuaAsNotas?: boolean;
  /** Uma coluna só, no texto em duas colunas: a figura ou a tabela que ocupa as duas (6b-2a). */
  umaColuna?: boolean;
  /** As páginas dela estão deitadas (R26a), numa coluna só. */
  deitada?: boolean;
}

/** As notas de uma seção cortada no meio do capítulo (a página em branco): a numeração não recomeça nela. */
function notasQueContinuam(notas: Pick<NonNullable<ISectionOptions["properties"]>, "footnoteProperties" | "endnoteProperties">) {
  const continua = { restart: NoteNumberRestart.CONTINUOUS };
  return {
    ...(notas.footnoteProperties?.restart === NoteNumberRestart.EACH_SECTION ? { footnoteProperties: { ...notas.footnoteProperties, ...continua } } : {}),
    ...(notas.endnoteProperties?.restart === NoteNumberRestart.EACH_SECTION ? { endnoteProperties: { ...notas.endnoteProperties, ...continua } } : {}),
  };
}

/** O formato do número na língua do Word. */
const FORMATO_NO_WORD: Record<FormatoDoNumero, (typeof NumberFormat)[keyof typeof NumberFormat]> = {
  "1": NumberFormat.DECIMAL,
  i: NumberFormat.LOWER_ROMAN,
  I: NumberFormat.UPPER_ROMAN,
};

const TIPO_NO_WORD: Record<QuebraDaSecao, (typeof SectionType)[keyof typeof SectionType]> = {
  continua: SectionType.CONTINUOUS,
  pagina: SectionType.NEXT_PAGE,
  impar: SectionType.ODD_PAGE,
};

const VERTICAL_NO_WORD = { top: VerticalAlignSection.TOP, center: VerticalAlignSection.CENTER, bottom: VerticalAlignSection.BOTTOM } as const;

/**
 * As seções prontas para a `docx`. A página nova do primeiro parágrafo de uma
 * seção vira a quebra da seção (assim o cabeçalho da página é o da seção
 * nova). O cabeçalho só é escrito quando muda: a seção que não o escreve usa o
 * da anterior, como no Word.
 */
export function secoesParaWord(secoes: SecaoDoWord[], forma: FormaResolvida, pagina: PaginaDoWord, notas: Pick<NonNullable<ISectionOptions["properties"]>, "footnoteProperties" | "endnoteProperties">): ISectionOptions[] {
  const p = forma.pagina;
  const impressa = p.impressa;
  const numeracao = p.numeracao;
  const fundo = pagina.fundo ? p.fundo.onde : "em nenhuma página";
  // A distância do cabeçalho (e do rodapé) até a borda: a do número; sem número em cima, a do título curto.
  const alto = lugaresDoNumero(numeracao).find((l) => l.vertical === "alto");
  const pe = lugaresDoNumero(numeracao).find((l) => l.vertical === "pe");
  const linhas = p.numeracaoDasLinhas;
  // A página nova do primeiro parágrafo vira a quebra da seção.
  const quebras = secoes.map((s, k) => {
    const primeiro = s.paragrafos[0];
    if (k > 0 && primeiro && !ehBlocoPronto(primeiro) && primeiro.pageBreakBefore) {
      delete primeiro.pageBreakBefore;
      return quebraMaisForte(s.quebra ?? "continua", "pagina");
    }
    return s.quebra;
  });
  // Pendência 16 (6c): no alto de uma página, o Word só dá o espaço antes ao primeiro parágrafo de uma seção; o PDF,
  // a nenhum (o Typst tira o espaço do bloco no alto da página). A seção que começa em página nova (e a primeira)
  // tem o espaço antes do primeiro parágrafo zerado, se ele vem do estilo; o escrito no parágrafo fica.
  secoes.forEach((s, k) => {
    const primeiro = s.paragrafos[0];
    if (!primeiro || ehBlocoPronto(primeiro) || (k > 0 && (quebras[k] ?? "continua") === "continua")) return;
    if (primeiro.spacing?.before === undefined) primeiro.spacing = { ...primeiro.spacing, before: 0 };
  });
  const cabecalhoDe = (s: SecaoDoWord): CabecalhoDaSecao => ({
    parte: s.parte === "abertura" ? numeracao.antesDoTexto : numeracao.texto,
    mostra: !s.semNumero && (s.parte === "texto" || !p.numeroSoNoTexto),
    ...(s.secao ? { secao: s.secao } : {}),
    fundo: fundo === "todas as páginas" || (fundo === "só a capa" && !!s.capa) || (fundo === "só as páginas do texto" && s.parte === "texto"),
    ...(s.deitada ? { deitada: true } : {}),
  });
  // A página em que o texto começa, quando ele segue a Abertura na mesma página (o artigo): o Word mostra nela o
  // cabeçalho da seção em que a página começa, que é da Abertura. Essas seções da Abertura (as ligadas ao texto
  // por quebras contínuas) levam a numeração e o cabeçalho do texto, como a página no PDF; a primeira delas, o
  // recomeço da contagem do texto.
  const primeiroDoTexto = secoes.findIndex((s) => s.parte === "texto");
  let comoOTexto = primeiroDoTexto;
  while (comoOTexto > 0 && quebras[comoOTexto] === "continua" && secoes[comoOTexto - 1].parte === "abertura") comoOTexto--;
  const inicioDe = (s: SecaoDoWord, k: number) => {
    if (k === comoOTexto && k < primeiroDoTexto) return secoes[primeiroDoTexto].inicio ?? s.inicio;
    return k === primeiroDoTexto && comoOTexto < k ? undefined : s.inicio;
  };
  let chaveAnterior: string | undefined;
  return secoes.map((s, k) => {
    const quebra = quebras[k];
    const doTexto = k >= comoOTexto && k < primeiroDoTexto ? secoes[primeiroDoTexto] : s;
    const cabecalho = cabecalhoDe(doTexto);
    const parte = cabecalho.parte;
    const inicio = inicioDe(s, k);
    const chave = chaveDoCabecalho(cabecalho);
    // A primeira página com o cabeçalho da Abertura: a seção escreve os dois (o da primeira e o das outras).
    const primeira = s.primeiraComoAbertura ? cabecalhosDaSecao(pagina, cabecalhoDe(s)) : undefined;
    const doTextoAqui = chave !== chaveAnterior || primeira ? cabecalhosDaSecao(pagina, cabecalho) : undefined;
    const cabecalhos = !doTextoAqui
      ? {}
      : primeira
        ? {
            headers: { ...doTextoAqui.headers, first: primeira.headers.default },
            ...(doTextoAqui.footers && primeira.footers ? { footers: { ...doTextoAqui.footers, first: primeira.footers.default } } : {}),
          }
        : doTextoAqui;
    chaveAnterior = primeira ? undefined : chave;
    const texto = s.parte === "texto";
    return {
      properties: {
        ...(k && quebra ? { type: TIPO_NO_WORD[quebra] } : {}),
        page: {
          // R26a: a `docx` troca a largura pela altura sozinha na página deitada; as medidas vão sempre as da página em pé.
          size: {
            ...(impressa.papel === "Carta" ? { width: 12240, height: 15840 } : { width: 11906, height: 16838 }),
            ...(s.deitada ? { orientation: PageOrientation.LANDSCAPE } : {}),
          },
          margin: {
            top: twipsDeCm(impressa.margens.superior),
            bottom: twipsDeCm(impressa.margens.inferior),
            left: twipsDeCm(impressa.margens.esquerda),
            right: twipsDeCm(impressa.margens.direita),
            header: alto ? twipsDeCm(alto.distanciaVertical) : twips(p.cabecalho.distanciaVertical),
            ...(pe ? { footer: twipsDeCm(pe.distanciaVertical) } : {}),
          },
          pageNumbers: { formatType: FORMATO_NO_WORD[parte.formato], ...(inicio !== undefined ? { start: inicio } : {}) },
        },
        // 3n-1a (ideia 4): a numeração das linhas, do texto em diante (as notas não levam número) ou desde o título (R27o-8).
        ...(linhas && (texto || s.linhasNumeradas) ? { lineNumbers: { countBy: 1, restart: linhas.aCadaPagina ? LineNumberRestartFormat.NEW_PAGE : LineNumberRestartFormat.CONTINUOUS } } : {}),
        // 3n-1a (ideia 36): o texto em duas colunas; a Abertura numa só.
        ...(texto && p.colunas.duas && !s.umaColuna && !s.deitada ? { column: { count: 2, space: twips(p.colunas.espaco), equalWidth: true } } : {}),
        ...notas,
        ...(s.continuaAsNotas ? notasQueContinuam(notas) : {}),
        ...(s.vertical ? { verticalAlign: VERTICAL_NO_WORD[s.vertical] } : {}),
        ...(primeira ? { titlePage: true } : {}),
      },
      ...cabecalhos,
      children: s.paragrafos.map((x) => (ehBlocoPronto(x) ? x : new Paragraph(x))),
    };
  });
}
