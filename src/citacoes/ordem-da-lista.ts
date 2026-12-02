// A ordem das referências na lista (parte 5d-3, pedido do Francisco, 02/12/2026).
//
// O processador (citeproc-js) devolve a lista na ordem do estilo CSL. Por cima
// dela, o modelo pode pedir outra ordem (Lista de referências › ordem):
//   - "como o estilo manda": a de antes;
//   - "alfabética": pelo texto da referência, como ele sai (o sobrenome do
//     primeiro autor, e depois o que o estilo escreve: o título na ABNT, o ano
//     na APA);
//   - "pelo ano, da mais antiga" e "pelo ano, da mais nova": pelo ano da
//     publicação; no mesmo ano, a ordem do estilo; sem ano, no fim.
//
// Em qualquer ordem, as obras do mesmo autor e ano seguem as letras 2020a e
// 2020b das citações (o Apud calcula as letras, citacoes/preparar.ts): a lista
// e o texto nunca se desencontram.
//
// Só conta, sem tela: roda no worker, no Node e na tela.

import type { OrdemDasReferencias } from "../modelos/elementos";
import type { ItemCsl } from "./csl-json";
import { textoDaReferencia, type ListaPronta, type ReferenciaPronta } from "./lista";
import type { LetraDaObra } from "./preparar";

/** O que o plano das listas leva para ordenar (citacoes/dados-da-lista.ts). */
export interface OrdemPedida {
  regra: OrdemDasReferencias;
  /** As obras com a letra do ano, pelo código (só nos estilos do Apud). */
  letras: Record<string, LetraDaObra>;
}

/** O que a lista leva para as mudanças à mão (citacoes/lista-a-mao.ts). */
export interface OrdemDasListas {
  /** A lista segue o texto das referências: a escrita à mão entra no lugar pelo próprio texto. */
  peloTexto: boolean;
  /** O ano com a letra de cada obra que tem letra ("2020a"), para o aviso da referência escrita à mão. */
  letras: Record<string, string>;
}

/** A comparação de textos da lista: sem diferença de maiúsculas e acentos, sem a pontuação, e com os números pelo valor. */
export const compararTextos = new Intl.Collator("pt-BR", { sensitivity: "base", ignorePunctuation: true, numeric: true }).compare;

/**
 * O estilo ordena a lista pelo autor (os de autor e data): a bibliografia tem
 * uma ordem (<sort>) e ela não começa pelo número da citação. Sem <sort>, a
 * lista sai na ordem das citações (os numéricos, como o Vancouver).
 */
export function estiloOrdenaPeloAutor(csl: string): boolean {
  const bibliografia = /<bibliography\b[\s\S]*?<\/bibliography>/.exec(csl)?.[0];
  if (!bibliografia) return false;
  const ordem = /<sort>([\s\S]*?)<\/sort>/.exec(bibliografia)?.[1];
  if (!ordem) return false;
  const primeira = /<key\b[^>]*>/.exec(ordem.replace(/<!--[\s\S]*?-->/g, ""))?.[0] ?? "";
  return !!primeira && !/variable="citation-number"/.test(primeira);
}

/** O que a lista leva para as mudanças à mão, pela regra e pelo estilo. */
export function ordemDasListas(csl: string, pedida: OrdemPedida): OrdemDasListas {
  const peloTexto = pedida.regra === "alfabética" || (pedida.regra === "como o estilo manda" && estiloOrdenaPeloAutor(csl));
  return { peloTexto, letras: Object.fromEntries(Object.entries(pedida.letras).map(([id, l]) => [id, l.ano])) };
}

/** O ano da publicação da obra (o primeiro número da data), ou undefined. */
function anoDaObra(item: ItemCsl | undefined): number | undefined {
  const ano = (item?.issued as { "date-parts"?: unknown[][] } | undefined)?.["date-parts"]?.[0]?.[0];
  const n = Number(ano);
  return ano === undefined || ano === null || ano === "" || Number.isNaN(n) ? undefined : n;
}

/** As obras do mesmo autor e ano, na ordem das letras, nos lugares que o grupo ocupa na lista. */
export function nasLetras<T extends { id: string }>(lista: T[], letras: Record<string, LetraDaObra>): T[] {
  const grupos = new Map<string, number[]>();
  lista.forEach((r, i) => {
    const l = letras[r.id];
    if (l) grupos.set(l.grupo, [...(grupos.get(l.grupo) ?? []), i]);
  });
  let nova: T[] | undefined;
  for (const lugares of grupos.values()) {
    if (lugares.length < 2) continue;
    const membros = lugares.map((i) => lista[i]).sort((a, b) => compararTextos(letras[a.id].ano, letras[b.id].ano));
    if (membros.every((m, k) => m === lista[lugares[k]])) continue;
    nova ??= [...lista];
    lugares.forEach((i, k) => (nova![i] = membros[k]));
  }
  return nova ?? lista;
}

/** As referências na ordem da regra (sem as letras). */
function pelaRegra(referencias: ReferenciaPronta[], itens: Map<string, ItemCsl>, regra: OrdemDasReferencias): ReferenciaPronta[] {
  if (regra === "alfabética") {
    const textos = new Map(referencias.map((r) => [r.id, textoDaReferencia(r)]));
    return [...referencias].sort((a, b) => compararTextos(textos.get(a.id)!, textos.get(b.id)!));
  }
  if (regra === "pelo ano, da mais antiga" || regra === "pelo ano, da mais nova") {
    const sinal = regra === "pelo ano, da mais antiga" ? 1 : -1;
    return [...referencias].sort((a, b) => {
      const x = anoDaObra(itens.get(a.id));
      const y = anoDaObra(itens.get(b.id));
      if (x === undefined || y === undefined) return x === y ? 0 : x === undefined ? 1 : -1;
      return (x - y) * sinal;
    });
  }
  return referencias;
}

/**
 * A lista na ordem que o modelo pede (5d-3): a da regra e, dentro do mesmo
 * autor e ano, a das letras. Devolve a mesma lista quando nada muda.
 */
export function naOrdemPedida(lista: ListaPronta, itens: ItemCsl[], pedida: OrdemPedida): ListaPronta {
  const porId = new Map(itens.map((i) => [i.id, i]));
  const ordenadas = nasLetras(pelaRegra(lista.referencias, porId, pedida.regra), pedida.letras);
  return ordenadas.every((r, i) => r === lista.referencias[i]) ? lista : { ...lista, referencias: ordenadas };
}
