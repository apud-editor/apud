// Que equações em linha própria saem menores no PDF, perguntado enquanto se escreve (R27o-6, item 49). Quem responde é o motor do
// PDF, com a mesma ajuda da exportação (typst.ts, `ajudaDaEquacao`): assim a marca na tela nunca diz uma coisa, e o arquivo, outra.
// Ele recebe só as equações que têm chance de não caber, e não o trabalho inteiro: a resposta vem em um instante.

import { comTexto, textoDe } from "../documento/lista";
import type { Documento, Equacao } from "../documento/modelo";
import { lerFormula } from "./ler";
import { medidaDaFormula } from "./medida";

/** A menor coluna que se usa (duas colunas numa folha A4, com letra de 12 pt) tem uns 18 em: abaixo disto, a equação sempre cabe. */
const SEMPRE_CABE_EM = 12;

/** O trabalho só com as equações que talvez não caibam, e o lugar de cada uma no texto. Null: nenhuma. */
export function soAsQueTalvezNaoCaibam(doc: Documento): { doc: Documento; lugares: number[] } | null {
  const lugares: number[] = [];
  const equacoes = textoDe(doc).filter((b, i): b is Equacao => {
    if (b.tipo !== "equacao") return false;
    const { formula } = lerFormula(b);
    const grande = !!formula && medidaDaFormula(formula, true).largura > SEMPRE_CABE_EM;
    if (grande) lugares.push(i);
    return grande;
  });
  if (!equacoes.length) return null;
  return { doc: comTexto({ ...doc, blocos: [], referencias: [], imagens: [] }, equacoes), lugares };
}
