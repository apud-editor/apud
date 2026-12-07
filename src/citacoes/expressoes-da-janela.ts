// Passim, Cf. e et seq. na janela da citação (14e; NBR 10520:2023, 8.1.2.3).
//
// Os três botões não guardam nada à parte: leem e escrevem os textos que a
// citação já tem (`antes` e `depois` de cada obra, 5d) e a página. Assim o
// formato do .apud não muda, e o que a pessoa já escreveu à mão em "Antes" e
// "Depois" também conta: "cf." escrito em "Antes" acende o Cf., sem ficar
// repetido na nota.
//
// Funções puras, sem tela.

import type { ObraNoFormulario } from "./janela";

export type ExpressaoDaJanela = "cf" | "passim" | "etseq";

const CF = /^cf\.?(?=\s|$)\s*/iu;
const PASSIM = /(^|[\s,;])passim(?=[\s,;.]|$)\.?/iu;
const ETSEQ = /(^|[\s,;])et\s+seq\.?(?=[\s,;]|$)/iu;

/** Quais expressões a obra já tem. */
export function expressoesDaObra(o: Pick<ObraNoFormulario, "antes" | "depois">): Record<ExpressaoDaJanela, boolean> {
  return { cf: CF.test(o.antes.trim()), passim: PASSIM.test(o.depois), etseq: ETSEQ.test(o.depois) };
}

/** O et seq. só vale depois de uma página escrita (`et seq.` quer dizer "e seguintes"). */
export const podeLigarOEtSeq = (o: Pick<ObraNoFormulario, "onde" | "valor">): boolean => o.onde === "pagina" && !!o.valor.trim();

/** Tira a expressão do texto livre e arruma a pontuação que sobra nas pontas. */
function tirar(texto: string, regra: RegExp): string {
  return texto
    .replace(regra, (_todo, antes: string | undefined) => antes ?? "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,;]+|[\s,;]+$/g, "")
    .replace(/\s+([,;])/g, "$1");
}

/** A expressão na frente do texto livre: "passim", ou "passim, grifos no original" (com pontuação, cola). */
function naFrente(expressao: string, texto: string): string {
  const resto = texto.trim();
  if (!resto) return expressao;
  return /^[,;:.]/u.test(resto) ? `${expressao}${resto}` : `${expressao}, ${resto}`;
}

/**
 * Liga ou desliga uma expressão na obra.
 *  - Cf.: "Cf." na frente do "Antes".
 *  - passim: no lugar da página: apaga a página (e o et seq.), e escreve "passim" na frente do "Depois".
 *  - et seq.: depois da página, na frente do "Depois"; sem página escrita, não liga.
 */
export function comExpressao<T extends ObraNoFormulario>(o: T, qual: ExpressaoDaJanela, ligada: boolean): T {
  const tem = expressoesDaObra(o)[qual];
  if (tem === ligada) return o;
  if (qual === "cf") {
    return { ...o, antes: ligada ? (o.antes.trim() ? `Cf. ${o.antes.trim()}` : "Cf.") : o.antes.trim().replace(CF, "") };
  }
  if (qual === "passim") {
    if (!ligada) return { ...o, depois: tirar(o.depois, PASSIM) };
    return { ...o, onde: "pagina", rotulo: "", valor: "", depois: naFrente("passim", tirar(o.depois, ETSEQ)) };
  }
  if (!ligada) return { ...o, depois: tirar(o.depois, ETSEQ) };
  if (!podeLigarOEtSeq(o)) return o;
  return { ...o, depois: naFrente("et seq.", o.depois) };
}

/**
 * Depois de mudar a obra na janela: sem página, o et seq. não faz sentido e sai.
 * (O passim já apagou a página; quem apaga a página à mão também desliga o et seq.)
 */
export function arrumarExpressoes<T extends ObraNoFormulario>(o: T): T {
  return expressoesDaObra(o).etseq && !podeLigarOEtSeq(o) ? { ...o, depois: tirar(o.depois, ETSEQ) } : o;
}
