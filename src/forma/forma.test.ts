// A forma resolvida (6a-1a): a página, o texto e os títulos, nos três modelos
// (ABNT, APA, Em branco) e com o "só este", sem passar pelo Typst. São os
// valores que o conversor do Typst escreve no PDF e que o do Word vai ler.

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import type { Bloco, Documento, Paragrafo } from "../documento/modelo";
import { formaResolvida } from ".";
import { emCm, emPontos, mesmaMedida } from "./medidas";
import { espacosDosParagrafos, formaDoParagrafo, mesmaFormaDoParagrafo } from "./texto";

const norma = (arquivo: string, ajustes: Record<string, string> = {}) => carregarNorma(arquivo, ajustes).modelo;
const abnt = formaResolvida(norma("abnt.txt"));
const apa = formaResolvida(norma("apa.txt"));
const branco = formaResolvida(carregarModelo("em-branco.txt"));
const cm = (numero: number) => ({ numero, unidade: "cm" });
const pt = (numero: number) => ({ numero, unidade: "pt" });

describe("as medidas", () => {
  it("convertem cm e pt como o Word (1 cm = 28,35 pt) e comparam como escritas", () => {
    expect(emPontos({ numero: 2.54, unidade: "cm" })).toBeCloseTo(72, 6);
    expect(emCm({ numero: 72, unidade: "pt" })).toBeCloseTo(2.54, 6);
    expect(mesmaMedida({ numero: 0, unidade: "cm" }, { numero: 0, unidade: "pt" })).toBe(true);
    expect(mesmaMedida({ numero: 12, unidade: "pt" }, { numero: 12.0001, unidade: "pt" })).toBe(true);
    expect(mesmaMedida({ numero: 12, unidade: "pt" }, { numero: 12, unidade: "cm" })).toBe(false);
  });
});

describe("a página", () => {
  it("as margens na unidade do modelo: ABNT 3 e 2 cm, APA 2,54 cm, Em branco 2,5 cm", () => {
    expect(abnt.pagina.margens).toEqual({ esquerda: cm(3), superior: cm(3), direita: cm(2), inferior: cm(2) });
    expect(apa.pagina.margens).toEqual({ esquerda: cm(2.54), superior: cm(2.54), direita: cm(2.54), inferior: cm(2.54) });
    expect(branco.pagina.margens.esquerda).toEqual(cm(2.5));
    // As mesmas margens, em cm, na página impressa (a conta da 3k-1a).
    expect(abnt.pagina.impressa.margens).toEqual({ superior: 3, inferior: 2, esquerda: 3, direita: 2 });
  });

  it("o número da página: na ABNT só a partir do texto, em 10 pt; na APA desde a primeira página, em 12 pt", () => {
    expect([abnt.pagina.numeroSoNoTexto, abnt.pagina.tamanhoDoNumero]).toEqual([true, pt(10)]);
    expect([apa.pagina.numeroSoNoTexto, apa.pagina.tamanhoDoNumero]).toEqual([false, pt(12)]);
    expect(branco.pagina.numeroSoNoTexto).toBe(false);
    expect(abnt.pagina.numeracao.contarACapa).toBe(false);
    expect(apa.pagina.numeracao.contarACapa).toBe(true);
  });

  it("o cabeçalho da APA em maiúsculas, a 1,27 cm da borda; a ABNT e o Em branco sem destaque", () => {
    expect(apa.pagina.cabecalho).toMatchObject({ destaque: { maiusculas: true }, centralizado: false, distanciaVertical: cm(1.27), tituloDaSecao: false });
    expect(abnt.pagina.cabecalho.destaque.maiusculas).toBe(false);
    expect(branco.pagina.cabecalho.distanciaVertical).toEqual(cm(1.25));
  });

  it("nos três modelos: uma coluna, sem números de linha, sem imagem de fundo", () => {
    for (const f of [abnt, apa, branco]) {
      expect(f.pagina.colunas).toEqual({ duas: false });
      expect(f.pagina.numeracaoDasLinhas).toBeNull();
      expect(f.pagina.fundo).toEqual({ onde: "em nenhuma página", dentroDasMargens: false });
    }
  });

  it("as escolhas do trabalho: duas colunas com o espaço, os números de linha à direita a cada página, a imagem só na capa", () => {
    const f = formaResolvida(
      norma("abnt.txt", {
        "Página › colunas": "duas",
        "Página › espaço entre as colunas": "1 cm",
        "Página › numeração das linhas": "sim",
        "Página › numeração das linhas, contagem": "a cada página",
        "Página › numeração das linhas, lado": "direito",
        "Página › imagem de fundo": "só a capa",
        "Página › imagem de fundo, tamanho": "dentro das margens",
      }),
    );
    expect(f.pagina.colunas).toEqual({ duas: true, espaco: cm(1) });
    expect(f.pagina.numeracaoDasLinhas).toEqual({ aCadaPagina: true, desdeAPrimeiraPagina: false, lado: "direito" });
    expect(f.pagina.fundo).toEqual({ onde: "só a capa", dentroDasMargens: true });
  });
});

describe("o texto", () => {
  it("a letra e o parágrafo: ABNT 1,5 justificado com 1,25 cm; APA dupla à esquerda com 1,27 cm; Em branco simples sem recuo", () => {
    expect(abnt.texto).toEqual({ fonte: "Times New Roman", tamanho: pt(12), hifenizacao: true, alinhamento: "justificado", entrelinha: 1.5, recuo: cm(1.25) });
    expect(apa.texto).toMatchObject({ alinhamento: "à esquerda", entrelinha: 2, recuo: cm(1.27) });
    expect(branco.texto).toMatchObject({ alinhamento: "à esquerda", entrelinha: 1, recuo: cm(0) });
  });

  it("“só este” parágrafo: a exceção vale só para ele; sem exceção, o parágrafo é o Texto", () => {
    const proprio = formaDoParagrafo(abnt.modelo, "paragrafo", { alinhamento: "centralizado", entrelinha: "simples", "recuo da primeira linha": "0 cm" });
    expect(proprio).toEqual({ alinhamento: "centralizado", entrelinha: 1, recuo: cm(0), tamanho: pt(12) });
    expect(mesmaFormaDoParagrafo(proprio, abnt.texto)).toBe(false);
    expect(mesmaFormaDoParagrafo(formaDoParagrafo(abnt.modelo, "paragrafo"), abnt.texto)).toBe(true);
    // R6k-3: o tamanho de um parágrafo só também é forma própria.
    const menor = formaDoParagrafo(abnt.modelo, "paragrafo", { tamanho: "10 pt" });
    expect(menor).toEqual({ ...formaDoParagrafo(abnt.modelo, "paragrafo"), tamanho: pt(10) });
    expect(mesmaFormaDoParagrafo(menor, abnt.texto)).toBe(false);
  });

  it("os espaços dos parágrafos: entre dois, o depois do de cima e o antes do de baixo se somam; outro bloco corta a soma", () => {
    const p = (texto: string, excecoes?: Paragrafo["excecoes"]): Paragrafo => ({ tipo: "paragrafo", trechos: [{ texto }], ...(excecoes ? { excecoes } : {}) });
    const blocos: Bloco[] = [p("um", { "espaço depois": "6 pt" }), p("dois", { "espaço antes": "1 linha" }), p("três"), { tipo: "quebra" }, p("quatro")];
    const doc = { blocos } as Documento;
    const espacos = espacosDosParagrafos(doc, abnt.modelo);
    expect(espacos.get(blocos[0])).toEqual({ acima: [], abaixo: { pontos: 6 } });
    expect(espacos.get(blocos[1])).toEqual({ acima: [{ pontos: 6 }, { linhas: 1 }], abaixo: { linhas: 0 } });
    // O terceiro e o quarto não têm espaço: saem como sempre.
    expect(espacos.has(blocos[2])).toBe(false);
    expect(espacos.has(blocos[4])).toBe(false);
  });
});

describe("os títulos", () => {
  it("ABNT: numerados pelo Apud, nível 1 em negrito e maiúsculas, com uma linha antes e depois; o sem número centralizado", () => {
    const [n1, n2, n3, , n5] = abnt.titulos.niveis;
    expect(n1).toMatchObject({ destaque: { negrito: true, maiusculas: true }, maiusculas: true, posicao: "à esquerda", tamanho: pt(12), numeraSozinho: true, naMesmaLinha: false });
    expect(n2).toMatchObject({ destaque: { negrito: false, maiusculas: true }, maiusculas: true });
    expect(n3.destaque).toMatchObject({ negrito: true, maiusculas: false });
    expect(n5.destaque.italico).toBe(true);
    expect([abnt.titulos.espacoAntes, abnt.titulos.espacoDepois, abnt.titulos.finalNaMesmaLinha]).toEqual([{ linhas: 1 }, { linhas: 1 }, ""]);
    expect(abnt.titulos.semNumero).toEqual({ destaque: { maiusculas: true, negrito: true, italico: false, sublinhado: false }, maiusculas: true, centralizado: true, fonte: "Times New Roman" });
  });

  it("APA: sem número, o nível 1 centralizado, os níveis 4 e 5 com recuo e na mesma linha do texto, fechados com ponto", () => {
    const n = apa.titulos.niveis;
    expect(n.map((x) => x.posicao)).toEqual(["centralizado", "à esquerda", "à esquerda", "com recuo", "com recuo"]);
    expect(n.map((x) => x.naMesmaLinha)).toEqual([false, false, false, true, true]);
    expect(n.every((x) => !x.numeraSozinho && x.destaque.negrito)).toBe(true);
    expect([n[2].destaque.italico, n[4].destaque.italico]).toEqual([true, true]);
    expect(apa.titulos.finalNaMesmaLinha).toBe(".");
  });

  it("Em branco: todos em negrito, à esquerda, sem número nem maiúsculas", () => {
    expect(branco.titulos.niveis.every((x) => x.destaque.negrito && !x.maiusculas && x.posicao === "à esquerda" && !x.numeraSozinho)).toBe(true);
    expect(branco.titulos.semNumero.centralizado).toBe(false);
  });

  it("“só este” título: o destaque, as maiúsculas, a posição e o tamanho dele; o nível continua como o modelo", () => {
    const proprio = abnt.titulos.doNivel(2, { destaque: "itálico", tamanho: "14 pt", posição: "centralizado" });
    expect(proprio).toMatchObject({ destaque: { italico: true, negrito: false, maiusculas: false }, maiusculas: false, posicao: "centralizado", tamanho: pt(14), numeraSozinho: true });
    expect(abnt.titulos.niveis[1]).toMatchObject({ maiusculas: true, posicao: "à esquerda", tamanho: pt(12) });
  });
});

describe("o idioma do trabalho", () => {
  it("a forma vem do modelo traduzido; a forma em português é a do próprio modelo", () => {
    const modelo = norma("abnt.txt");
    expect(formaResolvida(modelo).modelo).toBe(modelo);
    expect(formaResolvida(modelo, "en").modelo).not.toBe(modelo);
    // As medidas não mudam com o idioma.
    expect(formaResolvida(modelo, "en").texto).toEqual(abnt.texto);
  });

  it("cada grupo é lido uma vez, na primeira vez em que é pedido", () => {
    const f = formaResolvida(norma("apa.txt"));
    expect(Object.getOwnPropertyDescriptor(f, "titulos")?.get).toBeDefined();
    expect(f.titulos).toBe(f.titulos);
    expect(Object.getOwnPropertyDescriptor(f, "titulos")?.get).toBeUndefined();
  });
});
