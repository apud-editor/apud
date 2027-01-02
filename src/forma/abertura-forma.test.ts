// A forma resolvida da Abertura (6a-1c): as peças das folhas em faixas e cada
// elemento antes do texto, nos três modelos (ABNT, APA, Em branco), com o "só
// esta" de uma peça e no idioma do trabalho, sem passar pelo Typst.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import type { PecaDaFolha } from "../documento/modelo";
import { formaResolvida } from ".";
import { faixasDoModelo } from "./pecas";

const abntModelo = carregarNorma("abnt.txt").modelo;
const abnt = formaResolvida(abntModelo).abertura;
const apa = formaResolvida(carregarNorma("apa.txt").modelo).abertura;
const branco = formaResolvida(carregarModelo("em-branco.txt")).abertura;
const cm = (numero: number) => ({ numero, unidade: "cm" });
const pt = (numero: number) => ({ numero, unidade: "pt" });
const semDestaque = { maiusculas: false, negrito: false, italico: false, sublinhado: false };
const titulo: PecaDaFolha = { tipo: "dado", campo: "titulo" };
const autores: PecaDaFolha = { tipo: "dado", campo: "autores" };

describe("as peças das folhas", () => {
  it("ABNT: na capa, centralizadas, 12 pt, entrelinha 1,5; o título em negrito; o autor afastado do grupo de cima", () => {
    expect(abnt.daPeca(titulo, "capa")).toEqual({
      posicao: "centralizada",
      afastar: false,
      espacoAntes: { linhas: 0 },
      // A letra do título é a dos títulos do trabalho (item 24 da R27o-3): na ABNT, a do Texto.
      fonte: "Times New Roman",
      tamanho: pt(12),
      entrelinha: 1.5,
      destaque: { ...semDestaque, negrito: true },
      subtituloNaLinhaDeBaixo: false,
    });
    expect(abnt.daPeca(autores, "capa")).toMatchObject({ afastar: true, destaque: semDestaque });
  });

  it("APA: entrelinha dupla; Em branco: simples", () => {
    expect(apa.daPeca(titulo, "capa")).toMatchObject({ entrelinha: 2, tamanho: pt(12) });
    expect(branco.daPeca(titulo, "capa")).toMatchObject({ entrelinha: 1, tamanho: pt(12) });
  });

  it("as peças que o modelo põe na capa da ABNT têm forma, cada uma", () => {
    const capa = faixasDoModelo(abntModelo, "capa");
    const pecas = [...capa.topo, ...capa.meio, ...capa.pe];
    expect(pecas.length).toBeGreaterThan(0);
    for (const p of pecas) expect(abnt.daPeca(p, "capa").posicao).toBe("centralizada");
  });

  it("só esta: o título da capa em 14 pt e à esquerda; o mesmo título sem exceção fica como o modelo", () => {
    const propria = abnt.daPeca({ ...titulo, excecoes: { tamanho: "14 pt", posição: "à esquerda" } }, "capa");
    expect(propria).toMatchObject({ tamanho: pt(14), posicao: "à esquerda", entrelinha: 1.5 });
    expect(abnt.daPeca(titulo, "capa")).toMatchObject({ tamanho: pt(12), posicao: "centralizada" });
  });

  it("a logo leva a largura; a banca, o rótulo, a linha da assinatura e o espaço acima dela", () => {
    expect(abnt.daPeca({ tipo: "logo", imagem: "x" }, "capa").largura?.unidade).toBe("cm");
    expect(abnt.daPeca({ tipo: "dado", campo: "banca" }, "folhaDeAprovacao").banca).toEqual({
      rotulo: "Banca examinadora",
      destaqueDoRotulo: { ...semDestaque, negrito: true },
      larguraDaLinha: cm(10),
      espacoParaAssinatura: { linhas: 2 },
      destaqueDoNome: semDestaque,
    });
  });

  it("APA: a nota do autor da página de título leva o rótulo e o destaque dele", () => {
    const nota = apa.daPeca({ tipo: "dado", campo: "notaDoAutor" }, "paginaDeTitulo").notaDoAutor;
    expect(nota?.rotulo).toBe("Nota do autor");
    expect(nota?.destaqueDoRotulo).toMatchObject({ negrito: true });
  });

  it("o Meio da capa fica mais para cima; o da folha de rosto, no meio", () => {
    for (const f of [abnt, apa, branco]) {
      expect(f.posicaoDoMeio("capa")).toBe("mais para cima");
      expect(f.posicaoDoMeio("folhaDeRosto")).toBe("no meio");
    }
  });
});

describe("os elementos antes do texto", () => {
  it("a ficha: no pé da página, 12,5 cm, fora da contagem", () => {
    expect(abnt.ficha).toEqual({ contada: false, posicaoNaPagina: "no pé da página", largura: cm(12.5) });
  });

  it("a dedicatória e a epígrafe: embaixo, recuadas à direita; a epígrafe com a autoria", () => {
    expect(abnt.dedicatoria.posicao).toBe("embaixo, recuada à direita");
    expect(abnt.epigrafe).toEqual({ posicao: "embaixo, recuada à direita", autoria: true, alinhamentoDaAutoria: "à direita" });
  });

  it("o resumo: ABNT simples, palavras-chave com ponto e vírgula, ponto no fim e o rótulo em negrito; APA dupla, vírgula, sem ponto, rótulo em itálico e recuado", () => {
    expect(abnt.resumo).toEqual({
      entrelinha: 1,
      recuo: cm(0),
      palavrasChave: { separador: "ponto e vírgula", final: "ponto", espacoAntes: { linhas: 1 }, espacoDepois: { linhas: 1 }, recuo: cm(0), destaqueDoRotulo: { ...semDestaque, negrito: true } },
    });
    expect(apa.resumo).toMatchObject({ entrelinha: 2, palavrasChave: { separador: "vírgula", final: "nenhum", recuo: cm(1.27), destaqueDoRotulo: { ...semDestaque, italico: true } } });
    expect(branco.resumo.palavrasChave).toMatchObject({ espacoAntes: { linhas: 0 }, destaqueDoRotulo: semDestaque });
  });

  it("o sumário: título, cinco níveis, entradas alinhadas e o pontilhado até a página", () => {
    expect(abnt.sumario).toMatchObject({ titulo: "SUMÁRIO", niveis: 5, entradasRecuadas: false, recuoDeCadaNivel: cm(0.5), ligacaoPontilhada: true });
    expect(abnt.sumario.destaquesPorNivel.size).toBe(0);
    expect(apa.sumario.titulo).toBe("Sumário");
    expect(branco.sumario.titulo).toBe("Sumário");
  });

  it("as listas, a errata e as de siglas e de símbolos", () => {
    expect(abnt.listas).toEqual({ ligacaoPontilhada: true, tituloDasIlustracoes: "LISTA DE ILUSTRAÇÕES", tituloDasTabelas: "LISTA DE TABELAS" });
    expect(abnt.errata).toEqual({ titulo: "ERRATA", colunas: ["Folha", "Linha", "Onde se lê", "Leia-se"], todosOsFios: true });
    expect(abnt.siglas).toEqual({ titulo: "LISTA DE ABREVIATURAS E SIGLAS", ordemAlfabetica: true, destaqueDoTermo: semDestaque });
    expect(abnt.simbolos).toMatchObject({ titulo: "LISTA DE SÍMBOLOS", ordemAlfabetica: false });
    expect(apa.agradecimentos.titulo).toBe("Agradecimentos");
  });

  it("o texto em página nova: ABNT menos em artigo; APA e Em branco, sim", () => {
    expect(abnt.textoEmPaginaNova).toBe("menos em artigo");
    expect(apa.textoEmPaginaNova).toBe("sim");
    expect(branco.textoEmPaginaNova).toBe("sim");
  });
});

describe("no idioma do trabalho", () => {
  it("em inglês, os títulos da Abertura saem em inglês", () => {
    const en = formaResolvida(abntModelo, "en").abertura;
    expect(en.sumario.titulo).toBe("CONTENTS");
    expect(en.agradecimentos.titulo).toBe("ACKNOWLEDGMENTS");
    expect(en.listas.tituloDasIlustracoes).toBe("LIST OF ILLUSTRATIONS");
    expect(en.siglas.titulo).toBe("LIST OF ABBREVIATIONS AND ACRONYMS");
  });
});
