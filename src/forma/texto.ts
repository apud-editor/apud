// A forma resolvida do texto (etapa 6a-1): a fonte, o tamanho, a entrelinha,
// o alinhamento, o recuo e a hifenização do Texto; a forma de cada parágrafo
// (com o "só este"); os espaços antes e depois dos parágrafos; e as alturas da
// linha em pontos, como o Word mede (até a 6a-1, em conversor/fluidez.ts).

import { ehTexto, type Bloco, type Documento, type Espaco, type Excecoes, type Paragrafo, type TamanhoDoEspaco, type Trecho } from "../documento/modelo";
import { textoDe } from "../documento/lista";
import type { ModeloResolvido } from "../modelos/tipos";
import { semEspaco } from "../modelos/valores";
import { Leitor, LeitorDoBloco } from "./leitor";
import { formaDaLista, type FormaDaLista } from "./listas";
import { emPontos, LINHA_SIMPLES, mesmaMedida, type Medida } from "./medidas";

/** O que muda de um parágrafo para outro: o alinhamento, a entrelinha, o recuo da primeira linha e (R6k-3) o tamanho da letra. */
export interface FormaDoParagrafo {
  /** "justificado", "à esquerda", "centralizado" ou "à direita". */
  alinhamento: string;
  /** A entrelinha do modelo: 1 (simples), 1,5, 2 (dupla). */
  entrelinha: number;
  recuo: Medida;
  /** R6k-3: o tamanho da letra do parágrafo (o do Texto, se o Parágrafo e o "só este" não dizem outro). */
  tamanho: Medida;
}

/** A forma do Texto: a letra e o parágrafo das regras gerais. */
export interface FormaDoTexto extends FormaDoParagrafo {
  fonte: string;
  hifenizacao: boolean;
}

/** A forma do Texto, lida do modelo. */
export function formaDoTexto(modelo: ModeloResolvido): FormaDoTexto {
  const r = new Leitor(modelo);
  return {
    fonte: r.texto("texto", "fonte"),
    hifenizacao: r.sim("texto", "hifenização"),
    ...formaDoParagrafo(modelo, "texto"),
  };
}

/** A forma de um elemento de parágrafo (o Texto ou o Parágrafo), com as exceções "só este" do bloco, se houver. */
export function formaDoParagrafo(modelo: ModeloResolvido, elemento: "texto" | "paragrafo", excecoes?: Excecoes): FormaDoParagrafo {
  const r = new LeitorDoBloco(modelo, elemento, excecoes);
  return {
    alinhamento: r.texto(elemento, "alinhamento"),
    entrelinha: r.numero(elemento, "entrelinha"),
    recuo: r.medida(elemento, "recuo da primeira linha"),
    tamanho: r.medida(elemento, "tamanho"),
  };
}

/** Se dois parágrafos têm a mesma forma (então o de baixo segue as regras gerais). */
export const mesmaFormaDoParagrafo = (a: FormaDoParagrafo, b: FormaDoParagrafo) =>
  a.alinhamento === b.alinhamento && a.entrelinha === b.entrelinha && mesmaMedida(a.recuo, b.recuo) && mesmaMedida(a.tamanho, b.tamanho);

/**
 * R6k-3: o espaço que a entrelinha deixa embaixo de cada linha de um bloco do texto, em pontos: (entrelinha − 1) ×
 * a linha simples da letra dele (na ABNT, 12 pt e 1,5: 6,9 pt; um parágrafo de 10 pt na 1,5: 5,75 pt). O Word o põe
 * embaixo da linha; no PDF, é o intervalo entre os parágrafos, e dois vizinhos ficam com o maior dos dois.
 */
export const espacoDaEntrelinhaEmPontos = (f: { entrelinha: number; tamanho: Medida }): number =>
  Math.max(0, Math.round((f.entrelinha - 1) * LINHA_SIMPLES * emPontos(f.tamanho) * 100) / 100);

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
  /**
   * R6k-3: com um parágrafo de letra própria (este ou o vizinho), o espaço da linha em cima e embaixo, em pontos: o
   * maior dos dois vizinhos (`espacoDaEntrelinhaEmPontos`), como o PDF põe entre dois parágrafos e o Word passa a
   * pôr. Sem letra própria, não vem (o espaço da linha é o do texto, como antes).
   */
  linhaAcima?: number;
  linhaAbaixo?: number;
  /** A sobra da linha antes de outro bloco (`LinhasEmVolta`). */
  sobra?: number;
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
  const linhas = linhasEmVolta(doc, modelo);
  let depoisDoDeCima: TamanhoDoEspaco | undefined;
  for (const b of textoDe(doc)) {
    if (b.tipo !== "paragrafo") {
      depoisDoDeCima = undefined;
      continue;
    }
    if (!temConteudo(b.trechos)) continue;
    const { antes, depois } = espacosDoParagrafo(modelo, b);
    const acima = [depoisDoDeCima, antes].filter((t): t is TamanhoDoEspaco => t !== undefined && !semEspaco(t));
    if (acima.length || !semEspaco(depois)) {
      const l = linhas.get(b);
      espacos.set(b, { acima, abaixo: depois, ...(l ? { linhaAcima: l.acima, linhaAbaixo: l.abaixo, ...(l.sobra ? { sobra: l.sobra } : {}) } : {}) });
    }
    depoisDoDeCima = depois;
  }
  return espacos;
}

/** R6k-3: o espaço da linha em volta de um bloco de letra própria, em pontos (`linhasEmVolta`). */
export interface LinhasEmVolta {
  acima: number;
  abaixo: number;
  /**
   * Antes de outro bloco (não parágrafo nem lista), a linha deste menos a do texto (negativa com letra menor): vai
   * somada embaixo, por cima do espaço do bloco seguinte.
   */
  sobra?: number;
}

/**
 * R6k-3: o espaço da linha em cima e embaixo de um bloco do texto que corre (um parágrafo ou uma lista), em pontos,
 * quando ele ou o vizinho tem letra própria: o maior dos dois intervalos (`espacoDaEntrelinhaEmPontos`). O vizinho é
 * o parágrafo ou a lista logo antes ou logo depois (o parágrafo vazio não conta); outro bloco no meio (um título, uma
 * citação, uma figura) conta como o texto. É o espaço que o Word põe (o Word acerta os vizinhos com o mesmo número:
 * `acertarOsVizinhos`, em word/word.ts), e que o PDF passa a pôr em volta do bloco de letra própria. Sem letra
 * própria em volta, o bloco não entra (o PDF fica como antes).
 */
export function linhasEmVolta(doc: Documento, modelo: ModeloResolvido): Map<Bloco, LinhasEmVolta> {
  const texto = formaDoParagrafo(modelo, "texto");
  const daLista = new Map<Excecoes | undefined, FormaDaLista>();
  const forma = (b: Bloco): { entrelinha: number; tamanho: Medida } => {
    if (b.tipo === "paragrafo") return formaDoParagrafo(modelo, "paragrafo", b.excecoes);
    if (b.tipo !== "lista") return texto;
    if (!daLista.has(b.excecoes)) daLista.set(b.excecoes, formaDaLista(modelo, b.excecoes));
    return daLista.get(b.excecoes)!;
  };
  // Os blocos que correm, em sequência: outro bloco no meio corta (fica `undefined` entre eles).
  const seguidos: Array<{ bloco: Bloco; linha: number; propria: boolean } | undefined> = [];
  for (const b of textoDe(doc)) {
    if (b.tipo === "paragrafo" && !temConteudo(b.trechos)) continue;
    if (b.tipo !== "paragrafo" && b.tipo !== "lista") {
      seguidos.push(undefined);
      continue;
    }
    const f = forma(b);
    seguidos.push({ bloco: b, linha: espacoDaEntrelinhaEmPontos(f), propria: !mesmaMedida(f.tamanho, texto.tamanho) });
  }
  const doTexto = espacoDaEntrelinhaEmPontos(texto);
  const saida = new Map<Bloco, LinhasEmVolta>();
  seguidos.forEach((x, i) => {
    if (!x) return;
    const [deCima, deBaixo] = [seguidos[i - 1], seguidos[i + 1]];
    if (!x.propria && !deCima?.propria && !deBaixo?.propria) return;
    // Depois de outro bloco (um título, uma citação), o espaço em cima é o do texto: o Word põe o espaço da linha
    // embaixo de cada linha, então o bloco de letra própria não muda o espaço que vem de cima.
    const acima = deCima ? Math.max(deCima.linha, x.linha) : doTexto;
    // Antes de outro bloco, embaixo vai o espaço do texto e a diferença entre a linha deste e a do texto (`sobra`, que
    // é negativa quando a letra é menor), que o PDF soma ao espaço do bloco seguinte, como o Word (que põe o espaço da
    // linha embaixo da última linha, antes do espaço do bloco seguinte).
    const antesDeOutro = !deBaixo && i + 1 < seguidos.length;
    const sobra = antesDeOutro ? Math.round((x.linha - doTexto) * 100) / 100 : 0;
    saida.set(x.bloco, { acima, abaixo: deBaixo ? Math.max(x.linha, deBaixo.linha) : doTexto, ...(sobra ? { sobra } : {}) });
  });
  return saida;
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
