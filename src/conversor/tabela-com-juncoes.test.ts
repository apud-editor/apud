// Etapa 3f: a tabela com células juntadas, alinhamento por célula e fio de
// linha no código Typst e no PDF, inclusive a tabela longa do IBGE.

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { carregarNorma, documentoDeProva } from "../../scripts/prova-lib";
import { tabelaDeRegioes, tabelaLongaComJuncoes } from "../../scripts/codigo-lib";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import type { Documento, Tabela } from "../documento/modelo";

const compilador = NodeCompiler.create({ fontArgs: [{ fontPaths: [join(import.meta.dirname, "..", "..", "public", "fontes")] }] });

function documento(...tabelas: Tabela[]): Documento {
  const doc = structuredClone(documentoDeProva().documento);
  doc.blocos = [{ tipo: "paragrafo", trechos: [{ texto: "Antes." }] }, ...tabelas];
  doc.referencias = [];
  doc.abertura = { blocos: [], guardados: [], semIdentificacao: false };
  return doc;
}

function codigo(doc: Documento, arquivo = "abnt.txt"): string {
  const n = carregarNorma(arquivo);
  return documentoParaTypst(doc, n.modelo, { csl: n.csl });
}

/** O código só da tabela (do #block da tabela até o fim). */
const daTabela = (typst: string) => typst.slice(typst.indexOf("let grade("));

/** Monta o PDF e conta as páginas. */
function paginas(typst: string): number {
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) throw new Error("o Typst não montou o PDF");
  return (Buffer.from(compilador.pdf(r.result)).toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
}

describe("tabela com células juntadas (3f)", () => {
  it("escreve colspan, rowspan, o alinhamento da célula e o fio da linha (APA, sem a continuidade do IBGE)", () => {
    const t = daTabela(codigo(documento(tabelaDeRegioes()), "apa.txt"));
    expect(t).toContain("table.cell(rowspan: 2)[Região]");
    expect(t).toContain("table.cell(colspan: 2)[Atendimentos]");
    expect(t).toContain("table.cell(rowspan: 2)[Norte]");
    expect(t).toContain("table.cell(align: right)[32]");
    // As células cobertas não aparecem: depois de "Norte", vêm só os números da linha dela e da de baixo.
    expect(t).toMatch(/\[Norte\], table\.cell\(align: right\)\[32\], \[41\], table\.cell\(align: right\)\[18\], \[22\],/);
    // O fio embaixo da linha "Sul" (linha 4 da grade) e o fio do fim, entre a última linha e a linha vazia que fecha.
    expect(t).toContain("table.hline(y: 5, stroke: 0.5pt),");
    expect(t).toContain("table.hline(y: 6, stroke: 0.5pt),");
    expect(t).toContain("stroke: none,");
    expect(t).not.toContain("let ultima");
  });

  it("com todos os fios (“só esta”), não escreve os fios de linha, que já estão lá", () => {
    const t = daTabela(codigo(documento(tabelaDeRegioes({ fios: "todos os fios" }))));
    expect(t).not.toContain("table.hline(y:");
    expect(t).toContain("stroke: 0.5pt,");
  });

  it("uma tabela sem nada da 3f sai como antes (sem junção, alinhamento de célula nem fio de linha)", () => {
    const simples: Tabela = { tipo: "tabela", titulo: [{ texto: "T" }], fonte: [], linhas: [[[{ texto: "a" }], [{ texto: "b" }]], [[{ texto: "c" }], [{ texto: "d" }]]], cabecalho: 1 };
    const t = daTabela(codigo(documento(simples)));
    expect(t).not.toMatch(/rowspan|align: right/);
    expect(t).not.toContain("table.hline(y:");
    expect(t).toContain("let ultima = 1");
  });

  it("na tabela longa, as marcas ficam na primeira célula que aparece na linha e os fios contam a linha do título", () => {
    const t = daTabela(codigo(documento(tabelaLongaComJuncoes())));
    // A primeira linha do corpo começa por "Mês 1" (juntada para baixo), com a marca do começo.
    expect(t).toMatch(/table\.cell\(rowspan: 6\)\[#metadata\(none\)<apud-tabela-1-inicio>Mês 1\]/);
    // A última linha (semana 42) tem a primeira coluna coberta pelo "Mês 7": a marca do fim vai na semana.
    expect(t).toContain("[#metadata(none)<apud-tabela-1-fim>42]");
    // Com o título dentro da tabela, o fio embaixo da semana 6 (linha 7 da grade) fica na linha 8 + 1.
    expect(t).toContain("table.hline(y: 8 + if topo { 1 } else { 0 }, stroke: 0.5pt),");
    expect(t).toContain("table.hline(y: 44 + if topo { 1 } else { 0 }, stroke: 0.5pt),");
  });

  it("monta o PDF em ABNT e APA, e a tabela longa passa de página", () => {
    const longa = codigo(documento(tabelaLongaComJuncoes()));
    expect(paginas(longa)).toBeGreaterThanOrEqual(2);
    expect(paginas(codigo(documento(tabelaDeRegioes(), tabelaDeRegioes({ fios: "todos os fios" })), "apa.txt"))).toBeGreaterThanOrEqual(1);
  });
});

describe("a largura automática com uma célula juntada na primeira coluna (correção de 02/12/2026)", () => {
  const c = (t: string) => [{ texto: t }];
  const longo = "Acolhimento inicial com escuta qualificada, avaliação de risco e encaminhamento para a equipe de referência do território";
  const comJuncao = (especie?: "quadro", juncoes = [{ linha: 1, coluna: 0, linhas: 1, colunas: 2 }]): Tabela => ({
    tipo: "tabela",
    especie,
    titulo: c("Etapas"),
    fonte: c("A autora."),
    cabecalho: 1,
    linhas: [
      [c("Etapa"), c("Responsável"), c("Descrição")],
      [c(longo), c(""), c("Primeira consulta")],
      [c("Triagem"), c("Equipe"), c(longo)],
    ],
    juncoes,
  });

  it("a primeira coluna é medida só pelas células dela que não se juntam para o lado (ABNT, o quadro; APA, a tabela)", () => {
    for (const [arquivo, especie] of [["abnt.txt", "quadro"], ["apa.txt", undefined]] as const) {
      const t = daTabela(codigo(documento(comJuncao(especie)), arquivo));
      expect(t, arquivo).toContain("let natural = calc.max(0pt, ..([Etapa], [Triagem],).map(medir))");
      expect(t, arquivo).toContain("grade((primeira, ..((1fr,) * 2)))");
      expect(paginas(codigo(documento(comJuncao(especie)), arquivo)), arquivo).toBe(1);
    }
  });

  it("sem uma junção que saia da primeira coluna para o lado, o código é o de sempre", () => {
    const t = daTabela(codigo(documento(comJuncao("quadro", [{ linha: 1, coluna: 1, linhas: 1, colunas: 2 }]))));
    expect(t).not.toContain("let natural");
    expect(t).toContain("grade((auto, ..((1fr,) * 2)))");
  });
});
