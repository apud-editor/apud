// O índice remissivo no Word (6b-2b; o PDF: `indiceParaTypst`, typst.ts; NBR
// 6034:2004): os campos que o próprio Word usa no "Inserir índice".
//
// - Cada ocorrência de um termo marcado é um campo XE, logo depois do último
//   pedaço dela, com a forma da entrada e o subcabeçalho ("Escuta:inicial") e o
//   tipo (`\f "a"` para os assuntos, `\f "n"` para os nomes), e um marcador
//   (`_apud_termo_<n>`) do tamanho de nada no mesmo lugar, para o paginador
//   dizer a página. Os textos em que um termo conta são os do PDF
//   (`textosDoIndice`, documento/indice.ts): a legenda, o termo do glossário e a
//   epígrafe ficam de fora (word.ts tira os termos da escrita neles); o título
//   do apêndice e o do anexo contam desde a R0c-11.
// - A remissiva é um XE com `\t` ("ver Acolhimento"; "Ver também Transferência"),
//   no parágrafo do título do índice (fora do campo INDEX, que o Word reescreve
//   ao atualizar), com a palavra no destaque das remissivas.
// - O índice é um campo INDEX (`\f`: o tipo; `\e ", "`: o que separa a entrada
//   das páginas; `\k " "`: o que separa a entrada da remissiva), um para cada
//   grupo: no índice geral, um para os assuntos e outro para os nomes, cada um
//   embaixo do subtítulo dele. O resultado já vai escrito, como no PDF, com as
//   páginas que o paginador do `docx` estima (o mesmo do sumário e das listas):
//   o Word o mostra como está ao abrir.
//
// A `docx` não escreve o campo INDEX nem um XE com destaque: os pedaços do
// campo vão prontos, em XML (`ImportedXmlComponent`), sem nada a arrumar depois.
//
// As aspas (R0c-11, o que a R0c-6 deixou de A-D12): os termos, os subcabeçalhos
// e as remissivas saem com as aspas curvas do idioma, como o Typst as escreve no
// PDF, nas linhas e nos XE (o Word refaz o índice pelos XE ao atualizar).

import { Bookmark, ImportedXmlComponent, TextRun, type IRunOptions, type ParagraphChild } from "docx";
import type { Document } from "docx";
import type { EntradaDoIndice } from "../documento/indice";
import type { Indice } from "../documento/modelo";
import type { FormaResolvida } from "../forma";
import { palavraNoIdioma } from "../modelos/idiomas";
import { comAspasCurvas, TrocaDeAspas } from "../percurso/aspas";
import { alturaDaLinhaSimplesEmPontos } from "../forma/texto";
import { ESTILOS, marcasDoDestaque } from "./estilos";
import { noXml } from "./listas";
import { twipsDePontos } from "./medidas";
import type { ParagrafoDoWord } from "./secoes";

/** A página de uma ocorrência, como o paginador a estima: o texto que a página mostra ("12", "iv") e a conta dela. */
export interface PaginaDoTermo {
  texto: string;
  numero: number;
}

/** As páginas das ocorrências de cada entrada e subcabeçalho (pela etiqueta, de `etiquetasDoIndice`). */
export type PaginasDoIndice = Map<string, PaginaDoTermo[]>;

/** O tipo do XE e do INDEX: os assuntos e os nomes em índices separados (o `\f`). */
const tipoDoIndice = (nome: boolean) => (nome ? "n" : "a");

/** O texto de um argumento entre aspas do campo: a barra, as aspas e (`comDoisPontos`) os dois-pontos com a barra antes. */
function argumento(texto: string, comDoisPontos = true): string {
  const s = texto.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return comDoisPontos ? s.replace(/:/g, "\\:") : s;
}

/** Um pedaço de um campo (o começo, a instrução, a separação ou o fim), em XML. */
const pedaco = (xml: string): ParagraphChild => ImportedXmlComponent.fromXmlString(xml) as unknown as ParagraphChild;

const COMECO = `<w:r><w:fldChar w:fldCharType="begin"/></w:r>`;
const SEPARACAO = `<w:r><w:fldChar w:fldCharType="separate"/></w:r>`;
const FIM = `<w:r><w:fldChar w:fldCharType="end"/></w:r>`;
const instrucao = (texto: string, rPr = "") => `<w:r>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ""}<w:instrText xml:space="preserve">${noXml(texto)}</w:instrText></w:r>`;

/** As marcas de um destaque no XML de um trecho. */
const rPrDoDestaque = (d: { negrito: boolean; italico: boolean; sublinhado: boolean }) =>
  `${d.negrito ? "<w:b/><w:bCs/>" : ""}${d.italico ? "<w:i/><w:iCs/>" : ""}${d.sublinhado ? `<w:u w:val="single"/>` : ""}`;

/**
 * Os termos do índice enquanto o Word é montado: a etiqueta de cada entrada
 * (`etiquetasDoIndice`) e os marcadores de cada uma, na ordem do texto, para
 * o paginador dizer as páginas.
 */
export class TermosDoWord {
  /** Os marcadores das ocorrências de cada etiqueta. */
  readonly marcadores = new Map<string, string[]>();
  private contagem = 0;

  /** `idioma`: o do trabalho, para as aspas curvas dos termos. */
  constructor(
    readonly etiquetas: Map<string, string>,
    private readonly idioma?: string,
  ) {}

  /** O XE e o marcador de uma ocorrência (`forma`, `sub`, se é um nome), com a etiqueta dela. */
  ocorrencia(etiqueta: string, forma: string, sub: string | undefined, nome: boolean): ParagraphChild[] {
    const marcador = `_apud_termo_${++this.contagem}`;
    const lista = this.marcadores.get(etiqueta) ?? [];
    lista.push(marcador);
    this.marcadores.set(etiqueta, lista);
    const curvas = (t: string) => argumento(comAspasCurvas(t, this.idioma));
    const entrada = sub ? `${curvas(forma)}:${curvas(sub)}` : curvas(forma);
    return [
      new Bookmark({ id: marcador, children: [] }),
      pedaco(`${COMECO}${instrucao(` XE "${entrada}" \\f "${tipoDoIndice(nome)}" `)}${FIM}`),
    ];
  }

  /** Se o trabalho tem alguma ocorrência (sem nenhuma, o paginador não faz falta). */
  get algum(): boolean {
    return this.contagem > 0;
  }
}

/**
 * As páginas de cada etiqueta, pelo paginador, sem repetir e em ordem (a mesma
 * conta do PDF: pela contagem da página). Um marcador que o paginador não
 * achou fica de fora.
 */
export function paginasDoIndice(paginas: { bookmarks: ReadonlyMap<string, string>; bookmarkPageNumbers?: ReadonlyMap<string, number> }, termos: TermosDoWord): PaginasDoIndice {
  const saida: PaginasDoIndice = new Map();
  for (const [etiqueta, marcadores] of termos.marcadores) {
    const vistas = new Map<number, PaginaDoTermo>();
    for (const m of marcadores) {
      const texto = paginas.bookmarks.get(m);
      if (!texto) continue;
      const numero = paginas.bookmarkPageNumbers?.get(m) ?? Number(texto);
      if (!Number.isFinite(numero) || vistas.has(numero)) continue;
      vistas.set(numero, { texto, numero });
    }
    saida.set(etiqueta, [...vistas.values()].sort((a, b) => a.numero - b.numero));
  }
  return saida;
}

/** O estimador das páginas (o `pageNumbers` do documento) chamado à mão, num documento montado sem ele. */
type Estimador = (body: unknown, context: unknown) => { bookmarks: ReadonlyMap<string, string>; bookmarkPageNumbers?: ReadonlyMap<string, number> };

/**
 * As páginas dos termos num documento montado, pelo mesmo estimador do sumário
 * (o paginador do `docx`). Ele é chamado como a biblioteca o chama ao gravar
 * (e como `layoutDocument` lê o documento): no corpo já em XML.
 */
export function estimarAsPaginasDosTermos(documento: Document, termos: TermosDoWord, estimador: Estimador): PaginasDoIndice {
  const wrapper = (documento as unknown as { Document: { View: { Body: { prepForXml(c: unknown): unknown } } } }).Document;
  const contexto = { file: documento, viewWrapper: wrapper, stack: [] };
  const corpo = wrapper.View.Body.prepForXml(contexto);
  return paginasDoIndice(estimador(corpo, contexto), termos);
}

/** Se duas estimativas dão as mesmas páginas. */
export const mesmasPaginasDoIndice = (a: PaginasDoIndice, b: PaginasDoIndice): boolean =>
  a.size === b.size && [...a].every(([k, ps]) => {
    const outras = b.get(k);
    return !!outras && outras.length === ps.length && ps.every((p, i) => outras[i].texto === p.texto);
  });

/** As páginas de uma entrada, como o PDF as escreve: as seguidas juntas ("23-27"), quando o modelo pede. */
export function paginasEscritas(paginas: PaginaDoTermo[], juntas: boolean): string {
  const grupos: [PaginaDoTermo, PaginaDoTermo][] = [];
  for (const p of paginas) {
    const ultimo = grupos[grupos.length - 1];
    if (juntas && ultimo && ultimo[1].numero + 1 === p.numero) ultimo[1] = p;
    else grupos.push([p, p]);
  }
  return grupos.map(([a, b]) => (a === b ? a.texto : `${a.texto}-${b.texto}`)).join(", ");
}

/** O que o índice precisa do trabalho. */
export interface ContextoDoIndice {
  forma: FormaResolvida;
  /** As páginas das ocorrências (undefined: ainda não estimadas, na primeira montagem). */
  paginas?: PaginasDoIndice;
  /** O idioma do trabalho, para as aspas curvas (R0c-11). */
  idioma?: string;
}

/**
 * As remissivas do bloco como campos XE com `\t`, para o título do índice:
 * "ver" (com a palavra em minúscula quando a entrada não tem páginas, como no
 * PDF) e "Ver também", com a palavra no destaque das remissivas.
 */
export function remissivasNoWord(entradas: EntradaDoIndice[], c: ContextoDoIndice): ParagraphChild[] {
  const f = c.forma.depois.indice;
  const rPr = rPrDoDestaque(f.destaqueDasRemissivas);
  const modelo = c.forma.modelo;
  const curvas = (t: string) => comAspasCurvas(t, c.idioma);
  const xe = (e: EntradaDoIndice, palavra: string, termos: string[]) =>
    pedaco(
      `${COMECO}${instrucao(` XE "${argumento(curvas(e.forma))}" \\t "`)}${instrucao(palavraNoIdioma(modelo, palavra), rPr)}${instrucao(` ${argumento(curvas(termos.join("; ")), false)}" \\f "${tipoDoIndice(e.nome)}" `)}${FIM}`,
    );
  return entradas.flatMap((e) => [
    ...(e.ver.length ? [xe(e, e.etiqueta ? "Ver" : "ver", e.ver)] : []),
    ...(e.verTambem.length ? [xe(e, "Ver também", e.verTambem)] : []),
  ]);
}

/** A instrução do campo INDEX de um grupo (os assuntos ou os nomes). */
export const instrucaoDoIndice = (nome: boolean): string => ` INDEX \\e ", " \\k " " \\f "${tipoDoIndice(nome)}" `;

/**
 * Os parágrafos do índice depois do título: no índice geral, o subtítulo dos
 * assuntos e o campo deles, e o dos nomes e o campo deles (cada grupo só
 * quando tem entradas); no de assuntos ou no de nomes, só o campo. Cada
 * entrada numa linha ("Acolhimento, 3, 7-8. Ver também Vínculo"), com o
 * estilo "Índice 1"; cada subcabeçalho na linha de baixo, recuado ("Índice 2").
 */
export function indiceNoWord(b: Indice, entradas: { assuntos: EntradaDoIndice[]; nomes: EntradaDoIndice[] }, c: ContextoDoIndice): ParagrafoDoWord[] {
  const f = c.forma.depois.indice;
  const modelo = c.forma.modelo;
  const destaque: IRunOptions = marcasDoDestaque(f.destaqueDasRemissivas);
  const paginasDe = (etiqueta: string | undefined) => (etiqueta ? paginasEscritas(c.paginas?.get(etiqueta) ?? [], f.paginasSeguidasJuntas) : "");
  const linha = (estilo: string, forma: string, etiqueta: string | undefined, ver: string[], verTambem: string[]): ParagrafoDoWord => {
    // As aspas curvas da linha inteira, pedaço a pedaço e na ordem, como o Typst as troca na linha do PDF.
    const troca = new TrocaDeAspas();
    const curvas = (t: string) => troca.trocar(t, c.idioma);
    const remissiva = (palavra: string, termos: string[]): ParagraphChild[] => [
      new TextRun({ text: curvas(palavraNoIdioma(modelo, palavra)), ...destaque }),
      new TextRun(curvas(` ${termos.join("; ")}`)),
    ];
    const paginas = paginasDe(etiqueta);
    const filhos: ParagraphChild[] = [new TextRun(curvas(`${forma}${paginas ? `, ${paginas}` : ""}`))];
    const depois = [...(ver.length ? [["ver", ver] as const] : []), ...(verTambem.length ? [["Ver também", verTambem] as const] : [])];
    depois.forEach(([palavra, termos], k) => {
      filhos.push(new TextRun(curvas(k ? ". " : etiqueta ? ". " : " ")), ...remissiva(palavra === "ver" && etiqueta ? "Ver" : palavra, termos));
    });
    return { style: estilo, children: filhos };
  };
  const campo = (grupo: EntradaDoIndice[], nome: boolean): ParagrafoDoWord[] => {
    const linhas = grupo.flatMap((e) => [
      linha(ESTILOS.indice1, e.forma, e.etiqueta, e.ver, e.verTambem),
      ...e.subs.map((s) => linha(ESTILOS.indice2, s.forma, s.etiqueta, [], [])),
    ]);
    const paragrafos = linhas.length ? linhas : [{ style: ESTILOS.indice1, children: [] }];
    const primeiro = paragrafos[0];
    const ultimo = paragrafos[paragrafos.length - 1];
    primeiro.children = [pedaco(`${COMECO}${instrucao(instrucaoDoIndice(nome))}${SEPARACAO}`), ...(primeiro.children ?? [])];
    ultimo.children = [...(ultimo.children ?? []), pedaco(FIM)];
    return paragrafos;
  };
  if (b.lista !== "todos") return campo([...entradas.assuntos, ...entradas.nomes], b.lista === "nomes");
  // O subtítulo, em negrito, uma linha do texto acima (o primeiro, logo depois do título, sem ela: o espaço do título já está ali).
  const linhaAMais = twipsDePontos((c.forma.texto.entrelinha - 1) * alturaDaLinhaSimplesEmPontos(modelo));
  const grupos = [
    { entradas: entradas.assuntos, subtitulo: f.subtituloDosAssuntos, nome: false },
    { entradas: entradas.nomes, subtitulo: f.subtituloDosNomes, nome: true },
  ].filter((g) => g.entradas.length);
  return grupos.flatMap((g, k) => [
    { style: ESTILOS.subtituloDoIndice, ...(k ? { spacing: { before: linhaAMais } } : {}), children: [new TextRun(g.subtitulo)] },
    ...campo(g.entradas, g.nome),
  ]);
}
