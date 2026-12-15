// A forma resolvida do texto (etapa 6a-1): a fonte, o tamanho, a entrelinha,
// o alinhamento, o recuo e a hifenização do Texto; a forma de cada parágrafo
// (com o "só este"); os espaços antes e depois dos parágrafos; e as alturas da
// linha em pontos, como o Word mede (até a 6a-1, em conversor/fluidez.ts).

import { ehTexto, type Bloco, type Documento, type Espaco, type Excecoes, type Paragrafo, type TamanhoDoEspaco, type Trecho } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import type { ModeloResolvido } from "../modelos/tipos";
import { semEspaco } from "../modelos/valores";
import { Leitor, LeitorDoBloco } from "./leitor";
import { LINHA_SIMPLES, mesmaMedida, type Medida } from "./medidas";

/** O que muda de um parágrafo para outro: o alinhamento, a entrelinha e o recuo da primeira linha. */
export interface FormaDoParagrafo {
  /** "justificado", "à esquerda", "centralizado" ou "à direita". */
  alinhamento: string;
  /** A entrelinha do modelo: 1 (simples), 1,5, 2 (dupla). */
  entrelinha: number;
  recuo: Medida;
}

/** A forma do Texto: a letra e o parágrafo das regras gerais. */
export interface FormaDoTexto extends FormaDoParagrafo {
  fonte: string;
  tamanho: Medida;
  hifenizacao: boolean;
}

/** A forma do Texto, lida do modelo. */
export function formaDoTexto(modelo: ModeloResolvido): FormaDoTexto {
  const r = new Leitor(modelo);
  return {
    fonte: r.texto("texto", "fonte"),
    tamanho: r.medida("texto", "tamanho"),
    hifenizacao: r.sim("texto", "hifenização"),
    ...formaDoParagrafo(modelo, "texto"),
  };
}

/** A forma de um elemento de parágrafo (o Texto ou o Parágrafo), com as exceções "só este" do bloco, se houver. */
export function formaDoParagrafo(modelo: ModeloResolvido, elemento: "texto" | "paragrafo", excecoes?: Excecoes): FormaDoParagrafo {
  const r = new LeitorDoBloco(modelo, elemento, excecoes);
  return { alinhamento: r.texto(elemento, "alinhamento"), entrelinha: r.numero(elemento, "entrelinha"), recuo: r.medida(elemento, "recuo da primeira linha") };
}

/** Se dois parágrafos têm a mesma forma (então o de baixo segue as regras gerais). */
export const mesmaFormaDoParagrafo = (a: FormaDoParagrafo, b: FormaDoParagrafo) => a.alinhamento === b.alinhamento && a.entrelinha === b.entrelinha && mesmaMedida(a.recuo, b.recuo);

/**
 * O espaço antes e o depois de um parágrafo (o do Parágrafo, que os herda do
 * Texto, com o "só este" dele). O Word os escreve assim, cada um no seu
 * parágrafo, e os soma sozinho entre dois parágrafos (6a-2).
 */
export function espacosDoParagrafo(modelo: ModeloResolvido, b: Pick<Paragrafo, "excecoes">): { antes: TamanhoDoEspaco; depois: TamanhoDoEspaco } {
  const r = new LeitorDoBloco(modelo, "paragrafo", b.excecoes);
  return { antes: r.espaco("paragrafo", "espaço antes"), depois: r.espaco("paragrafo", "espaço depois") };
}

/**
 * 3n-2c (ideia 15): o espaço em cima e embaixo de um parágrafo do texto.
 * `acima` são os espaços que se somam ao da linha (o depois do parágrafo de
 * cima e o antes deste, os que não são zero); `abaixo`, o depois deste.
 */
export interface EspacosDoParagrafo {
  acima: TamanhoDoEspaco[];
  abaixo: TamanhoDoEspaco;
}

const temConteudo = (trechos: Trecho[]) => trechos.some((t) => !ehTexto(t) || t.texto.trim());

/**
 * Os espaços antes e depois dos parágrafos do texto (do Parágrafo, que os
 * herda do Texto, com o "só este" de cada um). Entre dois parágrafos, os dois
 * se somam, como no Word: o espaço da linha, mais o depois do de cima, mais o
 * antes do de baixo. Só entram os parágrafos que têm espaço antes ou depois
 * (ou vêm depois de um que tem); sem nenhum, o parágrafo sai como antes. O
 * parágrafo vazio não sai, e os vizinhos dele ficam juntos; outro bloco no
 * meio corta a soma.
 */
export function espacosDosParagrafos(doc: Documento, modelo: ModeloResolvido): Map<Bloco, EspacosDoParagrafo> {
  const espacos = new Map<Bloco, EspacosDoParagrafo>();
  let depoisDoDeCima: TamanhoDoEspaco | undefined;
  for (const b of textoDe(doc)) {
    if (b.tipo !== "paragrafo") {
      depoisDoDeCima = undefined;
      continue;
    }
    if (!temConteudo(b.trechos)) continue;
    const { antes, depois } = espacosDoParagrafo(modelo, b);
    const acima = [depoisDoDeCima, antes].filter((t): t is TamanhoDoEspaco => t !== undefined && !semEspaco(t));
    if (acima.length || !semEspaco(depois)) espacos.set(b, { acima, abaixo: depois });
    depoisDoDeCima = depois;
  }
  return espacos;
}

// ---------------------------------------------------------------------------
// As alturas da linha em pontos, como o Word mede (etapa 3m-1)

const duasCasas = (x: number) => Math.round(x * 100) / 100;

/** O tamanho da letra do Texto, em pontos. */
function tamanhoEmPontos(modelo: ModeloResolvido): number {
  const tamanho = new Leitor(modelo).medida("texto", "tamanho");
  if (tamanho.unidade !== "pt") throw new Error("o tamanho do Texto precisa ser em pt");
  return tamanho.numero;
}

/**
 * A altura de uma linha do Texto, em pontos: o tamanho da fonte × a
 * entrelinha × 1,15, como o Word mede (na ABNT, 12 pt e 1,5: 20,7 pt; na
 * APA, 12 pt e duplo: 27,6 pt). É a "linha" do Espaço e dos espaços antes e
 * depois em linhas.
 */
export function alturaDaLinhaEmPontos(modelo: ModeloResolvido): number {
  return duasCasas(tamanhoEmPontos(modelo) * new Leitor(modelo).numero("texto", "entrelinha") * LINHA_SIMPLES);
}

/**
 * A linha simples do Texto, em pontos (o tamanho da fonte × 1,15; 13,8 pt com
 * 12 pt). É a linha do "espaço entre as referências", como no PDF: a lista
 * conta as linhas em branco pela linha simples (espacoEmPontos(t, modelo, esta)).
 */
export function alturaDaLinhaSimplesEmPontos(modelo: ModeloResolvido): number {
  return duasCasas(tamanhoEmPontos(modelo) * LINHA_SIMPLES);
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
