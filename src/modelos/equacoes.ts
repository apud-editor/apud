// O número de cada equação em linha própria (R27a-1): uma conta só, para o PDF, o Word, o Markdown, a lista do "#" e a
// referência cruzada.
//
//   - A contagem é só das equações: não se mistura com a das figuras e tabelas.
//   - Um número para o conjunto; um em cada linha; uma letra em cada linha (3a, 3b: um número para o conjunto e as letras
//     dele); ou nenhum. A linha sem número (a marca do bloco ou o `\notag` do código) não conta: a de baixo leva o número.
//   - Com a numeração "por capítulo", o número leva o do capítulo ("2.1") ou a letra do apêndice ("A.1"), como nas
//     ilustrações.
//   - A equação sem fórmula nenhuma não sai e não conta. A que o Apud não entende conta, com um número só: ela sai como o
//     código, e consertá-la não pode mudar os números das outras.

import { formulaVazia, lerFormula, type Leitura } from "../equacoes/ler";
import type { Bloco, Equacao } from "../documento/modelo";
import { numeroEmLetra } from "./algarismos";
import { valorEfetivo } from "./herdar";
import { contagemPorCapitulo } from "./ilustracoes";
import type { FORMAS_DO_NUMERO_DA_EQUACAO, FORMAS_NA_REFERENCIA_DA_EQUACAO } from "./elementos";
import type { ModeloResolvido } from "./tipos";

/** As escolhas do modelo para as equações. */
export interface FormaDasEquacoes {
  /** Uma equação nova nasce com número. */
  novaComNumero: boolean;
  porCapitulo: boolean;
  colchetes: boolean;
  /** O número à esquerda da linha. */
  numeroNaEsquerda: boolean;
  /** A equação começa na margem, em vez de ficar no centro. */
  aEsquerda: boolean;
  /** A referência escreve "equação (3)", e não "equação 3". */
  parentesesNaReferencia: boolean;
}

export function formaDasEquacoes(modelo: ModeloResolvido): FormaDasEquacoes {
  const texto = (nome: string) => valorEfetivo(modelo, "equacoes", nome)?.texto;
  const forma: (typeof FORMAS_DO_NUMERO_DA_EQUACAO)[number] = "[1]";
  const naReferencia: (typeof FORMAS_NA_REFERENCIA_DA_EQUACAO)[number] = "equação (3)";
  return {
    novaComNumero: texto("equação nova") !== "sem número",
    porCapitulo: texto("numeração") === "por capítulo",
    colchetes: texto("forma do número") === forma,
    numeroNaEsquerda: texto("lado do número") === "esquerdo",
    aEsquerda: texto("alinhamento da equação") === "à esquerda",
    parentesesNaReferencia: texto("na referência") === naReferencia,
  };
}

/** Uma equação nova, como o modelo a pede: com número ou sem. */
export const equacaoNova = (modelo: ModeloResolvido, formula = ""): Equacao => ({ tipo: "equacao", formula, ...(formaDasEquacoes(modelo).novaComNumero ? {} : { numeracao: "nenhuma" as const }) });

export interface NumeroDaEquacao {
  bloco: Equacao;
  /** A posição do bloco no texto. */
  indice: number;
  leitura: Leitura;
  /** O número do conjunto, sem os parênteses ("3", "2.1"): o único da equação ou o das letras dela. */
  numero?: string;
  /** Com um número em cada linha, ou letras: o de cada uma ("4", "3b"). Ausente na linha sem número. */
  linhas?: { numero?: string }[];
}

/** "a", "b"... "z", "aa": a letra da linha, a partir de 0. */
const letraDaLinha = (i: number) => numeroEmLetra(i + 1).toLowerCase();

/** O número entre parênteses ou colchetes, como sai ao lado da equação. */
export const numeroNaEquacao = (numero: string, forma: Pick<FormaDasEquacoes, "colchetes">) => (forma.colchetes ? `[${numero}]` : `(${numero})`);

/** O número de cada equação do texto, na ordem. A sem fórmula não vem. */
export function numerarEquacoes(blocos: readonly Bloco[], modelo: ModeloResolvido): NumeroDaEquacao[] {
  // Num trabalho sem equação, nem se lê o modelo.
  if (!blocos.some((b) => b.tipo === "equacao")) return [];
  const { porCapitulo } = formaDasEquacoes(modelo);
  const contagem = contagemPorCapitulo(modelo, porCapitulo);
  const proximo = () => contagem.proximo("equacao").escrito;
  const saida: NumeroDaEquacao[] = [];
  blocos.forEach((bloco, indice) => {
    contagem.passar(bloco);
    if (bloco.tipo !== "equacao" || formulaVazia(bloco.formula)) return;
    const leitura = lerFormula(bloco.formula);
    const daVez: NumeroDaEquacao = { bloco, indice, leitura };
    saida.push(daVez);
    if (bloco.numeracao === "nenhuma") return;
    const linhas = leitura.formula?.linhas;
    if (!bloco.numeracao || !linhas) {
      // O `\notag` numa fórmula de uma linha só, com um número para o conjunto, tira o número dela.
      if (!linhas?.every((l) => l.semNumero)) daVez.numero = proximo();
      return;
    }
    const comNumero = linhas.map((l, i) => !l.semNumero && !bloco.linhas?.[i]?.semNumero);
    if (bloco.numeracao === "linhas") {
      daVez.linhas = comNumero.map((c) => (c ? { numero: proximo() } : {}));
    } else {
      if (comNumero.some(Boolean)) daVez.numero = proximo();
      let letra = 0;
      daVez.linhas = comNumero.map((c) => (c ? { numero: daVez.numero + letraDaLinha(letra++) } : {}));
    }
  });
  return saida;
}
