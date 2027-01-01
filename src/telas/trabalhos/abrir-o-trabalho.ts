// Abrir um trabalho pelo arquivo (R6f; separado na R6j): ler, pôr o modelo de agora, ligar as obras à Biblioteca (com
// as juntadas) e dizer à tela o que fazer. Serve à tela Trabalhos (o clique no cartão) e à Biblioteca (o "Usada em" e o
// "Voltar a …"), para os dois caminhos abrirem do mesmo jeito.

import { armazenamento } from "../../arquivos/armazenamento";
import { lerArquivoSemDerrubar, VERSAO_DO_ARQUIVO, type Trabalho } from "../../arquivos/formato";
import { bibliotecaDaPessoa, ligarAoAbrirComAsJuntadas } from "../../biblioteca/guardada";
import { modeloEmbutidoSeHouver } from "../../modelos/embutidos";
import { avisar, avisarQueNaoAbriu, contagemDosAvisos, tirarOsAvisosDeQueNaoAbriu, tirarOsAvisosDoArquivo } from "../../pecas/Aviso";
import { lojaDeModelos } from "../modelos-disponiveis";
import { modeloAoAbrir, type TrabalhoAoAbrir } from "../modelo-ao-abrir";
import { lembrarAberto } from "./lembrancas";
import { semTrocaDeNome, trocasPedidas } from "./renomear";
import { comecouAAbrir } from "./trabalho-aberto";

/** Quem recebe o trabalho aberto (a assinatura do `aoAbrir` do Painel). */
export type AoAbrirOTrabalho = (arquivo: string, trabalho: Trabalho, novo: boolean, atualizado?: boolean, aPerguntar?: TrabalhoAoAbrir["aPerguntar"], convertidoDaVersao?: number) => void;

/**
 * Abre o trabalho do arquivo; o que der errado vira aviso de erro, e o arquivo não muda. `antesDeTrocar`: com outro trabalho
 * na tela, grava o que a pessoa escreveu nele enquanto este era lido (R17a); falso desiste de abrir.
 */
export async function abrirOTrabalho(arquivo: string, aoAbrir: AoAbrirOTrabalho, antesDeTrocar?: () => Promise<boolean>): Promise<boolean> {
  const avisosAntes = contagemDosAvisos();
  // No meio de uma troca de nome, o arquivo pedido pode ser outro daqui a pouco (R14d).
  await semTrocaDeNome();
  let naoAbriu = comecouAAbrir();
  const trocas = trocasPedidas();
  let abriu = false;
  try {
    const r = lerArquivoSemDerrubar(await armazenamento.ler(arquivo, true));
    if (!r.ok) {
      avisarQueNaoAbriu(`Não consegui abrir ${arquivo}: ${r.erro}. O arquivo não foi alterado.`);
      return false;
    }
    // O modelo de agora (4b-1): o que não muda o PDF entra sozinho. Sem a pasta dos modelos, abre como está.
    const disponiveis = await lojaDeModelos().carregar().catch(() => null);
    const ao = disponiveis ? modeloAoAbrir(r.trabalho, modeloEmbutidoSeHouver, disponiveis.daPessoa) : { trabalho: r.trabalho, atualizado: false };
    // As obras se ligam à biblioteca da pessoa (5e), só na memória; com a biblioteca indisponível, abre como está.
    // As obras juntadas na Biblioteca que o trabalho usava as duas viram uma só também nele (R6j).
    const { trabalho, juntadas } = await ligarAoAbrirComAsJuntadas(bibliotecaDaPessoa, ao.trabalho);
    // Um arquivo de versão antiga foi convertido agora, ou o texto mudou por uma juntada: a primeira gravação guarda
    // antes uma cópia dele (R0c-4, B-M4; R6j, caso c), e a juntada é gravada logo.
    const convertido = r.versaoDoArquivo < VERSAO_DO_ARQUIVO || juntadas ? r.versaoDoArquivo : undefined;
    if (antesDeTrocar) {
      // Deixar o trabalho aberto espera a troca do nome dele, e ela espera este abrir (R14d): aqui ela passa na frente.
      naoAbriu();
      if (!(await antesDeTrocar())) return false;
      // Ela pode ter mudado de quem é este arquivo: lê de novo.
      if (trocasPedidas() !== trocas) return await abrirOTrabalho(arquivo, aoAbrir, antesDeTrocar);
      naoAbriu = comecouAAbrir();
    }
    lembrarAberto(arquivo);
    tirarOsAvisosDoArquivo(arquivo);
    tirarOsAvisosDeQueNaoAbriu(avisosAntes);
    aoAbrir(arquivo, trabalho, false, ao.atualizado || juntadas > 0, "aPerguntar" in ao ? ao.aPerguntar : undefined, convertido);
    abriu = true;
    if (juntadas) avisar({ texto: juntadas === 1 ? "Uma obra juntada na Biblioteca virou uma só também neste trabalho." : `${juntadas} obras juntadas na Biblioteca viraram uma só também neste trabalho.` });
    return true;
  } catch (e) {
    avisarQueNaoAbriu(`Não consegui abrir ${arquivo}: ${(e as Error).message}.`);
    return false;
  } finally {
    // Aberto, quem diz que terminou é a tela do trabalho, ao se registrar.
    if (!abriu) naoAbriu();
  }
}
