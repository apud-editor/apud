// As fórmulas de um Markdown (R27b): `$…$` e `\(…\)` na frase, `$$…$$` e `\[…\]` em linha própria.
//
// Elas saem do texto ANTES de tudo, trocadas por uma marca, como as citações do Pandoc (pandoc.ts): lida como Markdown, uma
// fórmula se estraga (`x_1*y` faz itálico, `x^[2]` faz uma nota, uma linha que começa com `-` faz uma lista). Só o que está entre
// crases fica como está.
//
// O cifrão também é dinheiro. Por isso, `$` só abre sem espaço depois dele, e só fecha sem espaço antes e sem um algarismo depois;
// o de "R$" e "US$" nunca vale, `\$` é sempre um cifrão, e duas palavras comuns sem nenhum sinal de conta são texto. E `\(` e `\[`
// são também o jeito de escrever um parêntese e um colchete: só valem com cara de fórmula, e `\[…\]`, sozinho no parágrafo.

import { doTex, semPontas } from "../../equacoes/de-fora";
import type { AvisoDeFora, FormulaDeFora } from "./forma";
import { comecoDoTexto } from "./forma";

// As pontas da marca são sinais de pontuação, como o cifrão era: o negrito e o itálico encostados nela se leem igual.
const ABRE = "\u2045\uE004";
const FECHA = "\uE005\u2046";
export const MARCA_DA_FORMULA = /\u2045\uE004(\d+)\uE005\u2046/g;

/** Dinheiro: "R$", "US$", "A$"… Dentro da fórmula, a letra encostada noutra coisa é dela ("$2R$ 3"). */
const MOEDA = /(?:^|[^\p{L}\\])(?:R|US|U|AU|A|CA|C|NZ|HK|MX)$/u;
const MOEDA_NO_FIM = /[\s(](?:R|US|U|AU|A|CA|C|NZ|HK|MX)$/u;
const RELACAO = /[=<>+*/×÷±≤≥≠≈≡∑∏∫√∞→←↔∈∉⊂⊆∪∩∀∃∂∇·]/;
/** Tem algum sinal de que é uma fórmula: um comando, um índice, uma conta. */
const temSinal = (t: string) => /\\[A-Za-z]|[\^_]/.test(t) || RELACAO.test(t);
/** Duas palavras comuns seguidas: é uma frase. */
const ehFrase = (t: string) => /\p{L}{3,}[,;]?\s+\p{L}{2,}/u.test(t.replace(/\\(?:text\w*|mbox|operatorname\*?)\s*\{[^{}]*\}|\\[A-Za-z]+/g, " "));
/** Dois preços e o que está entre eles ("$10, ou 5$"). */
const saoPrecos = (t: string) => /^\d/.test(t) && /\s\p{L}{2,}(?:\s|$)/u.test(t);
const pareceFormula = (t: string) => (temSinal(t) || /^\s*\p{L}\s*$/u.test(t)) && !ehFrase(t);

/** O `i` está depois de um número ímpar de barras: o sinal é ele mesmo. */
function comBarra(t: string, i: number): boolean {
  let n = 0;
  while (t[i - 1 - n] === "\\") n++;
  return n % 2 === 1;
}

/** Onde fecha o `$` que abre em `i`; -1 se ele não é de fórmula. */
function fimDoCifrao(t: string, i: number): number {
  const depois = t[i + 1];
  if (!depois || /\s/.test(depois) || MOEDA.test(t.slice(Math.max(0, i - 4), i))) return -1;
  for (let j = i + 1; j < t.length; j++) {
    if (t[j] === "\\") {
      j++;
      continue;
    }
    if (t[j] === "\n" && /^\n[ \t>]*(?:\n|$)/.test(t.slice(j))) return -1;
    if (t[j] !== "$") continue;
    // O cifrão que não fecha encerra a procura: o que vem depois dele é de outra fórmula.
    if (/\s/.test(t[j - 1]) || /\d/.test(t[j + 1] ?? "") || t[j + 1] === "$" || (MOEDA_NO_FIM.test(t.slice(i + 1, j)) && /^\s?\d/.test(t.slice(j + 1)))) return -1;
    return j;
  }
  return -1;
}

const procurar = (t: string, fim: string, i: number): number => {
  for (let j = t.indexOf(fim, i); j >= 0; j = t.indexOf(fim, j + 1)) if (!comBarra(t, j)) return j;
  return -1;
};

/** O pedaço ocupa o parágrafo inteiro. */
function sozinha(t: string, i: number, fim: number): boolean {
  const antes = t.slice(0, i).split("\n");
  const depois = t.slice(fim).split("\n");
  const vazia = (l: string | undefined) => l === undefined || /^[ \t>]*$/.test(l);
  return vazia(antes[antes.length - 1]) && vazia(antes[antes.length - 2]) && vazia(depois[0]) && vazia(depois[1]);
}

/** Guarda as fórmulas de um texto, e devolve o texto com uma marca no lugar de cada uma. */
export class FormulasDoMarkdown {
  readonly formulas: (FormulaDeFora | null)[] = [];
  readonly avisos: AvisoDeFora[] = [];
  /** Como cada uma estava escrita: volta para o lugar no que não é texto (um endereço, um bloco de código). */
  private readonly escritas: string[] = [];

  tirar(t: string): string {
    if (!/\$|\\[([]/.test(t)) return t;
    let saida = "";
    let desde = 0;
    let i = 0;
    while (i < t.length) {
      const achada = comBarra(t, i) ? null : this.em(t, i);
      if (!achada) {
        i++;
        continue;
      }
      const marca = this.guardar(t, i, achada);
      if (marca !== null) {
        saida += t.slice(desde, i) + marca;
        desde = achada.fim;
      }
      i = achada.fim;
    }
    return saida + t.slice(desde);
  }

  private em(t: string, i: number): { codigo: string; fim: number; propria: boolean; certa: boolean } | null {
    if (t.startsWith("$$", i)) {
      const j = procurar(t, "$$", i + 2);
      const codigo = j < 0 ? "" : t.slice(i + 2, j);
      return codigo.trim() && !ehFrase(codigo) ? { codigo, fim: j + 2, propria: true, certa: true } : null;
    }
    if (t[i] === "$") {
      const j = fimDoCifrao(t, i);
      const codigo = j < 0 ? "" : t.slice(i + 1, j);
      return j > 0 && (temSinal(codigo) || !(ehFrase(codigo) || saoPrecos(codigo))) ? { codigo, fim: j + 1, propria: false, certa: temSinal(codigo) } : null;
    }
    const propria = t.startsWith("\\[", i);
    if (!propria && !t.startsWith("\\(", i)) return null;
    const j = procurar(t, propria ? "\\]" : "\\)", i + 2);
    const codigo = j < 0 ? "" : t.slice(i + 2, j);
    if (!codigo || /\n[ \t]*\n/.test(codigo) || !pareceFormula(codigo)) return null;
    if (propria && !sozinha(t, i, j + 2)) return null;
    return { codigo, fim: j + 2, propria, certa: true };
  }

  private guardar(t: string, i: number, { codigo: escrito, fim, propria, certa }: { codigo: string; fim: number; propria: boolean; certa: boolean }): string | null {
    const linha = t.slice(t.lastIndexOf("\n", i - 1) + 1, i);
    let codigo = escrito;
    // Dentro de uma citação longa, o `>` do começo de cada linha é do Markdown.
    if (/^[ \t]*>/.test(linha)) codigo = codigo.replace(/\n[ \t]*(?:>[ \t]?)+/g, "\n");
    if (/^[ \t]*\|/.test(linha)) {
      // Numa célula, a barra em pé separa as colunas, a menos que leve a de escape.
      if (/(^|[^\\])\|/.test(codigo)) return null;
      codigo = codigo.replace(/\\\|/g, "|");
    }
    codigo = semPontas(codigo.replace(/\n(?:[ \t]*\n)+/g, "\n"));
    const lida = doTex(codigo);
    if (!lida && !certa) return null;
    if (!lida) this.avisos.push({ grupo: "naoVeio", rotulo: "Equação", detalhe: codigo.replace(/\s+/g, " "), ...(linha.trim() ? { perto: comecoDoTexto(linha) } : {}) });
    this.formulas.push(lida ? { tipo: "formula", ...lida, ...(propria ? { propria: true } : {}) } : null);
    this.escritas.push(t.slice(i, fim));
    return `${ABRE}${this.formulas.length - 1}${FECHA}`;
  }

  /** O texto como estava, com as fórmulas no lugar das marcas. */
  devolver = (t: string): string => t.replace(MARCA_DA_FORMULA, (_m, n: string) => this.escritas[Number(n)] ?? "");
}
