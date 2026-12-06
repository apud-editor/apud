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

/** Os códigos fora da lista depois de pôr ou tirar um (5f-4b). Sem nenhum, devolve `undefined` (o trabalho não guarda o campo). */
export function comForaDaLista(lista: readonly string[] | undefined, id: string, fora: boolean): string[] | undefined {
  const resto = (lista ?? []).filter((x) => x !== id);
  const nova = fora ? [...resto, id] : resto;
  return nova.length ? nova : undefined;
}

/** A lista só com as obras que ainda existem (apagar a fonte tira a marca dela). */
export function foraDaListaDasQueExistem(lista: readonly string[] | undefined, ids: readonly string[]): string[] | undefined {
  const ficam = (lista ?? []).filter((id) => ids.includes(id));
  return ficam.length ? ficam : undefined;
}

/**
 * A linha de situação da obra na gaveta: quantas vezes é citada, ou a marca (só vale quando não é citada),
 * e em quantos blocos "Referência da obra" ela está (5f-3, mostrado na 5f-4b).
 */
export function situacaoDaObra(vezes: number, marca: ObraSemCitacao | undefined, nosBlocos = 0): string {
  const base =
    vezes === 1
      ? "citada 1 vez"
      : vezes > 1
        ? `citada ${vezes} vezes`
        : marca === "nas referências"
          ? "entra nas referências, sem citação"
          : marca === "consultada"
            ? "consultada, sem citação"
            : nosBlocos > 0
              ? ""
              : "ainda não citada";
  const blocos = nosBlocos === 1 ? "em 1 bloco" : nosBlocos > 1 ? `em ${nosBlocos} blocos` : "";
  return [base, blocos].filter(Boolean).join(" · ");
}
