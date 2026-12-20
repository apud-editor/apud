// Salvar antes de sair do trabalho ou de mexer no arquivo dele (R8f, linha 72): "Novo trabalho…", "Duplicar" e "Mostrar
// na pasta" gravam o trabalho aberto na hora. Se não gravar, a pessoa fica no trabalho, com o aviso "O trabalho não
// está sendo salvo" (R8b), e a ação não acontece: nada sai do trabalho com texto que não chegou ao disco.

/** Grava com `salvar`; se falhar, chama `aoFalhar` (o aviso) e devolve `false`, e quem pediu não segue. */
export async function salvarAntes(salvar: () => Promise<unknown>, aoFalhar: (erro: unknown) => void): Promise<boolean> {
  try {
    await salvar();
    return true;
  } catch (e) {
    aoFalhar(e);
    return false;
  }
}
