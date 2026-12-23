// O que a aba Anotações mostra (R15c): a obra uma vez só, o filtro, "Nova página", o "@" e os cartões da primeira vez.

import { describe, expect, it } from "vitest";
import type { LinhaDoPainel } from "../../arquivos/lista-dos-trabalhos";
import { resumoDoTrabalho } from "../../arquivos/lista-dos-trabalhos";
import { apagarDaBiblioteca } from "../../biblioteca/biblioteca";
import type { PaginaDeAnotacoes } from "../modelo";
import { exemploDeProva } from "./exemplo-de-prova";
import { anotacoesParaTrazer, contagem, gruposDaLista, linhasDosGrupos, nomeDaPagina, nomesDasObras, obrasAnotadasDoTrabalho, obrasDosCartoes, quemNaoTemPagina, trabalhosDoFiltro, type DadosDaLista, type GruposDaLista } from "./lista";
import { obrasCitadas } from "./PrimeiraVez";

function mesa(mudar: (d: DadosDaLista) => Partial<DadosDaLista> = () => ({})) {
  const e = exemploDeProva();
  const trabalhos: LinhaDoPainel[] = Object.values(e.trabalhos).map(({ arquivo, trabalho }, i) => ({ arquivo, modificado: 100 - i, trabalho: resumoDoTrabalho(trabalho) }));
  const d: DadosDaLista = { anotacoes: new Map(e.paginas.map((p) => [p.codigo, p])), problemas: [], biblioteca: e.biblioteca, trabalhos, chamar: nomesDasObras(e.biblioteca) };
  const mudado = { ...d, ...mudar(d) };
  return { e, d: { ...mudado, chamar: nomesDasObras(mudado.biblioteca) } };
}
const nomes = (g: GruposDaLista) => ({ obras: g.obras.map((l) => l.nome), trabalhos: g.trabalhos.map((l) => l.nome), semObra: g.semObra.map((l) => l.nome), problemas: g.problemas.map((l) => l.nome) });
const { artigo, caso } = { artigo: "Praças de passagem.apud", caso: "Estudo de caso.apud" };

describe("a lista das páginas", () => {
  it("cada obra aparece uma vez só, em ordem de autor, mesmo estando em dois trabalhos", () => {
    const { d } = mesa();
    expect(nomes(gruposDaLista(d))).toEqual({ obras: ["Almeida", "Barros e Menezes", "Castro", "IEU", "Nunes"], trabalhos: ["Praças de passagem"], semObra: [], problemas: [] });
    expect(gruposDaLista(d).obras[3]).toMatchObject({ ano: "2024", embaixo: "Relatório sobre o uso das praças do centro" });
  });

  it("a busca acha pelo nome e pelo que está escrito, sem ligar para acento", () => {
    const { d } = mesa();
    const achadas = (busca: string) => linhasDosGrupos(gruposDaLista(d, { busca })).map((l) => l.nome);
    expect(achadas("ieu")).toEqual(["IEU"]);
    expect(achadas("divisoria")).toEqual(["IEU"]);
    // O comentário e o que aparece na página do trabalho também contam.
    expect(achadas("argumento")).toEqual(["IEU", "Praças de passagem"]);
    expect(achadas("nada disso")).toEqual([]);
  });

  it("o filtro mostra as obras do trabalho e a página dele; a obra dos dois trabalhos aparece nos dois", () => {
    const { d } = mesa();
    expect(nomes(gruposDaLista(d, { filtro: artigo }))).toMatchObject({ obras: ["Almeida", "Barros e Menezes", "IEU", "Nunes"], trabalhos: ["Praças de passagem"] });
    expect(nomes(gruposDaLista(d, { filtro: caso }))).toMatchObject({ obras: ["Castro", "IEU"], trabalhos: [] });
    expect(trabalhosDoFiltro(d).map((t) => [t.nome, t.obras])).toEqual([["Estudo de caso", 2], ["Praças de passagem", 4]]);
  });

  it("a página que ainda não nasceu já está na lista, com qualquer busca", () => {
    const { d, e } = mesa();
    const g = gruposDaLista(d, { busca: "ieu", nova: { tipo: "obra", obra: e.obra("teles") } });
    expect(nomes(g).obras).toEqual(["IEU", "Teles"]);
    expect(nomes(gruposDaLista(d, { nova: { tipo: "ninguem", titulo: "" } })).semObra).toEqual(["Sem título"]);
  });

  it("o trabalho que não está na pasta continua, e só se diz isso depois de ler a pasta", () => {
    const fora = mesa(() => ({ trabalhos: [] })).d;
    expect(gruposDaLista(fora).trabalhos).toMatchObject([{ nome: "Praças de passagem", embaixo: "Não está na pasta" }]);
    const lendo = mesa(() => ({ trabalhos: null })).d;
    expect(gruposDaLista(lendo).trabalhos[0].embaixo).toBeUndefined();
  });

  it("a obra apagada da Biblioteca vai para SEM OBRA, com o nome guardado; sem a Biblioteca lida, nada muda de lugar", () => {
    const semIeu = mesa((d) => ({ biblioteca: apagarDaBiblioteca(d.biblioteca!, d.biblioteca!.obras.find((o) => o.obra.titulo.startsWith("Relatório"))!.codigo) })).d;
    expect(nomes(gruposDaLista(semIeu)).obras).not.toContain("IEU");
    expect(gruposDaLista(semIeu).semObra).toMatchObject([{ ano: "2024", embaixo: "Relatório sobre o uso das praças do centro" }]);
    expect(nomes(gruposDaLista(mesa(() => ({ biblioteca: null })).d)).semObra).toEqual([]);
  });

  it("o arquivo que não abre fica no fim, com o nome da obra ou como “Página que não abriu”", () => {
    const { d } = mesa((x) => ({ problemas: [{ arquivo: "a.apudanotacoes", motivo: "estragado", erro: "o arquivo está estragado" }, { arquivo: "b.apudanotacoes", motivo: "estragado", erro: "x", obra: x.biblioteca!.obras.at(-1)!.codigo }] }));
    expect(nomes(gruposDaLista(d)).problemas).toEqual(["Página que não abriu", "Vieira"]);
    // E a obra dela não aparece como se não tivesse página.
    expect(quemNaoTemPagina(d).obras.map((o) => o.obra.titulo)).toEqual(["Escutar a cidade"]);
  });
});

describe("as obras de um trabalho, “Nova página” e o “@”", () => {
  it("contam as obras que estão no trabalho e as que têm alguma anotação na página dele; vazias não contam", () => {
    const { d, e } = mesa();
    const doArtigo = obrasAnotadasDoTrabalho(d, artigo);
    expect(doArtigo.map((o) => [o.obra.nome, o.anotacoes])).toEqual([["Almeida", 2], ["Barros e Menezes", 1], ["IEU", 4], ["Nunes", 1]]);
    // Uma citação de Castro na página do artigo: a obra passa a contar, sem estar no trabalho.
    const pagina = d.anotacoes.get("p-artigo")!;
    const comCastro: PaginaDeAnotacoes = { ...pagina, blocos: [...pagina.blocos, { codigo: "z", tipo: "citacao", trecho: [{ texto: "x" }], obra: e.obra("castro") }] };
    expect(obrasAnotadasDoTrabalho({ ...d, anotacoes: new Map(d.anotacoes).set("p-artigo", comCastro) }, comCastro).map((o) => o.obra.nome)).toContain("Castro");
    const vazia = new Map(d.anotacoes).set("p-nunes", { ...d.anotacoes.get("p-nunes")!, blocos: [{ codigo: "d1", tipo: "texto", texto: [] }] });
    expect(obrasAnotadasDoTrabalho({ ...d, anotacoes: vazia }, artigo).map((o) => o.obra.nome)).not.toContain("Nunes");
  });

  it("“Nova página” oferece só quem não tem página", () => {
    const { obras, trabalhos } = quemNaoTemPagina(mesa().d);
    expect(obras.map((o) => o.obra.titulo)).toEqual(["Escutar a cidade", "Mapas de sombra"]);
    expect(trabalhos.map((t) => t.nome)).toEqual(["Estudo de caso"]);
  });

  it("o “@” traz primeiro as das obras do trabalho, e não repete as que já estão na página", () => {
    const { d } = mesa();
    const l = anotacoesParaTrazer(d, d.anotacoes.get("p-artigo")!, artigo, new Set(["a4", "a5"]));
    expect(l.map((a) => a.codigo)).toEqual(["b1", "b2", "c1", "a1", "a3", "d1", "e1"]);
    expect(l[0]).toMatchObject({ deOnde: "Almeida, 2016, p. 18" });
  });

  it("a barra de estado conta as citações e os comentários escritos", () => {
    const { d } = mesa();
    expect(contagem(d.anotacoes.get("p-ieu")!.blocos)).toEqual({ citacoes: 3, comentarios: 2 });
    expect(contagem(d.anotacoes.get("p-barros")!.blocos)).toEqual({ citacoes: 0, comentarios: 0 });
  });

  it("o nome de uma página segue a Biblioteca e a pasta", () => {
    const { d, e } = mesa();
    expect(nomeDaPagina({ tipo: "obra", obra: e.obra("ieu") }, d)).toBe("IEU (2024)");
    expect(nomeDaPagina({ tipo: "trabalho", criadoEm: "x", arquivo: "Outro.apud", nome: "Outro" }, d)).toBe("Outro");
  });
});

describe("os cartões da primeira vez", () => {
  it("são quatro obras do trabalho mexido por último, as citadas primeiro", () => {
    const { d, e } = mesa();
    const citadas = obrasCitadas(e.trabalhos.artigo.trabalho.documento);
    expect(citadas).toEqual(["Doc", "Rel"]);
    expect(obrasDosCartoes(e.biblioteca, d.trabalhos![0], citadas).map((o) => o.obra.titulo.slice(0, 3))).toEqual(["Doc", "Rel", "Ban", "Que"]);
  });
});
