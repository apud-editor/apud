// Onde começa e acaba cada enunciado (R27c): teorema, definição, demonstração. Uma conta só, para o número, o PDF, o Word, o
// Markdown, a tela e a referência cruzada.
//
//   - O rótulo é um bloco do texto ("enunciado"), e o texto dele são os blocos seguintes com a marca `noEnunciado`.
//   - Um título, um apêndice, um anexo, o glossário, o índice, a lista de referências e outro rótulo o encerram, com marca ou não.
//   - A marca sem rótulo acima não vale nada.

import { formulaVazia } from "../equacoes/ler";
import { ehTexto, type Bloco, type Enunciado, type EspecieDeEnunciado, type ItemDeLista, type Trecho } from "./modelo";

/** O começo do código dos enunciados e o dos itens de lista: por ele, a referência cruzada sabe dizer o que foi apagado. */
export const CODIGO_DO_ENUNCIADO = "enu-";
export const CODIGO_DO_ITEM = "item-";

/** O nome de cada tipo, como a tela o mostra. O de "outro" é o que a pessoa escreveu. */
export const NOMES_DOS_ENUNCIADOS: Readonly<Record<Exclude<EspecieDeEnunciado, "outro">, string>> = {
  teorema: "Teorema",
  lema: "Lema",
  corolario: "Corolário",
  proposicao: "Proposição",
  definicao: "Definição",
  exemplo: "Exemplo",
  observacao: "Observação",
  demonstracao: "Demonstração",
};

/** Cada tipo com o artigo: "o teorema", "a definição". O "outro nome" é qualquer coisa, e fica sem ele. */
export const oEnunciado = (especie: EspecieDeEnunciado): { artigo: "o" | "a"; nome: string } | null =>
  especie === "outro" ? null : { artigo: /(ção|dade)$/.test(NOMES_DOS_ENUNCIADOS[especie]) ? "a" : "o", nome: NOMES_DOS_ENUNCIADOS[especie].toLowerCase() };

/** O maior nome de tipo que a pessoa pode escrever em "Outro nome". */
export const MAXIMO_DO_OUTRO_NOME = 40;

/** "Outro nome" como se guarda: numa linha só. "" quando não sobra nada. */
export const outroNomeValido = (nome: string): string => nome.replace(/\s+/g, " ").trim().slice(0, MAXIMO_DO_OUTRO_NOME).trim();

/** Os blocos que nunca são de um enunciado: eles o encerram. */
const ENCERRAM: ReadonlySet<Bloco["tipo"]> = new Set<Bloco["tipo"]>(["titulo", "apendice", "anexo", "glossario", "indice", "referencias", "enunciado"]);
export const encerraOEnunciado = (tipo: Bloco["tipo"]): boolean => ENCERRAM.has(tipo);

/** Um enunciado no texto: o rótulo e os blocos dele. */
export interface EnunciadoNoTexto {
  rotulo: Enunciado;
  /** A posição do rótulo no texto. */
  indice: number;
  /** Os blocos do enunciado, na ordem: estão nas posições `indice + 1` em diante, sem falha. */
  blocos: Bloco[];
}

export function enunciadosDoTexto(blocos: readonly Bloco[]): EnunciadoNoTexto[] {
  const saida: EnunciadoNoTexto[] = [];
  blocos.forEach((rotulo, indice) => {
    if (rotulo.tipo !== "enunciado") return;
    let fim = indice + 1;
    while (fim < blocos.length && blocos[fim].noEnunciado && !encerraOEnunciado(blocos[fim].tipo)) fim++;
    saida.push({ rotulo, indice, blocos: blocos.slice(indice + 1, fim) });
  });
  return saida;
}

/**
 * Os blocos sem marca solta e sem rótulo sozinho: a marca que não tem rótulo acima sai, e o rótulo sem nenhum bloco ganha um
 * parágrafo vazio. O que a pessoa escreveu fica. E o rótulo fica na folha (em pé ou deitada) do primeiro bloco dele.
 */
export function comOsEnunciadosCertos(blocos: readonly Bloco[]): Bloco[] {
  const saida: Bloco[] = [];
  let aberto = false;
  const fechar = () => {
    if (saida.at(-1)?.tipo === "enunciado") saida.push({ tipo: "paragrafo", noEnunciado: true, ...(saida.at(-1)!.deitada ? { deitada: true as const } : {}), trechos: [] });
  };
  for (const b of blocos) {
    const { noEnunciado, ...semMarca } = b;
    const dele: boolean = !!noEnunciado && aberto && !encerraOEnunciado(b.tipo);
    if (!dele) fechar();
    const rotulo = saida.at(-1);
    if (dele && rotulo?.tipo === "enunciado" && !rotulo.deitada !== !b.deitada) {
      const { deitada: _, ...emPe } = rotulo;
      saida[saida.length - 1] = b.deitada ? { ...emPe, deitada: true } : emPe;
    }
    aberto = dele || b.tipo === "enunciado";
    saida.push(noEnunciado && !dele ? (semMarca as Bloco) : b);
  }
  fechar();
  return saida;
}

/** Os itens de uma lista e os de dentro deles, na ordem em que se leem. */
export const todosOsItens = (itens: readonly ItemDeLista[]): ItemDeLista[] => itens.flatMap((i) => [i, ...todosOsItens(i.subitens ?? [])]);

const temTexto = (trechos: readonly Trecho[]) => trechos.some((t) => !ehTexto(t) || t.texto.trim() !== "");
const itemTemTexto = (i: ItemDeLista): boolean => temTexto(i.trechos) || !!i.maisParagrafos?.some(temTexto) || !!i.subitens?.some(itemTemTexto);

/** Se o bloco põe algo na página. A quebra, a página em branco e o Espaço não são conteúdo. */
export function blocoTemAlgo(b: Bloco): boolean {
  switch (b.tipo) {
    case "paragrafo":
      return temTexto(b.trechos);
    case "citacaoLonga":
      return b.paragrafos.some(temTexto);
    case "lista":
      return b.itens.some(itemTemTexto);
    case "equacao":
      return !formulaVazia(b.formula);
    case "quebra":
    case "paginaEmBranco":
    case "espaco":
      return false;
    default:
      return true;
  }
}

/** O enunciado sem nada escrito não sai e não conta, tenha nome ou não. */
export const enunciadoVazio = (e: Pick<EnunciadoNoTexto, "blocos">): boolean => !e.blocos.some(blocoTemAlgo);

/** Os trechos sem os espaços das pontas: o nome, entre parênteses, não tem um espaço solto dentro deles. */
export function semEspacosNasPontas(trechos: readonly Trecho[]): Trecho[] {
  const saida = [...trechos];
  for (;;) {
    const t = saida[0];
    if (!t || !ehTexto(t)) break;
    const texto = t.texto.trimStart();
    if (texto) {
      saida[0] = { ...t, texto };
      break;
    }
    saida.shift();
  }
  for (;;) {
    const t = saida.at(-1);
    if (!t || !ehTexto(t)) break;
    const texto = t.texto.trimEnd();
    if (texto) {
      saida[saida.length - 1] = { ...t, texto };
      break;
    }
    saida.pop();
  }
  return saida;
}
