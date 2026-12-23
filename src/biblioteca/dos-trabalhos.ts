// Os trabalhos da pasta, para a gaveta da biblioteca (5e-2): "usada em" e
// "Refazer a biblioteca a partir dos trabalhos" precisam das obras de todos
// eles. Lê a pasta pela mesma lista do Painel (só os arquivos que mudaram são
// abertos; R0c-12), e o trabalho aberto entra com o que está na tela (e não com
// o que está no arquivo, que pode estar uma gravação atrás).

import type { ListaDosTrabalhos } from "../arquivos/lista-dos-trabalhos";
import type { Referencia } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import type { TrabalhoComNome } from "./biblioteca";

/** Um trabalho lido da pasta, com o arquivo dele ("Pasta/Trabalho.apud"). */
export interface TrabalhoDaPasta extends TrabalhoComNome {
  arquivo: string;
  /** Para a norma da Biblioteca, que é a do trabalho mexido por último (R15g). */
  modificado?: number;
  modelo?: ModeloResolvido;
  ajustes?: Record<string, Record<string, string>>;
  idioma?: string;
}

/** O trabalho aberto, como a tela o tem agora. */
export interface TrabalhoAberto {
  arquivo: string;
  nome: string;
  criadoEm: string;
  referencias: readonly Referencia[];
}

/** Os trabalhos da pasta que abrem (um arquivo estragado fica de fora), com o nome que a pessoa vê. */
export async function lerOsTrabalhosDaPasta(lista: Pick<ListaDosTrabalhos, "linhas">): Promise<TrabalhoDaPasta[]> {
  // Cada arquivo à parte: um que não abre fica de fora sem derrubar os outros (R0c-4, B-D20).
  return (await lista.linhas()).flatMap((l) => (l.trabalho ? [{ arquivo: l.arquivo, nome: l.trabalho.nome, criadoEm: l.trabalho.criadoEm, referencias: l.trabalho.referencias, modificado: l.modificado, modelo: l.trabalho.modelo, ajustes: l.trabalho.ajustes, idioma: l.trabalho.idioma }] : []));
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
