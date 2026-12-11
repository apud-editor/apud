// Os trabalhos da pasta, para a gaveta da biblioteca (5e-2): "usada em" e
// "Refazer a biblioteca a partir dos trabalhos" precisam das obras de todos
// eles. Lê a pasta como o Painel lê, e o trabalho aberto entra com o que está
// na tela (e não com o que está no arquivo, que pode estar uma gravação atrás).

import { lerArquivoSemDerrubar } from "../arquivos/formato";
import type { Armazenamento } from "../arquivos/armazenamento";
import type { Referencia } from "../documento/modelo";
import type { TrabalhoComNome } from "./biblioteca";

/** Um trabalho lido da pasta, com o arquivo dele ("Pasta/Trabalho.apud"). */
export interface TrabalhoDaPasta extends TrabalhoComNome {
  arquivo: string;
}

/** O trabalho aberto, como a tela o tem agora. */
export interface TrabalhoAberto {
  arquivo: string;
  nome: string;
  criadoEm: string;
  referencias: readonly Referencia[];
}

/** Os trabalhos da pasta que abrem (um arquivo estragado fica de fora), com o nome que a pessoa vê. */
export async function lerOsTrabalhosDaPasta(armazenamento: Pick<Armazenamento, "listar">): Promise<TrabalhoDaPasta[]> {
  const saida: TrabalhoDaPasta[] = [];
  for (const a of await armazenamento.listar()) {
    if (a.erro !== undefined || a.conteudo === undefined) continue;
    // Cada arquivo à parte: um que não abre fica de fora sem derrubar os outros (R0c-4, B-D20).
    const r = lerArquivoSemDerrubar(a.conteudo);
    if (r.ok) saida.push({ arquivo: a.arquivo, nome: r.trabalho.nome, criadoEm: r.trabalho.criadoEm, referencias: r.trabalho.documento.referencias });
  }
  return saida;
}

/**
 * Os trabalhos com o aberto no lugar do arquivo dele: o que está na tela vale
 * mais que o que está no disco. Um trabalho novo, que ainda não está na pasta, entra no fim.
 */
export function comOTrabalhoAberto(lidos: readonly TrabalhoDaPasta[], aberto: TrabalhoAberto): TrabalhoComNome[] {
  const doAberto: TrabalhoComNome = { nome: aberto.nome, criadoEm: aberto.criadoEm, referencias: aberto.referencias };
  const saida: TrabalhoComNome[] = lidos.map((t) => (t.arquivo === aberto.arquivo ? doAberto : t));
  return lidos.some((t) => t.arquivo === aberto.arquivo) ? saida : [...saida, doAberto];
}
