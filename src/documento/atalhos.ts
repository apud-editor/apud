// Os atalhos da pessoa (R27e-1, versão 65) no documento: carimbar em cada fórmula o que ela vale, e mudar o código de todas de uma
// vez, quando um atalho muda de nome ou é apagado. As regras do que um atalho vale estão em equacoes/atalhos.ts.

import { comVale, type Atalho } from "../equacoes/atalhos";
import type { FormulaEscrita } from "../equacoes/ler";
import type { Reescrita } from "../equacoes/lista-de-atalhos";
import type { Documento } from "./modelo";
import { comOTextoDaForma, type ComTitulo } from "./titulo-com-forma";

const ehObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const ehFormulaEscrita = (v: Record<string, unknown>): v is Record<string, unknown> & FormulaEscrita => typeof v.formula === "string";

/**
 * Passa por todas as fórmulas do que se der (um bloco, uma nota, a Abertura), onde quer que estejam: num trecho, numa equação, numa
 * legenda, numa célula, num título. Onde nada muda, volta o mesmo objeto.
 */
export function mapearFormulas<T>(v: T, fazer: (f: FormulaEscrita) => FormulaEscrita): T {
  const andar = (x: unknown): unknown => {
    if (Array.isArray(x)) {
      let mudou = false;
      const novo = x.map((y) => {
        const z = andar(y);
        if (z !== y) mudou = true;
        return z;
      });
      return mudou ? novo : x;
    }
    if (!ehObjeto(x)) return x;
    if (ehFormulaEscrita(x)) return fazer(x);
    let novo: Record<string, unknown> | null = null;
    for (const k of Object.keys(x)) {
      const z = andar(x[k]);
      if (z !== x[k]) (novo ??= { ...x })[k] = z;
    }
    // Num título (R27e-3), o texto legível diz o que a fórmula vale: muda com ela.
    return novo ? comOTextoDaForma(x as ComTitulo, novo as ComTitulo) : x;
  };
  return andar(v) as T;
}

/** Cada fórmula com o que ela vale. */
export const comValeEmTudo = <T>(v: T, atalhos: readonly Atalho[]): T => mapearFormulas(v, (f) => comVale(f, atalhos));

/** A lista de atalhos mudou: cada fórmula com o código que a mudança pede (`reescrever`) e com o que ela passa a valer. */
export const comAMudanca = <T>(v: T, reescrever: Reescrita | null | undefined, atalhos: readonly Atalho[]): T =>
  mapearFormulas(v, (f) => {
    const formula = reescrever?.(f.formula) ?? f.formula;
    return comVale(formula === f.formula ? f : { ...f, formula }, atalhos);
  });

/** O documento com o que cada fórmula vale: ao abrir o arquivo. */
export function comOsAtalhos(doc: Documento): Documento {
  if (!doc.atalhos?.length) return doc;
  const { atalhos } = doc;
  return { ...doc, dados: comValeEmTudo(doc.dados, atalhos), blocos: comValeEmTudo(doc.blocos, atalhos), ...(doc.guardados ? { guardados: comValeEmTudo(doc.guardados, atalhos) } : {}) };
}
