// O "esquema" da versão 1: a lista de regras de um perfil de norma, com o tipo
// de valor de cada uma. Na versão 2, os esquemas da ABNT e da APA só dão o tipo
// às regras do grupo "o que a norma diz" dos elementos (modelos/elementos.ts).
// As regras de citação e referência são uma lista só, para todas as normas,
// desde a etapa 5a-3 (modelos/citacoes.ts).

import type { TipoValor } from "./valores";

export interface DefinicaoRegra {
  chave: string;
  tipo: TipoValor;
  secao: string;
  /** As linhas do checklist que esta regra cobre (para conferir a cobertura). */
  checklist: string[];
}

export interface EsquemaNorma {
  /** Nome da família de regras, igual ao campo "perfil" do perfil original. */
  norma: string;
  regras: DefinicaoRegra[];
}

/**
 * Ajuda a escrever o esquema em blocos: cada seção do checklist com as suas
 * regras, e cada regra com a linha do checklist que cobre.
 */
export function secao(
  nome: string,
  regras: Array<[chave: string, tipo: TipoValor, checklist: string | string[]]>,
): DefinicaoRegra[] {
  return regras.map(([chave, tipo, checklist]) => ({
    chave,
    tipo,
    secao: nome,
    checklist: Array.isArray(checklist) ? checklist : [checklist],
  }));
}
