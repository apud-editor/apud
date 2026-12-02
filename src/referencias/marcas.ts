// As marcas de uma obra que entra na lista sem citação no texto (parte 5d-2,
// ideias 24 e 32): "nas referências" (a obra citada à mão ou dentro de uma
// imagem) e "consultada" (lida e não citada). As marcas ficam no trabalho
// (Documento.obrasSemCitacao) e valem só para a obra que NÃO é citada: citada
// no texto, a obra já está na lista, e a gaveta não oferece a marca.
// Só conta, sem tela.

import type { ObraSemCitacao } from "../documento/modelo";

export type MarcasDasObras = Record<string, ObraSemCitacao>;

/** O nome da marca na tela, no botão e no selo. */
export const NOME_DA_MARCA: Record<ObraSemCitacao, string> = {
  "nas referências": "nas referências",
  consultada: "consultada",
};

/** O que cada marca explica à pessoa. */
export const EXPLICACAO_DA_MARCA: Record<ObraSemCitacao, string> = {
  "nas referências": "Entra na lista de referências mesmo sem citação no texto (a obra citada à mão ou dentro de uma imagem).",
  consultada: "Lida e não citada: o modelo decide se sai junto das referências ou numa lista à parte (“Obras consultadas”).",
};

/** As marcas depois de pôr, trocar ou tirar a de uma obra (`null` tira). Sem nenhuma, devolve `undefined` (o trabalho não guarda o campo). */
export function comAMarca(marcas: MarcasDasObras | undefined, id: string, marca: ObraSemCitacao | null): MarcasDasObras | undefined {
  const { [id]: _antes, ...resto } = marcas ?? {};
  const novas = marca ? { ...resto, [id]: marca } : resto;
  return Object.keys(novas).length ? novas : undefined;
}

/** As marcas só das obras que ainda existem (apagar a fonte apaga a marca dela). */
export function marcasDasQueExistem(marcas: MarcasDasObras | undefined, ids: string[]): MarcasDasObras | undefined {
  if (!marcas) return undefined;
  const ficam = Object.fromEntries(Object.entries(marcas).filter(([id]) => ids.includes(id)));
  return Object.keys(ficam).length ? ficam : undefined;
}

/** Algum trabalho tem obra sem citação marcada (a lista de referências é então necessária). */
export const temObraSemCitacao = (marcas: MarcasDasObras | undefined, ids: string[]): boolean => !!marcas && ids.some((id) => marcas[id]);

/** A linha de situação da obra na gaveta: quantas vezes é citada, ou a marca (só vale quando não é citada). */
export function situacaoDaObra(vezes: number, marca: ObraSemCitacao | undefined): string {
  if (vezes === 1) return "citada 1 vez";
  if (vezes > 1) return `citada ${vezes} vezes`;
  if (marca === "nas referências") return "entra nas referências, sem citação";
  if (marca === "consultada") return "consultada, sem citação";
  return "ainda não citada";
}
