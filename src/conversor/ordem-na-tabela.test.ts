// Achado da 14c: dentro de uma tabela, o PDF montava as citações na ordem
// título, fonte, nota, células, e o editor na ordem título, células, fonte,
// nota (textosDosBlocos). Uma regra que depende de a obra já ter sido citada
// (a sigla na primeira citação, todos os autores na primeira vez) saía num
// lugar no editor e noutro no PDF. A ordem certa é a da leitura (título,
// células, fonte), a do editor: o PDF passou a segui-la.

import { describe, expect, it, vi } from "vitest";
import { codigoDoTrabalho, documentoDoCaso, modelosDaPasta, textoDoPdf, trabalhoNaAbnt } from "../../scripts/conferencia-lib";
import { montarTodas, textoDaCitacao } from "../citacoes/todas";
import { documentoVazio, type Bloco, type Tabela, type Trecho } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import { trocarOModelo, type NormaDoTrabalho } from "../modelos/norma";

vi.setConfig({ testTimeout: 60_000 });

const modelos = modelosDaPasta();

/** A norma com as escolhas do autor, como a tela a monta. */
function norma(modelo: ModeloResolvido, ajustes: Record<string, string>): NormaDoTrabalho {
  return trocarOModelo(trabalhoNaAbnt(documentoVazio(), modelos, { [modelo.identificacao.nome]: ajustes }), modelo, modelos.estilos).norma;
}

const SIGLA_NA_PRIMEIRA = { "citação, sigla da instituição": "apresentar na primeira citação" };
const TODOS_NA_PRIMEIRA = { "citação, primeira vez com três a cinco autores": "todos os autores" };

const cita = (referencia: string): Trecho => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } });

/** Uma tabela com a obra numa célula e na fonte, e a obra de novo num parágrafo depois. */
function blocos(obra: string, extra: Partial<Tabela> = {}): Bloco[] {
  return [
    {
      tipo: "tabela",
      titulo: [{ texto: "Censo" }],
      cabecalho: 1,
      linhas: [
        [[{ texto: "Ano" }], [{ texto: "Dado" }]],
        [[{ texto: "2020 " }, cita(obra)], [{ texto: "12" }]],
      ],
      fonte: [cita(obra)],
      ...extra,
    },
    { tipo: "paragrafo", trechos: [{ texto: "Depois " }, cita(obra), { texto: "." }] },
  ];
}

/** O que o editor mostra (montarTodas, na ordem de textosDosBlocos) e o texto do PDF. */
function nosDois(bs: Bloco[], n: NormaDoTrabalho) {
  const doc = documentoDoCaso({ nome: "ordem-na-tabela", descricao: "", blocos: bs });
  const editor = montarTodas(doc, n.perfil).map(textoDaCitacao);
  const codigo = codigoDoTrabalho(doc, n);
  const pdf = textoDoPdf(codigo).split("\n");
  const linha = (procura: RegExp) => pdf.find((l) => procura.test(l.trim())) ?? "";
  // As três citações, como saem no PDF: na célula (a linha "| 2020 … |" de textoDoPdf), na fonte (a "Nota." da APA, "Fonte:" da ABNT) e no parágrafo.
  return { editor, codigo, celula: pdf.find((l) => l.includes("| 2020 ")) ?? "", fonte: linha(/(Nota\.|Fonte:)/), paragrafo: linha(/^Depois /) };
}

describe("a ordem das citações dentro da tabela é a mesma no editor e no PDF", () => {
  it("APA com a sigla na primeira citação: a forma longa fica na célula, nos dois", () => {
    const r = nosDois(blocos("ibge2020"), norma(modelos.apa, SIGLA_NA_PRIMEIRA));
    const longa = "(Instituto Brasileiro de Geografia e Estatística [IBGE], 2020)";
    expect(r.editor).toEqual([longa, "(IBGE, 2020)", "(IBGE, 2020)"]);
    expect(r.celula).toContain(longa);
    expect(r.fonte).toContain("(IBGE, 2020)");
    expect(r.fonte).not.toContain("Instituto");
    expect(r.paragrafo).toContain("(IBGE, 2020)");
  });

  it("APA com todos os autores na primeira vez: a lista inteira fica na célula, nos dois", () => {
    const r = nosDois(blocos("lima2018"), norma(modelos.apa, TODOS_NA_PRIMEIRA));
    expect(r.editor).toEqual(["(Lima, Costa, & Reis, 2018)", "(Lima et al., 2018)", "(Lima et al., 2018)"]);
    expect(r.celula).toContain("(Lima, Costa, & Reis, 2018)");
    expect(r.fonte).toContain("(Lima et al., 2018)");
  });

  it("ABNT numérica: o mesmo número no editor e no PDF", () => {
    const r = nosDois(blocos("ibge2020"), norma(modelos.abnt, { "sistema de chamada": "numérico" }));
    expect(r.editor).toEqual(["(1)", "(1)", "(1)"]);
    expect(r.celula).toContain("(1)");
    expect(r.fonte).toContain("(1)");
    expect(r.paragrafo).toContain("(1)");
  });

  it("APA com a primeira coluna juntada para o lado: a medida da coluna usa a mesma forma que a célula desenhada", () => {
    // A primeira coluna é medida à parte (juntaAPrimeira); antes, essa medida montava a citação de novo, já na forma curta.
    const bs = blocos("ibge2020", {
      linhas: [
        [[{ texto: "Ano" }], [{ texto: "Dado" }], [{ texto: "Total" }]],
        [[{ texto: "Grupo" }], [], [{ texto: "3" }]],
        [[{ texto: "2020 " }, cita("ibge2020")], [{ texto: "12" }], [{ texto: "4" }]],
      ],
      juncoes: [{ linha: 1, coluna: 0, linhas: 1, colunas: 2 }],
    });
    const r = nosDois(bs, norma(modelos.apa, SIGLA_NA_PRIMEIRA));
    expect(r.editor[0]).toBe("(Instituto Brasileiro de Geografia e Estatística [IBGE], 2020)");
    expect(r.celula).toContain("Instituto Brasileiro de Geografia e Estatística");
    const medida = r.codigo.split("\n").find((l) => l.includes("let natural = calc.max(0pt"));
    expect(medida).toContain("Instituto Brasileiro de Geografia e Estatística");
  });
});
