// A busca que um PDF deixa pronta no campo de buscar (5f-5a), guardada pela gaveta e pelo Painel.
//
// A tela de buscar sai do ar enquanto o formulário está aberto e monta de novo quando ele fecha. A busca
// inicial vale uma vez só: depois de usada ela é esquecida (`aoUsarInicial`). Sem isso, o "Cancelar" (ou o
// "Salvar") do formulário de um PDF fazia a busca rodar outra vez e o formulário reabria sozinho.

import { useState } from "react";
import type { BuscaInicial } from "./BuscaDeObra";

export function useBuscaInicial() {
  const [buscaInicial, setBuscaInicial] = useState<BuscaInicial | null>(null);
  return {
    /** Deixa a busca pronta para a tela de buscar. */
    deixarPronta: (busca: Omit<BuscaInicial, "chave">) => setBuscaInicial({ ...busca, chave: Date.now() }),
    /** O que a tela de buscar recebe: `<BuscaDeObra {...paraABusca} … />`. */
    paraABusca: { inicial: buscaInicial, aoUsarInicial: () => setBuscaInicial(null) },
  };
}
