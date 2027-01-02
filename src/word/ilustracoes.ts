// As figuras e as tabelas no Word (6b-2a; o PDF: `figuraParaTypst`,
// `tabelaParaTypst` e `identificacao`, typst.ts). O conversor lê só a forma
// resolvida (forma/ilustracoes.ts e forma/tabelas.ts) e a mesma conta dos
// números (modelos/ilustracoes.ts).
//
// - A identificação ("Figura 1 – Título") é a legenda do Word: um parágrafo no
//   estilo "Legenda da ilustração" (ou "Legenda da tabela"), com o rótulo e o
//   número dentro do marcador `_apud_ilustracao_<k>` (o alvo da referência
//   cruzada, corrido.ts) e o número num campo SEQ do rótulo da espécie (SEQ
//   Fotografia, SEQ Mapa), com o número já escrito: o Word não pergunta nada ao
//   abrir, e "Atualizar campos" refaz a conta. Na numeração por capítulo, o
//   número do capítulo é um campo STYLEREF do "Título 1" quando o capítulo é
//   numerado pelo Word; nos outros lugares (antes do primeiro capítulo, num
//   apêndice), ele vai escrito, e o SEQ recomeça no número certo (\r).
// - Em cima ou embaixo da ilustração (3n-2a), com o alinhamento da
//   identificação e o da fonte; o título e a fonte na largura da ilustração
//   (ABNT: recuos dos dois lados, ou só à direita) ou na do texto (APA).
// - A figura: a imagem na largura do Apud (a escolhida, ou a da imagem até a
//   largura do texto, `larguraDaFigura`), dentro da linha, no meio ou à esquerda.
//   Um PDF e um SVG chegam desenhados (6b-1c, R27e-2); o que não se desenhou
//   e uma imagem que falta deixam uma linha no lugar, como o PDF.
// - A figura com partes (R26b): as imagens e as legendas numa tabela sem fios, com as medidas do PDF
//   (forma/figura-com-partes.ts). A letra é texto. As linhas da tabela não se partem nem se separam da fonte.
// - A tabela: a largura de cada coluna (`larguraDasColunas`: fixa, na largura
//   do texto ou "AutoAjuste ao conteúdo"), os fios (`fiosDaTabela`: todos, ou
//   os do IBGE, nas bordas das células, como a prova do Word), as junções, o
//   alinhamento das células, a letra e a entrelinha, o cabeçalho que se repete
//   em cada página. Com a continuidade do IBGE (8.3), o número e o título vão
//   numa linha do cabeçalho que se repete, como no PDF; o "(continua)" não tem
//   recurso no Word e sai simplificado, com a linha na janela Exportar.
// - O que fica junto: a identificação, a imagem e a fonte não se separam
//   ("manter com o próximo"); a linha de cima de uma tabela não se separa da
//   tabela, e a última linha da tabela não se separa da fonte.
// - O espaço antes e depois da ilustração vai no primeiro e no último parágrafo
//   dela; quando a ponta é a própria tabela, num parágrafo de 1 pt (o Word não
//   tem espaço antes de uma tabela, e duas tabelas seguidas se juntariam).

import {
  AlignmentType,
  Bookmark,
  BorderStyle,
  ImageRun,
  LineRuleType,
  Paragraph,
  SimpleField,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TabStopType,
  TextRun,
  UnderlineType,
  VerticalAlign,
  VerticalMergeType,
  WidthType,
  type IParagraphOptions,
  type IRunOptions,
  type ITableOptions,
  type ITableCellBorders,
  type ParagraphChild,
} from "docx";
import { ehCitacao, ehFormula, ehNota, ehTexto, type Algoritmo, type Bloco, type Codigo, type Figura, type FiguraComPartes, type Ilustracao, type Imagem, type Tabela, type Trecho } from "../documento/modelo";
import { alinhamentosPorCelula, chaveDaCelula, juncoesPorCelula, mapaDaGrade } from "../documento/tabela";
import { ESTILO_DO_NUMERO } from "./estilo-do-numero";
import { numerosNoWord, type LugarDoNumero } from "./numeros-da-tabela";
import type { FormaResolvida } from "../forma";
import { larguraDaArea, type FormaDaIlustracao } from "../forma/ilustracoes";
import { emPontos, LINHA_SIMPLES, mesmaMedida, PONTOS_POR_CM, type Destaque } from "../forma/medidas";
import { fiosDaTabela, larguraDasColunas } from "../forma/tabelas";
import { finalQueFalta, semEspacoNoFim } from "../percurso/titulos";
import { arranjoDasPartes } from "../forma/figura-com-partes";
import { letraNaFigura } from "../modelos/partes-da-figura";
import { larguraDaFigura } from "../conversor/elementos";
import { numeroNaForma, type FormaDoNumeroDoTitulo } from "../modelos/algarismos";
import type { NumeroDaIlustracao } from "../modelos/ilustracoes";
import { FIO_DO_TITULO, linhasDoAlgoritmoNoWord } from "./algoritmo";
import { linhasDoAlgoritmo } from "../modelos/algoritmo";
import { linhasDoCodigoNoWord, RESPIRO_DO_FIO } from "./codigo";
import { corrido, marcadorDaIlustracao, marcadorDoNumero, type Escrita } from "./corrido";
import { formulaEmTexto } from "../equacoes/texto";
import { espacoEmTwips, ESTILOS } from "./estilos";
import { imagemNoWord } from "./imagens";
import { larguraDoTexto } from "./largura-do-texto";
import { alinhamento, entrelinha, faltaEmbaixo, meiosPontos, twipsDeCm, twipsDePontos } from "./medidas";
import type { ParagrafoDoWord } from "./secoes";

/** O texto de uma célula, sem as marcas (as citações já montadas), para a largura estimada. */
function textoSimples(trechos: Trecho[], e: Escrita): string {
  return trechos.map((t) => (ehCitacao(t) ? e.citacoes.montada(t.citacao).pedacos.map((p) => p.texto).join("") : ehTexto(t) ? t.texto : ehFormula(t) ? formulaEmTexto(t) : "")).join("");
}

/** O que a ilustração vira no Word: parágrafos e, na tabela, a tabela do Word. */
export type PecaDaIlustracao = ParagrafoDoWord | Table;

/** De onde vem o número do capítulo de uma ilustração, na numeração por capítulo. */
export type CapituloDaIlustracao =
  /** Do "Título 1" de cima, numerado pelo Word (o campo STYLEREF). */
  | "campo"
  /** Escrito: antes do primeiro capítulo ("0"), num apêndice ou anexo ("A"), num capítulo com o número escrito. */
  | "escrito";

export interface ContextoDasIlustracoes {
  forma: FormaResolvida;
  escrita: Escrita;
  imagens: Map<string, Imagem>;
  /** O número de cada figura e tabela (modelos/ilustracoes.ts). */
  numeros: Map<Ilustracao, NumeroDaIlustracao>;
  /** A posição de cada uma na ordem do texto, a partir de 1 (o marcador da referência cruzada). */
  ordem: Map<Ilustracao, number>;
  /** As que alguém aponta com "só o número" (R23): o número ganha um marcador só dele. */
  soPeloNumero: ReadonlySet<Bloco>;
  /** As linhas de cada código (R27d-1) e de cada algoritmo que alguém aponta. */
  linhasApontadas: ReadonlyMap<Codigo | Algoritmo, ReadonlySet<number>>;
  /** Na numeração por capítulo, de onde vem o número do capítulo de cada uma (sem ela, vazio). */
  capitulos: Map<Ilustracao, CapituloDaIlustracao>;
  /** As que a conta do Word não numeraria certo, porque saem fora da ordem do texto (R27o-7): o campo delas diz o número. */
  foraDaConta: ReadonlySet<Bloco>;
  /** Quantos títulos há logo acima de cada tabela (R27o-7): eles ficam na página dela. */
  titulosAntes: ReadonlyMap<Bloco, number>;
}

/** O espaço entre duas legendas, na lista delas (R27o-7): uma linha em branco do texto, metade de cada uma. */
const ENTRE_AS_LEGENDAS = { linhas: 0.5 };
const SEM_ESPACO = { linhas: 0 };

/** A forma do número no campo SEQ. */
const NO_CAMPO: Record<FormaDoNumeroDoTitulo, string> = { arábicos: "ARABIC", romanos: "ROMAN", letras: "ALPHABETIC" };

/** Pixels (a 96 por polegada, a medida das imagens no Word) de um centímetro. */
const PIXELS_POR_CM = 96 / 2.54;

/** A borda de meio ponto do Word, e nenhuma. */
const FIO = { style: BorderStyle.SINGLE, size: 4, color: "auto" } as const;
const SEM_FIO = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;
const SEM_BORDAS: ITableCellBorders = { top: SEM_FIO, bottom: SEM_FIO, left: SEM_FIO, right: SEM_FIO };

/**
 * O nome da sequência do Word de um rótulo ("Figura", "Fotografia"): o rótulo,
 * com o que não é letra, algarismo ou "_" trocado por "_" (o campo SEQ não
 * aceita espaço no nome).
 */
export const sequenciaDoRotulo = (rotulo: string): string => rotulo.trim().replace(/[^\p{L}\p{N}_]+/gu, "_") || "Figura";

/** A escrita sem os termos do índice remissivo: a identificação, a fonte e a nota ficam fora do índice, como no PDF (`textosDoIndice`, 6b-2b). */
const semTermos = (e: Escrita): Escrita => (e.termos ? { ...e, termos: undefined } : e);

/** As marcas de um destaque, todas escritas (para valer por cima do estilo da legenda). */
function destaqueEscrito(d: Destaque): IRunOptions {
  return {
    bold: d.negrito,
    italics: d.italico,
    underline: { type: d.sublinhado ? UnderlineType.SINGLE : UnderlineType.NONE },
  };
}

/** Sem destaque nenhum, escrito (o separador entre o número e o título, como no PDF). */
const SEM_DESTAQUE: IRunOptions = { bold: false, italics: false, underline: { type: UnderlineType.NONE } };

/** Um texto sem nada escrito (só espaços ou vazio). */
const temTexto = (trechos: Trecho[] | undefined): boolean => !!trechos?.some((t) => !ehTexto(t) || t.texto.trim());

/** O espaço de 0,3 da letra (em twips), entre a imagem ou o último fio e o rodapé, como no PDF. */
const respiro = (tamanho: number): number => twipsDePontos(0.3 * tamanho);

/**
 * O rótulo e o número ("Figura 1", "Figura 2.1"), dentro do marcador da
 * referência cruzada: o número num campo SEQ do rótulo, com o resultado já
 * escrito; na numeração por capítulo, o capítulo (o campo STYLEREF ou escrito),
 * o ponto e o SEQ que recomeça a cada "Título 1" (ou no número certo, \r).
 */
function numeroDaLegenda(b: Ilustracao, c: ContextoDasIlustracoes): ParagraphChild {
  const n = c.numeros.get(b)!;
  const seq = sequenciaDoRotulo(n.rotulo);
  const capitulo = c.capitulos.get(b);
  const filhos: ParagraphChild[] = [];
  // R27o-7: o número em romanos ou em letras; o resultado do campo é o que o Word escreveria.
  const campo = `SEQ ${seq} \\* ${NO_CAMPO[n.forma ?? "arábicos"]}`;
  const oNumero = numeroNaForma(n.numero, n.forma ?? "arábicos");
  const escrito = c.foraDaConta.has(b) ? ` \\r ${n.numero}` : "";
  if (!capitulo) {
    filhos.push(new SimpleField(`${campo}${escrito}`, oNumero));
  } else {
    const prefixo = n.numeroEscrito.slice(0, n.numeroEscrito.lastIndexOf("."));
    filhos.push(capitulo === "campo" ? new SimpleField("STYLEREF 1 \\s", prefixo) : new TextRun(prefixo), new TextRun("."));
    filhos.push(new SimpleField(capitulo === "campo" && !escrito ? `${campo} \\s 1` : `${campo} \\r ${n.numero}`, oNumero));
  }
  const k = c.ordem.get(b)!;
  const numero = c.soPeloNumero.has(b) ? [new Bookmark({ id: marcadorDoNumero(k), children: filhos })] : filhos;
  return new Bookmark({ id: marcadorDaIlustracao(k), children: [new TextRun(`${n.rotulo} `), ...numero] });
}

/** Os recuos que deixam um parágrafo na largura da ilustração (ABNT): a sobra dos dois lados (no meio) ou à direita. */
function naLargura(larguraCm: number | undefined, f: FormaDaIlustracao, c: ContextoDasIlustracoes, texto: number): ParagrafoDoWord {
  if (larguraCm === undefined || !c.forma.ilustracoes.naLarguraDaIlustracao || larguraCm >= texto - 0.005) return {};
  const sobra = twipsDeCm(texto - larguraCm);
  return { indent: { firstLine: 0, ...(f.centralizada ? { left: Math.round(sobra / 2), right: sobra - Math.round(sobra / 2) } : { left: 0, right: sobra }) } };
}

/** A legenda na largura da ilustração: o recuo das linhas de baixo do título (R27o-3) se soma ao da largura. */
function legendaComRecuos(legenda: ParagrafoDoWord, recuos: ParagrafoDoWord): ParagrafoDoWord {
  const { hanging } = legenda.indent ?? {};
  if (!hanging) return { ...legenda, ...recuos };
  return { ...legenda, indent: { hanging, left: Number(recuos.indent?.left ?? 0) + Number(hanging), ...(recuos.indent?.right ? { right: recuos.indent.right } : {}) } };
}

/** O alinhamento de um parágrafo, só quando não é o do estilo. */
const alinhado = (nome: string, doEstilo: string): ParagrafoDoWord => (nome === doEstilo ? {} : { alignment: alinhamento(nome) });

/**
 * A identificação: "Figura 1 – Título" numa linha só, ou "Figura 1" e o título
 * na linha de baixo (APA, uma quebra de linha no mesmo parágrafo, para a lista
 * achar a legenda inteira). O número leva o destaque do estilo da legenda; o
 * título, o dele; o separador, nenhum.
 */
function legenda(b: Ilustracao, f: FormaDaIlustracao, c: ContextoDasIlustracoes, titulo: ParagraphChild[]): ParagrafoDoWord {
  const il = c.forma.ilustracoes;
  const n = c.numeros.get(b)!;
  const estilo = n.lista === "tabelas" ? ESTILOS.legendaDaTabela : ESTILOS.legendaDaIlustracao;
  const depois: ParagraphChild[] = !titulo.length ? [] : il.tituloNaLinhaDeBaixo ? [new TextRun({ break: 1 }), ...titulo] : [new TextRun({ text: il.separador, ...SEM_DESTAQUE }), ...titulo];
  // R27o-3: as linhas de baixo sob a primeira letra do título (na identificação centralizada não há esse lugar).
  const prefixo = il.linhasSobOTitulo && f.legenda.alinhamentoDaIdentificacao === "à esquerda" && titulo.length ? twipsDePontos(larguraDoTexto(`${n.rotulo} ${n.numeroEscrito}`, c.forma.texto.fonte, emPontos(c.forma.texto.tamanho), il.destaqueDoNumero.negrito) + larguraDoTexto(il.separador, c.forma.texto.fonte, emPontos(c.forma.texto.tamanho))) : 0;
  return { style: estilo, ...alinhado(f.legenda.alinhamentoDaIdentificacao, il.legenda.alinhamentoDaIdentificacao), ...(prefixo ? { indent: { left: prefixo, hanging: prefixo } } : {}), children: [numeroDaLegenda(b, c), ...depois] };
}

/** O título da identificação, com o destaque dele (escrito por cima do destaque do número, que é o do estilo). */
const tituloDaLegenda = (b: Ilustracao, c: ContextoDasIlustracoes): ParagraphChild[] =>
  temTexto(b.titulo) ? corrido(c.forma.ilustracoes.notaNoTitulo ? semEspacoNoFim(b.titulo) : b.titulo, semTermos(c.escrita), destaqueEscrito(c.forma.ilustracoes.destaqueDoTitulo)) : [];

/**
 * A fonte e a nota, embaixo: "Fonte: ..." e depois a nota, ou "Nota. ... Fonte"
 * (a fonte dentro da nota, APA), na letra e na entrelinha do rodapé, cada uma
 * com o respiro de cima.
 */
function rodape(b: Ilustracao, f: FormaDaIlustracao, c: ContextoDasIlustracoes): Rodape {
  const il = c.forma.ilustracoes;
  const fonte: ParagraphChild[] = b.fontePropria ? (il.fonteSua ? [new TextRun(il.fonteSua)] : []) : temTexto(b.fonte) ? corrido(b.fonte, semTermos(c.escrita)) : [];
  const nota: ParagraphChild[] = b.nota && temTexto(b.nota) ? corrido(b.nota, semTermos(c.escrita)) : [];
  const paragrafo = (filhos: ParagraphChild[]): ParagrafoDoWord => ({
    style: ESTILOS.fonteDaIlustracao,
    ...alinhado(f.legenda.alinhamentoDaFonte, il.legenda.alinhamentoDaFonte),
    spacing: { before: respiro(emPontos(il.tamanhoDoRodape)) },
    children: filhos,
  });
  const juntas = [...nota, ...(nota.length && fonte.length ? [new TextRun(" ")] : []), ...fonte];
  // O rótulo da nota pode ser nenhum (R27o-7): ela começa direto no texto dela.
  const comORotulo = il.rotuloDaNota ? [new TextRun({ text: il.rotuloDaNota, ...destaqueEscrito(il.destaqueDoRotuloDaNota) }), new TextRun(" "), ...juntas] : juntas;
  const notaInteira = !il.fonteDentroDaNota ? nota : juntas.length ? comORotulo : [];
  // O rótulo entra como texto antes da fonte: a chamada sobrescrita cola nele ("Fonte:¹"), como no PDF (6c).
  const comRotulo = !b.fontePropria && temTexto(b.fonte) ? corrido([{ texto: `${il.rotuloDaFonte} ` }, ...b.fonte], semTermos(c.escrita)) : [new TextRun(`${il.rotuloDaFonte} `), ...fonte];
  return {
    abaixo: [...(fonte.length && !il.fonteDentroDaNota ? [paragrafo(comRotulo)] : []), ...(notaInteira.length && !il.notaNoTitulo ? [paragrafo(notaInteira)] : [])],
    corrida: il.notaNoTitulo ? notaInteira : [],
  };
}

/** A fonte e a nota de uma ilustração: o que vai embaixo e, na legenda corrida (R27o-7), a nota que segue o título. */
interface Rodape {
  abaixo: ParagrafoDoWord[];
  corrida: ParagraphChild[];
}

/**
 * A legenda com a nota na mesma linha (R27o-7): "Fig. 1 | Título. A nota segue aqui". A nota é um parágrafo depois da legenda, e a marca
 * de fim da legenda fica escondida (o "separador de estilo" do Word, como nos títulos que correm no parágrafo): as listas leem só a
 * legenda. O ponto que falta ao título vai na nota, com o destaque dele.
 */
function comANotaCorrida(b: Ilustracao, daLegenda: ParagrafoDoWord, corrida: ParagraphChild[], c: ContextoDasIlustracoes): ParagrafoDoWord[] {
  if (!corrida.length) return [daLegenda];
  const il = c.forma.ilustracoes;
  const temTitulo = temTexto(b.titulo);
  const final = temTitulo ? finalQueFalta(b.titulo, ".") : "";
  const antes = temTitulo ? [...(final ? [new TextRun({ text: final, ...destaqueEscrito(il.destaqueDoTitulo) })] : []), new TextRun(" ")] : il.tituloNaLinhaDeBaixo ? [new TextRun({ break: 1 })] : [new TextRun(il.separador)];
  const { before, after, ...linha } = daLegenda.spacing ?? {};
  const { alignment, indent } = daLegenda;
  return [
    { ...daLegenda, run: { vanish: true, specVanish: true }, spacing: { ...linha, ...(before === undefined ? {} : { before }), after: 0 } },
    { style: ESTILOS.notaCorrida, ...(alignment ? { alignment } : {}), ...(indent ? { indent } : {}), spacing: { ...linha, before: 0, ...(after === undefined ? {} : { after }) }, children: [...antes, ...corrida] },
  ];
}

/** O parágrafo de 1 pt que leva o espaço antes ou depois de uma tabela na ponta da ilustração. */
export const espacador = (antes: number, depois: number, comOProximo: boolean): ParagrafoDoWord => ({
  style: ESTILOS.imagem,
  spacing: { before: antes, after: depois, line: 20, lineRule: LineRuleType.EXACT },
  ...(comOProximo ? { keepNext: true } : {}),
  children: [],
});

/**
 * O espaço antes e depois da ilustração e o que fica junto: o primeiro e o
 * último parágrafo levam o espaço (a tabela na ponta ganha o parágrafo de 1 pt)
 * e cada parágrafo antes do último fica com o próximo. `soltas`: as linhas de um código, que dizem elas mesmas quem fica junto.
 */
function arrumar(pecas: PecaDaIlustracao[], f: FormaDaIlustracao, c: ContextoDasIlustracoes, soltas: readonly PecaDaIlustracao[] = []): PecaDaIlustracao[] {
  const antes = espacoEmTwips(f.espacoAntes, c.forma);
  const depois = espacoEmTwips(f.espacoDepois, c.forma);
  const saida = [...pecas];
  if (saida[0] instanceof Table) saida.unshift(espacador(antes, 0, true));
  else (saida[0] as ParagrafoDoWord).spacing = { ...(saida[0] as ParagrafoDoWord).spacing, before: ((saida[0] as ParagrafoDoWord).spacing?.before ?? 0) + antes };
  const ultima = saida[saida.length - 1];
  // R0d-1: o espaço que falta no Word embaixo da ilustração. O PDF põe a entrelinha do texto embaixo dela (e a do
  // rodapé em cima da fonte e da nota); o Word põe a do rodapé embaixo da última linha (e nada embaixo da imagem).
  // Na tabela na ponta, não: as linhas dela saem um pouco mais altas no Word, e a medida bate melhor sem ele.
  if (ultima instanceof Table) saida.push(espacador(0, depois, false));
  else ultima.spacing = { ...ultima.spacing, after: (ultima.spacing?.after ?? 0) + depois + faltaEmbaixo(c.forma) };
  saida.forEach((p, k) => {
    if (!(p instanceof Table) && k < saida.length - 1 && !soltas.includes(p)) p.keepNext = true;
  });
  return saida;
}

/** A altura de um texto quebrado por palavra, em pontos. O Word não a diz: ela é estimada pela largura das letras. */
const alturaQuebrada = (fonte: string) => (texto: string, largura: number, tamanho: number, entrelinha: number) => {
  const medir = (t: string) => larguraDoTexto(t, fonte, tamanho) * 1.02;
  const branco = medir(" ");
  let linhas = 1;
  let naLinha = 0;
  for (const palavra of texto.split(/\s+/).filter(Boolean)) {
    const dela = medir(palavra);
    if (naLinha && naLinha + branco + dela > largura) {
      linhas++;
      naLinha = 0;
    }
    // A palavra maior que a linha se parte.
    linhas += Math.max(0, Math.ceil(dela / Math.max(largura, tamanho)) - 1);
    naLinha += (naLinha ? branco : 0) + dela;
  }
  return linhas * tamanho * LINHA_SIMPLES * entrelinha;
};

/**
 * A figura que tem a página só para ela (a da folha deitada, ou a do fim de um trabalho em duas colunas) cabe nela com a legenda e a fonte (R27q).
 * O modelo guarda uma medida fixa para as duas (`DA_LEGENDA`), que não chega para uma legenda de duas linhas em espaço duplo (APA): no
 * Word, a legenda ficava sozinha numa página, e a imagem ia para a outra. Se não cabe, sai primeiro o espaço antes dela, que no alto da
 * página o PDF também não põe; se ainda não cabe, a imagem diminui só o que falta, até a metade: se nem assim cabe (um título
 * enorme embaixo de uma imagem estreita), ela fica como estava. Devolve a largura da imagem e se o espaço sai.
 */
function naPaginaDela(b: Figura, f: FormaDaIlustracao, c: ContextoDasIlustracoes, imagem: Imagem | undefined, larguraCm: number, area: number): { larguraCm: number; semEspacoAntes: boolean } {
  const { forma } = c;
  const il = forma.ilustracoes;
  if (il.alturaDaFigura === undefined || !imagem?.largura || !imagem.altura) return { larguraCm, semEspacoAntes: false };
  const { tamanho: papel, margens } = forma.pagina.impressa;
  const altura = alturaQuebrada(forma.texto.fonte);
  const doTexto = emPontos(forma.texto.tamanho);
  const doRodape = emPontos(il.tamanhoDoRodape);
  const escrito = (trechos: Trecho[] | undefined) => (temTexto(trechos) ? textoSimples(trechos!, c.escrita) : "");
  const n = c.numeros.get(b)!;
  const rotulo = `${n.rotulo} ${n.numeroEscrito}`;
  const titulo = escrito(b.titulo);
  const fonte = b.fontePropria ? (il.fonteSua ?? "") : escrito(b.fonte);
  const nota = escrito(b.nota);
  const daLegenda = il.tituloNaLinhaDeBaixo && titulo ? [rotulo, titulo] : [`${rotulo}${il.separador}${titulo}${il.notaNoTitulo ? ` ${nota}` : ""}`];
  const embaixo = il.fonteDentroDaNota ? [`${il.rotuloDaNota} ${nota} ${fonte}`].filter(() => nota || fonte) : [fonte && `${il.rotuloDaFonte} ${fonte}`, il.notaNoTitulo ? "" : nota].filter(Boolean);
  // Os respiros, e uma folga de meia linha: a linha da imagem no Word leva também o pé da letra.
  let fixos = 0.8 * doTexto + embaixo.length * 0.3 * doRodape;
  if (!c.escrita.notas.fim)
    for (const trecho of [...(b.titulo ?? []), ...(b.fonte ?? []), ...(b.nota ?? [])])
      if (ehNota(trecho)) fixos += altura(textoSimples(trecho.nota.trechos, c.escrita), area * PONTOS_POR_CM, emPontos(forma.notas.tamanho), forma.notas.entrelinha);
  /** O que sobra para a imagem, com a legenda na largura dela quando a norma manda. */
  const livreCom = (cm: number) => {
    const largura = (il.naLarguraDaIlustracao ? cm : area) * PONTOS_POR_CM;
    let textos = fixos;
    for (const linha of daLegenda) textos += altura(linha, largura, doTexto, il.entrelinhaDaIdentificacao);
    for (const linha of embaixo) textos += altura(linha, largura, doRodape, il.entrelinhaDoRodape);
    return (papel.altura - margens.superior - margens.inferior) * PONTOS_POR_CM - textos;
  };
  const alturaCom = (cm: number) => ((cm * imagem.altura!) / imagem.largura!) * PONTOS_POR_CM;
  const semEspacoAntes = alturaCom(larguraCm) + espacoEmTwips(f.espacoAntes, forma) / 20 > livreCom(larguraCm);
  // A maior que cabe: mais estreita, a legenda pode ganhar linhas, então cada largura se confere de novo.
  for (let parte = 100; parte >= 50; parte--) {
    const cabe = (larguraCm * parte) / 100;
    if (alturaCom(cabe) <= livreCom(cabe)) return { larguraCm: cabe, semEspacoAntes };
  }
  return { larguraCm, semEspacoAntes: false };
}

/** A figura: a identificação, a imagem e a fonte, na ordem do modelo. */
export function figuraNoWord(b: Figura, c: ContextoDasIlustracoes): PecaDaIlustracao[] {
  const f = c.forma.ilustracoes.doBloco(b);
  if (b.partes) return figuraComPartesNoWord(b, f, c);
  const imagem = c.imagens.get(b.imagem);
  const area = larguraDaArea(b, c.forma);
  const porcentagem = larguraDaFigura(b, imagem, c.forma);
  const { larguraCm, semEspacoAntes } = naPaginaDela(b, f, c, imagem, (area * porcentagem) / 100, area);
  const noLugar = semEspacoAntes ? { ...f, espacoAntes: SEM_ESPACO } : f;
  // A ordem das citações e das notas é a da leitura: o título, a fonte, a nota (textosDosBlocos).
  const titulo = tituloDaLegenda(b, c);
  const embaixo = rodape(b, f, c);
  const recuos = naLargura(larguraCm, f, c, area);
  const daLegenda = legendaComRecuos(legenda(b, f, c, titulo), recuos);
  const daImagem: ParagrafoDoWord = { style: ESTILOS.imagem, alignment: f.centralizada ? AlignmentType.CENTER : AlignmentType.LEFT, children: imagemDaFigura(imagem, larguraCm, c) };
  const rodapes = embaixo.abaixo.map((p) => ({ ...p, ...recuos }));
  if (f.legenda.identificacaoEmbaixo) {
    daLegenda.spacing = { ...daLegenda.spacing, before: respiro(emPontos(c.forma.texto.tamanho)) };
    return arrumar([daImagem, ...comANotaCorrida(b, daLegenda, embaixo.corrida, c), ...rodapes], noLugar, c);
  }
  return arrumar([...comANotaCorrida(b, daLegenda, embaixo.corrida, c), daImagem, ...rodapes], noLugar, c);
}

/** O código de programação (R27d-1; codigo.ts): a identificação, as linhas entre dois fios e a fonte, na largura de onde ele fica. */
export function codigoNoWord(b: Codigo, c: ContextoDasIlustracoes): PecaDaIlustracao[] {
  const f = c.forma.ilustracoes.doBloco(b);
  const titulo = tituloDaLegenda(b, c);
  const embaixo = rodape(b, f, c);
  const daLegenda = legenda(b, f, c, titulo);
  const { identificacaoEmbaixo } = f.legenda;
  const linhas = linhasDoCodigoNoWord(b, {
    k: c.ordem.get(b)!,
    forma: c.forma,
    largura: larguraDaArea(b, c.forma) * PONTOS_POR_CM,
    presoEmbaixo: embaixo.abaixo.length > 0 || identificacaoEmbaixo,
    apontadas: c.linhasApontadas.get(b),
  });
  const pecas = linhas instanceof Table ? [linhas] : linhas;
  // O espaço entre a legenda e o fio de cima: a borda de um parágrafo sobe para dentro da linha de cima dele.
  if (!(linhas instanceof Table)) linhas[0].spacing = { ...linhas[0].spacing, before: twipsDePontos(RESPIRO_DO_FIO) };
  if (!(linhas instanceof Table)) linhas[linhas.length - 1].spacing = { ...linhas[linhas.length - 1].spacing, after: twipsDePontos(RESPIRO_DO_FIO) };
  if (identificacaoEmbaixo) {
    daLegenda.spacing = { ...daLegenda.spacing, before: respiro(emPontos(c.forma.texto.tamanho)) };
    return arrumar([...pecas, ...comANotaCorrida(b, daLegenda, embaixo.corrida, c), ...embaixo.abaixo], f, c, pecas);
  }
  return arrumar([...comANotaCorrida(b, daLegenda, embaixo.corrida, c), ...pecas, ...embaixo.abaixo], f, c, pecas);
}

/** O algoritmo (R27d-2; algoritmo.ts): a identificação entre dois fios, as linhas e a fonte. Com a identificação embaixo, só as linhas têm fios. */
export function algoritmoNoWord(b: Algoritmo, c: ContextoDasIlustracoes): PecaDaIlustracao[] {
  const f = c.forma.ilustracoes.doBloco(b);
  // A ordem das citações é a da leitura: o título, as linhas, a fonte.
  const titulo = tituloDaLegenda(b, c);
  const linhas = linhasDoAlgoritmo(b, c.forma.modelo);
  const corpos = linhas.map((l) => corrido(l.trechos, c.escrita));
  const embaixo = rodape(b, f, c);
  const daLegenda = legenda(b, f, c, titulo);
  const { identificacaoEmbaixo } = f.legenda;
  const tabela = linhasDoAlgoritmoNoWord({
    k: c.ordem.get(b)!,
    linhas,
    corpos,
    semNumeros: !!b.semNumeros,
    forma: c.forma,
    largura: larguraDaArea(b, c.forma) * PONTOS_POR_CM,
    presoEmbaixo: embaixo.abaixo.length > 0 || identificacaoEmbaixo,
    apontadas: c.linhasApontadas.get(b),
  });
  if (identificacaoEmbaixo) {
    daLegenda.spacing = { ...daLegenda.spacing, before: respiro(emPontos(c.forma.texto.tamanho)) };
    return arrumar([tabela, ...comANotaCorrida(b, daLegenda, embaixo.corrida, c), ...embaixo.abaixo], f, c);
  }
  const [primeira, ...resto] = comANotaCorrida(b, daLegenda, embaixo.corrida, c);
  return arrumar([{ ...primeira, border: { top: FIO_DO_TITULO } }, ...resto.map((p) => ({ ...p, border: { top: FIO_DO_TITULO } })), tabela, ...embaixo.abaixo], f, c);
}

/** A figura com partes (R26b): a identificação, as imagens com as legendas numa tabela sem fios, e a fonte. */
function figuraComPartesNoWord(b: FiguraComPartes, f: FormaDaIlustracao, c: ContextoDasIlustracoes): PecaDaIlustracao[] {
  const il = c.forma.ilustracoes;
  // A ordem das citações e das notas é a da leitura: o título, as legendas, a fonte, a nota (textosDosBlocos).
  const titulo = tituloDaLegenda(b, c);
  const legendas = legendasDasPartes(b, c);
  const embaixo = rodape(b, f, c);
  const imagens = b.partes.map((p) => c.imagens.get(p.imagem));
  const arranjo = arranjoDasPartes(b, imagens, c.forma);
  const { colunas } = arranjo;
  const recuos = naLargura(arranjo.largura, f, c, larguraDaArea(b, c.forma));
  const daLegenda = legendaComRecuos(legenda(b, f, c, titulo), recuos);
  const rodapes = embaixo.abaixo.map((p) => ({ ...p, ...recuos }));
  // O que vem embaixo da tabela segura a última linha dela; sem nada embaixo, ela não se prende ao texto seguinte.
  const temEmbaixo = rodapes.length > 0 || f.legenda.identificacaoEmbaixo;

  // O vão entre as colunas são as margens das células: metade de cada lado, e nenhuma nas pontas.
  const vao = twipsDeCm(arranjo.vao);
  const esquerda = (k: number) => (k > 0 ? Math.round(vao / 2) : 0);
  const direita = (k: number) => (k < colunas - 1 ? vao - Math.round(vao / 2) : 0);
  const larguras = Array.from({ length: colunas }, (_, k) => twipsDeCm(arranjo.coluna) + esquerda(k) + direita(k));
  const linhas: TableRow[] = [];
  const total = Math.ceil(b.partes.length / colunas);
  for (let l = 0; l < total; l++) {
    const linha = (filhos: (i: number) => ParagraphChild[], style: string, vertical: "bottom" | "top", espaco: { before?: number; after?: number }, comOProximo: boolean) =>
      new TableRow({
        cantSplit: true,
        children: larguras.map((largura, k) => {
          const i = l * colunas + k;
          return new TableCell({
            width: { size: largura, type: WidthType.DXA },
            borders: SEM_BORDAS,
            margins: { left: esquerda(k), right: direita(k), top: 0, bottom: 0 },
            verticalAlign: vertical === "bottom" ? VerticalAlign.BOTTOM : VerticalAlign.TOP,
            children: [new Paragraph({ style, alignment: AlignmentType.CENTER, spacing: espaco, ...(comOProximo ? { keepNext: true } : {}), children: i < b.partes.length ? filhos(i) : [] })],
          });
        }),
      });
    const ultima = l === total - 1;
    const entreAsLinhas = ultima ? 0 : twipsDeCm(arranjo.entreAsLinhas);
    const respiroDaLegenda = respiro(emPontos(il.tamanhoDoRodape));
    const dasImagens = (after: number, comOProximo: boolean) =>
      linha((i) => imagemDaFigura(imagens[i], arranjo.imagem, c, textoAlternativo(b, i, c)), ESTILOS.imagem, "bottom", { after }, comOProximo);
    const dasLegendas = (espaco: { before?: number; after?: number }, comOProximo: boolean) => linha((i) => legendas[i], ESTILOS.fonteDaIlustracao, "top", espaco, comOProximo);
    const presa = !ultima || temEmbaixo;
    if (il.partes.emCima) linhas.push(dasLegendas({ before: 0, after: respiroDaLegenda }, true), dasImagens(entreAsLinhas, presa));
    else linhas.push(dasImagens(0, true), dasLegendas({ before: respiroDaLegenda, after: entreAsLinhas }, presa));
  }
  const tabela = new Table({
    rows: linhas,
    width: { size: larguras.reduce((a, x) => a + x, 0), type: WidthType.DXA },
    columnWidths: larguras,
    layout: TableLayoutType.FIXED,
    alignment: f.centralizada ? AlignmentType.CENTER : AlignmentType.LEFT,
    margins: { left: 0, right: 0, top: 0, bottom: 0 },
    borders: { ...SEM_BORDAS, insideHorizontal: SEM_FIO, insideVertical: SEM_FIO },
  });
  if (f.legenda.identificacaoEmbaixo) {
    daLegenda.spacing = { ...daLegenda.spacing, before: respiro(emPontos(c.forma.texto.tamanho)) };
    return arrumar([tabela, ...comANotaCorrida(b, daLegenda, embaixo.corrida, c), ...rodapes], f, c);
  }
  return arrumar([...comANotaCorrida(b, daLegenda, embaixo.corrida, c), tabela, ...rodapes], f, c);
}

/** A letra e a legenda de cada parte. */
const legendasDasPartes = (b: FiguraComPartes, c: ContextoDasIlustracoes): ParagraphChild[][] =>
  b.partes.map((p, i) => [new TextRun(letraNaFigura(c.forma.ilustracoes.partes, i)), ...(p.legenda && temTexto(p.legenda) ? [new TextRun(" "), ...corrido(p.legenda, semTermos(c.escrita))] : [])]);

/** A figura que sai no fim do trabalho só com a legenda (R27o-7): o número, o título, a legenda de cada parte, a fonte e a nota, à esquerda. */
export function legendaSozinhaNoWord(b: Figura, c: ContextoDasIlustracoes): PecaDaIlustracao[] {
  const daFigura = c.forma.ilustracoes.doBloco(b);
  const f: FormaDaIlustracao = { ...daFigura, espacoAntes: ENTRE_AS_LEGENDAS, espacoDepois: ENTRE_AS_LEGENDAS, legenda: { identificacaoEmbaixo: false, alinhamentoDaIdentificacao: "à esquerda", alinhamentoDaFonte: "à esquerda" } };
  const titulo = tituloDaLegenda(b, c);
  const partes = b.partes ? legendasDasPartes(b, c).filter((_, i) => temTexto(b.partes[i].legenda)) : [];
  const embaixo = rodape(b, f, c);
  const daParte = (children: ParagraphChild[]): ParagrafoDoWord => ({ style: ESTILOS.notaCorrida, alignment: AlignmentType.LEFT, children });
  return arrumar([...comANotaCorrida(b, legenda(b, f, c, titulo), embaixo.corrida, c), ...partes.map(daParte), ...embaixo.abaixo], f, c);
}

/** O texto alternativo de uma parte: a letra e a legenda dela. */
const textoAlternativo = (b: FiguraComPartes, i: number, c: ContextoDasIlustracoes): string =>
  `${letraNaFigura(c.forma.ilustracoes.partes, i)} ${textoSimples(b.partes[i].legenda ?? [], c.escrita)}`.trim();

/** A imagem da figura, dentro da linha, na largura dela; sem a imagem (ou num formato que o Word não aceita), uma linha no lugar. */
function imagemDaFigura(imagem: Imagem | undefined, larguraCm: number, c: ContextoDasIlustracoes, alternativo?: string): ParagraphChild[] {
  const noWord = imagem && imagemNoWord(imagem);
  if (!noWord) {
    // Um PDF e um SVG chegam desenhados (exportar/pdfs-desenhados.ts): se um chega como veio, ele não se desenhou.
    const aviso = !imagem ? "Imagem não encontrada no arquivo" : `Não foi possível desenhar ${imagem.formato === "pdf" ? "este PDF" : imagem.formato === "svg" ? "este SVG" : "esta imagem"}`;
    return [new TextRun({ text: aviso, size: meiosPontos(c.forma.ilustracoes.tamanhoDoRodape) })];
  }
  const largura = Math.round(larguraCm * PIXELS_POR_CM);
  const altura = noWord.largura && noWord.altura ? Math.round((largura * noWord.altura) / noWord.largura) : Math.round(largura * 0.75);
  const nome = alternativo ?? (imagem!.nome?.trim() || "Figura");
  return [new ImageRun({ type: noWord.tipo, data: noWord.dados, transformation: { width: largura, height: altura }, altText: { name: nome, description: nome, title: nome } })];
}

/** O alinhamento de uma célula pelo nome do modelo ("à esquerda", "centralizado", "à direita", "pela vírgula"). */
const DA_CELULA: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  "à esquerda": AlignmentType.LEFT,
  centralizado: AlignmentType.CENTER,
  "à direita": AlignmentType.RIGHT,
  // Quem alinha é o recuo ou a tabulação (numeros-da-tabela.ts): sem eles, a célula fica no centro.
  "pela vírgula": AlignmentType.CENTER,
};

/**
 * A tabela (e o quadro feito como tabela, 3l-1): a identificação em cima ou
 * embaixo, a grade e a fonte. Com a continuidade do IBGE e a identificação em
 * cima, a identificação vai na primeira linha do cabeçalho que se repete, sem
 * fios, e a fonte na última linha, também sem fios (as duas na largura da
 * tabela, como no PDF).
 */
export function tabelaNoWord(b: Tabela, c: ContextoDasIlustracoes): PecaDaIlustracao[] {
  const { forma } = c;
  const il = forma.ilustracoes;
  const f = il.doBloco(b);
  const t = f.tabela!;
  const colunas = b.linhas[0]?.length ?? 0;
  const corpo = b.linhas.length - b.cabecalho;
  const dentro = !!t.continuidade && corpo > 0 && !f.legenda.identificacaoEmbaixo && colunas > 0;
  // A ordem das citações e das notas é a da leitura: o título, as células, a fonte, a nota (textosDosBlocos).
  const titulo = tituloDaLegenda(b, c);
  const grade = gradeDaTabela(b, c, f);
  const embaixo = rodape(b, f, c);
  // As larguras escolhidas são da largura do texto; numa coluna (6c), da coluna, como no PDF.
  const area = larguraDaArea(b, c.forma);
  const escala = area / il.larguraDoTexto;
  const naPagina = larguraDasColunas(b, forma.modelo, il.larguraDoTexto);
  const largura: typeof naPagina =
    naPagina.forma === "fixa" ? { ...naPagina, colunas: naPagina.colunas.map((x) => x * escala), total: naPagina.total * escala } : naPagina;
  const larguraCm = largura.forma === "fixa" ? largura.total : largura.ajuste === "largura do texto" ? area : undefined;
  const daLegenda = legenda(b, f, c, titulo);
  // A largura da identificação numa linha só (6c): na largura do conteúdo, a tabela se estica até ela, como no PDF.
  const n = c.numeros.get(b)!;
  const textoDoTitulo = textoSimples(b.titulo, c.escrita);
  const larguraDoTitulo = larguraDoTexto(il.tituloNaLinhaDeBaixo ? textoDoTitulo : `${n.rotulo} ${n.numeroEscrito}${textoDoTitulo ? il.separador + textoDoTitulo : ""}`, forma.texto.fonte, emPontos(forma.texto.tamanho));
  if (!colunas) return arrumar([...comANotaCorrida(b, daLegenda, embaixo.corrida, c), ...embaixo.abaixo], f, c);
  const medidas = grade.medidas(largura, larguraDoTitulo);
  // R27o-7: a tabela que cabe numa página não se parte: cada linha fica com a de baixo.
  const inteira = !!t.curtaInteira && cabeNumaPagina(b, c, f, medidas);
  if (dentro) {
    // A identificação na linha de cima do cabeçalho, que se repete; a fonte na de baixo; as duas sem fios nem respiro dos lados.
    const linhaSemFios = (paragrafos: ParagrafoDoWord[], cabecalho: boolean, embaixoDela: number) =>
      new TableRow({
        ...(cabecalho ? { tableHeader: true } : {}),
        cantSplit: true,
        children: [
          new TableCell({
            columnSpan: colunas,
            borders: SEM_BORDAS,
            margins: { left: 0, right: 0, top: 0, bottom: embaixoDela },
            children: paragrafos.map((p) => new Paragraph({ ...p, alignment: p.alignment ?? alinhamento(f.legenda.alinhamentoDaIdentificacao) })),
          }),
        ],
      });
    const comANota = comANotaCorrida(b, daLegenda, embaixo.corrida, c);
    const linhas = [linhaSemFios(inteira ? comANota.map((p) => ({ ...p, keepNext: true })) : comANota, true, respiro(emPontos(forma.texto.tamanho))), ...grade.linhas(inteira && embaixo.abaixo.length > 0, medidas, inteira)];
    if (embaixo.abaixo.length) linhas.push(linhaSemFios(embaixo.abaixo.map((p) => ({ ...p, alignment: alinhamento(f.legenda.alinhamentoDaFonte) })), false, 0));
    return arrumar([grade.tabela(linhas, medidas, f)], f, c);
  }
  const recuos = naLargura(larguraCm, f, c, area);
  const legendaNaLargura = legendaComRecuos(daLegenda, recuos);
  const rodapes = embaixo.abaixo.map((p) => ({ ...p, ...recuos }));
  const tabela = grade.tabela(grade.linhas(rodapes.length > 0 || f.legenda.identificacaoEmbaixo, medidas, inteira), medidas, f);
  if (f.legenda.identificacaoEmbaixo) {
    legendaNaLargura.spacing = { ...legendaNaLargura.spacing, before: respiro(emPontos(forma.texto.tamanho)) };
    return arrumar([tabela, ...comANotaCorrida(b, legendaNaLargura, embaixo.corrida, c), ...rodapes], f, c);
  }
  return arrumar([...comANotaCorrida(b, legendaNaLargura, embaixo.corrida, c), tabela, ...rodapes], f, c);
}

/** A grade da tabela: as linhas (o texto de cada célula escrito uma vez, na ordem da leitura) e a tabela do Word com elas. */
function gradeDaTabela(b: Tabela, c: ContextoDasIlustracoes, f: FormaDaIlustracao) {
  const { forma } = c;
  const t = f.tabela!;
  const colunas = b.linhas[0]?.length ?? 0;
  const mapa = mapaDaGrade(b.linhas.length, colunas, b.juncoes);
  const juncoes = juncoesPorCelula(b.juncoes);
  const alinhamentos = alinhamentosPorCelula(b.alinhamentos);
  const fios = fiosDaTabela(b, forma.modelo);
  const comFio = new Set(fios.embaixoDasLinhas);
  const ultima = b.linhas.length - 1;
  const tamanho = emPontos(t.tamanho);
  const propria = !mesmaMedida(t.tamanho, forma.ilustracoes.tabela.tamanho);
  const entrelinhaPropria = t.entrelinha !== forma.ilustracoes.tabela.entrelinha;
  const extra: IRunOptions = propria ? { size: meiosPontos(t.tamanho) } : {};
  // O texto das células que aparecem, escrito agora (na ordem da leitura, depois do título).
  const textos = b.linhas.map((linha, l) => linha.map((celula, k) => (mapa[l][k].dona ? corrido(celula, c.escrita, t.cabecalhoEmNegrito && l < b.cabecalho ? { ...extra, bold: true } : extra) : [])));
  // A linha de baixo da célula que começa em (l, k): a última que ela cobre.
  const fimDaCelula = (l: number, k: number) => l + (juncoes.get(chaveDaCelula(l, k))?.linhas ?? 1) - 1;
  // Os fios de cada pedaço de célula: em cima, só na primeira linha; embaixo, na linha de baixo da célula, quando ali há fio.
  const fioEmbaixo = (l: number) => (fios.todos ? true : (b.cabecalho > 0 && l === b.cabecalho - 1) || l === ultima || comFio.has(l));
  const bordas = (l0: number, l1: number, l: number): ITableCellBorders => ({
    top: l === l0 && (fios.todos || l0 === 0) ? FIO : SEM_FIO,
    bottom: l === l1 && fioEmbaixo(l1) ? FIO : SEM_FIO,
    left: fios.todos ? FIO : SEM_FIO,
    right: fios.todos ? FIO : SEM_FIO,
  });
  const alinhamentoDa = (l: number, k: number) => {
    const escolhido = alinhamentos.get(chaveDaCelula(l, k));
    // "Pela vírgula" não vale no cabeçalho, como no PDF: ele fica como o do modelo.
    if (escolhido && !(escolhido === "pela vírgula" && l < b.cabecalho)) return DA_CELULA[escolhido] ?? AlignmentType.LEFT;
    if (!t.alinharCelulas) return AlignmentType.LEFT;
    return l < b.cabecalho ? AlignmentType.CENTER : k === 0 ? AlignmentType.LEFT : AlignmentType.CENTER;
  };
  // Os números "Pela vírgula" (R27e-2). Sem nenhum, a tabela sai como sempre saiu.
  const numeros = numerosNoWord(b, { idioma: c.escrita.idioma, fonte: forma.texto.fonte, tamanho, escrever: (x) => textoSimples([x], c.escrita) });
  const lado = twipsDePontos(0.4 * tamanho);
  /** As linhas da grade; `comOProximo`: a última linha fica com o parágrafo de baixo (a fonte, a legenda); `inteira`: cada uma, com a de baixo. */
  const linhas = (comOProximo: boolean, { columnWidths }: MedidasDaTabela, inteira = false): TableRow[] => {
    const lugares = numeros?.lugares((k) => (columnWidths[k] - 2 * lado) / 20);
    return b.linhas.map((_, l) => {
      const celulas: TableCell[] = [];
      for (let k = 0; k < colunas; ) {
        const pos = mapa[l][k];
        const dona = juncoes.get(chaveDaCelula(pos.linha, pos.coluna));
        const largura = dona?.colunas ?? 1;
        if (!pos.dona && pos.linha === l) {
          // Coberta por uma junção da mesma linha: a célula da esquerda já ocupa este lugar.
          k++;
          continue;
        }
        const l0 = pos.linha;
        const l1 = pos.dona ? fimDaCelula(l, k) : fimDaCelula(pos.linha, pos.coluna);
        const paragrafo = new Paragraph({
          ...daCelula(lugares?.get(chaveDaCelula(pos.linha, pos.coluna)), alinhamentoDa(pos.linha, pos.coluna)),
          ...(entrelinhaPropria ? { spacing: entrelinha(t.entrelinha) } : {}),
          ...(propria ? { run: extra } : {}),
          ...((l === ultima ? comOProximo : inteira) ? { keepNext: true } : {}),
          children: pos.dona ? textos[l][k] : [],
        });
        celulas.push(
          new TableCell({
            ...(largura > 1 ? { columnSpan: largura } : {}),
            ...(dona && dona.linhas > 1 ? { verticalMerge: pos.dona ? VerticalMergeType.RESTART : VerticalMergeType.CONTINUE } : {}),
            borders: bordas(l0, l1, l),
            children: [paragrafo],
          }),
        );
        k += pos.dona || pos.linha !== l ? largura : 1;
      }
      return new TableRow({ ...(l < b.cabecalho ? { tableHeader: true } : {}), cantSplit: true, children: celulas });
    });
  };
  /** A largura da tabela e a de cada coluna: a fixa, a do texto ou a do conteúdo. */
  const medidas = (largura: ReturnType<typeof larguraDasColunas>, larguraDoTitulo: number): MedidasDaTabela => {
    const texto = twipsDeCm(larguraDaArea(b, c.forma));
    // A largura de partida de cada coluna (o Word refaz a conta com o AutoAjuste): a do texto mais longo das
    // células dela que não se juntam para o lado, mais o respiro dos dois lados.
    const naturais = Array.from({ length: colunas }, (_, k) =>
      Math.max(
        3 * lado,
        ...(numeros?.larguras.has(k) ? [twipsDePontos(numeros.larguras.get(k)!) + 2 * lado + 20] : []),
        ...b.linhas.flatMap((linha, l) =>
          mapa[l][k].dona && (juncoes.get(chaveDaCelula(l, k))?.colunas ?? 1) === 1 ? [twipsDePontos(larguraDoTexto(textoSimples(linha[k], c.escrita), forma.texto.fonte, tamanho, l < b.cabecalho)) + 2 * lado + 20] : [],
        ),
      ),
    );
    const proporcional = (alvo: number, de: number[]) => {
      const soma = de.reduce((a, x) => a + x, 0) || 1;
      return de.map((x) => Math.floor((x * alvo) / soma));
    };
    const soma = naturais.reduce((a, x) => a + x, 0);
    // A identificação mais larga que as colunas (6c): como no PDF, as colunas ficam iguais e a tabela vai até a
    // largura dela (sem passar da do texto). Sem isso, ela quebra numa linha a mais dentro da tabela.
    const titulo = Math.min(texto, twipsDePontos(larguraDoTitulo));
    // Nenhuma coluna abaixo do mínimo (o mesmo da largura de partida: três vezes o respiro de um lado): o Word
    // recusa a largura negativa ou zero, e o .docx não saía (A-D9, R0c-6).
    const minimo = 3 * lado;
    // Com números "Pela vírgula", o que sobra se divide por igual: colunas iguais poderiam não ter lugar para o conjunto de uma delas.
    const ateOTitulo = numeros ? naturais.map((x) => x + Math.ceil((titulo - soma) / colunas)) : Array.from({ length: colunas }, () => Math.ceil(titulo / colunas));
    const doConteudo = (titulo > soma && colunas > 0 ? ateOTitulo : soma > texto ? proporcional(texto, naturais) : naturais).map((x) =>
      Math.max(minimo, x),
    );
    // Na largura do texto: a primeira coluna no tamanho do conteúdo (até deixar 3 em às outras), as outras divididas.
    // Sem lugar para 3 em em cada uma (a tabela de 14 colunas ou mais, R0c-6), todas iguais.
    const cabe = texto - (colunas - 1) * twipsDePontos(3 * tamanho);
    const primeira = cabe >= minimo ? Math.min(naturais[0] ?? 0, cabe) : Math.floor(texto / colunas);
    const doTexto = (colunas > 1 ? [primeira, ...Array.from({ length: colunas - 1 }, () => Math.floor((texto - primeira) / (colunas - 1)))] : [texto]).map((x) =>
      Math.max(minimo, x),
    );
    return largura.forma === "fixa"
      ? { width: { size: twipsDeCm(largura.total), type: WidthType.DXA }, columnWidths: largura.colunas.map(twipsDeCm), layout: TableLayoutType.FIXED }
      : largura.ajuste === "largura do texto"
        ? { width: { size: 100, type: WidthType.PERCENTAGE }, columnWidths: doTexto, layout: TableLayoutType.AUTOFIT }
        : { width: { size: 0, type: WidthType.AUTO }, columnWidths: doConteudo, layout: TableLayoutType.AUTOFIT };
  };
  /** A tabela do Word: as medidas, o lugar e o respiro das células. */
  const tabela = (rows: TableRow[], medidas: MedidasDaTabela, fd: FormaDaIlustracao) => {
    const cima = twipsDePontos(0.15 * tamanho);
    return new Table({
      rows,
      ...medidas,
      alignment: fd.centralizada ? AlignmentType.CENTER : AlignmentType.LEFT,
      margins: { left: lado, right: lado, top: cima, bottom: cima },
      borders: { top: SEM_FIO, bottom: SEM_FIO, left: SEM_FIO, right: SEM_FIO, insideHorizontal: SEM_FIO, insideVertical: SEM_FIO },
    });
  };
  return { linhas, medidas, tabela };
}

/**
 * Se a tabela cabe numa página (R27o-7), com o título, a fonte, a nota, as notas de rodapé que ela chama e os títulos logo acima. O Word
 * não diz a altura: ela sai da largura das letras e da entrelinha. Uma conta que erre por pouco não perde nada: o Word parte a tabela que
 * não cabe, mesmo com as linhas presas.
 */
function cabeNumaPagina(b: Tabela, c: ContextoDasIlustracoes, f: FormaDaIlustracao, { columnWidths }: MedidasDaTabela): boolean {
  const { forma } = c;
  const il = forma.ilustracoes;
  const t = f.tabela!;
  const fonte = forma.texto.fonte;
  const { tamanho: papel, margens } = forma.pagina.impressa;
  const pagina = (papel.altura - margens.superior - margens.inferior) * PONTOS_POR_CM;
  const area = larguraDaArea(b, forma) * PONTOS_POR_CM;
  /** A altura de um texto: as linhas que ele ocupa numa largura, na entrelinha dele. */
  const altura = (texto: string, largura: number, tamanho: number, entrelinha: number) => Math.max(1, Math.ceil((larguraDoTexto(texto, fonte, tamanho) * 1.02) / Math.max(largura, tamanho))) * tamanho * LINHA_SIMPLES * entrelinha;
  const doTexto = emPontos(forma.texto.tamanho);
  const daCelula = emPontos(t.tamanho);
  const doRodape = emPontos(il.tamanhoDoRodape);
  const juncoes = juncoesPorCelula(b.juncoes);
  const mapa = mapaDaGrade(b.linhas.length, columnWidths.length, b.juncoes);
  let soma = (c.titulosAntes.get(b) ?? 0) * 3 * doTexto * LINHA_SIMPLES * forma.texto.entrelinha;
  soma += altura(textoSimples(b.titulo, c.escrita), area, doTexto, il.entrelinhaDaIdentificacao) + (il.tituloNaLinhaDeBaixo ? doTexto * LINHA_SIMPLES * il.entrelinhaDaIdentificacao : 0);
  b.linhas.forEach((linha, l) => {
    const celulas = linha.map((trechos, k) => {
      const dona = juncoes.get(chaveDaCelula(l, k));
      if (!mapa[l][k].dona) return 0;
      const largura = columnWidths.slice(k, k + (dona?.colunas ?? 1)).reduce((a, x) => a + x, 0) / 20 - 0.8 * daCelula;
      return altura(textoSimples(trechos, c.escrita), largura, daCelula, t.entrelinha) / (dona?.linhas ?? 1);
    });
    soma += Math.max(daCelula * LINHA_SIMPLES * t.entrelinha, ...celulas) + 0.3 * daCelula;
  });
  for (const trechos of [b.fonte, b.nota]) if (temTexto(trechos)) soma += altura(textoSimples(trechos!, c.escrita), area, doRodape, il.entrelinhaDoRodape) + 0.3 * doRodape;
  // As notas de rodapé dela vão no pé da mesma página.
  if (!c.escrita.notas.fim)
    for (const trechos of [b.titulo, ...b.linhas.flat(), b.fonte, b.nota ?? []])
      for (const trecho of trechos) if (ehNota(trecho)) soma += altura(textoSimples(trecho.nota.trechos, c.escrita), area, emPontos(forma.notas.tamanho), forma.notas.entrelinha);
  return soma <= pagina;
}

type MedidasDaTabela = Required<Pick<ITableOptions, "width" | "layout">> & { columnWidths: number[] };

/** O estilo, o alinhamento e, num número "Pela vírgula", a tabulação ou o recuo do parágrafo de uma célula. */
function daCelula(lugar: LugarDoNumero | undefined, alignment: ReturnType<typeof alinhamento>): Partial<IParagraphOptions> {
  if (!lugar) return { style: ESTILOS.textoDaTabela, alignment };
  if (lugar === "centro") return { style: ESTILO_DO_NUMERO, alignment: AlignmentType.CENTER };
  if ("tabulacao" in lugar) return { style: ESTILO_DO_NUMERO, alignment: AlignmentType.LEFT, tabStops: [{ type: TabStopType.DECIMAL, position: twipsDePontos(lugar.tabulacao) }] };
  return { style: ESTILO_DO_NUMERO, alignment: AlignmentType.LEFT, indent: { left: twipsDePontos(lugar.recuo), firstLine: 0 } };
}
