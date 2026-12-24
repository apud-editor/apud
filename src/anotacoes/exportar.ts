// "Exportar em Word…" e "Exportar em Markdown…" (R15f): os nomes que vão no arquivo de uma página, e os bytes dele. O caminho é
// daqui para fora: nada do que exporta um trabalho conhece as anotações.

import { obraDaBiblioteca, type Biblioteca } from "../biblioteca/biblioteca";
import type { PedacoDaLista } from "../citacoes/lista";
import type { EstiloDoFormulario } from "../telas/estilo-do-formulario";
import { nomeNoArquivo } from "./markdown/de-quem";
import { paginaEmMarkdown, type NomesParaExportar } from "./markdown/escrever";
import type { BlocoDaAnotacao, MarcaDaAnotacao, PaginaDeAnotacoes, TextoDaAnotacao } from "./modelo";
import { comAlgo } from "./somar";
import { nomeDaPagina, type DadosDaLista } from "./tela/lista";

export type FormatoDaPagina = "word" | "markdown";

export const temAlgoEscrito = (blocos: readonly BlocoDaAnotacao[]): boolean => blocos.some(comAlgo);

const emTexto = (pedacos: readonly PedacoDaLista[]): TextoDaAnotacao =>
  pedacos.map((p) => {
    const marcas: MarcaDaAnotacao[] = [...(p.negrito ? ["negrito" as const] : []), ...(p.italico ? ["italico" as const] : []), ...(p.sublinhado ? ["sublinhado" as const] : [])];
    return { texto: p.texto, ...(marcas.length ? { marcas } : {}) };
  });

/** O título, a referência na norma de `estilo` e como cada obra se chama. */
export async function nomesParaExportar({ dono }: Pick<PaginaDeAnotacoes, "dono">, dados: Pick<DadosDaLista, "chamar" | "trabalhos"> & { biblioteca: Biblioteca | null }, estilo: Pick<EstiloDoFormulario, "montar">): Promise<NomesParaExportar> {
  const { chamar, biblioteca } = dados;
  const nomeDaObra: NomesParaExportar["nomeDaObra"] = (o) => nomeNoArquivo(chamar, o);
  if (dono.tipo !== "obra") return { titulo: dono.tipo === "ninguem" ? dono.titulo.trim() : nomeDaPagina(dono, dados), nomeDaObra };
  const daPagina = nomeDaObra(dono.obra);
  const obra = biblioteca && obraDaBiblioteca(biblioteca, chamar(dono.obra).codigo);
  const [referencia] = obra ? await estilo.montar([obra.obra]) : [];
  return { titulo: daPagina.titulo, daPagina, nomeDaObra, ...(referencia?.length ? { referencia: emTexto(referencia) } : {}) };
}

/** O arquivo da página. O Word só carrega quando alguém o pede. */
export async function bytesDaPagina(formato: FormatoDaPagina, pagina: PaginaDeAnotacoes, nomes: NomesParaExportar): Promise<Uint8Array> {
  if (formato === "word") return (await import("./word-da-pagina")).paginaEmWord(pagina, nomes);
  return new TextEncoder().encode(paginaEmMarkdown(pagina, nomes));
}
