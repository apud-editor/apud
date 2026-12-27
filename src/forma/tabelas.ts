// A tabela como valores prontos (etapa 3l-1): a conta que o PDF usa e o Word
// (etapa 6) vai usar, sem medir texto nenhum (prova do Word, 30/11/2026).
//
//   - A largura das colunas: com as larguras guardadas na tabela, cada coluna
//     tem a medida dela, em cm, e a tabela tem a soma (no Word, a largura de
//     cada coluna, "w:gridCol", e da tabela, fixas). Sem elas, a tabela é
//     automática: na largura do texto (no Word, 100% da largura, com as colunas
//     ajustadas pelo Word) ou na do conteúdo (IBGE; no Word, "AutoAjuste ao
//     conteúdo": o próprio Word mede). Escolha do Francisco (30/11/2026): o PDF
//     continua medido pelo Typst, como sempre, e o Word ajusta sozinho.
//   - Os fios: todos (a tabela "Todos" e o Quadro, que é fechado nas laterais)
//     ou só os do IBGE e da APA (em cima e embaixo do cabeçalho e no fim).
//   - O rótulo e a lista: "Quadro" ou "Tabela", pela espécie do modelo
//     (modelos/ilustracoes.ts, numerarIlustracoes).

import type { Tabela } from "../documento/modelo";
import { larguraDaTabela } from "../documento/tabela";
import { ELEMENTO_DO_QUADRO, valorNoBloco } from "../modelos/excecoes";
import type { ModeloResolvido } from "../modelos/tipos";
import { paginaImpressa } from "./pagina";

export type LarguraDasColunas =
  /** As colunas com a medida delas, em cm, e a tabela com a soma. */
  | { forma: "fixa"; colunas: number[]; total: number; porcentagens: number[] }
  /** Sem larguras guardadas: o Word ajusta as colunas, na largura do texto ou na do conteúdo. */
  | { forma: "automática"; ajuste: "largura do texto" | "largura do conteúdo" };

/** A largura do texto na página, em cm (o papel menos as margens da esquerda e da direita). */
export function larguraDoTextoNaPagina(modelo: ModeloResolvido): number {
  const p = paginaImpressa(modelo);
  return p.tamanho.largura - p.margens.esquerda - p.margens.direita;
}

/** A largura do texto numa página deitada (R26a), em cm: o papel vira, e as margens ficam cada uma no seu lado. */
export function larguraDoTextoDeitado(modelo: ModeloResolvido): number {
  const p = paginaImpressa(modelo);
  return p.tamanho.altura - p.margens.esquerda - p.margens.direita;
}

const duasCasas = (x: number) => Math.round(x * 100) / 100;

/** O elemento da tabela no modelo: o da Tabela ou, no quadro, o do Quadro. */
export const elementoDaTabela = (t: Pick<Tabela, "especie">): string => (t.especie === "quadro" ? ELEMENTO_DO_QUADRO : "ilustracoes.tabela");

/** A largura das colunas de uma tabela, como valores prontos para o Word. `texto`: a largura do texto onde ela está, em cm. */
export function larguraDasColunas(t: Pick<Tabela, "larguras" | "linhas" | "especie" | "excecoes">, modelo: ModeloResolvido, texto = larguraDoTextoNaPagina(modelo)): LarguraDasColunas {
  const colunas = t.linhas[0]?.length ?? 0;
  if (t.larguras && t.larguras.length === colunas) {
    const cm = t.larguras.map((l) => duasCasas((l * texto) / 100));
    return { forma: "fixa", colunas: cm, total: duasCasas((Math.min(100, larguraDaTabela(t.larguras)) * texto) / 100), porcentagens: [...t.larguras] };
  }
  const largura = valorNoBloco(modelo, elementoDaTabela(t), "largura", t.excecoes)?.texto;
  return { forma: "automática", ajuste: largura === "largura do conteúdo" ? "largura do conteúdo" : "largura do texto" };
}

/** Os fios da tabela: todos (a tabela "Todos" e o Quadro) ou os do IBGE e da APA. */
export function fiosDaTabela(t: Pick<Tabela, "especie" | "excecoes" | "fios">, modelo: ModeloResolvido): { todos: boolean; embaixoDasLinhas: number[] } {
  const fios = valorNoBloco(modelo, elementoDaTabela(t), "fios", t.excecoes)?.texto;
  return { todos: fios !== "acima e abaixo do cabeçalho e no fim, sem fios nas laterais", embaixoDasLinhas: [...(t.fios ?? [])] };
}
