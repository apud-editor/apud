// Os enunciados no Word (R27c; o PDF: `rotuloParaTypst`, typst.ts): teorema, definição, demonstração.
//
// - Um estilo por tipo ("Teorema", "Definição"), com o itálico do texto. O rótulo é o começo do primeiro parágrafo, ou um parágrafo
//   dele, preso ao de baixo, quando o enunciado começa por uma equação, uma lista ou uma figura.
// - O número é um campo SEQ, como o das figuras e o das equações: um nome só quando a contagem é uma, um por tipo quando é separada.
//   Nenhum é igual ao de uma figura ou de uma equação. O marcador em volta dele é o que a referência cruzada lê.
// - No texto em itálico, os números, os parênteses e os colchetes ficam retos, e o itálico da pessoa também. Isso vai escrito em cada
//   pedaço (`w:i` com 0), nos dois sentidos: o estilo e o pedaço, somados, virariam o contrário.
// - O sinal do fim da demonstração vai na última linha, depois de uma tabulação à direita. Numa equação, vai na tabela dela.
// - Um marcador vai do primeiro ao último parágrafo do enunciado: é por ele que o .docx volta ao programa como enunciado. Outros
//   dizem o que o programa escreveu: o rótulo, o nome dentro dele e o sinal do fim (quem os lê: trazer/texto/docx.ts).

import { Bookmark, ImportedXmlComponent, OnOffElement, SimpleField, Tab, TabStopType, TextRun, type IParagraphStyleOptions, type IRunOptions, type ParagraphChild } from "docx";
import { NOMES_DOS_ENUNCIADOS } from "../documento/enunciados";
import type { EspecieDeEnunciado } from "../documento/modelo";
import { NOME_DO_OUTRO_ENUNCIADO } from "../modelos/elementos";
import { fechoDoRotulo, nomePedeParenteses, type NumeroDoEnunciado } from "../modelos/enunciados";
import type { ParagrafoDoWord } from "./secoes";

/** O marcador do enunciado `k` (a partir de 1, na ordem do texto), do primeiro ao último parágrafo dele. */
export const marcadorDoEnunciado = (k: number): string => `_apud_enunciado_${k}`;
/** O marcador só do número dele. */
export const marcadorDoNumeroDoEnunciado = (k: number): string => `${marcadorDoEnunciado(k)}_numero`;
/** O do rótulo inteiro, o do nome e o do sinal do fim: o programa os escreve, e ao ler o .docx eles não são texto da pessoa. */
export const marcadorDoRotulo = (k: number): string => `${marcadorDoEnunciado(k)}_rotulo`;
export const marcadorDoNome = (k: number): string => `${marcadorDoEnunciado(k)}_nome`;
export const marcadorDoFim = (k: number): string => `${marcadorDoEnunciado(k)}_fim`;
/** O marcador do item de lista que alguém aponta. */
export const marcadorDoItem = (k: number): string => `_apud_item_${k}`;

const ESTILO: Readonly<Record<EspecieDeEnunciado, string>> = {
  teorema: "Teorema",
  lema: "Lema",
  corolario: "Corolario",
  proposicao: "Proposicao",
  definicao: "Definicao",
  exemplo: "Exemplo",
  observacao: "Observacao",
  demonstracao: "Demonstracao",
  outro: "OutroEnunciado",
};
export const estiloDoEnunciado = (especie: EspecieDeEnunciado): string => ESTILO[especie];

/** Os estilos dos tipos que o trabalho usa. */
export function estilosDosEnunciados(numeros: readonly NumeroDoEnunciado[]): IParagraphStyleOptions[] {
  const usados = new Map(numeros.map((n) => [n.rotulo.especie, n]));
  return [...usados].map(([especie, n]) => ({
    id: ESTILO[especie],
    name: especie === "outro" ? NOME_DO_OUTRO_ENUNCIADO : NOMES_DOS_ENUNCIADOS[especie],
    basedOn: "Normal",
    next: "Normal",
    quickFormat: true,
    ...(n.textoEmItalico ? { run: { italics: true } } : {}),
  }));
}

/** O nome do campo de cada contagem: um "outro nome" vai pela ordem em que aparece, porque o campo só aceita letras comuns. */
export function sequenciasDosEnunciados(numeros: readonly NumeroDoEnunciado[]): Map<string, string> {
  const saida = new Map<string, string>();
  let outros = 0;
  for (const { chave, rotulo } of numeros) if (!saida.has(chave)) saida.set(chave, chave === "todos" ? "Enunciado" : `Enunciado_${rotulo.especie === "outro" ? `Outro_${++outros}` : ESTILO[rotulo.especie]}`);
  return saida;
}

/**
 * Um campo com o resultado numa forma própria (o número em negrito no rótulo, reto no meio do itálico). O campo simples guarda a forma
 * só no resultado, e quem o atualiza a perde; por isso, este vai aberto, com a forma também em volta. Sem forma, é o campo simples.
 */
export function campoDoWord(instrucao: string, texto: string, forma?: IRunOptions, resultado: readonly IRunOptions[] = [{ ...forma, text: texto }]): ParagraphChild[] {
  if (!forma) return [new SimpleField(instrucao, texto)];
  const run = (xml: string) => new TextRun({ ...forma, children: [ImportedXmlComponent.fromXmlString(xml) as never] });
  const sinal = (tipo: string) => run(`<w:fldChar w:fldCharType="${tipo}"/>`);
  return [sinal("begin"), run(`<w:instrText xml:space="preserve"> ${instrucao} </w:instrText>`), sinal("separate"), ...resultado.map((r) => new TextRun(r)), sinal("end")];
}

/** O que fica reto no meio do itálico. */
const RETOS = /([0-9()[\]]+)/;

/** Um texto em itálico, com os números, os parênteses e os colchetes retos. `noEstilo`: o estilo do parágrafo já é itálico, e só o reto vai escrito. */
export function pedacosEmItalico(texto: string, noEstilo: boolean): { texto: string; italico?: boolean }[] {
  return texto
    .split(RETOS)
    .map((p, i) => ({ texto: p, ...(i % 2 ? { italico: false } : noEstilo ? {} : { italico: true }) }))
    .filter((p) => p.texto);
}

export interface PartesDoRotulo {
  /** O número, no campo dele, com esta forma. */
  numero(forma: IRunOptions): ParagraphChild[];
  /** O nome, com esta forma; `italico`: como o texto em itálico. */
  nome(forma: IRunOptions, italico: boolean): ParagraphChild[];
  /** O nome como se lê; uma chamada sobrescrita não conta. */
  nomeEscrito: string;
  /** O tamanho próprio do parágrafo. */
  letra?: IRunOptions;
}

/** "Teorema 2.1 (Banach)." */
export function rotuloNoWord(n: NumeroDoEnunciado, k: number, p: PartesDoRotulo): ParagraphChild[] {
  return [new Bookmark({ id: marcadorDoRotulo(k), children: partesDoRotulo(n, k, p) })];
}

function partesDoRotulo(n: NumeroDoEnunciado, k: number, p: PartesDoRotulo): ParagraphChild[] {
  // Num estilo em itálico, o que é reto precisa dizer.
  const reto: IRunOptions = { ...p.letra, ...(n.textoEmItalico ? { italics: false } : {}) };
  const daCabeca = (texto: string) =>
    n.rotuloEmItalico ? pedacosEmItalico(texto, false).map((x) => new TextRun({ ...p.letra, text: x.texto, italics: x.italico })) : [new TextRun({ ...reto, text: texto, bold: true })];
  const numero = n.numero === undefined ? [] : [...daCabeca(" "), new Bookmark({ id: marcadorDoNumeroDoEnunciado(k), children: p.numero(n.rotuloEmItalico ? { ...p.letra, italics: false } : { ...reto, bold: true }) })];
  const cabeca = [...daCabeca(n.palavra), ...numero];
  const fecho = fechoDoRotulo(n);
  if (!n.nome.length) return [...cabeca, ...(fecho ? daCabeca(fecho) : [])];
  if (!n.nomeEntreParenteses) return [...cabeca, ...daCabeca(" "), new Bookmark({ id: marcadorDoNome(k), children: p.nome(p.letra ?? {}, true) }), ...(fecho ? daCabeca(fecho) : [])];
  const [abre, fecha] = nomePedeParenteses(n, p.nomeEscrito) ? ["(", ")"] : ["", ""];
  return [...cabeca, new TextRun({ ...reto, text: ` ${abre}` }), new Bookmark({ id: marcadorDoNome(k), children: p.nome(reto, false) }), ...(fecha + fecho ? [new TextRun({ ...reto, text: fecha + fecho })] : [])];
}

/** O sinal do fim da demonstração e o marcador que diz que ele é do programa. */
export interface SinalDoFim {
  sinal: string;
  marcador: string;
}
export const sinalNoWord = ({ marcador }: SinalDoFim, forma: IRunOptions): Bookmark => new Bookmark({ id: marcador, children: [new TextRun(forma)] });

/** O sinal do fim, na ponta direita da última linha do parágrafo. `largura`: a do texto, em twips. */
export function porOSinalDoFim(p: ParagrafoDoWord, fim: SinalDoFim, largura: number, letra: IRunOptions = {}): void {
  p.tabStops = [...(p.tabStops ?? []), { type: TabStopType.RIGHT, position: largura }];
  p.children = [...(p.children ?? []), sinalNoWord(fim, { ...letra, children: [new Tab(), fim.sinal] })];
}

/** A chamada de uma nota no meio do itálico: ela é um número, e fica reta. */
export function chamadaReta<T extends ParagraphChild>(chamada: T): T {
  const { properties } = chamada as unknown as { properties?: { push(x: OnOffElement): void } };
  properties?.push(new OnOffElement("w:i", false));
  return chamada;
}
