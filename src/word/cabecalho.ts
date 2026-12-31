// O cabeçalho e o rodapé do Word (6b-1a): o número da página, o título curto,
// o sobrenome antes do número (MLA), o título da seção e a imagem de fundo,
// cada seção com os dela (seções.ts diz quais).
//
// Tudo cabe num parágrafo só, para o cabeçalho não crescer e empurrar o texto:
// cada peça no lado dela (à esquerda, no centro, à direita), por tabulações
// quando há mais de um lado. O número numa distância própria da borda da página
// é um recuo do parágrafo (negativo: para dentro da margem). A imagem de fundo
// é uma figura flutuante atrás do texto, ancorada no mesmo parágrafo, como o
// "papel timbrado" que se faz no Word à mão.
//
// O título da seção é o campo STYLEREF do Word, que procura o último título de
// nível 1 ("Título 1") da página ou, sem ele, o de antes: a regra do PDF.

import {
  AlignmentType,
  BuilderElement,
  Footer,
  Header,
  HorizontalPositionRelativeFrom,
  ImageRun,
  NextAttributeComponent,
  PageNumber,
  Paragraph,
  SimpleField,
  Tab,
  TabStopType,
  TextRun,
  TextWrappingType,
  VerticalPositionRelativeFrom,
  XmlComponent,
  type IRunOptions,
  type ParagraphChild,
} from "docx";
import type { FormaResolvida } from "../forma";
import { formaDeitada } from "../forma/pagina-deitada";
import type { LugarDoNumero, ParteDaNumeracao } from "../forma/pagina";
import { marcasDoDestaque } from "./estilos";
import type { imagemNoWord } from "./imagens";
import { meiosPontos, twipsDeCm } from "./medidas";

/** Os nomes dos estilos do cabeçalho e do rodapé, os do Word. */
export const ESTILO_DO_CABECALHO = "Header";
export const ESTILO_DO_RODAPE = "Footer";

/** O título da seção no cabeçalho: o campo (com o título do capítulo como resultado) ou um texto escrito (as referências). */
export type TituloDaSecao = { campo: string } | { texto: string } | { nenhum: true };

/** O que vale para o cabeçalho de todas as seções. */
export interface PaginaDoWord {
  forma: FormaResolvida;
  /** O título curto (vazio quando o cabeçalho não o mostra). */
  curto: string;
  /** O mesmo com a aparência do título do trabalho (R27e-3): o texto na forma do cabeçalho, com os índices e as fórmulas. */
  curtoComAparencia?: (forma: IRunOptions) => ParagraphChild[];
  /** O sobrenome antes do número (MLA); vazio quando não vai. */
  sobrenome: string;
  /** A imagem de fundo que sai no Word (undefined: nenhuma, ou num formato que o Word não aceita). */
  fundo?: NonNullable<ReturnType<typeof imagemNoWord>>;
  /** Algum número fica embaixo (no rodapé): só então as seções levam rodapé. */
  comRodape: boolean;
}

/** O cabeçalho de uma seção. */
export interface CabecalhoDaSecao {
  parte: ParteDaNumeracao;
  /** O número (e o título curto, que anda com ele) aparece. */
  mostra: boolean;
  /** O título da seção, nas seções do texto quando o modelo o pede. */
  secao?: TituloDaSecao;
  /** A imagem de fundo sai nas páginas da seção. */
  fundo: boolean;
  /** As páginas da seção estão deitadas (R26a): o lugar de cada peça se conta na largura da página virada. */
  deitada?: boolean;
}

type Lado = "esquerda" | "centro" | "direita";

/** A instrução do campo do título da seção. `\l`: o último título da página, como o PDF; MERGEFORMAT: o destaque fica ao atualizar. */
export const CAMPO_DO_TITULO_DA_SECAO = 'STYLEREF "Heading 1" \\l \\* MERGEFORMAT';

/** Um campo simples do Word com o resultado já escrito, na forma pedida (o SimpleField da `docx` escreve o resultado sem forma). */
export class CampoComForma extends SimpleField {
  constructor(instrucao: string, resultado: string, run: IRunOptions) {
    super(instrucao);
    (this as unknown as { root: unknown[] }).root.push(new TextRun({ ...run, text: resultado }));
  }
}

/** A instrução de um campo completo do Word (`w:instrText`). */
class InstrucaoDoCampo extends XmlComponent {
  constructor(instrucao: string) {
    super("w:instrText");
    this.root.push(new NextAttributeComponent({ espaco: { key: "xml:space", value: "preserve" } }));
    this.root.push(instrucao);
  }
}

/** Um caractere de campo do Word: o começo, a separação entre a instrução e o resultado, ou o fim. */
const caractereDeCampo = (tipo: "begin" | "separate" | "end") =>
  new TextRun({ children: [new BuilderElement({ name: "w:fldChar", attributes: { tipo: { key: "w:fldCharType", value: tipo } } })] });

/**
 * Um campo completo do Word (começo, instrução, resultado, fim), com a instrução e o
 * resultado na forma pedida. Com `\* CHARFORMAT`, o Word dá ao resultado atualizado
 * (F9) a forma do primeiro caractere da instrução; no campo simples, a instrução não
 * tem forma, e o resultado atualizado perde a dele (R0d-1).
 */
export function campoQueGuardaAForma(instrucao: string, resultado: string, run: IRunOptions): TextRun[] {
  const comAForma = `${instrucao} \\* CHARFORMAT`;
  return [caractereDeCampo("begin"), new TextRun({ ...run, children: [new InstrucaoDoCampo(comAForma)] }), caractereDeCampo("separate"), new TextRun({ ...run, text: resultado }), caractereDeCampo("end")];
}

/** A chave do cabeçalho de uma seção: seções seguidas com a mesma chave usam o mesmo (o "vincular ao anterior" do Word). */
export function chaveDoCabecalho(c: CabecalhoDaSecao): string {
  const secao = !c.secao || "nenhum" in c.secao ? "" : "campo" in c.secao ? "campo" : `texto:${c.secao.texto}`;
  return JSON.stringify([c.parte.parte, c.mostra, secao, c.fundo, !!c.deitada]);
}

/** O cabeçalho e o rodapé de uma seção: o da frente (ímpar) e, em frente e verso, o do verso (par). */
export function cabecalhosDaSecao(p: PaginaDoWord, c: CabecalhoDaSecao): { headers: { default: Header; even?: Header }; footers?: { default: Footer; even?: Footer } } {
  if (c.deitada) p = { ...p, forma: formaDeitada(p.forma) };
  const verso = p.forma.pagina.numeracao.lugarNoVerso;
  const header = (lado: "frente" | "verso") => new Header({ children: [paragrafo(p, c, lado, "alto")] });
  const footer = (lado: "frente" | "verso") => new Footer({ children: [paragrafo(p, c, lado, "pe")] });
  return {
    headers: { default: header("frente"), ...(verso ? { even: header("verso") } : {}) },
    ...(p.comRodape ? { footers: { default: footer("frente"), ...(verso ? { even: footer("verso") } : {}) } } : {}),
  };
}

/** As margens da esquerda e da direita na página (em cm): no verso, em frente e verso, elas trocam de lado. */
function margensDoLado(forma: FormaResolvida, lado: "frente" | "verso") {
  const { margens, invertidasNoVerso } = forma.pagina.impressa;
  return lado === "verso" && invertidasNoVerso ? { esquerda: margens.direita, direita: margens.esquerda } : { esquerda: margens.esquerda, direita: margens.direita };
}

/** O lado de um lugar do número. */
const ladoDoNumero = (l: LugarDoNumero): Lado => (l.lado === "centro" ? "centro" : l.lado);

/** O parágrafo do cabeçalho (em cima) ou do rodapé (embaixo) de uma página. */
function paragrafo(p: PaginaDoWord, c: CabecalhoDaSecao, lado: "frente" | "verso", onde: "alto" | "pe"): Paragraph {
  const forma = p.forma;
  const pagina = forma.pagina;
  const lugar = lado === "verso" && pagina.numeracao.lugarNoVerso ? pagina.numeracao.lugarNoVerso : c.parte.lugar;
  const margens = margensDoLado(forma, lado);
  const largura = pagina.impressa.tamanho.largura;
  const grupos: Record<Lado, ParagraphChild[]> = { esquerda: [], centro: [], direita: [] };
  let recuoEsquerdo = 0;
  let recuoDireito = 0;

  if (c.mostra && lugar.vertical === onde) {
    const tamanho = { size: meiosPontos(pagina.tamanhoDoNumero) };
    const l = ladoDoNumero(lugar);
    // Etapa 3k-1b (MLA): o sobrenome do autor antes do número, do mesmo lado ("Silva 3").
    if (p.sobrenome) grupos[l].push(new TextRun({ text: `${p.sobrenome} `, ...tamanho }));
    grupos[l].push(new TextRun({ children: [PageNumber.CURRENT], ...tamanho }));
    // A distância da lateral (da borda do papel até o número): um recuo a partir da margem.
    if (lugar.distanciaLateral !== "na margem") {
      if (l === "esquerda") recuoEsquerdo = twipsDeCm(lugar.distanciaLateral - margens.esquerda);
      if (l === "direita") recuoDireito = twipsDeCm(lugar.distanciaLateral - margens.direita);
    }
  }

  // O título curto e o título da seção: em cima, à esquerda (ou no centro), com o número.
  const secao = c.secao && !("nenhum" in c.secao) ? c.secao : undefined;
  if (c.mostra && onde === "alto" && (p.curto || secao)) {
    const cab = pagina.cabecalho;
    const run: IRunOptions = { ...marcasDoDestaque(cab.destaque, cab.destaque.maiusculas), size: meiosPontos(cab.tamanho) };
    const l: Lado = cab.centralizado ? "centro" : "esquerda";
    const pecas: ParagraphChild[] = [];
    if (p.curto) pecas.push(...(p.curtoComAparencia?.(run) ?? [new TextRun({ ...run, text: p.curto })]));
    if (secao) {
      // 3n-1a (ideia 21): depois do título curto e de " – ".
      if (p.curto) pecas.push(new TextRun({ ...run, text: " – " }));
      pecas.push("campo" in secao ? new CampoComForma(CAMPO_DO_TITULO_DA_SECAO, secao.campo, run) : new TextRun({ ...run, text: secao.texto }));
    }
    // O título fica antes do número quando os dois estão do mesmo lado.
    grupos[l].unshift(...pecas, ...(grupos[l].length ? [new TextRun({ ...run, text: " " })] : []));
  }

  const fundo = c.fundo && onde === "alto" ? [imagemDeFundo(p, lado)].filter((x): x is ImageRun => !!x) : [];
  const usados = (["esquerda", "centro", "direita"] as Lado[]).filter((l) => grupos[l].length);
  const estilo = onde === "alto" ? ESTILO_DO_CABECALHO : ESTILO_DO_RODAPE;
  const indent = recuoEsquerdo || recuoDireito ? { indent: { left: recuoEsquerdo, right: recuoDireito } } : {};
  if (usados.length <= 1) {
    const l = usados[0] ?? "esquerda";
    const alignment = l === "centro" ? AlignmentType.CENTER : l === "direita" ? AlignmentType.RIGHT : AlignmentType.LEFT;
    return new Paragraph({ style: estilo, alignment, ...indent, children: [...fundo, ...grupos[l]] });
  }
  // Mais de um lado: as tabulações (a posição é medida da margem esquerda da página).
  const textoEmTwips = twipsDeCm(largura - margens.esquerda - margens.direita);
  const tabStops = [
    ...(grupos.centro.length ? [{ type: TabStopType.CENTER, position: twipsDeCm(largura / 2 - margens.esquerda) }] : []),
    ...(grupos.direita.length ? [{ type: TabStopType.RIGHT, position: textoEmTwips - recuoDireito }] : []),
  ];
  const tab = () => new TextRun({ children: [new Tab()] });
  return new Paragraph({
    style: estilo,
    ...indent,
    tabStops,
    children: [
      ...fundo,
      ...grupos.esquerda,
      ...(grupos.centro.length ? [tab(), ...grupos.centro] : []),
      ...(grupos.direita.length ? [tab(), ...grupos.direita] : []),
    ],
  });
}

/** Um centímetro em EMU (a medida das figuras no Word). */
const EMU_POR_CM = 360000;
/** Um centímetro em pixels de 96 por polegada (a medida das figuras na `docx`). */
const PIXELS_POR_CM = 96 / 2.54;

/**
 * A imagem de fundo (3n-1a, ideia 25): atrás do texto, do tamanho do papel ou
 * da área entre as margens (no verso, as margens trocadas), encaixada sem
 * deformar e centralizada, como o PDF ("contain").
 */
function imagemDeFundo(p: PaginaDoWord, lado: "frente" | "verso"): ImageRun | undefined {
  const img = p.fundo;
  if (!img) return undefined;
  const impressa = p.forma.pagina.impressa;
  const { largura, altura } = impressa.tamanho;
  const margens = margensDoLado(p.forma, lado);
  const caixa = p.forma.pagina.fundo.dentroDasMargens
    ? { x: margens.esquerda, y: impressa.margens.superior, l: largura - margens.esquerda - margens.direita, a: altura - impressa.margens.superior - impressa.margens.inferior }
    : { x: 0, y: 0, l: largura, a: altura };
  let { x, y, l, a } = caixa;
  if (img.largura && img.altura) {
    const escala = Math.min(caixa.l / img.largura, caixa.a / img.altura);
    l = img.largura * escala;
    a = img.altura * escala;
    x += (caixa.l - l) / 2;
    y += (caixa.a - a) / 2;
  }
  return new ImageRun({
    type: img.tipo,
    data: img.dados,
    transformation: { width: Math.round(l * PIXELS_POR_CM), height: Math.round(a * PIXELS_POR_CM) },
    altText: { name: "Imagem de fundo", description: "Imagem de fundo", title: "Imagem de fundo" },
    floating: {
      horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: Math.round(x * EMU_POR_CM) },
      verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: Math.round(y * EMU_POR_CM) },
      behindDocument: true,
      allowOverlap: true,
      lockAnchor: true,
      wrap: { type: TextWrappingType.NONE },
    },
  });
}
