// Ao abrir um trabalho, o modelo de agora (parte 4b-1, decisão 4). A conta é
// da 4a-4 (modelos/mudou.ts); aqui fica só o que a tela faz com ela:
//   - nada mudou: o trabalho abre como está;
//   - mudou só o que não mexe no PDF (a nota, o número da revisão, o nome de
//     um modelo da pessoa renomeado): entra sozinho, sem pergunta, e o
//     trabalho é salvo (as escolhas vão para o nome novo);
//   - mudou o que mexe no PDF: o trabalho abre como está, e a pergunta fica
//     para a tela "o modelo mudou" (4b-3).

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
