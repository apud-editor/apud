// "Como no texto" (R6k-3) no Editor de modelo (R6l). O painel (modelos/painel.ts) resolve "como no texto" até o valor do Texto,
// que é do modelo de cima: a linha saía como "não mudada" (sem "Alterado", fora de "Só o que mudou") e mostrava o número
// de cima em vez da palavra. No Editor de modelo, o que o modelo escreve conta como escrito, seja um número ou "como no
// texto": aqui a linha é corrigida depois que o painel a monta (o painel em si é de outra parte).

import { COMO_NO_TEXTO, ehComoNoTexto } from "../modelos/valores";
import type { LinhaDoPainel, Painel } from "../modelos/painel";
import type { ModeloResolvido } from "../modelos/tipos";
import { valorDoModeloNaLinha } from "./painel-controles";

/** O próprio modelo escreve "como no texto" nesta linha? (O valor guardado, antes de seguir o Texto.) */
export function escreveComoNoTexto(modelo: ModeloResolvido, nome: string, l: LinhaDoPainel): boolean {
  if (!l.onde) return false;
  const v = modelo.valores.get(l.onde)?.get(l.propriedade);
  return !!v && v.de === nome && ehComoNoTexto(v.valor);
}

/** A linha como o Editor de modelo a mostra: com "como no texto" escrito pelo modelo, vale a palavra e é uma mudança dele. */
export function linhaDoModelo(modelo: ModeloResolvido, nome: string, l: LinhaDoPainel): LinhaDoPainel {
  return escreveComoNoTexto(modelo, nome, l) ? { ...l, valor: COMO_NO_TEXTO, origem: "este trabalho", deOndeVem: "Deste trabalho" } : l;
}

/**
 * O painel com as linhas corrigidas (só no Editor de modelo). Com o modelo de cima (`deCima`), cada linha ganha o valor que ele
 * dá (R8h), para o "na ABNT: 2 cm" das que o modelo muda.
 */
export function painelDoModelo(painel: Painel, modelo: ModeloResolvido, nome: string, deCima?: ModeloResolvido): Painel {
  const comOValorDeCima = (l: LinhaDoPainel): LinhaDoPainel => {
    const texto = deCima ? valorDoModeloNaLinha(deCima, l) : undefined;
    return texto === undefined ? l : { ...l, deCima: texto };
  };
  return {
    ...painel,
    secoes: painel.secoes.map((s) => ({
      ...s,
      abas: Object.fromEntries(Object.entries(s.abas).map(([aba, linhas]) => [aba, linhas.map((l) => comOValorDeCima(linhaDoModelo(modelo, nome, l)))])) as typeof s.abas,
    })),
  };
}
