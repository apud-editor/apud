// O que a pessoa faz com uma referência da lista, no próprio bloco (parte 5d-2,
// decisões 6 e 15): escrever à mão, voltar ao automático, mover, voltar ao lugar
// do estilo. Só conta, sem tela, para testar sem navegador: devolve sempre as
// mudanças do bloco como o arquivo as guarda (`aMao` e `movidas`), e o PDF e o
// editor as leem com a mesma função (`comAsMudancas`).

import type { ListaDeReferencias, MovidaNaLista, ReferenciaAMao } from "../documento/modelo";
import type { ReferenciaPronta } from "./lista";
import { comAsMudancas } from "./lista-a-mao";
import { aReferenciaAMao } from "./a-mao-na-tela";

export type MudancasDoBloco = Pick<ListaDeReferencias, "aMao" | "movidas">;

/** Para onde a referência vai: um passo, ou o começo e o fim da lista. */
export type ParaOnde = "cima" | "baixo" | "comeco" | "fim";

const ordemDe = (estilo: ReferenciaPronta[], bloco: MudancasDoBloco): string[] => comAsMudancas(estilo, bloco).referencias.map((r) => r.id);

/**
 * As referências movidas depois de mover uma. `estilo` é a lista como o
 * processador a monta; `bloco` guarda o que a pessoa já mudou. Devolve as novas
 * `movidas` (a de agora vai por último), `[]` quando a lista voltou à ordem do
 * estilo, ou `undefined` quando não há para onde ir (já está no começo ou no fim).
 */
export function movendoNaLista(estilo: ReferenciaPronta[], bloco: MudancasDoBloco, id: string, para: ParaOnde): MovidaNaLista[] | undefined {
  const ordem = ordemDe(estilo, bloco);
  const de = ordem.indexOf(id);
  if (de < 0) return undefined;
  const alvo = para === "cima" ? de - 1 : para === "baixo" ? de + 1 : para === "comeco" ? 0 : ordem.length - 1;
  if (alvo < 0 || alvo >= ordem.length || alvo === de) return undefined;
  const sem = ordem.filter((x) => x !== id);
  const novas: MovidaNaLista[] = [...(bloco.movidas ?? []), { referencia: id, depoisDe: alvo === 0 ? null : sem[alvo - 1] }];
  // De volta à ordem do estilo: nada fica guardado.
  const depois = ordemDe(estilo, { ...(bloco.aMao ? { aMao: bloco.aMao } : {}), movidas: novas });
  return depois.every((x, i) => x === estilo[i]?.id) ? [] : novas;
}

/** Tira a mudança de lugar de uma referência: ela volta ao lugar que o estilo dá. */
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
