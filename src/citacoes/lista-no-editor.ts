// A lista de referências como texto dentro do editor (parte 5d-2, decisão 14 da
// V2: tudo o que sai no PDF tem um lugar no editor). O bloco mostra as mesmas
// referências do PDF, pela mesma conta (`doProcessadorNoWorker`, as listas
// prontas); aqui só se separa o que cada bloco do texto mostra. As mudanças da
// pessoa (escrever à mão, mover) são aplicadas na hora de desenhar, com a mesma
// função do PDF (`comAsMudancas`), a partir do que o bloco guarda.
//
// Só conta, sem tela: roda nos testes e no navegador.

import { textoDe } from "../documento/lista";
import type { Bloco, Documento } from "../documento/modelo";
import type { ListasProntas, PedacoDaLista, ReferenciaPronta } from "./lista";
import { referenciasDasNotasPeloId } from "./lista-a-mao";
import type { OrdemDasListas } from "./ordem-da-lista";

/** O que um bloco "Lista de referências" do texto mostra, como o processador monta (antes das mudanças da pessoa). */
export interface ListaDoBlocoNoEditor {
  /** A lista deste bloco, na ordem que o estilo dá. Vazia: o bloco não tem lista (a de outro bloco já traz as obras, ou nada foi citado). */
  estilo: ReferenciaPronta[];
  /** As obras consultadas à parte, quando o modelo as separa e saem neste bloco (o último). */
  consultadas?: ReferenciaPronta[];
  /** A ordem das listas (5d-3): onde entra a escrita à mão e as letras do ano. */
  ordem?: OrdemDasListas;
}

/** As listas do texto, um item por bloco "Lista de referências", na ordem do texto. */
export interface ListasDoEditor {
  /** O modelo pede uma lista ao fim de cada capítulo. */
  porCapitulo: boolean;
  /** O modelo pede uma lista em cada bloco, só com as obras que ainda não saíram (R27o-8). */
  umaPorBloco?: true;
  blocos: ListaDoBlocoNoEditor[];
  /** O título da lista das obras consultadas (do modelo). */
  tituloDasConsultadas: string;
  /**
   * A referência de cada obra dos blocos "Referência da obra" (5f-3b), pelo
   * código, como o PDF a escreve (a mesma conta, sem o número de um estilo numérico).
   */
  daObra: Record<string, ReferenciaPronta>;
  /** A referência completa de cada obra para as notas do Apud (14d), pelo código: como sai na lista, com o texto à mão. */
  dasNotas: Record<string, PedacoDaLista[]>;
  /** A ordem das listas (5d-3): as letras do ano, para o aviso da referência escrita à mão num bloco. */
  ordem?: OrdemDasListas;
}

/** Quantos blocos "Lista de referências" o texto tem. */
export const blocosDeLista = (blocos: Bloco[]): number => blocos.filter((b) => b.tipo === "referencias").length;

/** Quantos blocos pedem a conta do processador no editor: a lista de referências e, desde a 5f-3b, a referência da obra. */
export const blocosParaMontar = (blocos: Bloco[]): number => blocos.filter((b) => b.tipo === "referencias" || b.tipo === "referenciaDaObra").length;

/**
 * Separa as listas prontas por bloco do texto. Segue a regra do PDF
 * (conversor/typst.ts): as consultadas à parte saem no bloco da última lista
 * (ou no primeiro bloco, quando não há lista).
 */
export function listasDoEditor(doc: Pick<Documento, "blocos">, prontas: ListasProntas | undefined, tituloDasConsultadas = "Obras consultadas"): ListasDoEditor {
  const texto = textoDe(doc);
  const dasNotas = Object.fromEntries(referenciasDasNotasPeloId(prontas, texto));
  const posicoes = texto.flatMap((b, i) => (b.tipo === "referencias" ? [i] : []));
  const ondeAsConsultadas = prontas?.consultadas ? (prontas.porBloco[prontas.porBloco.length - 1]?.bloco ?? posicoes[0]) : undefined;
  return {
    porCapitulo: !!prontas?.porCapitulo,
    ...(prontas?.umaPorBloco ? { umaPorBloco: true as const } : {}),
    tituloDasConsultadas,
    dasNotas,
    daObra: Object.fromEntries(Object.entries(prontas?.daObra ?? {}).flatMap(([id, l]) => (l.referencias[0] ? [[id, l.referencias[0]]] : []))),
    ...(prontas?.ordem ? { ordem: prontas.ordem } : {}),
    blocos: posicoes.map((posicao) => {
      const lista = prontas?.porBloco.find((l) => l.bloco === posicao)?.lista;
      const consultadas = posicao === ondeAsConsultadas ? prontas?.consultadas : undefined;
      return { estilo: lista?.referencias ?? [], ...(consultadas?.referencias.length ? { consultadas: consultadas.referencias } : {}), ...(prontas?.ordem ? { ordem: prontas.ordem } : {}) };
    }),
  };
}
