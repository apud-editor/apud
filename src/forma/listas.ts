// A forma resolvida das listas (etapa 6a-1): o recuo, o recuo a mais da
// sub-lista (ou a sub-lista "sob o texto da alínea", 3n-2c), o marcador de
// cada item, o alinhamento e a entrelinha da lista, com o "só esta" de uma lista.

import type { Excecoes } from "../documento/modelo";
import { numeroRomano } from "../modelos/algarismos";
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
  /** R6k-3: o tamanho da letra da lista (o do Texto, se as Listas e o "só esta" não dizem outro). */
  tamanho: Medida;
  /**
   * 6a-2: os moldes do marcador, como o Word os numera: o da lista em
   * sequência, o da lista sem sequência e o sinal da sub-lista (`undefined`:
   * a sub-lista usa o molde da lista). `marcador` dá o mesmo, item a item.
   */
  moldes: { emSequencia: MoldeDoMarcador; semSequencia: MoldeDoMarcador; sub?: MoldeDoMarcador };
}

/**
 * O molde de um marcador (6a-2): com letra ("a)": a, b, c…), com número ("1.":
 * 1, 2, 3…), com algarismo romano ("(i)": i, ii, iii…, R27c) ou um sinal fixo
 * ("•", "—"). `antes` e `depois` são o que vem em volta da letra ou do número;
 * no sinal, `antes` é o sinal.
 */
export interface MoldeDoMarcador {
  tipo: "letra" | "numero" | "romano" | "sinal";
  antes: string;
  depois: string;
}

/** O "i" sozinho, e não o de uma palavra. */
const I_SOZINHO = /(?<![\p{L}\p{N}])i(?![\p{L}\p{N}])/u;

/** O molde de um marcador escrito no modelo ("a)", "1.", "(i)", "•"): a letra "a", o algarismo "1" ou o "i" sozinho marcam o lugar da contagem. */
export function moldeDoMarcador(molde: string): MoldeDoMarcador {
  const romano = molde.search(I_SOZINHO);
  const lugar = molde.includes("a")
    ? { tipo: "letra" as const, i: molde.indexOf("a") }
    : molde.includes("1")
      ? { tipo: "numero" as const, i: molde.indexOf("1") }
      : romano >= 0
        ? { tipo: "romano" as const, i: romano }
        : undefined;
  if (!lugar) return { tipo: "sinal", antes: molde, depois: "" };
  return { tipo: lugar.tipo, antes: molde.slice(0, lugar.i), depois: molde.slice(lugar.i + 1) };
}

/** O marcador do item `i` (a partir de 0) num molde. */
export function marcadorNoMolde(m: MoldeDoMarcador, i: number): string {
  if (m.tipo === "sinal") return m.antes;
  return `${m.antes}${m.tipo === "letra" ? letraDaAlinea(i) : m.tipo === "romano" ? numeroRomano(i + 1).toLowerCase() : String(i + 1)}${m.depois}`;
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
  const moldes = {
    emSequencia: moldeDoMarcador(emSequencia),
    semSequencia: moldeDoMarcador(semSequencia),
    ...(sub !== "igual ao da lista" ? { sub: { tipo: "sinal" as const, antes: SINAL_DA_SUB_LISTA[sub] ?? "–", depois: "" } } : {}),
  };
  const sobOTexto = r.texto("listas", "recuo a mais da sub-lista") === SOB_O_TEXTO_DA_ALINEA;
  return {
    recuo: r.medida("listas", "recuo à esquerda"),
    recuoSub: sobOTexto ? { numero: 0, unidade: "pt" } : r.medida("listas", "recuo a mais da sub-lista"),
    sobOTexto,
    marcador: (sequencia, nivel, i) => {
      if (nivel > 0 && moldes.sub) return marcadorNoMolde(moldes.sub, i);
      return marcadorNoMolde(sequencia ? moldes.emSequencia : moldes.semSequencia, i);
    },
    alinhamento: r.texto("listas", "alinhamento"),
    entrelinha: r.numero("listas", "entrelinha"),
    tamanho: r.medida("listas", "tamanho"),
    moldes,
  };
}
