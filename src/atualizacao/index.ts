// A atualização do programa (R12c), com as peças de verdade: o plugin (pelo Rust), os avisos e o que se grava antes.
// Só há atualizador no programa instalado. O `npm run tauri dev` não tem número de instalador e não procura nada.

import { rodandoNoPrograma } from "../arquivos/armazenamento";
import { avisar, haAvisoNaTela, ouvirOsAvisos } from "../pecas/Aviso";
import { lerExibicao, ouvirExibicao } from "../telas/exibicao";
import { gravarAntesDeAtualizar, oQueImpede, pararATela } from "./antes-de-fechar";
import { criarAtualizador, type Atualizador, type MeiosDaAtualizacao, type PecaDeAtualizacao } from "./atualizador";
import { canalDe, ouvirVersoesDeTeste, versoesDeTeste } from "./canal";
import { esperarOQueAnda } from "./em-andamento";
import { pecaDeMentira } from "./peca-de-mentira";
import { pecaDoPrograma } from "./peca-do-programa";

export const meiosDeVerdade = (peca: PecaDeAtualizacao): MeiosDaAtualizacao => ({
  peca,
  canal: () => canalDe(versoesDeTeste()),
  esperarOQueAnda,
  parar: pararATela,
  impedimento: oQueImpede,
  gravarTudo: () => gravarAntesDeAtualizar(),
  // Um erro, ou o "Desfazer" de quem apagou, não perde o lugar para este aviso; o modo foco não é interrompido.
  podeMostrar: () => !haAvisoNaTela() && !lerExibicao().modoFoco,
  ouvirPodeMostrar: (f) => {
    const parar = [ouvirOsAvisos(f), ouvirExibicao(f)];
    return () => parar.forEach((p) => p());
  },
  avisarQueHa: (atualizar) => avisar({ texto: "Há uma versão nova do Apud Editor", fica: true, acoes: [{ rotulo: "Atualizar", aoClicar: atualizar }] }),
  avisarQueBaixa: () => avisar({ texto: "Baixando a versão nova", espera: true }),
  avisarErro: (texto, tentar) => void avisar({ texto, erro: true, ...(tentar ? { acoes: [{ rotulo: "Atualizar", aoClicar: tentar }] } : {}) }),
});

function criar(): Atualizador | null {
  if (rodandoNoPrograma) return __INSTALADOR_DO_APUD__ ? criarAtualizador(meiosDeVerdade(pecaDoPrograma)) : null;
  // A prévia no navegador não tem a peça de verdade: no `npm run dev`, uma de mentira mostra as telas.
  const mentira = import.meta.env.DEV ? pecaDeMentira() : null;
  return mentira && criarAtualizador(meiosDeVerdade(mentira));
}

export const atualizadorDoPrograma: Atualizador | null = criar();

/** Liga a procura sozinha e o interruptor das versões de teste. Chamado uma vez, no App. */
export function ligarAAtualizacao(a: Atualizador | null = atualizadorDoPrograma): () => void {
  if (!a) return () => {};
  const parar = [a.ligar(), ouvirVersoesDeTeste(() => void a.trocouDeCanal())];
  return () => parar.forEach((p) => p());
}
