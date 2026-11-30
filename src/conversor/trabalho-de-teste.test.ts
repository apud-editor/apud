// O trabalho de teste do Apud (testes/trabalho-de-teste) continua abrindo no
// Apud e montando o PDF nas duas normas: se o formato ou os modelos mudarem,
// este teste avisa que é hora de rodar npm run trabalho-de-teste de novo.

import { describe, expect, it } from "vitest";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { escreverArquivo, lerArquivo } from "../arquivos/formato";
import { carregarNorma, mapearImagens } from "../../scripts/prova-lib";
import { trabalhoDeTeste } from "../../scripts/trabalho-de-teste";
import { documentoParaTypst } from "./typst";
import { textosDosBlocos } from "../documento/modelo";

describe("trabalho de teste do Apud", () => {
  const trabalho = trabalhoDeTeste();

  it("tem todos os elementos do Apud", () => {
    const { blocos, abertura, referencias, imagens } = trabalho.documento;
    const tipos = new Set(blocos.map((b) => b.tipo));
    for (const t of ["titulo", "paragrafo", "lista", "citacaoLonga", "figura", "tabela", "quebra", "referencias"]) expect(tipos).toContain(t);
    expect(new Set(blocos.flatMap((b) => (b.tipo === "titulo" ? [b.nivel] : [])))).toEqual(new Set([1, 2, 3, 4, 5]));
    expect(blocos.some((b) => b.tipo === "lista" && b.sequencia)).toBe(true);
    expect(blocos.some((b) => b.tipo === "lista" && !b.sequencia && b.itens.some((i) => i.subitens?.length))).toBe(true);
    expect(blocos.filter((b) => (b.tipo === "paragrafo" || b.tipo === "titulo") && b.excecoes).length).toBeGreaterThanOrEqual(5);
    const trechos = blocos.flatMap((b) => ("trechos" in b ? b.trechos : []));
    expect(new Set(trechos.flatMap((t) => ("marcas" in t ? (t.marcas ?? []) : [])))).toEqual(new Set(["negrito", "italico", "sobrescrito"]));
    expect(trechos.some((t) => "nota" in t)).toBe(true);
    expect(new Set(referencias.map((r) => r.tipo)).size).toBe(10);
    // As duas tabelas juntam células, alinham células e têm fio embaixo de uma linha (3f).
    const tabelas = blocos.filter((b) => b.tipo === "tabela");
    expect(tabelas.map((t) => [t.cabecalho, !!t.juncoes?.length, !!t.alinhamentos?.length, !!t.fios?.length])).toEqual([
      [2, true, true, true],
      [2, true, true, true],
      [1, false, true, false],
    ]);
    // Etapa 3g: as partes depois do texto, as referências cruzadas (uma sem alvo) e as listas na abertura.
    expect(blocos.filter((b) => b.tipo === "apendice" || b.tipo === "anexo" || b.tipo === "glossario").map((b) => b.tipo)).toEqual(["glossario", "apendice", "apendice", "anexo"]);
    const alvos = textosDosBlocos(blocos).flatMap((ts) => ts.flatMap((t) => ("referenciaCruzada" in t ? [t.referenciaCruzada.alvo] : [])));
    expect(alvos).toEqual(["fluxo", "demandas", "mensal", "grafico", "semanas", "apagada"]);
    expect(blocos.flatMap((b) => (b.tipo === "figura" || b.tipo === "tabela" ? [b.id] : []))).toEqual(["fluxo", "demandas", "mensal", "semanas", "grafico", "perguntas"]);
    // As três ilustrações, a logo da capa (3c-2b) e a ficha catalográfica (3h), guardadas como as figuras.
    expect(imagens).toHaveLength(5);
    const capa = abertura.blocos[0];
    const logo = capa.tipo === "capa" && "faixas" in capa ? capa.faixas?.topo[0] : undefined;
    expect(logo?.tipo === "logo" && imagens.some((i) => i.id === logo.imagem && i.nome === "logo-universidade.png")).toBe(true);
    const ficha = abertura.blocos[2];
    expect(ficha.tipo === "fichaCatalografica" && imagens.some((i) => i.id === ficha.imagem && i.nome === "ficha-catalografica.png")).toBe(true);
    // Etapa 3h: o título curto e a nota do autor (saem na APA, como artigo).
    expect(trabalho.documento.dados.tituloCurto).toBeTruthy();
    expect(Object.keys(trabalho.documento.dados.notaDoAutor ?? {})).toEqual(["orcid", "declaracoes", "contato"]);
    expect(abertura.blocos.map((b) => b.tipo)).toEqual([
      "capa",
      "folhaDeRosto",
      "fichaCatalografica",
      // A página de título não: o trabalho de teste é um TCC em ABNT, que não a pede (paridade: se estivesse aqui, sairia no PDF).
      // Etapa 3j: a errata e a folha de aprovação.
      "errata",
      "folhaDeAprovacao",
      "dedicatoria",
      "agradecimentos",
      "epigrafe",
      "resumo",
      "resumo",
      "resumo",
      "listaDeIlustracoes",
      "listaDeTabelas",
      "listaDeSiglas",
      "listaDeSimbolos",
      "sumario",
    ]);
    expect(abertura.blocos.flatMap((b) => (b.tipo === "resumo" ? [b.idioma] : []))).toEqual(["pt-BR", "en", "es"]);
    // Etapa 3j: a data da aprovação e a banca, com a orientadora (o nome vem do campo Orientador).
    expect(trabalho.documento.dados.dataDeAprovacao).toEqual({ ano: 2026, mes: 12, dia: 10 });
    expect(trabalho.documento.dados.banca?.map((m) => (m.orientador ? "orientador" : m.nome))).toEqual(["orientador", "Carla Mendes", "Rafael Prado"]);
  });

  it("abre no Apud do jeito que foi gravado", () => {
    const lido = lerArquivo(escreverArquivo(trabalho));
    if (!lido.ok) throw new Error(lido.erro);
    expect(lido.trabalho.documento.blocos).toEqual(trabalho.documento.blocos);
  });

  it.each(["abnt.txt", "apa.txt"])("monta o PDF em %s", (arquivo) => {
    const norma = carregarNorma(arquivo);
    const compilador = NodeCompiler.create({ workspace: process.cwd(), fontArgs: [{ fontPaths: ["public/fontes"] }] });
    mapearImagens(compilador, trabalho.documento);
    const r = compilador.compile({ mainFileContent: documentoParaTypst(trabalho.documento, norma.modelo, { csl: norma.csl }) });
    expect(r.result).toBeTruthy();
  });
});
