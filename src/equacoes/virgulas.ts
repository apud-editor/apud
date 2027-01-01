import { levaArgumento } from "./pares";
import { ehEspaco, ehSinal, grupo, sinal, type Pedaco } from "./pedacos";

// A vírgula entre dois algarismos (R27o-1). O nosso leitor lê a colada como decimal ("2,76", também em "(0,1)"), a `{,}` também, e a
// que tem um espaço depois ("f(1, 2)") como a de uma lista. A peça de fórmula não guarda espaços: nela, a de lista é a vírgula solta, e
// a decimal é sempre a `{,}`. Estas duas funções trocam de um jeito para o outro, na entrada e na saída.

const ALGARISMO = /^\d$/;
/** O cursor que divide o código (latex-digitado.ts): ele não separa um número. */
const CURSOR = "\ua66e";
/** O que está entre as chaves deles não é fórmula. */
const SEM_FORMULA = /^\\(?:hspace|vspace|label|tag|ref|eqref|color|textcolor|class)$/;
const DUAS_PARTES = /^\\(?:[dtc]?frac|[dt]?binom)$/;

const ehVirgulaDecimal = (p: Pedaco | undefined): boolean => p?.tipo === "grupo" && p.dentro.length === 1 && ehSinal(p.dentro[0], ",");
const ehCursor = (p: Pedaco | undefined): boolean => ehSinal(p, CURSOR);
const ehAlgarismo = (p: Pedaco | undefined): boolean => ehSinal(p) && ALGARISMO.test(p.s);

/** Os números da lista: onde estão as vírgulas soltas e as `{,}` de cada um. */
function numeros(l: readonly Pedaco[]): { soltas: number[]; decimais: number[] }[] {
  const saida: { soltas: number[]; decimais: number[] }[] = [];
  const proximo = (i: number) => (ehCursor(l[i + 1]) ? i + 2 : i + 1);
  // O algarismo de um `x_1` e os de um `\frac12` são do comando.
  let doComando = 0;
  for (let i = 0; i < l.length; i++) {
    const p = l[i];
    if (ehEspaco(p) || ehCursor(p)) continue;
    if (doComando) {
      doComando--;
      continue;
    }
    if (ehSinal(p) && (p.s === "^" || p.s === "_" || levaArgumento(p.s))) doComando = DUAS_PARTES.test(p.s) ? 2 : 1;
    if (!ehAlgarismo(p)) continue;
    const numero = { soltas: [] as number[], decimais: [] as number[] };
    for (;;) {
      const j = proximo(i);
      if (ehAlgarismo(l[j])) {
        i = j;
        continue;
      }
      const solta = ehSinal(l[j], ",");
      const decimal = ehVirgulaDecimal(l[j]);
      const k = proximo(j);
      if (!(solta || decimal || ehSinal(l[j], ".")) || !ehAlgarismo(l[k])) break;
      if (solta) numero.soltas.push(j);
      if (decimal) numero.decimais.push(j);
      i = k;
    }
    if (numero.soltas.length || numero.decimais.length) saida.push(numero);
  }
  return saida;
}

/** Faz em cada lista de pedaços, também nas de dentro. */
function emTodas(l: readonly Pedaco[], fazer: (l: readonly Pedaco[]) => Pedaco[]): Pedaco[] {
  return fazer(l).map((p, i, todos) => {
    if (p.tipo === "ambiente") return { ...p, linhas: p.linhas.map((c) => c.map((x) => emTodas(x, fazer))) };
    const antes = todos.slice(0, i).reverse().find((x) => !ehEspaco(x));
    return p.tipo !== "grupo" || (ehSinal(antes) && SEM_FORMULA.test(antes.s)) ? p : grupo(emTodas(p.dentro, fazer));
  });
}

/** Para a peça: a vírgula colada que o nosso leitor lê como decimal vira a `{,}`. Três números ou mais ("1,2,3") são uma lista. */
export const virgulasParaAPeca = (l: readonly Pedaco[]): Pedaco[] =>
  emTodas(l, (x) => {
    const coladas = new Set(numeros(x).flatMap((n) => (n.soltas.length === 1 ? n.soltas : [])));
    return x.map((p, i) => (coladas.has(i) ? grupo([p]) : p));
  });

/** A pessoa escreve a decimal sem as chaves: "2,76", e nenhuma "2{,}76". */
export function temDecimalColada(l: readonly Pedaco[]): boolean {
  const todos: { soltas: number[]; decimais: number[] }[] = [];
  emTodas(l, (x) => (todos.push(...numeros(x)), [...x]));
  return todos.some((n) => n.soltas.length === 1) && !todos.some((n) => n.decimais.length);
}

/** Da peça: a solta entre dois números é a de uma lista, e leva o espaço que diz isso. `colada`: a decimal fica sem as chaves. */
export const virgulasDaPeca = (l: readonly Pedaco[], colada: boolean): Pedaco[] =>
  emTodas(l, (x) => {
    const lista = new Set<number>();
    const semChaves = new Set<number>();
    for (const n of numeros(x)) {
      if (n.soltas.length === 1) lista.add(n.soltas[0]);
      else if (colada && !n.soltas.length && n.decimais.length === 1) semChaves.add(n.decimais[0]);
    }
    return x.flatMap((p, i) => (lista.has(i) ? [p, sinal(" ")] : semChaves.has(i) ? [sinal(",")] : [p]));
  });
