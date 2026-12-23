// O título do trabalho no começo do texto e a troca de modelo (R14h). O que muda
// no texto entra no mesmo passo do Ctrl+Z da troca: desfazer (o Ctrl+Z ou o
// "Voltar à APA") nunca deixa o modelo de um jeito e o título do outro.

import type { Transaction } from "@tiptap/pm/state";
import type { DadosDoTrabalho } from "../documento/modelo";
import { tituloPorExtenso } from "../documento/titulo-do-comeco";
import { porOTituloNoComeco, tirarOTituloDoComeco } from "../editor/titulo-do-comeco";
import { pedeOTituloNoComeco } from "../forma/titulo-do-comeco";
import type { ModeloResolvido } from "../modelos/tipos";
import type { ConfiguracaoDoTrabalho } from "./configuracao-do-trabalho";

/** O que a troca para `modelo` muda no texto: o título que o programa pôs, e que a pessoa não editou, sai se o modelo não o pede. */
export function oQueSaiNaTroca(modelo: ModeloResolvido, dados: DadosDoTrabalho): ((tr: Transaction) => void) | undefined {
  return pedeOTituloNoComeco(modelo) ? undefined : (tr) => tirarOTituloDoComeco(tr, tituloPorExtenso(dados));
}

/**
 * A pessoa escolheu "Título no começo do texto" na janela da troca. A troca (a
 * da `marca`) se desfaz e se faz de novo com o título; se ela já não é a última
 * coisa feita, o título entra num passo só dele.
 */
export function trocarComOTitulo(p: {
  configuracao: Pick<ConfiguracaoDoTrabalho, "trocarModelo">;
  modelo: ModeloResolvido;
  marca: number | null;
  /** Os dados e o modelo com as escolhas do trabalho, lidos depois da troca. */
  ler: () => { dados: DadosDoTrabalho; modelo: ModeloResolvido };
  desfazerOPasso: (marca: number) => boolean;
  mudarTexto: (fazer: (tr: Transaction) => void) => void;
}): void {
  const por = (tr: Transaction) => {
    const { dados, modelo } = p.ler();
    porOTituloNoComeco(tr, dados, modelo);
  };
  if (p.marca !== null && p.desfazerOPasso(p.marca)) p.configuracao.trocarModelo(p.modelo, undefined, por);
  else p.mudarTexto(por);
}
