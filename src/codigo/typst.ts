// O código de programação no Typst (R27d-1): o bloco e o trecho no meio da frase.
//
// O que a pessoa escreveu vai sempre dentro de um texto do Typst, entre aspas, nunca como código dele: `#read("x")`, `$`, crases e
// barras saem como estão, `--` não vira travessão, "fi" não vira uma letra só, e as aspas ficam retas. Cada linha é um bloco: por
// ele, o título não fica sozinho e nenhuma página fica com uma linha só.
//
// Os números das linhas saem na camada da página (`foreground`), a partir de uma marca invisível em cada linha: quem copia o código
// do PDF não os leva junto.

import { aspectoDoPedaco, linhasDestacadas, type DestaqueDoCodigo, type PedacoDoCodigo } from "./destaque";
import { LARGURA_DA_SETA, repartirLinha, semTabulacoes } from "./linhas-da-pagina";

/** O motor carrega as letras do código quando acha isto no trabalho (conversor/motor.ts). */
export const AJUDA_DO_CODIGO = "#let apud-codigo(";
/** Quanto a letra do código é menor que a do texto em volta, em pontos: ela é mais larga, e assim as duas parecem do mesmo tamanho. */
export const DIFERENCA_DO_CODIGO = 1.5;
/** O tamanho da letra do código, em pontos: um ponto e meio menor que a do texto. */
export const tamanhoDoCodigo = (doTexto: number): number => Math.max(5, doTexto - DIFERENCA_DO_CODIGO);
/** A altura de uma linha, em vezes o tamanho da letra: a linha simples, como a do texto. */
export const ALTURA_DA_LINHA = 1.15;
/** O espaço entre o número da linha e o código, em vezes o tamanho da letra. */
const VAO_DO_NUMERO = 1.2;
const MARCA_DO_NUMERO = "apud-numero-da-linha";
const NUMEROS = "apud-numeros-das-linhas";
/** O que a camada da página chama quando há um código com as linhas numeradas. */
export const NUMEROS_DAS_LINHAS = `${NUMEROS}()`;

type Texto = (s: string) => string;

/** As ajudas do código, no começo do documento. Só entram no trabalho que tem código. */
export function ajudasDoCodigo({ latinModern, tamanho, comNumeros }: { latinModern: boolean; tamanho: number; comNumeros: boolean }): string[] {
  // A Latin Modern Mono não tem "≤", "α" nem "│": a Liberation Mono fica atrás. O negrito dela é de uma família à parte.
  const letra = (primeiras: string[]) => `(${[...primeiras, "Liberation Mono"].map((f) => `"${f}"`).join(", ")},)`;
  const comum = latinModern ? letra(["Latin Modern Mono"]) : letra([]);
  const grossa = latinModern ? letra(["Latin Modern Mono Light", "Latin Modern Mono"]) : comum;
  const n = (x: number) => String(Math.round(x * 1000) / 1000);
  // `lang: "zxx"` (nenhum idioma): em português, quando a linha acaba num hífen que já estava no texto, o Typst o repete no começo da
  // seguinte. Num comando, seria uma letra a mais.
  const semIdioma = `lang: "zxx", ligatures: false, hyphenate: false`;
  return [
    `#let apud-letra-do-codigo(corpo, grosso: false, inclinado: false) = text(font: if grosso { ${grossa} } else { ${comum} }, weight: if grosso { "bold" } else { "regular" }, style: if inclinado { "italic" } else { "normal" }, ${semIdioma}, corpo)`,
    `#let apud-cn(t) = apud-letra-do-codigo(t, grosso: true)`,
    `#let apud-ci(t) = apud-letra-do-codigo(t, inclinado: true)`,
    `#let apud-cc(cor, t) = text(fill: rgb(cor), t)`,
    // O trecho no meio da frase: num título em negrito, ele fica em negrito; no meio do itálico, reto.
    `#let apud-trecho(t, grosso: false, inclinado: false) = { set text(font: ${comum}, size: 1em - ${n(DIFERENCA_DO_CODIGO)}pt, style: if inclinado { "italic" } else { "normal" }, ${semIdioma}); if grosso { apud-letra-do-codigo(t, grosso: true, inclinado: inclinado) } else { t } }`,
    // O "↪" é um desenho, e não uma letra: uma letra iria junto ao copiar, e sai como emoji.
    `#let apud-seta = box(width: ${LARGURA_DA_SETA}em, height: 0.8em, place(top + left, curve(stroke: (thickness: 0.05em, paint: luma(45%), cap: "round", join: "round"), curve.move((0.28em, 0.26em)), curve.cubic((0.0em, 0.26em), (0.0em, 0.56em), (0.28em, 0.56em)), curve.line((0.82em, 0.56em)), curve.move((0.64em, 0.4em)), curve.line((0.82em, 0.56em)), curve.line((0.64em, 0.72em)))))`,
    // Uma linha do código. As regras dela vêm de quem a chama (`blocoDeCodigo`): as linhas ficam soltas no bloco da ilustração, e por isso
    // o título fica preso à primeira.
    `#let apud-l(corpo, coluna: 0em, presa: false, n: none, marca: none, recuo: 0em, resto: (), parte: false) = block(width: 100%, inset: (left: coluna), above: 0pt, below: 0pt, breakable: parte, sticky: presa, {`,
    `  if marca != none [#metadata(none)#label(marca)]`,
    `  if n != none [#metadata(n)<${MARCA_DO_NUMERO}>]`,
    `  corpo`,
    `  for r in resto { block(above: 0pt, below: 0pt, pad(left: recuo, { apud-seta; r })) }`,
    `})`,
    `${AJUDA_DO_CODIGO}corpo) = {`,
    `  set text(size: ${n(tamanho)}pt)`,
    `  set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, hanging-indent: 0pt, justify: false)`,
    `  set align(left)`,
    `  apud-letra-do-codigo(corpo)`,
    `}`,
    ...(comNumeros
      ? [
          `#let ${NUMEROS}() = { let folha = here().page(); for m in query(<${MARCA_DO_NUMERO}>).filter(m => m.location().page() == folha) { let p = m.location().position(); place(top + left, dx: p.x - m.value.at(1) * ${n(tamanho)}pt, dy: p.y, box(width: (m.value.at(1) - ${VAO_DO_NUMERO}) * ${n(tamanho)}pt, align(right, text(size: ${n(tamanho)}pt, fill: luma(40%), apud-letra-do-codigo(m.value.at(0)))))) } }`,
        ]
      : []),
  ];
}

const doPedaco = (p: PedacoDoCodigo, destaque: DestaqueDoCodigo, texto: Texto): string => {
  const a = aspectoDoPedaco(p, destaque);
  if (a.negrito) return `#apud-cn(${texto(p.texto)})`;
  if (a.italico) return `#apud-ci(${texto(p.texto)})`;
  return a.cor ? `#apud-cc("${a.cor}", ${texto(p.texto)})` : `#${texto(p.texto)}`;
};

export interface CodigoNaPagina {
  codigo: string;
  linguagem?: string;
  numerar: boolean;
  destaque: DestaqueDoCodigo;
  /** A largura de onde o código fica e o tamanho da letra dele, em pontos. */
  largura: number;
  tamanho: number;
  latinModern: boolean;
  /** A marca de cada linha que uma referência aponta. */
  marcas?: ReadonlyMap<number, string>;
}

/** O código num bloco: os fios, as linhas e os números. `presoEmbaixo`: há a fonte ou o título embaixo, que não se separa do fio. */
export function blocoDeCodigo(c: CodigoNaPagina, texto: Texto, presoEmbaixo: boolean): { typst: string; linhas: number } {
  const linhas = linhasDestacadas(c.codigo, c.linguagem);
  const coluna = c.numerar ? String(linhas.length).length * 0.61 + VAO_DO_NUMERO : 0;
  const largura = c.largura / c.tamanho - coluna - 0.05;
  let naPagina = 0;
  const fio = (presa: boolean, depois: string) => `#block(width: 100%, above: ${presa ? "0pt" : "0.3em"}, below: ${depois}, sticky: ${presa || presoEmbaixo}, line(length: 100%, stroke: 0.5pt))`;
  const corpo = linhas.map((linha, i) => {
    const { partes, recuo, sobras } = repartirLinha(semTabulacoes(linha), largura, c.latinModern);
    naPagina += partes.length;
    // Os espaços que passam da margem no fim da linha não contam na largura: com eles, o Typst a partiria de novo.
    const escrever = (p: PedacoDoCodigo[], k: number) => `[${p.map((x) => doPedaco(x, c.destaque, texto)).join("")}${sobras?.[k] ? `#h(-${Math.ceil(sobras[k] * 1000) / 1000}em)` : ""}]`;
    const marca = c.marcas?.get(i);
    const opcoes = [
      // As duas primeiras linhas ficam juntas, e as duas últimas também, com o fio.
      ...(i === 0 || i >= linhas.length - 2 ? ["presa: true"] : []),
      ...(c.numerar ? [`n: ("${i + 1}", ${Math.round(coluna * 1000) / 1000})`] : []),
      ...(marca ? [`marca: ${texto(marca)}`] : []),
      ...(partes.length > 1 ? [`recuo: ${Math.round(recuo * 1000) / 1000}em`, `resto: (${partes.slice(1).map((p, k) => escrever(p, k + 1)).join(", ")},)`] : []),
      // Uma linha que ocupa mais que uma página (um arquivo inteiro numa linha só) precisa poder passar dela.
      ...(partes.length > 20 ? ["parte: true"] : []),
    ];
    // A linha em branco leva um espaço: sem nada, ela sumiria de quem copia.
    return `#l(${[linha.length ? escrever(partes[0], 0) : `[#" "]`, ...opcoes].join(", ")})`;
  });
  return { typst: [fio(true, "0.3em"), `#apud-codigo[`, `#let l = apud-l.with(coluna: ${Math.round(coluna * 1000) / 1000}em)`, ...corpo, `]`, fio(false, "0pt")].join("\n"), linhas: naPagina };
}

/**
 * O trecho no meio da frase. Num título, que pode sair todo em maiúsculas, cada pedaço diz as suas: assim as letras do código não
 * mudam.
 */
export function trechoDeCodigo(escrito: string, { negrito, italico, noTitulo }: { negrito: boolean; italico: boolean; noTitulo: boolean }, texto: Texto): string {
  const como = `${negrito ? ", grosso: true" : ""}${italico ? ", inclinado: true" : ""}`;
  if (!noTitulo) return `#apud-trecho(${texto(escrito)}${como})`;
  const pedacos = escrito.match(/\p{Lu}+|[^\p{Lu}]+/gu) ?? [];
  return `#apud-trecho([${pedacos.map((p) => `#${/^\p{Lu}/u.test(p) ? "upper" : "lower"}[#${texto(p)}]`).join("")}]${como})`;
}
