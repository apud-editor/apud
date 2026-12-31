// O algoritmo no Typst (R27d-2). Cada passo é um bloco da largura toda, com um bloco dentro do outro para cada nível, e o traço é a
// borda da esquerda deles: como não há vão entre os passos, o traço de um bloco sai inteiro, também ao lado de uma fórmula alta e de uma
// linha que ocupa várias.
//
// O número da linha sai na camada da página, a partir de uma marca no começo dela, como nos códigos: quem copia o algoritmo do PDF não o
// leva junto. A marca fica dentro de uma caixa vazia, na base da letra, e o número se escreve por ela: numa linha com um somatório, ele
// continua na altura do texto.

import type { LinhaPronta } from "./trechos";
import { ehFormula, ehTexto } from "../documento/modelo";
import { codigoInteiro } from "../equacoes/ler";
import { semAQuimica } from "../equacoes/quimica";

/** O recuo de cada nível, o que vem antes do traço e o vão entre o número e o texto, em vezes o tamanho da letra. */
const PASSO = 1.5;
const ANTES_DO_TRACO = 0.45;
const VAO_DO_NUMERO = 0.75;
/** O número da linha é um pouco menor que o texto, como no LaTeX. */
const TAMANHO_DO_NUMERO = 0.8;
const MARCA_DO_NUMERO = "apud-numero-do-passo";
const NUMEROS = "apud-numeros-dos-passos";
/** O que a camada da página chama quando há um algoritmo com as linhas numeradas. */
export const NUMEROS_DOS_PASSOS = `${NUMEROS}()`;
/** Por esta ajuda se sabe que o trabalho tem um algoritmo. */
export const AJUDA_DO_ALGORITMO = "apud-passo";

const n = (x: number) => String(Math.round(x * 1000) / 1000);

/** As ajudas do algoritmo, no começo do documento. Só entram no trabalho que tem um. `tamanho` é o do texto, em pontos. */
export function ajudasDoAlgoritmo(tamanho: number): string[] {
  return [
    // `nivel` conta os traços; `passo` é o recuo de cada um (menor quando a coluna é estreita e há muitos).
    `#let apud-tracos(nivel, passo, corpo) = if nivel == 0 { block(width: 100%, above: 0pt, below: 0pt, inset: (y: 0.08em), breakable: true, corpo) } else { block(width: 100%, above: 0pt, below: 0pt, inset: (left: passo * ${n(ANTES_DO_TRACO / PASSO)}), breakable: true, block(width: 100%, above: 0pt, below: 0pt, stroke: (left: 0.5pt), inset: (left: passo * ${n(1 - ANTES_DO_TRACO / PASSO)}), breakable: true, apud-tracos(nivel - 1, passo, corpo))) }`,
    `#let ${AJUDA_DO_ALGORITMO}(corpo, nivel: 0, coluna: 0em, passo: ${n(PASSO)}em, n: none, marca: none, presa: false, parte: false) = block(width: 100%, inset: (left: coluna), above: 0pt, below: 0pt, breakable: parte, sticky: presa, apud-tracos(nivel, passo, {`,
    `  if n != none or marca != none { box({ if n != none [#metadata((n, (nivel * passo).to-absolute()))<${MARCA_DO_NUMERO}>]; if marca != none [#metadata(none)#label(marca)] }) }`,
    `  corpo`,
    `}))`,
    `#let ${NUMEROS}() = { let folha = here().page(); for m in query(<${MARCA_DO_NUMERO}>).filter(m => m.location().page() == folha) { let p = m.location().position(); let x = p.x - m.value.at(1) - ${n(VAO_DO_NUMERO * tamanho)}pt; place(top + left, dx: x - 4em, dy: p.y, box(width: 4em, align(right, text(size: ${n(tamanho * TAMANHO_DO_NUMERO)}pt, fill: luma(40%), top-edge: "baseline", bottom-edge: "baseline", m.value.at(0))))) } }`,
  ];
}

export interface AlgoritmoNaPagina {
  linhas: readonly LinhaPronta[];
  /** O que há em cada linha, já no código do Typst, na mesma ordem. */
  corpos: readonly string[];
  numerar: boolean;
  /** A largura de onde ele fica e o tamanho da letra, em pontos. */
  largura: number;
  tamanho: number;
  /** A marca de cada linha que uma referência aponta, pela posição dela no documento. */
  marcas?: ReadonlyMap<number, string>;
}

/** Os passos do algoritmo, soltos no bloco da ilustração. O `presas` diz quais ficam na página da seguinte. */
export function passosDoAlgoritmo(a: AlgoritmoNaPagina, texto: (s: string) => string): string[] {
  const maior = Math.max(0, ...a.linhas.map((l) => l.numero ?? 0));
  const coluna = a.numerar && maior ? String(maior).length * 0.5 * TAMANHO_DO_NUMERO + VAO_DO_NUMERO : 0;
  const passo = passoDoNivel(a, coluna);
  // Um algoritmo sem nada escrito ainda mostra o lugar dele.
  if (!a.linhas.length) return [`#${AJUDA_DO_ALGORITMO}([~], presa: true)`];
  return a.linhas.map((l, i) => {
    const marca = l.indice === undefined ? undefined : a.marcas?.get(l.indice);
    const opcoes = [
      ...(l.nivel ? [`nivel: ${l.nivel}`] : []),
      ...(coluna ? [`coluna: ${n(coluna)}em`] : []),
      ...(passo === PASSO ? [] : [`passo: ${n(passo)}em`]),
      ...(a.numerar && l.numero !== undefined ? [`n: "${l.numero}"`] : []),
      ...(marca ? [`marca: ${texto(marca)}`] : []),
      // As duas primeiras linhas ficam juntas, e as duas últimas também, com o fio.
      ...(i === 0 || i >= a.linhas.length - 2 ? ["presa: true"] : []),
      // Uma linha maior que meia página precisa poder passar dela.
      ...(linhasQueOcupa(l, a.largura / a.tamanho) > 25 ? ["parte: true"] : []),
    ];
    return `#${AJUDA_DO_ALGORITMO}(${[`[${a.corpos[i]}]`, ...opcoes].join(", ")})`;
  });
}

/** O recuo de cada nível: o de sempre, ou o que deixa pelo menos metade da largura para o texto. */
function passoDoNivel(a: Pick<AlgoritmoNaPagina, "linhas" | "largura" | "tamanho">, coluna: number): number {
  const fundo = Math.max(0, ...a.linhas.map((l) => l.nivel));
  return fundo ? Math.min(PASSO, (a.largura / a.tamanho - coluna) / 2 / fundo) : PASSO;
}

const FORMULA_ALTA = /\\(?:d?frac|sum|prod|int|begin|binom|bigcup|bigcap|lim|sqrt|over|under)/;
/** Uma fórmula mais alta que a linha: uma fração, um somatório. */
const temFormulaAlta = (l: LinhaPronta) => l.trechos.some((t) => ehFormula(t) && FORMULA_ALTA.test(semAQuimica(codigoInteiro(t))));
const linhasDeTexto = (l: LinhaPronta, larguraEmLetras: number): number => {
  const letras = l.trechos.reduce((s, t) => s + (ehTexto(t) ? t.texto.length : ehFormula(t) ? codigoInteiro(t).length : 25), 0);
  return Math.ceil((letras * 0.55) / Math.max(6, larguraEmLetras - l.nivel * PASSO - 2));
};

/** Uma conta por cima de quantas linhas da página um passo ocupa: só para saber se ele, ou o algoritmo, é grande demais. */
const linhasQueOcupa = (l: LinhaPronta, larguraEmLetras: number): number => linhasDeTexto(l, larguraEmLetras) + (temFormulaAlta(l) ? 2 : 0);

/** O passo de uma linha só, com uma fórmula alta: no Word, o número fica no meio da altura dele, onde está o texto. */
export const numeroNoMeio = (l: LinhaPronta, larguraEmLetras: number): boolean => temFormulaAlta(l) && linhasDeTexto(l, larguraEmLetras) === 1;

/** A altura do algoritmo na página, em pontos, contada por cima. */
export const alturaPorCima = (a: Pick<AlgoritmoNaPagina, "linhas" | "largura" | "tamanho">): number =>
  a.linhas.reduce((s, l) => s + linhasQueOcupa(l, a.largura / a.tamanho), 0) * a.tamanho * 1.31;
