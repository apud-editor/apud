// As obras que vão para a lista de referências de um trabalho, no CSL-JSON,
// prontas para o citeproc-js (citacoes/lista.ts).
//
// Fica separado de lista.ts de propósito: a tela (a Prévia, a exportação)
// calcula os dados aqui, sem carregar o citeproc-js, e manda montar a lista no
// worker (lista-no-worker.ts).
//
// Desde a 5d-1b, um trabalho pode ter mais de uma lista: uma ao fim de cada
// capítulo (ideia 24 da decisão 37), e as obras consultadas numa lista à parte
// (ideia 32). O plano diz quais obras vão em cada uma.

import { textoDe } from "../documento/lista";
import { modeloNoIdioma } from "../modelos/idiomas";
import type { Documento } from "../documento/modelo";
import { LUGAR_DAS_LISTAS, ORDENS_DAS_REFERENCIAS, type OrdemDasReferencias } from "../modelos/elementos";
import { LeitorDeCitacoes } from "../modelos/citacoes";
import { valorEfetivo } from "../modelos/herdar";
import { perfilDeCitacoes } from "../modelos/ponte";
import type { ModeloResolvido } from "../modelos/tipos";
import type { ItemCsl } from "./csl-json";
import { blocosDaObra, criarMotor, obrasNaOrdemDoTexto, trechosDasListas, type Motor } from "./motor";
import type { OrdemPedida } from "./ordem-da-lista";
import { letrasDasObras } from "./preparar";
import { montaNotas } from "./notas";

/**
 * As obras da lista de referências do trabalho (a do fim, ou todas as das
 * listas por capítulo juntas), preparadas pelas regras do modelo, na ordem da
 * primeira citação, e depois as que entram sem citação. São as mesmas que o
 * conversor põe na lista (o mesmo motor de citações, com o mesmo modelo).
 */
export function itensDoTrabalho(doc: Documento, modelo: ModeloResolvido): ItemCsl[] {
  modelo = modeloNoIdioma(modelo, doc.dados.idioma); // 3n-3a: as regras no idioma do trabalho
  const temLista = textoDe(doc).some((b) => b.tipo === "referencias");
  if (!temLista) return [];
  return criarMotor(doc, perfilDeCitacoes(modelo)).itens;
}

/** Uma lista de referências do trabalho: o bloco "Lista de referências" onde ela sai e as obras dela. */
export interface ListaPlanejada {
  /** A posição do bloco no texto (textoDe(doc)). */
  bloco: number;
  itens: ItemCsl[];
}

/** As listas de um trabalho (5d-1b). */
export interface PlanoDasListas {
  /**
   * As listas que saem, na ordem do texto: no fim do trabalho, uma só, no
   * primeiro bloco da lista; ao fim de cada capítulo, uma por bloco (pode vir
   * vazia: o capítulo não citou nada).
   */
  listas: ListaPlanejada[];
  /** As obras consultadas numa lista à parte, que sai logo depois da última lista. */
  consultadas: ItemCsl[];
  /** O modelo pede uma lista ao fim de cada capítulo. */
  porCapitulo: boolean;
  /** O modelo pede uma lista em cada bloco, só com as obras que ainda não saíram (R27o-8). */
  umaPorBloco?: true;
  /** A ordem das referências (5d-3): a regra do modelo e as letras do ano. */
  ordem: OrdemPedida;
  /**
   * As obras dos blocos "Referência da obra" (5f-3), uma vez cada, na ordem do
   * texto: cada bloco mostra a referência da sua obra, montada pelo mesmo
   * processador. Saem mesmo sem o bloco da lista no trabalho (a ficha de leitura).
   * Desde a 14d, também as obras das notas do Apud (Motor.obrasDasNotas): a
   * nota traz a referência completa, como na lista, ou montada sozinha.
   */
  daObra: ItemCsl[];
}

/** O plano tem o que montar no processador: uma lista, as consultadas ou a referência de um bloco "Referência da obra" (5f-3). */
export const temOQueMontar = (plano: PlanoDasListas): boolean => plano.listas.length > 0 || plano.consultadas.length > 0 || plano.daObra.length > 0;

/** O modelo pede uma lista ao fim de cada capítulo (5d-1b), e não só no fim do trabalho. */
export const listasPorCapitulo = (modelo: ModeloResolvido): boolean => valorEfetivo(modelo, "referencias", "listas")?.texto === LUGAR_DAS_LISTAS[1];

/** O modelo pede uma lista em cada bloco "Lista de referências", só com as obras que ainda não saíram (R27o-8). */
export const umaListaEmCadaBloco = (modelo: ModeloResolvido): boolean => valorEfetivo(modelo, "referencias", "listas")?.texto === LUGAR_DAS_LISTAS[2];

/** O trabalho pode ter mais de uma lista de referências: cada bloco tem a sua. */
export const temVariasListas = (modelo: ModeloResolvido): boolean => listasPorCapitulo(modelo) || umaListaEmCadaBloco(modelo);

/** A ordem das referências que o modelo pede (5d-3); sem a regra (a cópia de um trabalho antigo), a do estilo. */
export function ordemDasReferencias(modelo: ModeloResolvido): OrdemDasReferencias {
  const valor = valorEfetivo(modelo, "referencias", "ordem")?.texto;
  return (ORDENS_DAS_REFERENCIAS as readonly string[]).includes(valor ?? "") ? (valor as OrdemDasReferencias) : "como o estilo manda";
}

/**
 * O ano com a letra de cada obra que a tem (5e-4, para a gaveta): "2020a", "2020b", pelo código da
 * obra, as mesmas letras das citações e da lista. Só as obras que entram na lista têm letra; num
 * modelo sem as letras (ou num estilo importado, que faz as suas), nenhuma.
 */
export function anosComLetra(doc: Documento, modelo: ModeloResolvido): Record<string, string> {
  const motor = criarMotor(doc, perfilDeCitacoes(modelo));
  return Object.fromEntries(Object.entries(letrasDasObras([...motor.itens, ...motor.consultadas])).map(([id, l]) => [id, l.ano]));
}

/** A ordem pedida: a regra e as letras do ano das obras das listas. */
function ordemPedida(modelo: ModeloResolvido, motor: Motor): OrdemPedida {
  const regras = new LeitorDeCitacoes(motor.perfil);
  const pedida: OrdemPedida = { regra: ordemDasReferencias(modelo), letras: letrasDasObras([...motor.itens, ...motor.consultadas]) };
  // O sistema numérico do Apud (14a): os números das citações, os mesmos em todas as listas do trabalho.
  return motor.numeros ? { ...pedida, numeros: { porObra: Object.fromEntries(motor.numeros), forma: regras.texto("referências, forma do número") } } : pedida;
}

/**
 * O plano das listas do trabalho (5d-1b).
 *   - No fim do trabalho (o de hoje): uma lista, no primeiro bloco, com todas
 *     as obras; um segundo bloco não repete a lista.
 *   - Ao fim de cada capítulo: cada bloco lista as obras citadas desde o bloco
 *     de antes (o primeiro, desde o começo do texto), na ordem em que aparecem
 *     ali; a mesma obra citada em dois capítulos sai nas duas listas. O último
 *     bloco leva também o que vem depois dele (nada se perde) e as obras que
 *     entram sem citação ("nas referências").
 *   - Uma em cada bloco (R27o-8): a mesma divisão, e a obra que já saiu numa lista não sai de novo.
 *   - As consultadas à parte (quando o modelo as separa) saem depois da última lista.
 * As letras 2020a e 2020b são as do trabalho inteiro, as mesmas das citações.
 */
export function planoDasListas(doc: Documento, modelo: ModeloResolvido): PlanoDasListas {
  const doTexto = textoDe(doc);
  modelo = modeloNoIdioma(modelo, doc.dados.idioma); // 3n-3a: as regras no idioma do trabalho
  const porCapitulo = listasPorCapitulo(modelo);
  const blocos = doTexto.flatMap((b, i) => (b.tipo === "referencias" ? [i] : []));
  const temBlocosDaObra = blocosDaObra(doTexto).length > 0;
  if (!blocos.length && !temBlocosDaObra && !montaNotas(perfilDeCitacoes(modelo))) return { listas: [], consultadas: [], porCapitulo, ordem: { regra: ordemDasReferencias(modelo), letras: {} }, daObra: [] };
  const motor = criarMotor(doc, perfilDeCitacoes(modelo));
  const ordem = ordemPedida(modelo, motor);
  const daObra = [...motor.obrasDosBlocos, ...motor.obrasDasNotas.filter((i) => !motor.obrasDosBlocos.some((b) => b.id === i.id))];
  // Sem o bloco da lista, só os blocos "Referência da obra" (5f-3): a ficha de leitura sem lista.
  if (!blocos.length) return { listas: [], consultadas: [], porCapitulo, ordem, daObra };
  const umaPorBloco = umaListaEmCadaBloco(modelo);
  if (!porCapitulo && !umaPorBloco) return { listas: motor.itens.length ? [{ bloco: blocos[0], itens: motor.itens }] : [], consultadas: motor.consultadas, porCapitulo, ordem, daObra };
  const daLista = new Set(motor.citadas);
  // A obra que só é a original de um apud conta quando o modelo a põe na lista: a mesma conta do motor (R27o-8).
  const originalConta = porCapitulo || new LeitorDeCitacoes(motor.perfil).e("citação de citação, nas referências", "também a obra original");
  const jaSairam = new Set<string>();
  const trechos = trechosDasListas(doTexto);
  const listas = blocos.map((bloco, k): ListaPlanejada => {
    const ids: string[] = [];
    // A obra de um bloco "Referência da obra" que a põe na lista (5f-3) entra na lista do capítulo dele.
    for (const { obra: id, original } of obrasNaOrdemDoTexto(trechos[k], (obra) => daLista.has(obra))) {
      if (!daLista.has(id) || ids.includes(id) || (original && !originalConta) || (umaPorBloco && jaSairam.has(id))) continue;
      ids.push(id);
    }
    ids.forEach((id) => jaSairam.add(id));
    if (k === blocos.length - 1) ids.push(...motor.citadas.filter((id) => !jaSairam.has(id)));
    return { bloco, itens: ids.map((id) => motor.item(id)!) };
  });
  return { listas, consultadas: motor.consultadas, porCapitulo, ...(umaPorBloco ? { umaPorBloco } : {}), ordem, daObra };
}
