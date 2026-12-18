// Travar e destravar as obras de um trabalho pela tela Trabalhos, sem abri-lo (R6j; decisão do Francisco na R6h: "Travar
// as obras" e "Destravar as obras…" entram juntos no ⋯ do trabalho). As contas são as mesmas da tela do trabalho
// (src/biblioteca/trava.ts); aqui o arquivo é lido, mudado e gravado de volta. Destravar pode trocar uma obra juntada
// na Biblioteca por outra nas citações (a juntada esperava o destravar): antes de gravar, uma cópia do arquivo vai para
// "Cópias de segurança" (a regra do Francisco: nada some sem estar copiado antes).

import { escreverConferido, lerArquivoSemDerrubar, VERSAO_DO_ARQUIVO, type Trabalho } from "../../arquivos/formato";
import type { Armazenamento } from "../../arquivos/armazenamento";
import { ligarAoAbrir } from "../../biblioteca/biblioteca";
import type { LojaDaBiblioteca } from "../../biblioteca/guardada";
import { destravarObras, oQueMostrarAoDestravar, podeTravar, type EscolhaAoDestravar } from "../../biblioteca/trava";
import { trocarObrasNoDocumento } from "../../biblioteca/trocar-obras";
import { linhasDasObrasQueMudaram, type LinhaDaObraQueMudou } from "../obras-mudaram";

type Guarda = Pick<Armazenamento, "ler" | "salvar" | "guardarCopia">;

async function lerOTrabalho(guarda: Guarda, arquivo: string): Promise<Trabalho> {
  const r = lerArquivoSemDerrubar(await guarda.ler(arquivo));
  if (!r.ok) throw new Error(r.erro);
  return r.trabalho;
}

/** Trava as obras do trabalho (a data de agora). */
export async function travarSemAbrir(guarda: Guarda, arquivo: string, agora = new Date().toISOString()): Promise<void> {
  const t = await lerOTrabalho(guarda, arquivo);
  if (t.documento.obrasTravadasEm) return;
  await guarda.salvar(arquivo, escreverConferido({ ...t, documento: { ...t.documento, obrasTravadasEm: agora } }));
}

/** O que a janela "Destravar" mostra para um trabalho fechado. */
export interface DestravarSemAbrir {
  trabalho: Trabalho;
  linhas: LinhaDaObraQueMudou[];
  outras: number;
}

export async function prepararODestravar(guarda: Guarda, loja: LojaDaBiblioteca, arquivo: string): Promise<DestravarSemAbrir> {
  const trabalho = await lerOTrabalho(guarda, arquivo);
  const estado = await loja.carregar();
  if (estado.tipo !== "pronta") throw new Error("a Biblioteca não abriu");
  const referencias = trabalho.documento.referencias;
  const mostrar = oQueMostrarAoDestravar(estado.biblioteca, referencias);
  return { trabalho, linhas: linhasDasObrasQueMudaram(mostrar, referencias), outras: Math.max(0, referencias.filter(podeTravar).length - mostrar.length) };
}

/** Destrava e grava. Devolve quantas obras juntadas viraram uma só no trabalho. */
export async function destravarSemAbrir(guarda: Guarda, loja: LojaDaBiblioteca, arquivo: string, trabalho: Trabalho, escolhas: Record<string, EscolhaAoDestravar>, agora = new Date().toISOString()): Promise<number> {
  const feito = loja.mudar((b) => {
    const destravadas = destravarObras(b, trabalho.documento.referencias, escolhas);
    const l = ligarAoAbrir(b, { criadoEm: trabalho.criadoEm, referencias: destravadas, travado: false }, agora);
    return { biblioteca: l.biblioteca, valor: l };
  });
  if (!feito) throw new Error("a Biblioteca não abriu");
  const { referencias, trocas } = feito.valor;
  const juntadas = Object.keys(trocas).length;
  const { obrasTravadasEm: _travadas, ...resto } = trabalho.documento;
  const documento = trocarObrasNoDocumento({ ...resto, referencias: [...referencias] }, trocas);
  if (juntadas) await guarda.guardarCopia(arquivo, VERSAO_DO_ARQUIVO);
  await guarda.salvar(arquivo, escreverConferido({ ...trabalho, documento }));
  return juntadas;
}
