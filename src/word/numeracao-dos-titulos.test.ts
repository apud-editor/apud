// R0d-5: no Word, a numeração dos títulos recomeçava no meio do trabalho.
//
// O caso do Francisco (um estudo de caso em ABNT): os títulos de primeiro nível
// iam de 1 a 6 no PDF, e no Word os três últimos saíam 1, 2 e 3. O título "4"
// era o único numerado com quebra de página antes (`w:pageBreakBefore`), e a
// lista dos títulos (o `w:num` dos estilos Heading1 a Heading5) trazia um
// "comece em 1" (`w:lvlOverride`/`w:startOverride`) em cada nível, que a
// biblioteca `docx` escreve em todo `w:num`. No Word dele, tirar qualquer um
// dos dois resolveu; o Apud tira o "comece em 1" da lista dos títulos (pos.ts),
// que vale em todo caso, e a quebra de página continua.
//
// O trabalho daqui é inventado, com a mesma estrutura: a capa numa seção
// própria, títulos e subtítulos numerados, uma lista de alíneas, um quadro com
// legenda e um título numerado com quebra de página antes.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva } from "../../scripts/prova-lib";
import type { Bloco, Documento, Trecho } from "../documento/modelo";
import { documentoParaWordComLista } from "./com-lista";

const tx = (texto: string): Trecho[] => [{ texto }];
const p = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: tx(texto) });
const t = (nivel: 1 | 2, texto: string): Bloco => ({ tipo: "titulo", nivel, trechos: tx(texto) });

/** Um estudo de caso inventado, com a estrutura do do Francisco. */
function estudoDeCaso(): { doc: Documento; norma: ReturnType<typeof carregarNorma> } {
  const norma = carregarNorma("abnt.txt");
  const prova = comoNaNorma(documentoDeProva().documento, norma.modelo);
  const figura = prova.blocos.find((b) => b.tipo === "figura");
  const lista = prova.blocos.find((b) => b.tipo === "lista");
  if (!figura || !lista) throw new Error("o documento de prova mudou: sem figura ou sem lista");
  const blocos: Bloco[] = [
    t(1, "Identificação"),
    p("Um parágrafo inventado sobre a pessoa atendida."),
    t(1, "Avaliação"),
    p("O que a avaliação mostrou."),
    t(2, "Queixa"),
    p("A queixa inicial."),
    t(2, "Histórico"),
    lista,
    t(2, "Exame"),
    p("O exame do estado atual."),
    t(2, "Hipótese"),
    p("A hipótese de trabalho."),
    t(1, "Plano de cuidado"),
    p("O plano, resumido no quadro abaixo."),
    { ...figura, especie: "Quadro" },
    p("Um parágrafo comum depois do quadro."),
    { tipo: "quebra" },
    t(1, "Divisão das tarefas"),
    p("Quem faz o quê."),
    t(1, "Nova avaliação"),
    p("O que mudou."),
    t(1, "Considerações finais"),
    p("O fim do trabalho."),
  ];
  return { doc: { ...prova, blocos, referencias: [] }, norma };
}

async function partes(doc: Documento, norma: ReturnType<typeof carregarNorma>) {
  const arquivos = unzipSync(await documentoParaWordComLista(doc, norma.modelo, { csl: norma.csl }));
  const ler = (nome: string) => (arquivos[nome] ? strFromU8(arquivos[nome]) : "");
  return { documento: ler("word/document.xml"), estilos: ler("word/styles.xml"), numeracao: ler("word/numbering.xml") };
}

/** O `w:num` de um numId, com o que tem dentro. */
const numDe = (numeracao: string, numId: string) =>
  numeracao.match(new RegExp(`<w:num w:numId="${numId}"[^>]*>([\\s\\S]*?)</w:num>`))?.[1];

/** O numId do estilo de um título (Heading1 a Heading5). */
const numIdDoEstilo = (estilos: string, estilo: string) =>
  estilos.match(new RegExp(`w:styleId="${estilo}"[\\s\\S]*?</w:style>`))?.[0].match(/<w:numId w:val="(\d+)"\/>/)?.[1];

describe("a numeração dos títulos no Word não recomeça (R0d-5)", () => {
  it("a lista dos títulos não traz o \"comece em 1\" (startOverride), e todos os títulos usam a mesma", async () => {
    const { doc, norma } = estudoDeCaso();
    const { documento, estilos, numeracao } = await partes(doc, norma);
    const ids = [1, 2, 3, 4, 5].map((n) => numIdDoEstilo(estilos, `Heading${n}`));
    expect(ids[0]).toBeDefined();
    // Os cinco níveis numa lista só.
    expect(new Set(ids).size).toBe(1);
    const lista = numDe(numeracao, ids[0]!);
    expect(lista).toBeDefined();
    expect(lista).not.toContain("startOverride");
    expect(lista).not.toContain("lvlOverride");
    // Nenhum título do texto aponta para outra lista: ou não leva numPr (o estilo numera), ou leva a mesma.
    const titulos = [...documento.matchAll(/<w:p>(?:(?!<\/w:p>)[\s\S])*?<w:pStyle w:val="Heading[1-5]"\/>(?:(?!<\/w:p>)[\s\S])*?<\/w:p>/g)].map((m) => m[0]);
    expect(titulos.length).toBe(10);
    for (const titulo of titulos) {
      const proprio = titulo.match(/<w:numId w:val="(\d+)"\/>/)?.[1];
      if (proprio !== undefined) expect(proprio).toBe(ids[0]);
    }
    // A quebra de página antes do título continua (a ABNT a usa nos capítulos).
    const divisao = titulos.find((x) => x.includes("Divisão das tarefas"))!;
    expect(divisao).toContain("<w:pageBreakBefore/>");
  });

  it("as alíneas continuam recomeçando em cada lista (o \"comece em 1\" delas fica)", async () => {
    const { doc, norma } = estudoDeCaso();
    const lista = doc.blocos.find((b) => b.tipo === "lista")!;
    doc.blocos.push(p("Outra lista:"), lista);
    const { documento, numeracao } = await partes(doc, norma);
    const ids = [...new Set([...documento.matchAll(/<w:pStyle w:val="Alinea"\/><w:numPr><w:ilvl w:val="0"\/><w:numId w:val="(\d+)"\/>/g)].map((m) => m[1]))];
    expect(ids.length).toBe(2);
    for (const id of ids) expect(numDe(numeracao, id)).toContain('<w:startOverride w:val="1"/>');
  });
});

describe("R27i: o título numerado que passa de uma linha", () => {
  const COMPRIDO = "Um subtítulo comprido de teste, que passa de uma linha e continua na linha de baixo, sob a primeira letra dele";
  /** O recuo escrito em cada título do texto, pela ordem. */
  async function recuos(arquivo: string, blocos: Bloco[]) {
    const norma = carregarNorma(arquivo);
    const doc: Documento = { ...comoNaNorma(documentoDeProva().documento, norma.modelo), blocos, referencias: [] };
    const { documento } = await partes(doc, norma);
    return [...documento.matchAll(/<w:p>(?:(?!<\/w:p>)[\s\S])*?<w:pStyle w:val="Heading\d"\/>((?:(?!<\/w:pPr>)[\s\S])*)<\/w:pPr>/g)].map((m) => m[1].match(/<w:ind [^>]*>/)?.[0]);
  }

  it("ABNT: as linhas seguintes ficam sob a primeira letra, pela largura do número; o título curto fica como está", async () => {
    const dez = Array.from({ length: 9 }, (_, k) => t(1, `Capítulo ${k + 2}`));
    const r = await recuos("abnt.txt", [t(1, "Introdução"), t(2, COMPRIDO), t(2, "Curto"), ...dez, t(2, COMPRIDO)]);
    // "1.1" e um espaço, na letra 12: 1,5 letra (18 pt); "10.1", meia letra a mais.
    expect(r[1]).toBe('<w:ind w:left="360" w:hanging="360"/>');
    expect(r[2]).toBeUndefined();
    expect(r.at(-1)).toBe('<w:ind w:left="480" w:hanging="480"/>');
  });

  it("com uma citação no título, que se escreve depois, o recuo vai sempre", async () => {
    const citacao = JSON.parse(JSON.stringify(documentoDeProva().documento.blocos)).flatMap((b: { trechos?: Trecho[] }) => b.trechos ?? []).find((x: object) => "citacao" in x) as Trecho;
    expect(citacao).toBeDefined();
    expect(await recuos("abnt.txt", [{ tipo: "titulo", nivel: 1, trechos: [...tx("Curto "), citacao] }])).toEqual(['<w:ind w:left="180" w:hanging="180"/>']);
  });

  it("sem número (APA), nada muda", async () => {
    expect((await recuos("apa.txt", [t(1, "Introdução"), t(2, COMPRIDO)])).filter(Boolean)).toEqual([]);
  });
});
