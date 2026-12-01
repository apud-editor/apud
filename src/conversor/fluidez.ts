// Etapa 3m-1 (escrever com fluidez): o que o Espaço e a citação longa de
// vários parágrafos levam para o Word (etapa 6, decisão 33). O PDF sai pelo
// conversor do Typst (typst.ts); aqui ficam os valores prontos, sem nada que
// só o Typst saiba fazer, para o conversor do Word escrever direto.

import { ehTexto, type CitacaoLonga, type Espaco, type TamanhoDoEspaco, type Trecho } from "../documento/modelo";
import { valorNoBloco } from "../modelos/excecoes";
import type { ModeloResolvido } from "../modelos/tipos";

/** Altura da linha simples, em vezes o tamanho da fonte, como no Word (a mesma do conversor do Typst). */
const LINHA_SIMPLES = 1.15;

const duasCasas = (x: number) => Math.round(x * 100) / 100;

function numeroDoModelo(modelo: ModeloResolvido, elemento: string, propriedade: string, excecoes?: Record<string, string>): number {
  const v = valorNoBloco(modelo, elemento, propriedade, excecoes)?.valor;
  if (!v || (v.tipo !== "medida" && v.tipo !== "espacamento")) throw new Error(`o modelo ${modelo.identificacao.nome} não dá um número a “${propriedade}” em ${elemento}`);
  return v.numero;
}

/**
 * A altura de uma linha do Texto, em pontos: o tamanho da fonte × a
 * entrelinha × 1,15, como o Word mede (na ABNT, 12 pt e 1,5: 20,7 pt; na
 * APA, 12 pt e duplo: 27,6 pt). É a "linha" do Espaço e dos espaços antes e
 * depois em linhas.
 */
export function alturaDaLinhaEmPontos(modelo: ModeloResolvido): number {
  const tamanho = valorNoBloco(modelo, "texto", "tamanho")?.valor;
  if (!tamanho || tamanho.tipo !== "medida" || tamanho.unidade !== "pt") throw new Error("o tamanho do Texto precisa ser em pt");
  return duasCasas(tamanho.numero * numeroDoModelo(modelo, "texto", "entrelinha") * LINHA_SIMPLES);
}

/**
 * O Espaço no Word (decisão do Claude na 3m-1): vira **espaço antes do bloco
 * seguinte, em pontos**, somado ao espaço antes que esse bloco já tiver (a
 * soma, escolha do Francisco). Sem bloco seguinte, vira espaço depois do
 * anterior. Como no PDF, ele some no alto de uma página que começa sozinha e
 * fica depois de uma quebra de página posta pela pessoa (o Word faz assim
 * com o espaço antes).
 *
 * Desde a 4a-1 (decisão 18), serve também para os espaços do modelo (antes,
 * depois, entre as referências; tamanhoDoValor, em modelos/valores.ts): as
 * linhas, com meia linha, viram pontos pela altura da linha (a do Texto; na
 * lista de referências, a simples); os pontos vão como estão.
 */
export function espacoEmPontos(t: Espaco | TamanhoDoEspaco, modelo: ModeloResolvido, linha = alturaDaLinhaEmPontos(modelo)): number {
  return "pontos" in t ? t.pontos : duasCasas(t.linhas * linha);
}

/**
 * A linha simples do Texto, em pontos (o tamanho da fonte × 1,15; 13,8 pt com
 * 12 pt). É a linha do "espaço entre as referências", como no PDF: a lista
 * conta as linhas em branco pela linha simples (espacoEmPontos(t, modelo, esta)).
 */
export function alturaDaLinhaSimplesEmPontos(modelo: ModeloResolvido): number {
  const tamanho = valorNoBloco(modelo, "texto", "tamanho")?.valor;
  if (!tamanho || tamanho.tipo !== "medida" || tamanho.unidade !== "pt") throw new Error("o tamanho do Texto precisa ser em pt");
  return duasCasas(tamanho.numero * LINHA_SIMPLES);
}

/** Um parágrafo da citação longa como vai para o Word: o texto e o recuo da primeira linha, em cm. */
export interface ParagrafoDaCitacaoNoWord {
  trechos: Trecho[];
  /** O recuo da primeira linha, em cm, além do recuo à esquerda da citação (0 no primeiro). */
  primeiraLinha: number;
}

const temTexto = (p: Trecho[]) => p.some((t) => !ehTexto(t) || t.texto.trim() !== "");

/**
 * Os parágrafos da citação longa no Word: cada um vira um parágrafo do Word
 * com o mesmo estilo da citação; o primeiro sem recuo e os seguintes com o
 * "recuo dos parágrafos seguintes" (APA: 1,27 cm). Os vazios não saem, como no PDF.
 */
export function paragrafosDaCitacaoNoWord(b: CitacaoLonga, modelo: ModeloResolvido): ParagrafoDaCitacaoNoWord[] {
  const v = valorNoBloco(modelo, "citacaoLonga", "recuo dos parágrafos seguintes", b.excecoes)?.valor;
  if (!v || v.tipo !== "medida" || (v.unidade !== "cm" && v.numero !== 0)) throw new Error("o recuo dos parágrafos seguintes da citação longa precisa ser em cm");
  return b.paragrafos.filter(temTexto).map((trechos, i) => ({ trechos, primeiraLinha: i === 0 ? 0 : v.numero }));
}
