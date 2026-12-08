// Etapa 3k-1a: o papel, o frente e verso, a numeração das páginas em partes, os números em romanos e em letras,
// a forma do número dos títulos, a data e a numeração das figuras por capítulo (a conta que o PDF e o Word usam).

import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma } from "../../scripts/prova-lib";
import { numeracaoDasPaginas, paginaImpressa, numeroEmLetra, numeroNaForma, numeroRomano } from "./pagina";
import { dataDoModelo, dataNumerica } from "../conversor/abertura";
import { formaDosTitulos } from "../modelos/titulos";
import { numerarIlustracoes, textoDaReferencia } from "../modelos/ilustracoes";
import type { Bloco } from "../documento/modelo";

const modelo = (arquivo: string, ajustes: Record<string, string> = {}) => carregarNorma(arquivo, ajustes).modelo;
const abnt = modelo("abnt.txt");
const apa = modelo("apa.txt");

describe("algarismos romanos e letras", () => {
  it("escreve romanos de 1 a 3999 e deixa o resto em arábicos", () => {
    expect([1, 4, 9, 14, 40, 90, 400, 1994, 3999].map(numeroRomano)).toEqual(["I", "IV", "IX", "XIV", "XL", "XC", "CD", "MCMXCIV", "MMMCMXCIX"]);
    expect([0, 4000].map(numeroRomano)).toEqual(["0", "4000"]);
  });
  it("escreve letras: A a Z e depois AA, BB", () => {
    expect([1, 2, 26, 27, 28].map(numeroEmLetra)).toEqual(["A", "B", "Z", "AA", "BB"]);
  });
  it("escolhe a forma", () => {
    expect([numeroNaForma(3, "arábicos"), numeroNaForma(3, "romanos"), numeroNaForma(3, "letras")]).toEqual(["3", "III", "C"]);
  });
});

describe("a página impressa", () => {
  it("A4, só frente, nas duas normas, como o PDF sempre saiu", () => {
    for (const m of [abnt, apa]) {
      const p = paginaImpressa(m);
      expect(p).toMatchObject({ papel: "A4", frenteEVerso: false, invertidasNoVerso: false, secaoPrimariaEmPaginaImpar: false });
      expect(p.tamanho).toEqual({ largura: 21, altura: 29.7 });
    }
  });
  it("Carta tem o tamanho do papel Carta", () => {
    expect(paginaImpressa(modelo("apa.txt", { "Página › papel": "Carta" })).tamanho).toEqual({ largura: 21.59, altura: 27.94 });
  });
  it("em frente e verso, as margens invertem e a seção primária vai para a página ímpar (ABNT)", () => {
    const p = paginaImpressa(modelo("abnt.txt", { "Página › impressão": "frente e verso" }));
    expect(p).toMatchObject({ frenteEVerso: true, invertidasNoVerso: true, secaoPrimariaEmPaginaImpar: true });
    expect(numeracaoDasPaginas(modelo("abnt.txt", { "Página › impressão": "frente e verso" })).lugarNoVerso?.lado).toBe("esquerda");
  });
});

describe("a numeração das páginas em partes", () => {
  it("ABNT: arábicos antes do texto e no texto; a contagem segue; o número só aparece no texto", () => {
    const n = numeracaoDasPaginas(abnt);
    expect(n.antesDoTexto).toMatchObject({ formato: "1", contagem: "desde o início", aparece: false });
    expect(n.texto).toMatchObject({ formato: "1", contagem: "continua", aparece: true });
    expect(n.contarACapa).toBe(false);
  });
  it("romanos antes do texto e o texto recomeçando em 1", () => {
    const m = modelo("abnt.txt", {
      "Página › Número da página › Antes do texto › algarismos": "romanos minúsculos",
      "Página › Número da página › No texto › contagem": "recomeça em 1",
    });
    const n = numeracaoDasPaginas(m);
    expect(n.antesDoTexto.formato).toBe("i");
    expect(n.texto).toMatchObject({ formato: "1", contagem: "recomeça em 1" });
  });
});

describe("a forma do número dos títulos", () => {
  const niveis = [1, 2, 2, 1, 2].map((nivel) => ({ nivel: nivel as 1 | 2 }));
  it("arábicos, como sempre", () => {
    expect(formaDosTitulos(abnt, niveis, "tcc").map((f) => f.numero)).toEqual(["1", "1.1", "1.2", "2", "2.1"]);
  });
  it("romanos com ponto depois: só o nível 1 vira romano", () => {
    const m = modelo("abnt.txt", { "Títulos › forma do número": "romanos", "Títulos › ponto depois do número": "sim" });
    expect(formaDosTitulos(m, niveis, "tcc").map((f) => f.numero)).toEqual(["I.", "I.1.", "I.2.", "II.", "II.1."]);
  });
  it("letras", () => {
    const m = modelo("abnt.txt", { "Títulos › forma do número": "letras" });
    expect(formaDosTitulos(m, niveis, "tcc").map((f) => f.numero)).toEqual(["A", "A.1", "A.2", "B", "B.1"]);
  });
});

describe("a data", () => {
  const d = { ano: 2026, mes: 11, dia: 30 };
  it("por extenso é o padrão; numérico é uma escolha", () => {
    expect(dataDoModelo(d, abnt)).toBe("30 de novembro de 2026");
    expect(dataDoModelo(d, modelo("abnt.txt", { "Abertura › formato da data": "numérico" }))).toBe("30/11/2026");
  });
  it("numérica sem dia ou sem mês", () => {
    expect([dataNumerica({ ano: 2026, mes: 3, dia: 5 }), dataNumerica({ ano: 2026, mes: 3 }), dataNumerica({ ano: 2026 })]).toEqual(["05/03/2026", "03/2026", "2026"]);
  });
});

describe("a numeração das figuras e tabelas por capítulo", () => {
  const t = (nivel: 1 | 2, texto: string, excecoes?: Record<string, string>): Bloco => ({ tipo: "titulo", nivel, trechos: [{ texto }], ...(excecoes ? { excecoes } : {}) });
  const fig = (id: string): Bloco => ({ tipo: "figura", id, imagem: "x", titulo: [], fonte: [] });
  const tab = (id: string): Bloco => ({ tipo: "tabela", id, linhas: [], cabecalho: 0, titulo: [], fonte: [] });
  const blocos: Bloco[] = [
    fig("a"),
    t(1, "Introdução"),
    fig("b"),
    t(2, "Contexto"),
    tab("c"),
    t(1, "Método"),
    fig("d"),
    fig("e"),
    tab("f"),
    { tipo: "referencias" },
    { tipo: "apendice", trechos: [{ texto: "Roteiro" }] },
    tab("g"),
    { tipo: "apendice", trechos: [{ texto: "Diário" }] },
    tab("h"),
    { tipo: "anexo", trechos: [{ texto: "Termo" }] },
    fig("i"),
  ];
  const textos = (m: ReturnType<typeof modelo>) => numerarIlustracoes(blocos, m).map(textoDaReferencia);

  it("em sequência (o padrão): a contagem corre o trabalho todo", () => {
    expect(textos(abnt)).toEqual(["Figura 1", "Figura 2", "Tabela 1", "Figura 3", "Figura 4", "Tabela 2", "Tabela 3", "Tabela 4", "Figura 5"]);
  });
  it("por capítulo: recomeça a cada seção primária; o apêndice leva a letra dele; antes do capítulo 1, o 0", () => {
    const m = modelo("abnt.txt", { "Ilustrações › numeração": "por capítulo" });
    expect(textos(m)).toEqual(["Figura 0.1", "Figura 1.1", "Tabela 1.1", "Figura 2.1", "Figura 2.2", "Tabela 2.1", "Tabela A.1", "Tabela B.1", "Figura A.1"]);
  });
  it("por capítulo com os títulos em romanos: o capítulo leva o número do título", () => {
    const m = modelo("abnt.txt", { "Ilustrações › numeração": "por capítulo", "Títulos › forma do número": "romanos" });
    expect(textos(m).slice(1, 6)).toEqual(["Figura I.1", "Tabela I.1", "Figura II.1", "Figura II.2", "Tabela II.1"]);
  });
  it("um título de nível 1 sem número (só este) não abre capítulo", () => {
    const m = modelo("abnt.txt", { "Ilustrações › numeração": "por capítulo" });
    const lista = numerarIlustracoes([t(1, "Um"), fig("a"), t(1, "Sem número", { "numerar sozinho": "não" }), fig("b"), t(1, "Dois"), fig("c")], m).map(textoDaReferencia);
    expect(lista).toEqual(["Figura 1.1", "Figura 1.2", "Figura 2.1"]);
  });
  it("um título vazio não abre capítulo", () => {
    const m = modelo("abnt.txt", { "Ilustrações › numeração": "por capítulo" });
    expect(numerarIlustracoes([t(1, "Um"), fig("a"), t(1, "  "), fig("b")], m).map(textoDaReferencia)).toEqual(["Figura 1.1", "Figura 1.2"]);
  });
});

describe("o Em branco", () => {
  it("é carregado com a numeração como valores", () => {
    expect(numeracaoDasPaginas(carregarModelo("em-branco.txt")).texto.formato).toBe("1");
  });
});
