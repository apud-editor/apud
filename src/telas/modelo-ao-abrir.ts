// Ao abrir um trabalho, o modelo de agora (parte 4b-1, decisão 4). A conta é
// da 4a-4 (modelos/mudou.ts); aqui fica só o que a tela faz com ela:
//   - nada mudou: o trabalho abre como está;
//   - mudou só o que não mexe no PDF (a nota, o número da revisão, o nome de
//     um modelo da pessoa renomeado): entra sozinho, sem pergunta, e o
//     trabalho é salvo (as escolhas vão para o nome novo);
//   - mudou o que mexe no PDF: o trabalho abre como está, e a pergunta fica
//     para a tela "o modelo mudou" (4b-3): a faixa no trabalho e o selo
//     "Modelo novo" no Painel (trabalhosComModeloNovo, abaixo).

import type { Trabalho } from "../arquivos/formato";
import { modeloAtualDaCopia, oQueMudouNoTrabalho, trabalhoComModeloNovo, type ModeloMudou } from "../modelos/mudou";
import type { ModeloResolvido } from "../modelos/tipos";

export interface TrabalhoAoAbrir {
  trabalho: Trabalho;
  /** O modelo de agora entrou sozinho (o trabalho precisa ser salvo). */
  atualizado: boolean;
  /** Há mudanças a perguntar (4b-3): o modelo de agora e o que mudou. */
  aPerguntar?: { atual: ModeloResolvido; mudou: ModeloMudou };
}

export function modeloAoAbrir(
  t: Trabalho,
  embutido: (nome: string) => ModeloResolvido | undefined,
  daPessoa: Parameters<typeof modeloAtualDaCopia>[2],
): TrabalhoAoAbrir {
  const atual = modeloAtualDaCopia(t.modelo, embutido, daPessoa);
  if (!atual) return { trabalho: t, atualizado: false };
  const mudou = oQueMudouNoTrabalho(t, atual);
  if (!mudou) return { trabalho: t, atualizado: false };
  if (mudou.perguntar.length) return { trabalho: t, atualizado: false, aPerguntar: { atual, mudou } };
  return { trabalho: trabalhoComModeloNovo(t, atual, []).trabalho, atualizado: true };
}

/**
 * Os trabalhos da lista cujo modelo mudou no que mexe no PDF (4b-3): o Painel
 * põe o selo "Modelo novo" neles. Um trabalho que não dá para conferir (o modelo
 * foi apagado, o arquivo não abriu) fica sem selo.
 */
export function trabalhosComModeloNovo(
  trabalhos: ReadonlyArray<{ arquivo: string; trabalho?: Pick<Trabalho, "modelo" | "ajustes"> & Partial<Pick<Trabalho, "documento">> }>,
  embutido: (nome: string) => ModeloResolvido | undefined,
  daPessoa: Parameters<typeof modeloAtualDaCopia>[2],
): Set<string> {
  const com = new Set<string>();
  for (const { arquivo, trabalho } of trabalhos) {
    if (!trabalho) continue;
    try {
      const atual = modeloAtualDaCopia(trabalho.modelo, embutido, daPessoa);
      if (atual && oQueMudouNoTrabalho(trabalho, atual)?.perguntar.length) com.add(arquivo);
    } catch {
      // um trabalho estranho não derruba a lista: fica sem selo
    }
  }
  return com;
}
