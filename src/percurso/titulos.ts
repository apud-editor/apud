// O percurso do texto (6a-2): o que os conversores (o PDF e o Word; o
// Markdown, na 6d) dividem ao escrever os títulos, sem nada de um formato de
// saída. Até a 6a-2, estas contas moravam em conversor/typst.ts.
//
// O número de cada título é a mesma conta do editor (modelos/titulos.ts): o
// Apud numera quando o modelo liga; fora disso, vale o número que a pessoa
// escreveu no começo ("1.1 Contexto"). Dentro de um apêndice ou anexo, o
// título é parte dele e sai sem número automático.

import { textoDe } from "../documento/lista";
import { separarNumero } from "../documento/estrutura";
import { ehFormula, ehParteDepoisDoTexto, ehTexto, type Bloco, type Documento, type NaPaginaDeitada, type Titulo, type Trecho } from "../documento/modelo";
import { parteDeCadaBloco, partesComLetra } from "../documento/partes";
import { formaDosTitulos, numeroEscritoNoTitulo, type FormaDoTitulo } from "../modelos/titulos";
import type { ModeloResolvido } from "../modelos/tipos";

/** Se há algo escrito (texto ou citação), sem montar as citações. */
export const temConteudo = (trechos: Trecho[]): boolean => trechos.some((t) => !ehTexto(t) || t.texto.trim() !== "");

/** Os blocos dentro de um apêndice ou anexo (sem contar o próprio apêndice ou anexo): os títulos deles não levam número automático. */
export function blocosDentroDeParte(doc: Documento): Set<Bloco> {
  const doTexto = textoDe(doc);
  const partes = parteDeCadaBloco(doTexto);
  return new Set(doTexto.filter((b, i) => partes[i] && !ehParteDepoisDoTexto(b)));
}

/** A forma de cada título com conteúdo, na ordem do texto (a mesma conta do editor). */
export function formasDosTitulos(doc: Documento, modelo: ModeloResolvido): Map<Bloco, FormaDoTitulo> {
  const doTexto = textoDe(doc);
  const partes = new Map(partesComLetra(doTexto).map((p, i) => [doTexto[i], p]));
  const titulos = doTexto.filter((b): b is Titulo => b.tipo === "titulo" && temConteudo(b.trechos));
  const formas = formaDosTitulos(
    modelo,
    titulos.map((t) => ({ nivel: t.nivel, excecoes: t.excecoes, numaParte: partes.get(t) })),
    doc.dados.tipo,
  );
  return new Map(titulos.map((t, i) => [t, formas[i]]));
}

/**
 * Os blocos de dentro de um apêndice ou anexo que ficam fora do sumário e sem o número do Apud: todos, menos os títulos que
 * levam número (R27o-3).
 */
export const semAsSecoesNumeradas = (dentroDeParte: Set<Bloco>, formas: ReadonlyMap<Bloco, FormaDoTitulo>): Set<Bloco> => new Set([...dentroDeParte].filter((b) => !formas.get(b)?.naParte));

/** Tira do começo do título o número que a pessoa escreveu ("1.1 "). */
export function numeroDoTitulo(trechos: Trecho[]): { numero: string; trechos: Trecho[] } {
  const primeiro = trechos[0];
  if (!primeiro || !ehTexto(primeiro)) return { numero: "", trechos };
  const { numero, resto } = separarNumero(primeiro.texto);
  if (!numero) return { numero: "", trechos };
  return { numero, trechos: [{ ...primeiro, texto: resto }, ...trechos.slice(1)] };
}

/**
 * O número do título e o texto sem ele. Com a numeração automática
 * (`automatico`), o número é o do Apud (`doApud`), e um número de seção escrito
 * à mão no começo sai do texto (para não sair duas vezes). Sem ela (o nível não
 * numera, ou o título está dentro de um apêndice), o número é o que a pessoa
 * escreveu. O título do trabalho no começo do texto (`doComeco`, R14h) não é uma
 * seção: o "10" de "10 anos de estágio" é do título, e não um número.
 */
export function numeroETexto(b: Titulo, automatico: boolean, doApud: FormaDoTitulo | undefined, doComeco?: Titulo): { numero: string; trechos: Trecho[] } {
  if (!automatico) return b === doComeco ? { numero: "", trechos: b.trechos } : numeroDoTitulo(b.trechos);
  const primeiro = b.trechos[0];
  const escrito = primeiro && ehTexto(primeiro) ? numeroEscritoNoTitulo(primeiro.texto, !!doApud?.naParte) : undefined;
  return { numero: doApud?.numero ?? "", trechos: escrito ? [{ ...primeiro, texto: escrito.resto }, ...b.trechos.slice(1)] : b.trechos };
}

/**
 * Se o título corre no parágrafo de baixo (APA, níveis 4 e 5): o nível (com as exceções) pede, e o título e o
 * parágrafo seguinte têm texto. O PDF e o Word juntam os dois num parágrafo só.
 */
export function correNoParagrafo(naMesmaLinha: boolean, titulo: Titulo & NaPaginaDeitada, seguinte: Bloco | undefined): seguinte is Extract<Bloco, { tipo: "paragrafo" }> {
  // Um deitado e o outro em pé ficam em páginas diferentes (R26a). O rótulo de um enunciado fica na linha dele (R27c).
  return naMesmaLinha && temConteudo(titulo.trechos) && seguinte?.tipo === "paragrafo" && titulo.deitada === seguinte.deitada && !seguinte.noEnunciado && temConteudo(seguinte.trechos);
}

/** O último trecho que se lê no fim do título: um texto ou uma fórmula (a nota e a citação não contam). */
const fechaOTitulo = (t: Trecho) => (ehTexto(t) ? !!t.texto.trim() : ehFormula(t));

/**
 * O título sem o sinal que o fecha (APA: o ponto), como ele entra no sumário (decisão do Claude, 09/12/2026: o
 * título 4 ou 5 entra sem o ponto, corra ele no parágrafo ou não). Undefined quando ele não termina pelo sinal.
 */
export function semOFinal(trechos: Trecho[], final: string): Trecho[] | undefined {
  if (!final) return undefined;
  let k = trechos.length - 1;
  // Uma fórmula no fim (R27a-1) é conteúdo: o ponto de antes dela não fecha o título.
  while (k >= 0 && !fechaOTitulo(trechos[k])) k--;
  const t = trechos[k];
  if (!t || !ehTexto(t)) return undefined;
  const texto = t.texto.trimEnd();
  if (!texto.endsWith(final)) return undefined;
  return [...trechos.slice(0, k), { ...t, texto: texto.slice(0, -final.length) }, ...trechos.slice(k + 1)];
}

/** O que fecha um título na mesma linha do texto (APA: o ponto), se a pessoa não pôs pontuação; "" quando nada. */
export function finalQueFalta(trechos: Trecho[], final: string): string {
  const ultimo = [...trechos].reverse().find(fechaOTitulo);
  const termina = ultimo && ehTexto(ultimo) ? /[.?!:]$/.test(ultimo.texto.trim()) : false;
  return final && !termina ? final : "";
}

/** O título sem o espaço que sobrou no fim: na legenda corrida (R27o-7), o ponto vem colado na última palavra. */
export function semEspacoNoFim(trechos: Trecho[]): Trecho[] {
  const ultimo = trechos.at(-1);
  if (!ultimo || !ehTexto(ultimo) || !/\s$/.test(ultimo.texto)) return trechos;
  const texto = ultimo.texto.trimEnd();
  return texto ? [...trechos.slice(0, -1), { ...ultimo, texto }] : semEspacoNoFim(trechos.slice(0, -1));
}

/** Quantos títulos vêm logo acima de cada tabela (R27o-7): eles ficam na página dela. */
export function titulosAntesDasTabelas(doc: Documento): Map<Bloco, number> {
  const saida = new Map<Bloco, number>();
  let titulos = 0;
  for (const b of textoDe(doc)) {
    if (b.tipo === "tabela" && titulos) saida.set(b, titulos);
    titulos = b.tipo === "titulo" ? titulos + 1 : 0;
  }
  return saida;
}
