// "Adicionar a um trabalho" (R3c; R6j, M-48): levar obras da Biblioteca para um trabalho que não está aberto, várias de
// uma vez (filtrar pelo trabalho de onde vêm, "Selecionar", escolher). Levar as obras de um trabalho a outro não é
// exportar. O arquivo do trabalho é lido, ganha as cópias ligadas à Biblioteca (sem repetir as que ele já tem) e é
// gravado de volta: é uma ação pedida pela pessoa (como "Travar as obras" no ⋯ do trabalho); nada se perde, porque só
// entram obras.

import { escreverConferido, lerArquivoSemDerrubar, VERSAO_DO_ARQUIVO } from "../../arquivos/formato";
import type { Armazenamento } from "../../arquivos/armazenamento";
import type { ObraDaBiblioteca } from "../../biblioteca/biblioteca";
import { paraOTrabalhoDasTrazidas } from "../../trazer/biblioteca";

type Guarda = Pick<Armazenamento, "ler" | "salvar" | "guardarCopia">;

/** Quantas obras entraram e quantas o trabalho já tinha. */
export interface Adicionadas {
  entraram: number;
  jaTinha: number;
}

export async function adicionarAoTrabalho(guarda: Guarda, arquivo: string, obras: readonly ObraDaBiblioteca[], novoId?: (existentes: string[]) => string): Promise<Adicionadas> {
  const r = lerArquivoSemDerrubar(await guarda.ler(arquivo, true));
  if (!r.ok) throw new Error(r.erro);
  const t = r.trabalho;
  const entram = paraOTrabalhoDasTrazidas(obras, t.documento.referencias, novoId);
  // Gravar converte um arquivo de versão antiga: uma cópia dele vai antes (R17a).
  if (entram.length && r.versaoDoArquivo < VERSAO_DO_ARQUIVO) await guarda.guardarCopia(arquivo, r.versaoDoArquivo);
  if (entram.length) await guarda.salvar(arquivo, escreverConferido({ ...t, documento: { ...t.documento, referencias: [...t.documento.referencias, ...entram] } }));
  return { entraram: entram.length, jaTinha: obras.length - entram.length };
}

/** O aviso: "2 obras entraram em “Artigo”." / "A obra já estava em “Artigo”." */
export function avisoDasAdicionadas(a: Adicionadas, nome: string): string {
  const onde = `“${nome}”`;
  if (a.entraram === 0) return a.jaTinha === 1 ? `A obra já estava em ${onde}.` : `As ${a.jaTinha} obras já estavam em ${onde}.`;
  const entraram = a.entraram === 1 ? `1 obra entrou em ${onde}.` : `${a.entraram} obras entraram em ${onde}.`;
  if (a.jaTinha === 0) return entraram;
  return `${entraram} ${a.jaTinha === 1 ? "A outra já estava lá." : `As outras ${a.jaTinha} já estavam lá.`}`;
}
