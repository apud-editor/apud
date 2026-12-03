// O estilo do trabalho para o formulário de fonte (5e-3): a referência pronta no pé e os campos que
// o modelo mostra. Quem monta é o worker da lista; aqui só se junta a norma de agora com as contas de
// src/referencias/previa-do-formulario.ts.

import type { Referencia, TipoDeReferencia } from "../documento/modelo";
import type { NormaDoTrabalho } from "../modelos/norma";
import type { ItemCsl } from "../citacoes/csl-json";
import type { ListaPronta, PedacoDaLista } from "../citacoes/lista";
import { motorDaLista } from "../citacoes/lista-no-worker";
import type { ChaveDoCampo } from "../referencias/formulario";
import { camposQueOModeloMostra, obrasNoEstilo, type MontarItens } from "../referencias/previa-do-formulario";

export interface EstiloDoFormulario {
  /** As obras no estilo do trabalho, uma a uma, na ordem dada. */
  montar(referencias: Referencia[]): Promise<PedacoDaLista[][]>;
  /** Os campos de texto do tipo que o modelo mostra na referência (guardado: uma conta por tipo e estilo). */
  camposMostrados(tipo: TipoDeReferencia): Promise<Set<ChaveDoCampo>>;
}

/**
 * O estilo do formulário. `lerNorma` é lido a cada pedido: trocar de norma com o formulário aberto
 * muda a referência pronta na próxima pausa. `montarItens` é de quem testa; no programa vale o worker.
 */
export function estiloDoFormulario(lerNorma: () => NormaDoTrabalho, montarItens?: (csl: string, itens: ItemCsl[]) => Promise<ListaPronta>): EstiloDoFormulario {
  const montarNoWorker = montarItens ?? ((csl, itens) => motorDaLista.montarSolto(csl, itens));
  const guardados = new Map<string, Map<TipoDeReferencia, Promise<Set<ChaveDoCampo>>>>();
  return {
    montar(referencias) {
      const { perfil, csl } = lerNorma();
      const montar: MontarItens = (itens) => montarNoWorker(csl, itens);
      return obrasNoEstilo(referencias, perfil, montar);
    },
    camposMostrados(tipo) {
      const { perfil, csl } = lerNorma();
      const doEstilo = guardados.get(csl) ?? new Map<TipoDeReferencia, Promise<Set<ChaveDoCampo>>>();
      guardados.set(csl, doEstilo);
      const guardado = doEstilo.get(tipo);
      if (guardado) return guardado;
      const conta = camposQueOModeloMostra(tipo, perfil, (itens) => montarNoWorker(csl, itens));
      doEstilo.set(tipo, conta);
      // Uma conta que falha não fica guardada.
      conta.catch(() => doEstilo.delete(tipo));
      return conta;
    },
  };
}
