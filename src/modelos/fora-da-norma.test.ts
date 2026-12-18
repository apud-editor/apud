// A conta do "fora da norma" (etapa 3d).

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma, documentoDeProva, naLista } from "../../scripts/prova-lib";
import { pecasDe, textoDe } from "../documento/lista";
import { foraDaNormaNasEscolhas, foraDaNormaNoBloco, foraDaNormaNoTrabalho } from "./fora-da-norma";

const abnt = carregarModelo("abnt.txt");
const apa = carregarModelo("apa.txt");
const emBranco = carregarModelo("em-branco.txt");
const comEscolhas = (arquivo: string, ajustes: Record<string, string>) => carregarNorma(arquivo, ajustes).modelo;

describe("fora da norma num bloco (o “só este”)", () => {
  it("um valor que a norma fixa, mudado só neste bloco, sai da norma, com a mesma frase da janelinha", () => {
    expect(foraDaNormaNoBloco(abnt, abnt, "paragrafo", { entrelinha: "simples", alinhamento: "centralizado" })).toEqual([
      {
        elemento: "paragrafo",
        propriedade: "entrelinha",
        valor: "simples",
        pedido: "1,5",
        daNorma: "1,5",
        norma: "ABNT",
        origem: "NBR 14724:2024 (UFV 2026)",
        veioDe: "só este",
        aviso: "A ABNT pede “1,5” (NBR 14724:2024). Com “simples”, o trabalho sai da norma neste ponto.",
      },
    ]);
  });

  it("um valor ajustável nunca sai da norma; o Em branco não é norma", () => {
    expect(foraDaNormaNoBloco(abnt, abnt, "paragrafo", { alinhamento: "à esquerda", "recuo da primeira linha": "nenhum" })).toEqual([]);
    expect(foraDaNormaNoBloco(emBranco, emBranco, "paragrafo", { entrelinha: "duplo" })).toEqual([]);
    expect(foraDaNormaNoBloco(abnt, abnt, "paragrafo", undefined)).toEqual([]);
  });

  it("compara com a norma, não com o trabalho: um bloco que voltou ao valor da norma está dentro dela", () => {
    const modelo = comEscolhas("abnt.txt", { "Parágrafo › entrelinha": "duplo" });
    expect(foraDaNormaNoBloco(abnt, modelo, "paragrafo", { entrelinha: "1,5" })).toEqual([]);
    expect(foraDaNormaNasEscolhas(abnt, modelo)).toMatchObject([{ elemento: "paragrafo", propriedade: "entrelinha", valor: "duplo", veioDe: "todos os iguais" }]);
  });

  it("nos blocos da 3d também: a nota em 8 pt e a tabela em outra letra saem da norma; a posição da figura, não", () => {
    expect(foraDaNormaNoBloco(abnt, abnt, "nota", { tamanho: "8 pt" })).toMatchObject([{ propriedade: "tamanho", pedido: "10 pt", valor: "8 pt" }]);
    expect(foraDaNormaNoBloco(abnt, abnt, "ilustracoes.tabela", { tamanho: "10 pt", fios: "todos os fios" })).toMatchObject([
      { propriedade: "tamanho", pedido: "12 pt" },
      { propriedade: "fios", pedido: "acima e abaixo do cabeçalho e no fim, sem fios nas laterais" },
    ]);
    expect(foraDaNormaNoBloco(abnt, abnt, "ilustracoes.figura", { posição: "à esquerda" })).toEqual([]);
  });

  it("na APA, a citação longa com a letra menor sai da norma (a APA pede a letra do texto)", () => {
    expect(foraDaNormaNoBloco(apa, apa, "citacaoLonga", { tamanho: "10 pt" })).toMatchObject([{ propriedade: "tamanho", pedido: "12 pt", norma: "APA" }]);
  });
});

describe("fora da norma nas escolhas do trabalho (o “Todos os iguais”)", () => {
  it("na APA, a fonte e o tamanho em par contam uma vez, pelo par; um par da lista está dentro da norma", () => {
    expect(foraDaNormaNasEscolhas(apa, comEscolhas("apa.txt", { "Texto › fonte e tamanho": "Arial 11 pt" }))).toEqual([]);
    const fora = foraDaNormaNasEscolhas(apa, comEscolhas("apa.txt", { "Texto › fonte e tamanho": "Arial 14 pt" }));
    expect(fora).toHaveLength(1);
    expect(fora[0]).toMatchObject({ elemento: "texto", propriedade: "fonte e tamanho", valor: "Arial 14 pt", veioDe: "todos os iguais" });
    expect(fora[0].pedido).toContain("Times New Roman 12 pt, Arial 11 pt");
    // O "Voltar ao modelo" escreve o padrão da norma (a primeira opção), um valor que ela aceita.
    expect(fora[0].daNorma).toBe("Times New Roman 12 pt");
  });

  it("as escolhas ajustáveis e as Escolhas do autor não aparecem", () => {
    const modelo = comEscolhas("abnt.txt", { "Texto › fonte": "Arial", "Parágrafo › alinhamento": "à esquerda", "estilo, prenomes": "iniciais" });
    expect(foraDaNormaNasEscolhas(abnt, modelo)).toEqual([]);
  });

  it("o tamanho 14 na ABNT sai da norma", () => {
    expect(foraDaNormaNasEscolhas(abnt, comEscolhas("abnt.txt", { "Texto › tamanho": "14 pt" }))).toMatchObject([{ elemento: "texto", propriedade: "tamanho", pedido: "12 pt" }]);
  });
});

describe("fora da norma no trabalho inteiro", () => {
  it("junta as escolhas e o “só este” de cada bloco, do texto, das notas e das peças, com o lugar de cada um", () => {
    const doc = structuredClone(naLista(documentoDeProva().documento, abnt));
    const texto = textoDe(doc);
    const p = texto[1];
    if (p.tipo !== "paragrafo") throw new Error("o bloco 1 da prova é um parágrafo");
    p.excecoes = { entrelinha: "simples" };
    const comNota = texto[6];
    if (comNota.tipo !== "paragrafo") throw new Error("o bloco 6 da prova é um parágrafo");
    for (const t of comNota.trechos) if ("nota" in t) t.nota.excecoes = { tamanho: "8 pt" };
    const titulo = texto[0];
    if (titulo.tipo === "titulo") titulo.excecoes = { destaque: "itálico" };
    const capa = pecasDe(doc).findIndex((b) => b.tipo === "capa");
    const c = pecasDe(doc)[capa];
    if (c.tipo !== "capa") throw new Error("a prova tem capa");
    c.linhas = [{ tipo: "dado", campo: "instituicao", excecoes: { tamanho: "16 pt" }, faixa: "topo" }, { tipo: "dado", campo: "titulo", faixa: "meio" }];
    const modelo = comEscolhas("abnt.txt", { "Texto › tamanho": "13 pt" });
    const r = foraDaNormaNoTrabalho(abnt, modelo, doc);
    expect(r.escolhas.map((f) => `${f.elemento} › ${f.propriedade}`)).toEqual(["texto › tamanho"]);
    expect(r.blocos.map((b) => [b.lugar, b.itens.map((i) => i.propriedade)])).toEqual([
      [{ parte: "peça", bloco: capa, faixa: "topo", peca: 0 }, ["tamanho"]],
      [{ parte: "texto", bloco: 1 }, ["entrelinha"]],
      [{ parte: "nota", bloco: 6, nota: 0 }, ["tamanho"]],
    ]);
  });

  it("um trabalho sem mudanças está todo dentro da norma", () => {
    expect(foraDaNormaNoTrabalho(abnt, abnt, naLista(documentoDeProva().documento, abnt))).toEqual({ escolhas: [], blocos: [] });
  });
});

describe("fora da norma: a página impressa e a numeração (etapa 3k-1a)", () => {
  it("o Carta na ABNT sai da norma, com a mesma frase; o frente e verso, que a ABNT deixa escolher, não", () => {
    const carta = foraDaNormaNasEscolhas(abnt, comEscolhas("abnt.txt", { "Página › papel": "Carta" }));
    expect(carta.map((f) => [f.elemento, f.propriedade, f.valor, f.pedido])).toEqual([["pagina", "papel", "Carta", "A4"]]);
    expect(foraDaNormaNasEscolhas(abnt, comEscolhas("abnt.txt", { "Página › impressão": "frente e verso" }))).toEqual([]);
  });
  it("os algarismos e a hifenização, que a norma não pede, não saem da norma", () => {
    const m = comEscolhas("abnt.txt", { "Página › Número da página › Antes do texto › algarismos": "romanos minúsculos", "Texto › hifenização": "sim" });
    expect(foraDaNormaNasEscolhas(abnt, m)).toEqual([]);
  });
});

describe("“como no texto” compara o número que vale, não a palavra (R6k-3)", () => {
  it("ABNT: a citação longa “como no texto” sai da norma com o texto em 12 pt e fica nela com o texto em 10 pt", () => {
    const com12 = foraDaNormaNasEscolhas(abnt, comEscolhas("abnt.txt", { "Citação longa › tamanho": "como no texto" }));
    expect(com12).toMatchObject([{ elemento: "citacaoLonga", propriedade: "tamanho", valor: "12 pt", pedido: "10 pt" }]);
    const com10 = foraDaNormaNasEscolhas(abnt, comEscolhas("abnt.txt", { "Citação longa › tamanho": "como no texto", "Texto › tamanho": "10 pt" }));
    // O texto em 10 pt sai da norma (ela pede 12 pt); a citação, que fica em 10 pt como a norma pede, não.
    expect(com10.map((f) => f.elemento)).toEqual(["texto"]);
  });

  it("APA: a citação longa “como no texto” fica na norma (a APA pede a letra do texto); a entrelinha também", () => {
    expect(foraDaNormaNasEscolhas(apa, comEscolhas("apa.txt", { "Citação longa › tamanho": "como no texto", "Citação longa › entrelinha": "como no texto" }))).toEqual([]);
  });
});
