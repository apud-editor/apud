// Gravar o trabalho que a janela "Novo trabalho" (ou a de importar) montou (R6g; separado na R8f para o Ctrl+O do
// trabalho aberto fazer o mesmo que a tela Trabalhos).

import { armazenamento } from "../../arquivos/armazenamento";
import { escreverConferido, type Trabalho } from "../../arquivos/formato";
import { bibliotecaDaPessoa, ligarOTrabalhoNovo } from "../../biblioteca/guardada";
import { contagemDosAvisos, tirarOsAvisosDeQueNaoAbriu } from "../../pecas/Aviso";
import { pastaDoTrabalhoNovo } from "../pastas";
import { lembrarAberto } from "../trabalhos/lembrancas";

/**
 * Liga as obras do trabalho à biblioteca e grava o arquivo (na pasta marcada na tela Trabalhos, se houver). Devolve o
 * arquivo e o trabalho ligado, para abrir. O que der errado vem como erro.
 */
export async function criarOTrabalho(trabalho: Trabalho): Promise<{ arquivo: string; trabalho: Trabalho }> {
  const avisosAntes = contagemDosAvisos();
  // As obras que as citações do arquivo trouxeram (16c) entram na biblioteca, sem repetir as que já estão lá.
  const ligado = await ligarOTrabalhoNovo(bibliotecaDaPessoa, trabalho);
  // Lido de volta antes de gravar (R0c-1): um trabalho que não abriria não chega ao disco.
  const arquivo = await armazenamento.criar(ligado.nome, escreverConferido(ligado), pastaDoTrabalhoNovo() ?? undefined);
  lembrarAberto(arquivo);
  tirarOsAvisosDeQueNaoAbriu(avisosAntes);
  return { arquivo, trabalho: ligado };
}
