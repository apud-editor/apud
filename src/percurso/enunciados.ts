// O percurso dos enunciados (R27c): o que o PDF, o Word e o Markdown dividem ao escrever um teorema, sem nada de um formato de saída.
//
// Os três escrevem o rótulo na linha do primeiro parágrafo ou, quando o enunciado começa por outra coisa (uma equação, uma lista,
// uma figura), numa linha dele, em cima. Aqui, o bloco do rótulo vira um parágrafo: vazio no primeiro caso (o vazio não sai nem conta
// para o espaço em volta), e com um texto qualquer no segundo. Assim, as contas do espaço, do recuo e da letra dos parágrafos valem
// para ele sem nada de novo, e nenhum bloco muda de posição na lista.

import { blocoTemAlgo } from "../documento/enunciados";
import type { Bloco, ItemDeLista, Paragrafo, Trecho } from "../documento/modelo";
import { numerarEnunciados, type NumeroDoEnunciado } from "../modelos/enunciados";
import type { ModeloResolvido } from "../modelos/tipos";
import { temConteudo } from "./titulos";

/** O que um bloco é no enunciado dele. */
export interface PapelNoEnunciado {
  e: NumeroDoEnunciado;
  /** O rótulo sai aqui: no começo deste parágrafo ou sozinho na linha (este bloco é só ele). */
  rotulo?: "no começo" | "sozinho";
  /** O último bloco que tem algo: é nele que o sinal do fim da demonstração sai. */
  ultimo?: true;
}

export interface TextoComEnunciados {
  /** O texto, com cada rótulo trocado por um parágrafo. Sem enunciado nenhum, é a lista que chegou. */
  blocos: Bloco[];
  /** A posição, no texto da pessoa, de cada bloco daqui. */
  indices: number[];
  papeis: Map<Bloco, PapelNoEnunciado>;
  numeros: NumeroDoEnunciado[];
}

const oUltimo = <T>(lista: readonly T[], serve: (x: T) => boolean): T | undefined => [...lista].reverse().find(serve);

/** `foraDali`: as figuras e as tabelas que vão para o fim do trabalho (R27o-7). O rótulo e o sinal do fim não contam com elas. */
export function prepararEnunciados(blocos: Bloco[], modelo: ModeloResolvido, foraDali?: ReadonlySet<Bloco>): TextoComEnunciados {
  const indices = blocos.map((_, i) => i);
  const papeis = new Map<Bloco, PapelNoEnunciado>();
  if (!blocos.some((b) => b.tipo === "enunciado")) return { blocos, indices, papeis, numeros: [] };
  const numeros = numerarEnunciados(blocos, modelo);
  const saida = [...blocos];
  const paragrafo = (deitada: true | undefined, texto: string): Paragrafo & Bloco => ({ tipo: "paragrafo", noEnunciado: true, ...(deitada ? { deitada } : {}), trechos: texto ? [{ texto }] : [] });
  blocos.forEach((b, i) => {
    if (b.tipo === "enunciado") saida[i] = paragrafo(b.deitada, "");
  });
  for (const e of numeros) {
    for (const b of e.blocos) papeis.set(b, { e });
    const ficam = e.blocos.some((b) => blocoTemAlgo(b) && !foraDali?.has(b));
    const temAlgo = (b: Bloco) => blocoTemAlgo(b) && !(ficam && foraDali?.has(b));
    const primeiro = e.blocos.findIndex(temAlgo);
    const ultimo = oUltimo(e.blocos, temAlgo)!;
    papeis.get(ultimo)!.ultimo = true;
    const b = e.blocos[primeiro];
    if (b.tipo === "paragrafo") {
      papeis.get(b)!.rotulo = "no começo";
      continue;
    }
    // O rótulo sozinho desce até o primeiro bloco que tem algo: uma quebra de página no começo o deixaria no pé da página de cima.
    const rotulo = paragrafo(b.deitada, e.palavra);
    papeis.set(rotulo, { e, rotulo: "sozinho" });
    const lugar = e.indice + primeiro;
    saida.splice(e.indice, 1);
    saida.splice(lugar, 0, rotulo);
    indices.splice(e.indice, 1);
    indices.splice(lugar, 0, e.indice);
  }
  return { blocos: saida, indices, papeis, numeros };
}

/** O último texto de uma lista, na ordem em que ela se lê: o sinal do fim da demonstração vai nele. */
export function ultimoTextoDaLista(itens: readonly ItemDeLista[]): Trecho[] | undefined {
  for (const i of [...itens].reverse()) {
    const dentro = (i.subitens && ultimoTextoDaLista(i.subitens)) ?? oUltimo([i.trechos, ...(i.maisParagrafos ?? [])], temConteudo);
    if (dentro) return dentro;
  }
  return undefined;
}

/** O último texto do bloco, quando ele acaba numa linha de texto; undefined quando acaba em outra coisa (uma equação, uma figura). */
export function ultimoTextoDoBloco(b: Bloco): Trecho[] | undefined {
  if (b.tipo === "paragrafo") return b.trechos;
  if (b.tipo === "lista") return ultimoTextoDaLista(b.itens);
  if (b.tipo === "citacaoLonga") return oUltimo(b.paragrafos, temConteudo);
  return undefined;
}
