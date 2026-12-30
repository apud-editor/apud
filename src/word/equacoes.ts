// As equações no Word (R27b; o PDF: `equacaoParaTypst`, typst.ts): a fórmula vira a equação do próprio Word
// (equacoes/omml.ts), que se clica e se muda ali.
//
// - Na frase, ela corre na linha. Em linha própria e sem número, é o parágrafo de equação do Word.
// - Com número, uma tabela de uma linha e sem fios: uma célula vazia, a equação e o número. As duas pontas têm a mesma
//   largura, e a equação fica no centro da linha, como no PDF. Se ela não cabe assim, a ponta vazia some.
// - Uma conta em várias linhas com um número só é uma equação só. Com um número em cada linha (ou letras), ou mais alta que
//   uma página, cada linha é uma linha da tabela: o que vem antes do "=" encosta à direita, e o resto, à esquerda.
// - O número é um campo SEQ, como o das figuras (ilustracoes.ts), com o marcador que a referência cruzada aponta em volta
//   dele só, sem os parênteses. Nas letras (3a, 3b), a primeira linha conta, as outras repetem (`\c`), e a letra é texto.
// - A tabela de uma equação se reconhece pelo marcador (`marcadorDaEquacao`, `marcadorDaConta`): é por ele que o Apud a lê
//   de volta como equação, e não como tabela.
// - O paginador da `docx` mede só uma parte das equações, e uma equação alta que ele não entende contaria como uma linha. Por
//   isso, no documento que a biblioteca monta vai uma caixa do tamanho estimado (equacoes/medida.ts), e a equação entra no
//   lugar dela no XML pronto (`comAsEquacoes`, chamada por pos.ts). No título, a caixa leva um sinal que o sumário copia.

import { AlignmentType, Bookmark, BorderStyle, ImportedXmlComponent, LineRuleType, Paragraph, Table, TableCell, TableLayoutType, TableRow, TextRun, VerticalAlign, WidthType, type IRunOptions, type ParagraphChild } from "docx";
import { formulaVazia, type FormulaLida } from "../equacoes/ler";
import { linhaDoWord, medidaDaConta, medidaDaFormula, type Medida } from "../equacoes/medida";
import { celulaDoWord, equacaoDoWord, NADA } from "../equacoes/omml";
import { LINHAS_INTEIRAS } from "../equacoes/typst";
import type { FormaResolvida } from "../forma";
import { emPontos } from "../forma/medidas";
import { numeroNaEquacao, type FormaDasEquacoes, type NumeroDaEquacao } from "../modelos/equacoes";
import { campoDoWord, sinalNoWord, type SinalDoFim } from "./enunciados";
import { larguraDoTexto } from "./largura-do-texto";
import { faltaEmbaixo, twipsDePontos } from "./medidas";
import type { ParagrafoDoWord } from "./secoes";

/** O marcador do número da equação `k` (a partir de 1, na ordem do texto); `linha`: a de cada linha com número próprio. */
export const marcadorDaEquacao = (k: number, linha?: number): string => `_apud_equacao_${k}${linha === undefined ? "" : `_${linha + 1}`}`;
/** O marcador da conta sem número que sai numa tabela. */
const marcadorDaConta = (k: number): string => `_apud_conta_${k}`;

/** O primeiro sinal, numa parte do Unicode que nenhuma letra usa. */
const PRIMEIRO = 0xf0000;
/** Unidades do Word (EMU) em um ponto. */
const EMU = 12700;

/** As equações de um documento, na ordem em que entraram: o XML de cada uma. */
export class EquacoesDoWord {
  readonly guardadas: string[] = [];

  constructor(
    /** O tamanho da letra do texto, em pontos. */
    private readonly tamanho: number,
  ) {}

  /** A caixa que fica no lugar da equação até o XML ficar pronto. `letra`: outro tamanho, em pontos. */
  caixa(xml: string, medida: Medida, letra = this.tamanho): ParagraphChild {
    const { largura, sobe, desce } = linhaDoWord(medida);
    this.guardadas.push(xml);
    const k = this.guardadas.length - 1;
    // A caixa fica em cima da linha: o que uma linha de texto já tem embaixo não entra nela.
    const [cx, cy] = [largura, sobe + desce - 0.22].map((m) => Math.max(1, Math.round(m * letra * EMU)));
    return ImportedXmlComponent.fromXmlString(
      `<w:r><w:rPr><w:sz w:val="2"/></w:rPr><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${k + 1}" name="apud-equacao"/></wp:inline></w:drawing><w:t>${String.fromCodePoint(PRIMEIRO + k)}</w:t></w:r>`,
    ) as unknown as ParagraphChild;
  }

  /** A fórmula na frase. */
  naFrase(formula: FormulaLida, meiosPontos?: number): ParagraphChild {
    return this.caixa(equacaoDoWord(formula, meiosPontos === undefined ? {} : { letra: meiosPontos }).xml, medidaDaFormula(formula, false), meiosPontos === undefined ? undefined : meiosPontos / 2);
  }
}

/** O que separa duas equações coladas, e deixa na linha a que está sozinha no parágrafo. */
export const semLinhaPropria = (): ParagraphChild => new TextRun(NADA);

const NO_LUGAR = /<w:r><w:rPr><w:sz w:val="2"\/><\/w:rPr><w:drawing><wp:inline>(?:(?!<\/w:r>)[\s\S])*?name="apud-equacao"(?:(?!<\/w:r>)[\s\S])*?<w:t(?: [^>]*)?>([\u{F0000}-\u{FFFFD}])<\/w:t><\/w:r>/gu;
const NO_SUMARIO = /<w:r>(<w:rPr>(?:(?!<\/w:rPr>)[\s\S])*<\/w:rPr>)?<w:t(?: [^>]*)?>([^<]*[\u{F0000}-\u{FFFFD}][^<]*)<\/w:t><\/w:r>/gu;
const PARAGRAFO = /<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g;

/** O XML com cada equação no lugar da caixa dela, também nos títulos que o sumário copiou. */
export function comAsEquacoes(xml: string, guardadas: readonly string[]): string {
  if (!guardadas.length || !/[\u{F0000}-\u{FFFFD}]/u.test(xml)) return xml;
  const equacao = (sinal: string) => guardadas[(sinal.codePointAt(0) ?? 0) - PRIMEIRO];
  // No sumário, o tamanho é o do sumário, e não o do título.
  const noSumario = (sinal: string) => equacao(sinal)?.replace(/<w:sz w:val="\d+"\/><w:szCs w:val="\d+"\/>/g, "");
  return xml
    .replace(NO_LUGAR, (inteira, sinal: string) => equacao(sinal) ?? inteira)
    .replace(PARAGRAFO, (p) =>
      !p.includes("PAGEREF")
        ? p
        : p.replace(NO_SUMARIO, (_, rPr: string | undefined, texto: string) =>
            texto
              .split(/([\u{F0000}-\u{FFFFD}])/u)
              .map((t) => (/^[\u{F0000}-\u{FFFFD}]$/u.test(t) ? (noSumario(t) ?? "") : t && `<w:r>${rPr ?? ""}<w:t xml:space="preserve">${t}</w:t></w:r>`))
              .join(""),
          ),
    );
}

export interface ContextoDasEquacoes {
  forma: FormaResolvida;
  daEquacao: FormaDasEquacoes;
  equacoes: EquacoesDoWord;
  /** `sequenciaDasEquacoes`. */
  sequencia: string;
  /** A largura da coluna do texto e a altura da página, em pontos. */
  largura: number;
  altura: number;
  /** De onde vem o número do capítulo, na numeração por capítulo (ilustracoes.ts, `CapituloDaIlustracao`). */
  capitulo?: "campo" | "escrito";
  /** O sinal do fim da demonstração (R27c), quando ela acaba nesta equação. */
  fim?: SinalDoFim;
}

const SEM_FIO = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;
const SEM_BORDAS = { top: SEM_FIO, bottom: SEM_FIO, left: SEM_FIO, right: SEM_FIO };

/** O nome da sequência das equações: o do rótulo do Word em português, ou outro quando as figuras do modelo já o usam. */
export const sequenciaDasEquacoes = (dasFiguras: readonly string[]): string => (dasFiguras.includes("Equação") ? "Equação_do_texto" : "Equação");

/** O número num campo, com o do capítulo na frente. `repete`: a mesma equação, noutra letra dela. */
export function campoDoNumero(numero: string, { capitulo, sequencia }: Pick<ContextoDasEquacoes, "capitulo" | "sequencia">, repete: boolean, forma?: IRunOptions): ParagraphChild[] {
  const texto = (t: string) => new TextRun(forma ? { ...forma, text: t } : t);
  const ponto = capitulo ? numero.lastIndexOf(".") : -1;
  const n = numero.slice(ponto + 1);
  const doCapitulo = ponto < 0 ? [] : [...(capitulo === "campo" ? campoDoWord("STYLEREF 1 \\s", numero.slice(0, ponto), forma) : [texto(numero.slice(0, ponto))]), texto(".")];
  const conta = repete ? " \\c" : ponto < 0 ? "" : capitulo === "campo" ? " \\s 1" : ` \\r ${n}`;
  return [...doCapitulo, ...campoDoWord(`SEQ ${sequencia} \\* ARABIC${conta}`, n, forma)];
}

interface LinhaDaTabela {
  /** As equações das células do meio, com o lado em que cada uma encosta. */
  celulas: { xml: string; medida: Medida; lado: "left" | "center" | "right" }[];
  numero?: ParagraphChild[];
  /** O número como se lê ("(3)"), para a largura da coluna dele. */
  escrito?: string;
}

/** A equação em linha própria: o parágrafo de equação do Word, ou a tabela com o número. */
export function equacaoNoWord(n: NumeroDaEquacao, k: number, c: ContextoDasEquacoes): (ParagrafoDoWord | Table)[] {
  const { formula } = n.leitura;
  if (!formula || formulaVazia(n.bloco.formula)) return [];
  const { aEsquerda } = c.daEquacao;
  const tamanho = emPontos(c.forma.texto.tamanho);
  const folga = twipsDePontos(0.6 * tamanho);
  const espaco = { antes: folga, depois: folga + faltaEmbaixo(c.forma) };
  const centro = aEsquerda ? ("left" as const) : ("center" as const);
  const { linhas, alinhada } = formula;
  const conta = medidaDaConta(linhas.map((l) => l.celulas), alinhada);
  const cadaLinha = linhas.length > 1 && (!!n.linhas || conta.tudo.sobe + conta.tudo.desce > (c.altura * 0.95) / tamanho);

  if (!cadaLinha) {
    // Numa linha só, o número da linha é o da equação.
    const numero = n.linhas ? n.linhas[0]?.numero : n.numero;
    const medida = medidaDaFormula(formula, true);
    const { xml } = equacaoDoWord(formula, { propria: true });
    // R27c: a conta sem número que fecha a demonstração sai na tabela, com o sinal no lado do número.
    if (numero === undefined && c.fim) return [tabelaDaEquacao([{ celulas: [{ xml, medida, lado: centro }], numero: [new Bookmark({ id: marcadorDaConta(k), children: [] })] }], [medida.largura], espaco, c, linhas.length > 1)];
    if (numero === undefined) return [{ ...DA_EQUACAO, spacing: { ...LINHA_SIMPLES, before: espaco.antes, after: espaco.depois }, children: [c.equacoes.caixa(paragrafoDeEquacao(xml, centro), medida)] }];
    const base = n.linhas && n.numero ? n.numero : numero;
    return [tabelaDaEquacao([{ celulas: [{ xml, medida, lado: centro }], numero: oNumero(base, numero.slice(base.length), marcadorDaEquacao(k, n.linhas && !n.numero ? 0 : undefined), c), escrito: numeroNaEquacao(numero, c.daEquacao) }], [medida.largura], espaco, c, linhas.length > 1)];
  }

  let contou = false;
  const colunas = conta.colunas.map((largura, i) => largura + (i && i % 2 === 0 ? 2 : 0));
  const dasLinhas = linhas.map((l, i): LinhaDaTabela => {
    const celulas = alinhada ? Array.from({ length: colunas.length }, (_, j) => l.celulas[j] ?? []) : [l.celulas.flat()];
    const daLinha: LinhaDaTabela = {
      celulas: celulas.map((nos, j) => ({ xml: nos.length ? celulaDoWord(nos, j, alinhada).xml : "", medida: medidaDaFormula({ linhas: [{ celulas: [nos], codigo: "" }], alinhada: false }, true), lado: !alinhada ? centro : j % 2 ? "left" : "right" })),
    };
    const ultima = i === linhas.length - 1;
    const numero = n.linhas ? n.linhas[i]?.numero : ultima ? n.numero : undefined;
    if (numero !== undefined) {
      const letras = !!n.linhas && n.numero !== undefined;
      const base = letras ? (n.numero as string) : numero;
      daLinha.numero = oNumero(base, numero.slice(base.length), letras && contou ? undefined : marcadorDaEquacao(k, letras || !n.linhas ? undefined : i), c, letras && contou);
      daLinha.escrito = numeroNaEquacao(numero, c.daEquacao);
      contou = true;
    } else if (!i && !n.linhas?.some((x) => x.numero !== undefined) && n.numero === undefined) daLinha.numero = [new Bookmark({ id: marcadorDaConta(k), children: [] })];
    return daLinha;
  });
  return [tabelaDaEquacao(dasLinhas, colunas, espaco, c)];
}

/** O número escrito, "(3)" ou "[3]": o marcador fica só em volta do que o campo conta. */
function oNumero(numero: string, letra: string, marcador: string | undefined, c: ContextoDasEquacoes, repete = false): ParagraphChild[] {
  const [abre, fecha] = numeroNaEquacao("\u0000", c.daEquacao).split("\u0000");
  const campo = campoDoNumero(numero, c, repete);
  return [new TextRun(abre), ...(marcador ? [new Bookmark({ id: marcador, children: campo })] : campo), new TextRun(letra + fecha)];
}

/** A linha do Word na altura da equação: a entrelinha do texto multiplicaria a altura dela. */
const LINHA_SIMPLES = { line: 240, lineRule: LineRuleType.AUTO };
const DA_EQUACAO: ParagrafoDoWord = { alignment: AlignmentType.LEFT, indent: { firstLine: 0, left: 0, right: 0 } };

const paragrafoDeEquacao = (xml: string, lado: "left" | "center" | "right"): string => `<m:oMathPara><m:oMathParaPr><m:jc m:val="${lado}"/></m:oMathParaPr>${xml}</m:oMathPara>`;

function tabelaDaEquacao(linhas: LinhaDaTabela[], colunas: number[], espaco: { antes: number; depois: number }, c: ContextoDasEquacoes, numaCelulaSo = false): Table {
  const tamanho = emPontos(c.forma.texto.tamanho);
  const { numeroNaEsquerda, aEsquerda } = c.daEquacao;
  const largura = twipsDePontos(c.largura);
  const temNumero = linhas.some((l) => l.escrito);
  // Um pouco de folga na estimativa: a célula apertada quebraria a equação no meio.
  const meio = colunas.map((x) => twipsDePontos((x * 1.05 + 0.3) * tamanho));
  const total = meio.reduce((s, x) => s + x, 0);
  const doNumero = temNumero ? twipsDePontos(Math.max(...linhas.map((l) => larguraDoTexto(l.escrito ?? "", c.forma.texto.fonte, tamanho))) + tamanho * 0.8) : 0;
  // R27c: o sinal do fim da demonstração tem a coluna dele, na margem direita; os números recuam a largura dela.
  const doFim = c.fim ? twipsDePontos(larguraDoTexto(c.fim.sinal, c.forma.texto.fonte, tamanho) + tamanho * 0.8) : 0;
  // A célula vazia equilibra as duas pontas: ela fica do lado que tem menos.
  const pesoNaDireita = numeroNaEsquerda ? doFim - doNumero : doNumero + doFim;
  let vazia = aEsquerda ? 0 : Math.abs(pesoNaDireita);
  if (total > largura - doNumero - doFim - vazia) vazia = 0;
  const area = largura - doNumero - doFim - vazia;
  const sobra = area - total;
  const larguras = [...meio];
  if (sobra >= 0) {
    // O bloco da conta fica no centro: o que sobra vai para as colunas das pontas.
    const antes = aEsquerda || larguras.length === 1 ? 0 : Math.round(sobra / 2);
    larguras[0] += antes;
    larguras[larguras.length - 1] += sobra - antes;
  } else larguras.forEach((x, i) => (larguras[i] = Math.floor((x * area) / total)));

  const rows = linhas.map((l, i) => {
    const primeira = i === 0;
    const ultima = i === linhas.length - 1;
    const spacing = { ...LINHA_SIMPLES, before: primeira ? espaco.antes : twipsDePontos(0.2 * tamanho), after: ultima ? espaco.depois : twipsDePontos(0.2 * tamanho) };
    // As contas pequenas ficam inteiras na página; nas maiores, duas linhas de cada lado, como no PDF.
    const presa = !ultima && (linhas.length <= LINHAS_INTEIRAS || primeira || i === linhas.length - 2);
    const celula = (size: number, children: ParagraphChild[], alignment: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT, embaixo = false) =>
      new TableCell({
        width: { size, type: WidthType.DXA },
        borders: SEM_BORDAS,
        margins: { left: 0, right: 0, top: 0, bottom: 0 },
        verticalAlign: embaixo ? VerticalAlign.BOTTOM : VerticalAlign.CENTER,
        children: [new Paragraph({ ...DA_EQUACAO, alignment, spacing, ...(presa ? { keepNext: true } : {}), children })],
      });
    const doMeio = l.celulas.map((x, j) => celula(larguras[j], x.xml ? [c.equacoes.caixa(paragrafoDeEquacao(x.xml, x.lado), x.medida)] : []));
    // O marcador da conta sem número fica na primeira célula.
    const numero = doNumero ? [celula(doNumero, l.numero ?? [], numeroNaEsquerda ? AlignmentType.LEFT : AlignmentType.RIGHT)] : [];
    const ponta = vazia ? [celula(vazia, [])] : [];
    if (!doNumero && l.numero) doMeio[0] = celula(larguras[0], [...l.numero, ...(l.celulas[0].xml ? [c.equacoes.caixa(paragrafoDeEquacao(l.celulas[0].xml, l.celulas[0].lado), l.celulas[0].medida)] : [])]);
    // Numa conta de várias linhas numa célula só, o número fica no meio, e o sinal, na última linha.
    const fim = doFim ? [celula(doFim, ultima ? [sinalNoWord(c.fim!, { text: c.fim!.sinal })] : [], AlignmentType.RIGHT, numaCelulaSo)] : [];
    return new TableRow({ cantSplit: true, children: numeroNaEsquerda ? [...numero, ...(pesoNaDireita > 0 ? ponta : []), ...doMeio, ...(pesoNaDireita > 0 ? [] : ponta), ...fim] : [...ponta, ...doMeio, ...numero, ...fim] });
  });
  const soSeHa = (x: number) => (x ? [x] : []);
  const columnWidths = [
    ...(numeroNaEsquerda ? [...soSeHa(doNumero), ...soSeHa(pesoNaDireita > 0 ? vazia : 0), ...larguras, ...soSeHa(pesoNaDireita > 0 ? 0 : vazia)] : [...soSeHa(vazia), ...larguras, ...soSeHa(doNumero)]),
    ...soSeHa(doFim),
  ];
  return new Table({
    rows,
    width: { size: columnWidths.reduce((s, x) => s + x, 0), type: WidthType.DXA },
    columnWidths,
    layout: TableLayoutType.FIXED,
    margins: { left: 0, right: 0, top: 0, bottom: 0 },
    borders: { ...SEM_BORDAS, insideHorizontal: SEM_FIO, insideVertical: SEM_FIO },
  });
}
