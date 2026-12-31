// O código de programação no Word (R27d-1; o PDF: `codigoParaTypst`, typst.ts).
//
// - Sem os números: um parágrafo por linha, no estilo "Código" (Courier New, sem corretor e sem hifenização), entre dois fios. Copiar
//   de lá devolve o programa.
// - Com os números: uma tabela de duas colunas e sem laterais, uma linha da tabela por linha do código. O número é o da numeração
//   automática do Word, na coluna dele: quem insere uma linha vê os números andarem, quem copia só a coluna do código copia só o
//   programa, e a referência a uma linha é um campo que lê esse número.
// - A linha comprida quebra com o recuo dela e um pouco mais. O "↪" do PDF fica de fora: ali ele seria uma letra dentro do código.
// - O código se reconhece por um marcador na primeira linha (`marcadorDoCodigo`), que leva o nome da linguagem: é por ele que o .docx
//   volta ao programa como código, com os recuos e as linhas em branco.
// - O código no meio da frase é o estilo de letra "Código no texto". O Word não tem um tamanho que acompanhe o do parágrafo: o
//   tamanho entra no arquivo pronto (`comOTamanhoDoCodigo`), um ponto e meio abaixo do texto em volta.

import { AlignmentType, Bookmark, BorderStyle, LevelFormat, LevelSuffix, LineRuleType, Paragraph, Tab, Table, TableCell, TableLayoutType, TableRow, TabStopType, TextRun, WidthType, type ICharacterStyleOptions, type IParagraphStyleOptions, type IRunOptions, type NumberingDefinition, type ParagraphChild } from "docx";
import { aspectoDoPedaco, linhasDestacadas, type DestaqueDoCodigo, type PedacoDoCodigo } from "../codigo/destaque";
import { AVANCO_DA_LETRA, COLUNAS_DA_TABULACAO, LARGURA_DA_SETA } from "../codigo/linhas-da-pagina";
import { DIFERENCA_DO_CODIGO, tamanhoDoCodigo } from "../codigo/typst";
import type { Codigo } from "../documento/modelo";
import { nomeDaLinguagem } from "../documento/codigo";
import type { FormaResolvida } from "../forma";
import { emPontos } from "../forma/medidas";
import { twipsDePontos } from "./medidas";
import type { ParagrafoDoWord } from "./secoes";

export const ESTILO_DO_CODIGO = "Codigo";
export const ESTILO_DO_CODIGO_NO_TEXTO = "CodigoNoTexto";
/** A letra de largura fixa que todo Word tem; a do PDF tem as medidas dela. */
export const LETRA_DO_CODIGO = "Courier New";
const NUMERACAO = "linhas-do-codigo";

const COMECO = "_apud_codigo_";
/** O marcador do código `k` (a partir de 1, na ordem do texto), com a linguagem: "_apud_codigo_2_python". */
export const marcadorDoCodigo = (k: number, linguagem?: string): string => {
  const nome = nomeDaLinguagem(linguagem) && /^[a-z0-9-]{1,24}$/.test(linguagem!) ? `_${linguagem!.replace(/-/g, "_")}` : "";
  return `${COMECO}${k}${nome}`;
};
/** O que um marcador diz: se é de um código, e de que linguagem. */
export function doMarcadorDoCodigo(nome: string): { linguagem?: string } | undefined {
  const m = nome.match(/^_apud_codigo_\d+(?:_([a-z0-9_]+))?$/);
  const linguagem = nomeDaLinguagem(m?.[1]?.replace(/_/g, "-"));
  return m ? (linguagem ? { linguagem } : {}) : undefined;
}
/** O marcador da linha `linha` (a partir de 0) do código `k`, que uma referência aponta. */
export const marcadorDaLinha = (k: number, linha: number): string => `_apud_linha_${k}_${linha + 1}`;

const FIO = { style: BorderStyle.SINGLE, size: 4, color: "auto" } as const;
const SEM_FIO = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;
/** O espaço entre os fios e o código, em pontos. */
export const RESPIRO_DO_FIO = 3;
const CINZA = "666666";

/** O avanço de uma letra do código, em pontos. */
const avanco = (tamanho: number) => tamanho * AVANCO_DA_LETRA["Liberation Mono"];

/** A tabulação para de quatro em quatro letras, como no PDF. */
const tabulacoes = (tamanho: number): Pick<ParagrafoDoWord, "tabStops"> => ({
  tabStops: Array.from({ length: 12 }, (_, i) => ({ type: TabStopType.LEFT, position: twipsDePontos((i + 1) * COLUNAS_DA_TABULACAO * avanco(tamanho)) })),
});

/** Os estilos do código: o do bloco e o do trecho no meio da frase. Só no trabalho que os usa. */
export function estilosDoCodigo(forma: FormaResolvida): { paragrafo: IParagraphStyleOptions; letra: ICharacterStyleOptions } {
  const tamanho = tamanhoDoCodigo(emPontos(forma.texto.tamanho));
  const letra: IRunOptions = { font: LETRA_DO_CODIGO, noProof: true };
  return {
    paragrafo: {
      id: ESTILO_DO_CODIGO,
      name: "Código",
      basedOn: "Normal",
      next: ESTILO_DO_CODIGO,
      quickFormat: true,
      run: { ...letra, size: Math.round(tamanho * 2) },
      paragraph: {
        alignment: AlignmentType.LEFT,
        indent: { firstLine: 0, left: 0 },
        spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.AUTO },
        keepLines: true,
        ...tabulacoes(tamanho),
      },
    },
    letra: { id: ESTILO_DO_CODIGO_NO_TEXTO, name: "Código no texto", basedOn: "DefaultParagraphFont", quickFormat: true, run: letra },
  };
}

/** A numeração das linhas: um número só, na letra do código. Cada código começa a dele em 1. */
export const numeracaoDoCodigo = (forma: FormaResolvida): NumberingDefinition => ({
  reference: NUMERACAO,
  levels: [
    {
      level: 0,
      format: LevelFormat.DECIMAL,
      text: "%1",
      start: 1,
      alignment: AlignmentType.LEFT,
      suffix: LevelSuffix.NOTHING,
      style: { paragraph: { indent: { left: 0, firstLine: 0 } }, run: { font: LETRA_DO_CODIGO, size: Math.round(tamanhoDoCodigo(emPontos(forma.texto.tamanho)) * 2), color: CINZA, bold: false, italics: false } },
    },
  ],
});

/** O texto com cada tabulação como a do Word. Um "\t" solto num texto do Word vira um espaço. */
export const comTabulacoes = (texto: string): (string | Tab)[] => texto.split("\t").flatMap((p, i) => [...(i ? [new Tab()] : []), ...(p ? [p] : [])]);

function linhaEmTrechos(linha: readonly PedacoDoCodigo[], destaque: DestaqueDoCodigo): TextRun[] {
  return linha.map((p) => {
    const { negrito, italico, cor } = aspectoDoPedaco(p, destaque);
    return new TextRun({ children: comTabulacoes(p.texto), ...(negrito ? { bold: true } : {}), ...(italico ? { italics: true } : {}), ...(cor ? { color: cor.replace("#", "") } : {}) });
  });
}

/** Quantas colunas o começo da linha ocupa. */
function recuoDaLinha(texto: string): number {
  let colunas = 0;
  for (const c of texto) {
    if (c === "\t") colunas += COLUNAS_DA_TABULACAO - (colunas % COLUNAS_DA_TABULACAO);
    else if (c === " " || c === "\u00a0") colunas++;
    else break;
  }
  return colunas;
}

/** As linhas do código no Word: os parágrafos, ou a tabela com os números. `presoEmbaixo`: há a fonte ou a legenda embaixo. */
export function linhasDoCodigoNoWord(
  b: Codigo,
  { k, forma, largura, presoEmbaixo, apontadas }: { k: number; forma: FormaResolvida; /** A largura de onde ele fica, em pontos. */ largura: number; presoEmbaixo: boolean; apontadas?: ReadonlySet<number> },
): ParagrafoDoWord[] | Table {
  const tamanho = tamanhoDoCodigo(emPontos(forma.texto.tamanho));
  const linhas = linhasDestacadas(b.codigo, b.linguagem);
  const total = linhas.length;
  const colunaDosNumeros = b.numerarLinhas ? (String(total).length * AVANCO_DA_LETRA["Liberation Mono"] + 1.2) * tamanho : 0;
  const doCodigo = largura - colunaDosNumeros;
  // As duas primeiras linhas ficam juntas, e as duas últimas também, com o que vem embaixo delas.
  const presa = (i: number) => (i === 0 && total > 1) || i === total - 2 || (i === total - 1 && presoEmbaixo);
  const recuo = (linha: readonly PedacoDoCodigo[]) => {
    const colunas = recuoDaLinha(linha.map((p) => p.texto).join(""));
    const ondeContinua = twipsDePontos(Math.min(colunas * avanco(tamanho), doCodigo / 2) + LARGURA_DA_SETA * tamanho);
    return { left: ondeContinua, hanging: ondeContinua };
  };
  const marcador = new Bookmark({ id: marcadorDoCodigo(k, b.linguagem), children: [] });
  if (!b.numerarLinhas)
    return linhas.map((linha, i) => ({
      style: ESTILO_DO_CODIGO,
      indent: recuo(linha),
      ...(presa(i) ? { keepNext: true } : {}),
      ...(i === 0 || i === total - 1 ? { border: { ...(i === 0 ? { top: { ...FIO, space: RESPIRO_DO_FIO } } : {}), ...(i === total - 1 ? { bottom: { ...FIO, space: RESPIRO_DO_FIO } } : {}) } } : {}),
      children: [...(i === 0 ? [marcador] : []), ...linhaEmTrechos(linha, forma.ilustracoes.destaqueDoCodigo)],
    }));
  const larguras = [twipsDePontos(colunaDosNumeros), twipsDePontos(largura) - twipsDePontos(colunaDosNumeros)];
  const celula = (i: number, coluna: 0 | 1, p: ParagrafoDoWord) =>
    new TableCell({
      width: { size: larguras[coluna], type: WidthType.DXA },
      borders: { top: i === 0 ? FIO : SEM_FIO, bottom: i === total - 1 ? FIO : SEM_FIO, left: SEM_FIO, right: SEM_FIO },
      margins: { left: 0, right: coluna ? 0 : twipsDePontos(1.2 * tamanho), top: 0, bottom: 0 },
      children: [
        new Paragraph({
          style: ESTILO_DO_CODIGO,
          ...(presa(i) ? { keepNext: true } : {}),
          spacing: { before: i === 0 ? twipsDePontos(RESPIRO_DO_FIO) : 0, after: i === total - 1 ? twipsDePontos(RESPIRO_DO_FIO) : 0 },
          ...p,
        }),
      ],
    });
  return new Table({
    rows: linhas.map((linha, i) => {
      const doNumero: ParagraphChild[] = [...(i === 0 ? [marcador] : []), ...(apontadas?.has(i) ? [new Bookmark({ id: marcadorDaLinha(k, i), children: [] })] : [])];
      return new TableRow({
        cantSplit: true,
        children: [
          celula(i, 0, { alignment: AlignmentType.RIGHT, indent: { left: 0, firstLine: 0 }, numbering: { reference: NUMERACAO, level: 0, instance: k }, children: doNumero }),
          celula(i, 1, { indent: recuo(linha), children: linhaEmTrechos(linha, forma.ilustracoes.destaqueDoCodigo) }),
        ],
      });
    }),
    width: { size: larguras[0] + larguras[1], type: WidthType.DXA },
    columnWidths: larguras,
    layout: TableLayoutType.FIXED,
    margins: { left: 0, right: 0, top: 0, bottom: 0 },
    borders: { top: SEM_FIO, bottom: SEM_FIO, left: SEM_FIO, right: SEM_FIO, insideHorizontal: SEM_FIO, insideVertical: SEM_FIO },
  });
}

/** Como o código no meio da frase se escreve: a letra dele, sem as maiúsculas de um título e reto no meio do itálico. */
export const comoCodigoNoTexto = (italico: boolean): IRunOptions => ({ style: ESTILO_DO_CODIGO_NO_TEXTO, allCaps: false, smallCaps: false, italics: italico });

const PARAGRAFO = /<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g;
const TRECHO = new RegExp(`<w:rPr>((?:(?!</w:rPr>)[\\s\\S])*?<w:rStyle w:val="${ESTILO_DO_CODIGO_NO_TEXTO}"/>(?:(?!</w:rPr>)[\\s\\S])*)</w:rPr>`, "g");

/** O tamanho de cada estilo de parágrafo, em meios pontos: o dele ou o do estilo de que ele vem. */
function tamanhosDosEstilos(styles: string): (id: string) => number | undefined {
  const estilos = new Map<string, { tamanho?: number; base?: string }>();
  for (const [inteiro, id] of styles.matchAll(/<w:style\b[^>]*w:styleId="([^"]*)"[^>]*>(?:(?!<\/w:style>)[\s\S])*<\/w:style>/g)) {
    const tamanho = inteiro.match(/<w:sz w:val="(\d+)"\/>/)?.[1];
    const base = inteiro.match(/<w:basedOn w:val="([^"]*)"\/>/)?.[1];
    estilos.set(id, { ...(tamanho ? { tamanho: Number(tamanho) } : {}), ...(base ? { base } : {}) });
  }
  const de = (id: string | undefined, voltas = 0): number | undefined => {
    const e = id === undefined || voltas > 20 ? undefined : estilos.get(id);
    return e && (e.tamanho ?? de(e.base, voltas + 1));
  };
  return de;
}

/** O XML com o tamanho de cada código no meio da frase: um ponto e meio menor que o texto em volta dele. */
export function comOTamanhoDoCodigo(xml: string, styles: string): string {
  if (!xml.includes(`"${ESTILO_DO_CODIGO_NO_TEXTO}"`)) return xml;
  const tamanhoDe = tamanhosDosEstilos(styles);
  return xml.replace(PARAGRAFO, (p) => {
    if (!p.includes(`"${ESTILO_DO_CODIGO_NO_TEXTO}"`)) return p;
    const doEstilo = tamanhoDe(p.match(/<w:pStyle w:val="([^"]*)"\/>/)?.[1] ?? "Normal") ?? tamanhoDe("Normal") ?? 24;
    return p.replace(TRECHO, (_, rPr: string) => {
      const escrito = rPr.match(/<w:sz w:val="(\d+)"\/>/)?.[1];
      const tamanho = Math.max(10, Number(escrito ?? doEstilo) - DIFERENCA_DO_CODIGO * 2);
      const novo = `<w:sz w:val="${tamanho}"/><w:szCs w:val="${tamanho}"/>`;
      const sem = rPr.replace(/<w:sz w:val="\d+"\/>|<w:szCs w:val="\d+"\/>/g, "");
      // O esquema do Word cobra a ordem: o tamanho vem antes destes, e depois de todos os outros.
      const onde = sem.search(/<w:(?:highlight|u|effect|bdr|shd|fitText|vertAlign|rtl|cs|em|lang|eastAsianLayout|specVanish|oMath)\b/);
      return `<w:rPr>${onde < 0 ? sem + novo : sem.slice(0, onde) + novo + sem.slice(onde)}</w:rPr>`;
    });
  });
}
