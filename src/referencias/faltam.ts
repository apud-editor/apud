// "Faltam dados" (R6i, M-27): a etiqueta amarela da obra na gaveta Referências. A conta é a mesma da faixa amarela do
// formulário da obra: o modelo do trabalho usaria o dado, o tipo da obra o pede, e ele está vazio. Só os campos de texto,
// o autor e o ano (os papéis e a obra original ficam para o formulário).

import type { Bloco, ObraSemCitacao, Referencia } from "../documento/modelo";
import { contarBlocosDaObra, contarCitacoes } from "./lista";
import { camposDoTipo, referenciaParaFormulario } from "./formulario";
import { fazFalta, type ChaveMostrada } from "./previa-do-formulario";

export interface QuemSabeOQueOModeloMostra {
  camposMostrados(tipo: Referencia["tipo"], caso?: string): Promise<Set<ChaveMostrada>>;
}

/** A obra tem algum dado que o modelo do trabalho usaria e que está vazio? */
export async function faltamDadosDaObra(r: Referencia, estilo: QuemSabeOQueOModeloMostra): Promise<boolean> {
  const f = referenciaParaFormulario(r);
  const mostrados = await estilo.camposMostrados(f.tipo, f.subtipo || undefined);
  const semAutor = f.autores.every((a) => (a.tipo === "pessoa" ? !a.sobrenome.trim() : !a.nome.trim()));
  const semData = !f.data.ano.trim() && !f.dataIncerta.trim();
  if (semAutor || semData) return true;
  return camposDoTipo(f.tipo, f.subtipo).some((c) => !c.raro && mostrados.has(c.chave) && fazFalta(f.tipo, c.chave) && !f.texto[c.chave].trim());
}

/** Quantas obras têm a etiqueta "faltam dados" (R8f, linha 55: a linha discreta da janela Exportar). */
export async function contarObrasComFalta(obras: readonly Referencia[], estilo: QuemSabeOQueOModeloMostra): Promise<number> {
  const faltam = await Promise.all(obras.map((o) => faltamDadosDaObra(o, estilo).catch(() => false)));
  return faltam.filter(Boolean).length;
}

/**
 * A obra sai no que se exporta (R9b, W19)? Sai a citada (no texto, nas notas, nas figuras), a de um bloco "Referência da
 * obra" e a marcada "nas referências" ou "consultada". A "ainda não citada" (sem citação, sem bloco e sem marca) não sai
 * em lugar nenhum: os dados que faltam nela não aparecem no PDF nem no Word.
 */
export const obraSai = (id: string, citacoes: ReadonlyMap<string, number>, nosBlocos: ReadonlyMap<string, number>, marcas: Readonly<Record<string, ObraSemCitacao | undefined>>): boolean =>
  (citacoes.get(id) ?? 0) > 0 || (nosBlocos.get(id) ?? 0) > 0 || !!marcas[id];

/** As obras do trabalho que saem no que se exporta (W19): a conta e o "Ver" da linha "N obras com dados faltando" olham só estas. */
export function obrasQueSaem(obras: readonly Referencia[], blocos: Bloco[], marcas: Readonly<Record<string, ObraSemCitacao | undefined>> = {}): Referencia[] {
  const citacoes = contarCitacoes(blocos);
  const nosBlocos = contarBlocosDaObra(blocos);
  return obras.filter((o) => obraSai(o.id, citacoes, nosBlocos, marcas));
}
