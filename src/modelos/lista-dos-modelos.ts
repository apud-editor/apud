// A tela Modelos (R6h; R3e, R4b-4): as contas da lista, com as colunas "Vem de", "Estilo de citação" e "Usado em".
// Fica fora de galeria.ts porque usa "Como citar" (referencias/como-citar.ts), que já usa galeria.ts.

import { comoCitarNoEditor } from "../referencias/como-citar";
import { nomeParaAPessoa, tituloDoEstiloImportado } from "./galeria";
import { valorEfetivo } from "./herdar";
import type { Modelo, ModeloResolvido } from "./tipos";

/** "Vem de": a norma, num modelo do Apud ("NBR 14724:2024 · 6023:2025 · 10520:2023"); num modelo seu, o modelo de cima. */
export function vemDeNaLista(m: Pick<Modelo, "identificacao">, doApud: boolean): string {
  const id = m.identificacao;
  if (doApud) return id.normas ?? (id.herdaDe ? nomeParaAPessoa(id.herdaDe) : "");
  return id.herdaDe ? nomeParaAPessoa(id.herdaDe) : "";
}

/**
 * "Estilo de citação": o estilo da revista, se o modelo escreve um; senão, a forma de citar como o Editor de modelo a
 * chama ("Autor e data (ABNT)", "Vancouver"). `deCima` é o modelo de onde ele vem (para saber se o estilo é dele).
 */
export function estiloDeCitacaoNaLista(m: ModeloResolvido, deCima?: ModeloResolvido): string {
  const daRevista = tituloDoEstiloImportado(m);
  if (daRevista) return daRevista;
  const como = comoCitarNoEditor(deCima ?? m, m);
  const rotulo = como?.opcoes.find((o) => o.id === como.atual)?.rotulo;
  if (rotulo) return rotulo;
  return (valorEfetivo(m, "citacoes", "estilo csl")?.texto ?? "").replace(/\.csl$/, "");
}

/** Os trabalhos que usam o modelo (pelo código, que não muda quando o modelo é renomeado), em ordem de nome. */
export function trabalhosDoModelo<T extends { nome: string; modelo: { identificacao: { id: string } } }>(codigo: string, trabalhos: ReadonlyArray<T>): T[] {
  return trabalhos.filter((t) => t.modelo.identificacao.id === codigo).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Só os nomes (a conta e o Editor de modelo). */
export function trabalhosQueUsam(codigo: string, trabalhos: ReadonlyArray<{ nome: string; modelo: { identificacao: { id: string } } }>): string[] {
  return trabalhosDoModelo(codigo, trabalhos).map((t) => t.nome);
}

/** "Usado em": "1 trabalho", "3 trabalhos" ou "Nenhum". */
export const usadoEmNaLista = (n: number) => (n === 0 ? "Nenhum" : n === 1 ? "1 trabalho" : `${n} trabalhos`);
