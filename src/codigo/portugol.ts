// A gramática do Portugol (R27d-1), que a highlight.js não tem: a linguagem das aulas de lógica, no jeito do VisuAlg ("fimse",
// "escreval", "<-") e no do Portugol Studio ("programa", "funcao", chaves). As palavras valem com acento e sem, em maiúsculas ou não.

import type { HLJSApi, Language } from "highlight.js";

const PALAVRAS =
  "algoritmo programa var inicio início fim fimalgoritmo procedimento fimprocedimento funcao função fimfuncao fimfunção inclua biblioteca " +
  "se entao então senao senão fimse escolha caso outrocaso contrario contrário fimescolha para de ate até passo faca faça fimpara enquanto fimenquanto repita fimrepita " +
  "retorne interrompa pare leia escreva escreval imprima e ou nao não xou mod div const constante";
const TIPOS = "inteiro real caractere caracter cadeia logico lógico vetor matriz vazio";
const VALORES = "verdadeiro falso";
const PRONTAS = "abs arccos arcsen arctan cos cotan exp grauprad int log logn pi quad radpgrau raizq rand randi sen tan compr copia maiusc minusc numpcarac caracpnum pos limpatela aleatorio";

export function portugol(hljs: HLJSApi): Language {
  return {
    name: "Portugol",
    case_insensitive: true,
    // Sem isto, a palavra com acento ("então", "até") não se reconhece.
    unicodeRegex: true,
    keywords: { $pattern: /[\p{L}_][\p{L}\p{N}_]*/u, keyword: PALAVRAS, type: TIPOS, literal: VALORES, built_in: PRONTAS } as unknown as Language["keywords"],
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      { scope: "string", begin: '"', end: '"', illegal: "\\n", contains: [hljs.BACKSLASH_ESCAPE] },
      { scope: "string", begin: "'", end: "'", illegal: "\\n", contains: [hljs.BACKSLASH_ESCAPE] },
      { scope: "number", begin: /(?<![\p{L}\p{N}_])\d+(?:\.\d+)?/u },
      { scope: "operator", begin: /<-|←|:=/ },
    ],
  };
}
