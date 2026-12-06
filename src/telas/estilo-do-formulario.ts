// O estilo do trabalho para o formulário de fonte (5e-3): a referência pronta no pé e os campos que
// o modelo mostra. Quem monta é o worker da lista; aqui só se junta a norma de agora com as contas de
// src/referencias/previa-do-formulario.ts.

import type { Referencia, TipoDeReferencia } from "../documento/modelo";
import type { NormaDoTrabalho } from "../modelos/norma";
import type { ItemCsl } from "../citacoes/csl-json";
import type { ListaPronta, PedacoDaLista } from "../citacoes/lista";
import { motorDaLista } from "../citacoes/lista-no-worker";
import { camposQueOModeloMostra, obrasNoEstilo, type ChaveMostrada, type MontarItens } from "../referencias/previa-do-formulario";

export interface EstiloDoFormulario {
  /** As obras no estilo do trabalho, uma a uma, na ordem dada. */
  montar(referencias: Referencia[]): Promise<PedacoDaLista[][]>;
  /** O que do tipo o modelo mostra na referência: os campos de texto, os papéis, a obra original, as datas e o caso (guardado: uma conta por tipo e estilo). */
  camposMostrados(tipo: TipoDeReferencia, caso?: string): Promise<Set<ChaveMostrada>>;
}

/**
 * O estilo do formulário. `lerNorma` é lido a cada pedido: trocar de norma com o formulário aberto
 * muda a referência pronta na próxima pausa. `montarItens` é de quem testa; no programa vale o worker.
 */
export function estiloDoFormulario(lerNorma: () => NormaDoTrabalho, montarItens?: (csl: string, itens: ItemCsl[]) => Promise<ListaPronta>): EstiloDoFormulario {
  const montarNoWorker = montarItens ?? ((csl, itens) => motorDaLista.montarSolto(csl, itens));
  // Uma conta por estilo, tipo e caso do tipo (o canal é do vídeo; o arquivo, da carta).
  const guardados = new Map<string, Map<string, Promise<Set<ChaveMostrada>>>>();
  return {
    montar(referencias) {
      const { perfil, csl } = lerNorma();
      const montar: MontarItens = (itens) => montarNoWorker(csl, itens);
      return obrasNoEstilo(referencias, perfil, montar);
    },
    camposMostrados(tipo, caso) {
      const { perfil, csl } = lerNorma();
      const doEstilo = guardados.get(csl) ?? new Map<string, Promise<Set<ChaveMostrada>>>();
      guardados.set(csl, doEstilo);
      const chave = `${tipo}|${caso ?? ""}`;
      const guardado = doEstilo.get(chave);
      if (guardado) return guardado;
      const conta = camposQueOModeloMostra(tipo, perfil, (itens) => montarNoWorker(csl, itens), caso);
      doEstilo.set(chave, conta);
      // Uma conta que falha não fica guardada.
      conta.catch(() => doEstilo.delete(chave));
      return conta;
    },
  };
}
