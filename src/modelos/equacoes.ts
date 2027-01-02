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
import { continuaAFrase } from "../documento/equacao";
import type { Bloco, Equacao } from "../documento/modelo";
import { temConteudo } from "../percurso/titulos";
import { numeroEmLetra } from "./algarismos";
import { valorEfetivo } from "./herdar";
import { contagemPorCapitulo } from "./ilustracoes";
import type { ESPACOS_DAS_EQUACOES, FORMAS_DO_NUMERO_DA_EQUACAO, FORMAS_NA_REFERENCIA_DA_EQUACAO, RECUOS_DEPOIS_DA_EQUACAO } from "./elementos";
import type { ModeloResolvido } from "./tipos";

const RECUOS: readonly (typeof RECUOS_DEPOIS_DA_EQUACAO)[number][] = ["sem recuo quando começa com letra minúscula", "sempre com recuo", "sempre sem recuo"];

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
  /** A referência escreve "Eq.", e não "equação" (R27o-3). */
  abreviadaNaReferencia: boolean;
  /** O espaço em volta e entre as linhas como o do LaTeX (R27o-3). */
  comoNoLatex: boolean;
  /** O recuo do parágrafo logo depois de uma equação (R27a-2). */
  recuoDepois: (typeof RECUOS_DEPOIS_DA_EQUACAO)[number];
}

export function formaDasEquacoes(modelo: ModeloResolvido): FormaDasEquacoes {
  const texto = (nome: string) => valorEfetivo(modelo, "equacoes", nome)?.texto;
  const forma: (typeof FORMAS_DO_NUMERO_DA_EQUACAO)[number] = "[1]";
  const naReferencia = texto("na referência") as (typeof FORMAS_NA_REFERENCIA_DA_EQUACAO)[number] | undefined;
  const doLatex: (typeof ESPACOS_DAS_EQUACOES)[number] = "como no LaTeX";
  return {
    novaComNumero: texto("equação nova") !== "sem número",
    porCapitulo: texto("numeração") === "por capítulo",
    colchetes: texto("forma do número") === forma,
    numeroNaEsquerda: texto("lado do número") === "esquerdo",
    aEsquerda: texto("alinhamento da equação") === "à esquerda",
    parentesesNaReferencia: naReferencia === "equação (3)" || naReferencia === "Eq. (3)",
    abreviadaNaReferencia: naReferencia === "Eq. 3" || naReferencia === "Eq. (3)",
    comoNoLatex: texto("espaço em volta") === doLatex,
    recuoDepois: RECUOS.find((r) => r === texto("parágrafo depois da equação")) ?? "sem recuo quando começa com letra minúscula",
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
    const leitura = lerFormula(bloco);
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

/**
 * Os parágrafos que saem sem o recuo da primeira linha por virem logo depois de uma equação (R27a-2), como o modelo pede. O que
 * a pessoa escolheu em "só este" vale por cima. O parágrafo vazio e a equação sem fórmula não saem, e por isso não contam.
 */
export function semRecuoDepoisDaEquacao(blocos: readonly Bloco[], modelo: ModeloResolvido): Set<Bloco> {
  const saida = new Set<Bloco>();
  if (!blocos.some((b) => b.tipo === "equacao")) return saida;
  const { recuoDepois } = formaDasEquacoes(modelo);
  if (recuoDepois === "sempre com recuo") return saida;
  let depoisDaEquacao = false;
  for (const b of blocos) {
    if (b.tipo === "paragrafo" ? !temConteudo(b.trechos) : b.tipo === "equacao" && formulaVazia(b.formula)) continue;
    if (depoisDaEquacao && b.tipo === "paragrafo" && b.excecoes?.[RECUO] === undefined && (recuoDepois === "sempre sem recuo" || continuaAFrase(b.trechos))) saida.add(b);
    depoisDaEquacao = b.tipo === "equacao";
  }
  return saida;
}

/** O parágrafo logo antes de cada equação (R27o-3), para o espaço como no LaTeX. O parágrafo vazio e a equação sem fórmula não contam. */
export function paragrafoAntesDaEquacao(blocos: readonly Bloco[]): Map<Bloco, Extract<Bloco, { tipo: "paragrafo" }>> {
  const saida = new Map<Bloco, Extract<Bloco, { tipo: "paragrafo" }>>();
  let antes: Bloco | undefined;
  for (const b of blocos) {
    if (b.tipo === "paragrafo" ? !temConteudo(b.trechos) : b.tipo === "equacao" && formulaVazia(b.formula)) continue;
    if (b.tipo === "equacao" && antes?.tipo === "paragrafo") saida.set(b, antes);
    antes = b;
  }
  return saida;
}

const RECUO = "recuo da primeira linha";

/** O modelo como vale num desses parágrafos: o Parágrafo sem recuo. Com ele, o ⚙ mostra "Não", e o "Sim" da pessoa fica como o "só este". */
export function modeloSemRecuo(modelo: ModeloResolvido): ModeloResolvido {
  const antes = valorEfetivo(modelo, "paragrafo", RECUO);
  if (!antes) return modelo;
  const doParagrafo = new Map(modelo.valores.get("paragrafo")).set(RECUO, { ...antes, texto: "nenhum", valor: { tipo: "medida", numero: 0, unidade: "cm" } });
  return { ...modelo, valores: new Map(modelo.valores).set("paragrafo", doParagrafo) };
}
