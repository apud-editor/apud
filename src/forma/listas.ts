// A forma resolvida das listas (etapa 6a-1): o recuo, o recuo a mais da
// sub-lista (ou a sub-lista "sob o texto da alínea", 3n-2c), o marcador de
// cada item, o alinhamento e a entrelinha da lista, com o "só esta" de uma lista.

import type { Excecoes } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { SOB_O_TEXTO_DA_ALINEA } from "../modelos/valores";
import { LeitorDoBloco } from "./leitor";
import type { Medida } from "./medidas";

/** A forma de uma lista. */
export interface FormaDaLista {
  /** O recuo à esquerda da lista. */
  recuo: Medida;
  /** O recuo a mais de cada nível da sub-lista (zero com `sobOTexto`). */
  recuoSub: Medida;
  /** 3n-2c: a sub-lista sob o texto da alínea de cima (aninhada no texto dela). */
  sobOTexto: boolean;
  /** O marcador de um item: "a)" (ABNT, alíneas), "1." (APA, em sequência), "•" (APA, sem sequência), "—" (sub-alínea). */
  marcador: (sequencia: boolean, nivel: number, i: number) => string;
  /** Pelo nome do modelo ("justificado", "à esquerda", "centralizado", "à direita"). */
  alinhamento: string;
  /** A entrelinha da lista (1 = simples). */
  entrelinha: number;
}

/** O sinal de cada valor de "marcador da sub-lista" (o "igual ao da lista" usa o molde da lista). */
const SINAL_DA_SUB_LISTA: Record<string, string> = { travessão: "—", "meia-risca": "–", hífen: "-" };

/** a, b, ..., z, aa, ab, ... */
export function letraDaAlinea(i: number): string {
  let s = "";
  let n = i;
  do {
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

/**
 * A forma das listas nas regras gerais ou, com as exceções de uma lista, a
 * dela. O modelo dá um molde de marcador para cada tipo de lista: com "a"
 * (a), b), c)), com "1" (1., 2., 3.) ou um sinal fixo (•). A sub-lista usa o
 * mesmo molde ou um traço próprio (ABNT: sub-alínea com travessão; o manual
 * da UNIVALI pede hífen).
 */
export function formaDaLista(modelo: ModeloResolvido, excecoes?: Excecoes): FormaDaLista {
  const r = new LeitorDoBloco(modelo, "listas", excecoes);
  const emSequencia = r.texto("listas", "marcador em sequência");
  const semSequencia = r.texto("listas", "marcador sem sequência");
  const sub = r.texto("listas", "marcador da sub-lista");
  const pelo = (molde: string, i: number) => (molde.includes("a") ? molde.replace("a", letraDaAlinea(i)) : molde.includes("1") ? molde.replace("1", String(i + 1)) : molde);
  const sobOTexto = r.texto("listas", "recuo a mais da sub-lista") === SOB_O_TEXTO_DA_ALINEA;
  return {
    recuo: r.medida("listas", "recuo à esquerda"),
    recuoSub: sobOTexto ? { numero: 0, unidade: "pt" } : r.medida("listas", "recuo a mais da sub-lista"),
    sobOTexto,
    marcador: (sequencia, nivel, i) => {
      if (nivel > 0 && sub !== "igual ao da lista") return SINAL_DA_SUB_LISTA[sub] ?? "–";
      return pelo(sequencia ? emSequencia : semSequencia, i);
    },
    alinhamento: r.texto("listas", "alinhamento"),
    entrelinha: r.numero("listas", "entrelinha"),
  };
}
