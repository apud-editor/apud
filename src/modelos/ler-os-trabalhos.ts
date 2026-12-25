// Os trabalhos da pessoa, só para contar quantos usam cada modelo (a coluna "Usado em" da tela Modelos e o "usado em 5
// trabalhos" do Editor de modelo, R6l). A conta é trabalhosQueUsam (lista-dos-modelos.ts).

import { listaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";

/** O que a conta precisa de um trabalho: o nome e o código do modelo dele. */
export type TrabalhoParaContar = { nome: string; modelo: { identificacao: { id: string } } };
/** E o arquivo, para o "Usado em" da tela Modelos abrir o trabalho certo. */
export type TrabalhoDaTelaModelos = TrabalhoParaContar & { arquivo: string };

export async function lerOsTrabalhosDosModelos(): Promise<TrabalhoDaTelaModelos[]> {
  const linhas = await listaDosTrabalhos.linhas();
  return linhas.flatMap((l) => (l.trabalho ? [{ ...l.trabalho, arquivo: l.arquivo }] : []));
}
