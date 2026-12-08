// Etapa 3m-1 (escrever com fluidez): o que a citação longa de vários
// parágrafos e a lista de referências levam para o Word (etapa 6, decisão 33).
// As alturas da linha e o Espaço em pontos passaram para a forma resolvida na
// 6a-1 (forma/texto.ts); o resto vai na 6a-1b.

import { ehTexto, type CitacaoLonga, type Trecho } from "../documento/modelo";
import { valorNoBloco } from "../modelos/excecoes";
import { valorEfetivo } from "../modelos/herdar";
import type { ModeloResolvido } from "../modelos/tipos";
import { ehComoNoEstilo, RECUO_DO_ESTILO_EM_CM } from "../modelos/valores";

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

/**
 * O recuo das linhas seguintes da lista de referências, em cm, para o PDF e
 * para o Word (4a-3). "como no estilo" (o estilo importado de uma revista)
 * segue o estilo CSL: 1,27 cm quando ele pede o recuo (hanging-indent), nenhum
 * quando não pede (escolha do Francisco, 01/12/2026). O que o estilo pede vem
 * da lista pronta (`ListaPronta.recuoDoEstilo`, citacoes/lista.ts).
 */
export function recuoDaListaEmCm(modelo: ModeloResolvido, recuoDoEstilo: boolean): number {
  const v = valorEfetivo(modelo, "referencias", "recuo das linhas seguintes")?.valor;
  if (!v) throw new Error(`o modelo ${modelo.identificacao.nome} não dá valor ao recuo das linhas seguintes da lista de referências`);
  if (ehComoNoEstilo(v)) return recuoDoEstilo ? RECUO_DO_ESTILO_EM_CM : 0;
  if (v.tipo !== "medida" || v.unidade !== "cm") throw new Error("o recuo das linhas seguintes da lista de referências precisa ser em cm ou “como no estilo”");
  return v.numero;
}
