// A ordem da tela Biblioteca (R15g): escolhida no cabeçalho da tabela e lembrada neste computador, à parte da ordem da
// coluna Referências (que não conhece "Título" nem a ordem invertida).

import { simplificar, anoDaObra, ordenarParaGaveta } from "../../referencias/lista";
import type { Referencia } from "../../documento/modelo";
import { lerOrdemDaGaveta } from "../ordem-da-gaveta";

export type ColunaDaOrdem = "autor" | "ano" | "titulo" | "cadastro";
export interface OrdemDaBiblioteca {
  por: ColunaDaOrdem;
  /** A ordem ao contrário do primeiro clique (no Ano, o primeiro é pelas mais novas). */
  invertida: boolean;
}

export const CHAVE_DA_ORDEM_DA_BIBLIOTECA = "apud:ordem-da-biblioteca";
const COLUNAS: readonly ColunaDaOrdem[] = ["autor", "ano", "titulo", "cadastro"];

/** Sem nada guardado, a da coluna Referências, que até aqui valia para as duas. */
export function lerOrdemDaBiblioteca(): OrdemDaBiblioteca {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE_DA_ORDEM_DA_BIBLIOTECA) ?? "null") as Partial<OrdemDaBiblioteca> | null;
    if (v && COLUNAS.includes(v.por!)) return { por: v.por!, invertida: v.invertida === true };
  } catch {
    // Um valor que não se lê: vale o de sempre.
  }
  return { por: lerOrdemDaGaveta(), invertida: false };
}

export function gravarOrdemDaBiblioteca(ordem: OrdemDaBiblioteca): void {
  try {
    localStorage.setItem(CHAVE_DA_ORDEM_DA_BIBLIOTECA, JSON.stringify(ordem));
  } catch {
    // Sem onde guardar: a ordem vale só até fechar.
  }
}

/** O clique no cabeçalho: a mesma coluna inverte; outra começa pela ordem dela. */
export const clicarNaColuna = (o: OrdemDaBiblioteca, por: ColunaDaOrdem): OrdemDaBiblioteca => ({ por, invertida: o.por === por && !o.invertida });

/** A seta do cabeçalho: se a coluna sobe (A a Z, das mais antigas) ou desce. O Ano começa descendo. */
export const sobe = (o: OrdemDaBiblioteca) => (o.por === "ano" ? o.invertida : !o.invertida);

export function ordenarObras(referencias: Referencia[], { por, invertida }: OrdemDaBiblioteca): Referencia[] {
  if (por === "cadastro") return ordenarParaGaveta(referencias, "cadastro");
  const porAutor = ordenarParaGaveta(referencias, "autor");
  if (por === "autor") return invertida ? porAutor.reverse() : porAutor;
  if (por === "ano") {
    if (!invertida) return ordenarParaGaveta(referencias, "ano");
    // Das mais antigas; sem ano, no fim, como na outra ordem.
    return porAutor.sort((a, b) => (anoDaObra(a) ?? 9999) - (anoDaObra(b) ?? 9999));
  }
  const porTitulo = porAutor.sort((a, b) => simplificar(a.titulo).localeCompare(simplificar(b.titulo), "pt-BR"));
  return invertida ? porTitulo.reverse() : porTitulo;
}
