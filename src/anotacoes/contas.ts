// As contas que as telas das anotações mostram (R15b, para a R15c e a R15g). Nada disto se grava: sai das páginas, da Biblioteca
// e da lista dos trabalhos.

import { codigoNaBiblioteca, destinoDoCodigo, type Biblioteca, type TrabalhoParaABiblioteca } from "../biblioteca/biblioteca";
import type { TrabalhoDaPasta } from "../biblioteca/dos-trabalhos";
import { usoDasObras, type UsoDaObra } from "../telas/obras/lista-da-biblioteca";
import type { Anotacoes, DonoDaPagina, PaginaDeAnotacoes } from "./modelo";
import { paginaDaObra } from "./mudancas";

/** O código de hoje de uma obra, pela Biblioteca: o da que ficou, se ela foi juntada a outra. */
export const codigoDeHoje = (b: Biblioteca | null) => (obra: string): string => {
  const destino = b && destinoDoCodigo(b, obra);
  return destino?.tipo === "obra" ? destino.obra.codigo : obra;
};

/** Uma linha da lista dos trabalhos (LinhaDoPainel serve). Sem `trabalho`, é um que o programa não abriu. */
export interface TrabalhoNaLista {
  arquivo: string;
  trabalho?: { criadoEm: string; nome: string };
}

/**
 * De que trabalho é a página, na pasta como ela está agora. Vale a data de criação: um trabalho renomeado ou movido no Windows
 * continua com ela. Dois com a mesma data (uma cópia feita no Windows): vale o arquivo. Na dúvida, nenhum: a página nunca é
 * ligada ao trabalho errado, e o que ela guarda não muda.
 */
export function trabalhoDaPagina<T extends TrabalhoNaLista>(dono: DonoDaPagina, trabalhos: readonly T[]): T | undefined {
  if (dono.tipo !== "trabalho") return undefined;
  const comAData = trabalhos.filter((t) => t.trabalho?.criadoEm === dono.criadoEm);
  const noLugar = comAData.find((t) => t.arquivo === dono.arquivo);
  if (noLugar) return noLugar;
  // Um arquivo muito antigo não tem a data. E o que está no lugar da página sem abrir pode ser ela.
  if (!dono.criadoEm || comAData.length !== 1 || trabalhos.some((t) => t.arquivo === dono.arquivo && !t.trabalho)) return undefined;
  return comAData[0];
}

/** A página de um trabalho da pasta. */
export function paginaDoTrabalho(a: Anotacoes, arquivo: string, trabalhos: readonly TrabalhoNaLista[]): PaginaDeAnotacoes | undefined {
  const dele = [...a.values()].filter((p) => trabalhoDaPagina(p.dono, trabalhos)?.arquivo === arquivo);
  const noLugar = dele.filter((p) => p.dono.tipo === "trabalho" && p.dono.arquivo === arquivo);
  return (noLugar.length ? noLugar : dele).sort((x, y) => (x.criadaEm < y.criadaEm ? -1 : 1))[0];
}

/** As páginas de trabalhos em que cada anotação de obra aparece, pelo código da anotação. */
export function ondeAparecem(a: Anotacoes): Map<string, PaginaDeAnotacoes[]> {
  const saida = new Map<string, PaginaDeAnotacoes[]>();
  for (const p of a.values()) {
    for (const anotacao of new Set(p.blocos.flatMap((b) => (b.tipo === "aparece" ? [b.anotacao] : [])))) {
      const lista = saida.get(anotacao);
      if (lista) lista.push(p);
      else saida.set(anotacao, [p]);
    }
  }
  return saida;
}

/** "Em que trabalhos esta anotação aparece": o nome de cada um e, se ele está na pasta, o arquivo. */
export function trabalhosEmQueAparece(a: Anotacoes, anotacao: string, trabalhos: readonly TrabalhoNaLista[]): Array<{ pagina: string; nome: string; arquivo?: string }> {
  return (ondeAparecem(a).get(anotacao) ?? [])
    .map((p) => {
      const t = trabalhoDaPagina(p.dono, trabalhos);
      const guardado = p.dono.tipo === "trabalho" ? p.dono.nome : p.dono.tipo === "ninguem" ? p.dono.titulo : p.dono.obra.nome.titulo;
      return { pagina: p.codigo, nome: t?.trabalho?.nome ?? guardado, ...(t ? { arquivo: t.arquivo } : {}) };
    })
    .sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
}

/** As páginas das obras de um trabalho (as que estão nele, citadas ou não), na ordem das obras. */
export function paginasDasObrasDoTrabalho(a: Anotacoes, b: Biblioteca, t: TrabalhoParaABiblioteca): PaginaDeAnotacoes[] {
  const deHoje = codigoDeHoje(b);
  const paginas = t.referencias.flatMap((r) => {
    const codigo = codigoNaBiblioteca(b, t.criadoEm, r);
    return (codigo && paginaDaObra(a, codigo, deHoje)) || [];
  });
  return [...new Set(paginas)];
}

/** Os trabalhos de uma obra: o "Usada em" da Biblioteca. */
export const trabalhosDaObra = (b: Biblioteca, obra: string, trabalhos: readonly TrabalhoDaPasta[]): UsoDaObra[] => usoDasObras(b, trabalhos).get(codigoDeHoje(b)(obra)) ?? [];
