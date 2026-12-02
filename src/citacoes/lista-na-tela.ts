// O que a pessoa faz com uma referência da lista, no próprio bloco (parte 5d-2,
// decisões 6 e 15): escrever à mão, voltar ao automático, mover, voltar ao lugar
// do estilo. Desde a 5d-3, só a escrita à mão se move (citacoes/lista-a-mao.ts). Só conta, sem tela, para testar sem navegador: devolve sempre as
// mudanças do bloco como o arquivo as guarda (`aMao` e `movidas`), e o PDF e o
// editor as leem com a mesma função (`comAsMudancas`).

import type { ListaDeReferencias, MovidaNaLista, ReferenciaAMao } from "../documento/modelo";
import type { ReferenciaPronta } from "./lista";
import { comAsMudancas, escritasAMao } from "./lista-a-mao";
import type { OrdemDasListas } from "./ordem-da-lista";
import { aReferenciaAMao } from "./a-mao-na-tela";

export type MudancasDoBloco = Pick<ListaDeReferencias, "aMao" | "movidas">;

/** Para onde a referência vai: um passo, ou o começo e o fim da lista. */
export type ParaOnde = "cima" | "baixo" | "comeco" | "fim";

const ordemDe = (estilo: ReferenciaPronta[], bloco: MudancasDoBloco, ordem?: OrdemDasListas): string[] => comAsMudancas(estilo, bloco, ordem).referencias.map((r) => r.id);

/** A referência pode ser movida: só a escrita à mão (5d-3). */
export const podeMover = (bloco: MudancasDoBloco, id: string): boolean => escritasAMao(bloco).has(id);

/**
 * As referências movidas depois de mover uma. `estilo` é a lista como o
 * processador a monta (já na ordem do modelo); `bloco` guarda o que a pessoa
 * já mudou; `ordem` vem com as listas prontas. Devolve as novas `movidas` (a de
 * agora vai por último), `[]` quando a lista voltou ao lugar automático, ou
 * `undefined` quando não há para onde ir (já está no começo ou no fim) ou a
 * referência não é escrita à mão.
 */
export function movendoNaLista(estilo: ReferenciaPronta[], bloco: MudancasDoBloco, id: string, para: ParaOnde, ordem?: OrdemDasListas): MovidaNaLista[] | undefined {
  if (!podeMover(bloco, id)) return undefined;
  const lista = ordemDe(estilo, bloco, ordem);
  const de = lista.indexOf(id);
  if (de < 0) return undefined;
  const alvo = para === "cima" ? de - 1 : para === "baixo" ? de + 1 : para === "comeco" ? 0 : lista.length - 1;
  if (alvo < 0 || alvo >= lista.length || alvo === de) return undefined;
  const sem = lista.filter((x) => x !== id);
  const novas: MovidaNaLista[] = [...(bloco.movidas ?? []).filter((m) => podeMover(bloco, m.referencia)), { referencia: id, depoisDe: alvo === 0 ? null : sem[alvo - 1] }];
  // De volta ao lugar automático (o do texto escrito, ou o da obra): nada fica guardado.
  const semMover = ordemDe(estilo, { ...(bloco.aMao ? { aMao: bloco.aMao } : {}), movidas: [] }, ordem);
  const depois = ordemDe(estilo, { ...(bloco.aMao ? { aMao: bloco.aMao } : {}), movidas: novas }, ordem);
  return depois.every((x, i) => x === semMover[i]) ? [] : novas;
}

/** Tira a mudança de lugar de uma referência: ela volta ao lugar automático. */
export function noLugarDoEstilo(movidas: MovidaNaLista[] | undefined, id: string): MovidaNaLista[] {
  return (movidas ?? []).filter((m) => m.referencia !== id);
}

/** A referência escrita à mão: guarda o texto da pessoa e o que o Apud escrevia (sem as marcas). */
export function escrevendoAMao(aMao: Record<string, ReferenciaAMao> | undefined, id: string, texto: string, automatica: string): Record<string, ReferenciaAMao> {
  return { ...(aMao ?? {}), [id]: aReferenciaAMao(texto, automatica) };
}

/** Volta uma referência ao automático. Sem nenhuma à mão, devolve `undefined` (o bloco não guarda o campo). */
export function noAutomatico(aMao: Record<string, ReferenciaAMao> | undefined, id: string): Record<string, ReferenciaAMao> | undefined {
  if (!aMao || !(id in aMao)) return aMao;
  const { [id]: _tirada, ...resto } = aMao;
  return Object.keys(resto).length ? resto : undefined;
}

/** O bloco tem alguma mudança da pessoa (a lista mostra "voltar tudo ao automático"). */
export const temMudancas = (b: MudancasDoBloco): boolean => !!(b.aMao && Object.keys(b.aMao).length) || !!b.movidas?.length;
