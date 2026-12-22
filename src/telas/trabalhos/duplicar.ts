// "Duplicar" e "Mostrar na pasta" de um trabalho (R6f na tela Trabalhos; R8f, linha 72: também no menu Arquivo do
// trabalho aberto). Um lugar só, para os dois caminhos fazerem a mesma coisa.

import { armazenamento, caminhoNaPasta, partesDoArquivo } from "../../arquivos/armazenamento";
import { escreverConferido, lerArquivo, type Trabalho } from "../../arquivos/formato";
import { listaDosTrabalhos } from "../../arquivos/lista-dos-trabalhos";
import { nomeDaCopiaDoTrabalho } from "./nome-da-copia";

/**
 * Faz a cópia do trabalho do `arquivo`, lida do disco, ao lado dele (na mesma pasta), com "(cópia)" no começo do nome e as datas
 * de agora. Devolve o arquivo e o nome da cópia. O que der errado vem como erro, e nada é gravado.
 */
export async function fazerACopia(arquivo: string, agora = new Date()): Promise<{ arquivo: string; nome: string }> {
  const r = lerArquivo(await armazenamento.ler(arquivo));
  if (!r.ok) throw new Error(r.erro);
  const quando = agora.toISOString();
  const existentes = await listaDosTrabalhos.linhas().then(
    (linhas) => linhas.flatMap((l) => (l.trabalho ? [l.trabalho.nome] : [])),
    () => [] as string[],
  );
  const copia: Trabalho = { ...r.trabalho, nome: nomeDaCopiaDoTrabalho(r.trabalho.nome, existentes), criadoEm: quando, modificadoEm: quando };
  const novo = await armazenamento.criar(copia.nome, escreverConferido(copia), partesDoArquivo(arquivo).pasta ?? undefined);
  return { arquivo: novo, nome: copia.nome };
}

/** "Mostrar na pasta": o Explorador de Arquivos, com o trabalho já escolhido (só no programa instalado). */
export async function mostrarNaPasta(arquivo: string): Promise<void> {
  await armazenamento.mostrarArquivo(caminhoNaPasta(await armazenamento.pasta(), arquivo));
}
