// Os menus da aba Anotações que mostram obras e trabalhos (R15c).

import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import type { ItemDoMenu } from "../../pecas/Menu";
import type { DonoDaPagina } from "../modelo";
import { donoDoTrabalho, type DadosDasAnotacoes } from "./dados";
import { obraDaAnotacao, quemNaoTemPagina, trabalhosDoFiltro, type ObraNaTela } from "./lista";
import { obraDaBiblioteca } from "../../biblioteca/biblioteca";
import type { EstadoDasEtiquetas } from "../guardada";
import { listaDeEtiquetas } from "./MenuDeEtiquetas";
import { obrasComEtiqueta } from "../etiquetas";

/** Uma obra em duas linhas: o autor e o ano, e o título. */
export const itemDaObra = (id: string, n: ObraNaTela, aoEscolher: () => void): ItemDoMenu => ({
  tipo: "item",
  id,
  forte: n.nome,
  rotulo: `(${n.ano})`,
  detalhe: n.embaixo,
  textoDeBusca: `${n.nome} ${n.ano} ${n.titulo}`,
  aoEscolher,
});

export function itensDeNovaPagina(d: DadosDasAnotacoes, aoAbrir: (dono: DonoDaPagina) => void, aoNovaObra: () => void): ItemDoMenu[] {
  const { obras, trabalhos } = quemNaoTemPagina(d);
  return [
    ...(obras.length ? [{ tipo: "grupo" as const, id: "g-obras", rotulo: "Obras" }] : []),
    ...obras.map((o) => {
      const obra = obraDaAnotacao(o);
      return itemDaObra(`o-${o.codigo}`, d.chamar(obra), () => aoAbrir({ tipo: "obra", obra }));
    }),
    ...(trabalhos.length ? [{ tipo: "grupo" as const, id: "g-trabalhos", rotulo: "Trabalhos" }] : []),
    ...trabalhos.map((t): ItemDoMenu => ({ tipo: "item", id: `t-${t.arquivo}`, rotulo: t.nome, aoEscolher: () => aoAbrir({ tipo: "trabalho", criadoEm: t.criadoEm, arquivo: t.arquivo, nome: t.nome }) })),
    { tipo: "item", id: "nova-obra", rotulo: "Nova obra", icone: "novo", noPe: true, desativado: !d.biblioteca, aoEscolher: aoNovaObra },
    { tipo: "item", id: "sem-obra", rotulo: "Página sem obra", icone: "trabalho", noPe: true, aoEscolher: () => aoAbrir({ tipo: "ninguem", titulo: "" }) },
  ];
}

/** O que o "Filtrar" da lista tem escolhido: um por vez. */
export type FiltroDasAnotacoes = { tipo: "trabalho"; arquivo: string } | { tipo: "etiqueta"; codigo: string } | null;

/** As etiquetas em uso, em ordem de nome, com as obras da Biblioteca que as têm. */
export function etiquetasDoFiltro(d: DadosDasAnotacoes, estado: EstadoDasEtiquetas | null): Array<{ codigo: string; nome: string; obras: string[] }> {
  if (estado?.tipo !== "pronta") return [];
  return listaDeEtiquetas(estado)
    .map((e) => ({ codigo: e.codigo, nome: e.nome, obras: obrasComEtiqueta(estado.etiquetas, e.codigo).filter((c) => !!d.biblioteca && !!obraDaBiblioteca(d.biblioteca, c)) }))
    .filter((e) => e.obras.length);
}

export function itensDoFiltro(d: DadosDasAnotacoes, estado: EstadoDasEtiquetas | null, filtro: FiltroDasAnotacoes, aoMudar: (filtro: FiltroDasAnotacoes) => void): ItemDoMenu[] {
  const opcao = (id: string, rotulo: string, quantas: number, novo: FiltroDasAnotacoes, marcado: boolean): ItemDoMenu => ({
    tipo: "item",
    id,
    rotulo,
    ...(quantas ? { atalho: String(quantas) } : {}),
    marcado,
    aoEscolher: () => aoMudar(marcado ? null : novo),
  });
  const etiquetas = etiquetasDoFiltro(d, estado);
  const trabalhos = trabalhosDoFiltro(d);
  return [
    ...(etiquetas.length ? [{ tipo: "grupo" as const, id: "g-etiqueta", rotulo: "Etiqueta" }] : []),
    ...etiquetas.map((e) => opcao(`e-${e.codigo}`, e.nome, e.obras.length, { tipo: "etiqueta", codigo: e.codigo }, filtro?.tipo === "etiqueta" && filtro.codigo === e.codigo)),
    ...(trabalhos.length ? [{ tipo: "grupo" as const, id: "g-trabalho", rotulo: "Trabalho" }] : []),
    ...trabalhos.map((t) => opcao(t.arquivo, t.nome, t.obras, { tipo: "trabalho", arquivo: t.arquivo }, filtro?.tipo === "trabalho" && filtro.arquivo === t.arquivo)),
  ];
}

/** "Ligar a uma obra…": todas as obras da Biblioteca, com ou sem página. */
export const itensDeLigar = (d: DadosDasAnotacoes, aoEscolher: (codigo: string) => void): ItemDoMenu[] =>
  [...(d.biblioteca?.obras ?? [])]
    .map((o) => ({ codigo: o.codigo, n: d.chamar(obraDaAnotacao(o)) }))
    .sort((x, y) => x.n.nome.localeCompare(y.n.nome, "pt-BR") || x.n.ano.localeCompare(y.n.ano))
    .map(({ codigo, n }) => itemDaObra(codigo, n, () => aoEscolher(codigo)));

/** Os trabalhos em que uma obra ainda não está. */
export function itensDeAdicionar(d: DadosDasAnotacoes, obra: string, aoEscolher: (t: LinhaDoPainel) => void): ItemDoMenu[] {
  const ja = new Set((d.uso?.get(d.deHoje(obra)) ?? []).map((u) => u.arquivo));
  const outros = (d.trabalhos ?? []).filter((t) => donoDoTrabalho(t) && !ja.has(t.arquivo));
  if (!outros.length) return [{ tipo: "item", id: "nenhum", rotulo: d.trabalhos ? "Nenhum outro trabalho" : "Lendo os trabalhos…", desativado: true, aoEscolher: () => {} }];
  return [...outros].sort((a, b) => a.trabalho!.nome.localeCompare(b.trabalho!.nome, "pt-BR")).map((t) => ({ tipo: "item", id: t.arquivo, rotulo: t.trabalho!.nome, icone: "trabalho", aoEscolher: () => aoEscolher(t) }));
}
