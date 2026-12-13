// As medidas da forma resolvida na língua do Word (6a-2): o Word mede os
// recuos e os espaços em vigésimos de ponto ("twips": 1 pt = 20; 1 cm ≈ 567),
// o tamanho da letra em meios pontos e a entrelinha em 240 avos da linha
// simples (1,5 linha = 360; dupla = 480), o mesmo "simples" de 1,15 vez a
// letra que o Apud usa (a prova do Word mediu 20,7 pt na 1,5 com Times 12).

import { AlignmentType, LineRuleType } from "docx";
import type { FormaResolvida } from "../forma";
import { emPontos, LINHA_SIMPLES, type Medida } from "../forma/medidas";

/** Centímetros em twips. */
export const twipsDeCm = (cm: number): number => Math.round((cm * 1440) / 2.54);

/** Pontos em twips. */
export const twipsDePontos = (pt: number): number => Math.round(pt * 20);

/** Uma medida do modelo em twips. */
export const twips = (m: Medida): number => twipsDePontos(emPontos(m));

/** O tamanho da letra em meios pontos (o "sz" do Word). */
export const meiosPontos = (m: Medida): number => Math.round(emPontos(m) * 2);

/** A entrelinha do modelo (1, 1,5, 2) como o Word a escreve: múltiplos da linha simples. */
export const entrelinha = (k: number) => ({ line: Math.round(240 * k), lineRule: LineRuleType.AUTO });

/** O alinhamento pelo nome do modelo ("justificado", "à esquerda", "centralizado", "à direita"). */
export function alinhamento(nome: string): (typeof AlignmentType)[keyof typeof AlignmentType] {
  if (nome === "justificado") return AlignmentType.JUSTIFIED;
  if (nome === "centralizado") return AlignmentType.CENTER;
  if (nome === "à direita") return AlignmentType.RIGHT;
  return AlignmentType.LEFT;
}

/** O espaço que a entrelinha põe abaixo de uma linha no Word, em pontos: (entrelinha − 1) linha simples da letra. */
const espacoAbaixoDaLinha = (entrelinha: number, tamanho: Medida): number => Math.max(0, (entrelinha - 1) * LINHA_SIMPLES * emPontos(tamanho));

/**
 * O que falta no Word embaixo de uma ilustração, em twips (R0d-1): o PDF põe embaixo dela o espaço que uma linha do
 * texto deixa abaixo de si (mais as linhas em branco do modelo, que os dois põem), e o Word não. A diferença vai no
 * espaço depois, para a página quebrar no mesmo lugar do PDF.
 */
export const faltaEmbaixo = (forma: FormaResolvida): number => twipsDePontos(espacoAbaixoDaLinha(forma.texto.entrelinha, forma.texto.tamanho));
