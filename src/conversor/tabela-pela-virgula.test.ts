// A tabela da R27e-2 no PDF: a coluna "Pela vírgula", a linha com uma fórmula alta e a fonte presa à última linha.

import { describe, expect, it } from "vitest";
import { lerPdf, type Pedaco } from "../../scripts/pdf-de-teste";
import { carregarNorma, documentoDeProva } from "../../scripts/prova-lib";
import type { AlinhamentoNaCelula, Bloco, Documento, Tabela, Trecho } from "../documento/modelo";
import { documentoParaTypstComLista } from "./com-lista";

/** O texto de uma célula; o que está entre cifrões é fórmula. */
const tx = (texto: string): Trecho[] => texto.split("$").map((s, i): Trecho => (i % 2 ? { formula: s } : { texto: s })).filter((t) => "formula" in t || !!(t as { texto: string }).texto);
const pelaVirgula = (linhas: number, ...colunas: number[]): AlinhamentoNaCelula[] =>
  Array.from({ length: linhas }, (_, linha) => colunas.map((coluna) => ({ linha, coluna, alinhamento: "pela vírgula" as const }))).flat();
const txt = (texto: string) => [{ texto }];
const tabela = (linhas: string[][], mais: Partial<Tabela> = {}): Tabela => ({ tipo: "tabela", titulo: tx("Medidas"), fonte: tx("Dados da pesquisa."), linhas: linhas.map((l) => l.map(tx)), cabecalho: 1, ...mais });

function montar(blocos: Bloco[], norma = "abnt.txt", idioma = "pt-BR", ajustes: Record<string, string> = {}) {
  const doc = structuredClone(documentoDeProva().documento) as unknown as Documento;
  doc.blocos = blocos;
  doc.referencias = [];
  doc.dados.idioma = idioma;
  const n = carregarNorma(norma, ajustes, idioma);
  return { doc, modelo: n.modelo, typst: documentoParaTypstComLista(doc, n.modelo, { csl: n.csl }) };
}
const pedacos = async (...de: Parameters<typeof montar>) => (await lerPdf(montar(...de))).map((p) => p.pedacos);
const achar = (ps: Pedaco[], texto: string) => {
  const p = ps.find((x) => x.texto.trim() === texto);
  if (!p) throw new Error(`não achei “${texto}” em ${JSON.stringify(ps.map((x) => x.texto))}`);
  return p;
};
/** Onde está a vírgula de um número sem nada depois: cada algarismo da Liberation Serif tem meio quadratim, e a vírgula, um quarto. */
const virgula = (p: Pedaco) => {
  const casas = /[.,](\d+)$/.exec(p.texto.trim());
  return casas && /[.,]\d{1,2}$|^0/.test(p.texto.trim()) ? p.fim - (casas[1].length * 0.5 + 0.25) * p.tamanho : p.fim;
};
const meio = (p: Pedaco) => (p.x + p.fim) / 2;
const naMesma = (valores: number[], folga = 0.15) => expect(Math.max(...valores) - Math.min(...valores), JSON.stringify(valores)).toBeLessThan(folga);

const NUMEROS = ["3,5", "3.168,25", "12", "7.253,9", "0,1"];
const comNumeros = (mais: Partial<Tabela> = {}) => tabela([["Linha", "2024", "Outra"], ...NUMEROS.map((n, k) => [`linha ${k}`, n, "texto"])], { alinhamentos: pelaVirgula(6, 1), ...mais });

describe("a coluna “Pela vírgula” no PDF", () => {
  for (const [nome, norma, mais] of [
    ["na largura do conteúdo", "abnt.txt", {}],
    ["na largura do texto", "apa.txt", {}],
    ["com as larguras guardadas", "abnt.txt", { larguras: [30, 20, 20] }],
    ["num quadro, com todos os fios", "abnt.txt", { excecoes: { fios: "todos os fios" } }],
    ["com a primeira coluna juntada à segunda", "apa.txt", { juncoes: [{ linha: 5, coluna: 0, linhas: 1, colunas: 2 }], linhas: comNumeros().linhas.map((l, k) => (k === 5 ? [l[0], [], l[2]] : l)), alinhamentos: pelaVirgula(5, 1) }],
  ] as [string, string, Partial<Tabela>][])
    it(`${nome}: as vírgulas ficam uma embaixo da outra, e o conjunto, no meio da coluna`, async () => {
      const [ps] = await pedacos([comNumeros(mais)], norma);
      const lidos = NUMEROS.slice(0, nome.includes("juntada") ? 4 : 5).map((n) => achar(ps, n));
      naMesma(lidos.map(virgula));
      // O cabeçalho é um número também, e continua no centro: o conjunto tem o mesmo meio que ele.
      const conjunto = (Math.min(...lidos.map((p) => p.x)) + Math.max(...lidos.map((p) => p.fim))) / 2;
      expect(Math.abs(conjunto - meio(achar(ps, "2024")))).toBeLessThan(0.2);
    });

  it("o que não é número fica no centro da coluna, e só as células escolhidas entram na conta", async () => {
    const linhas = [["Linha", "2024"], ["a", "3,5"], ["b", "1.168,25"], ["c", "n.d."], ["d", "10–20"], ["e", "9.999.999,1"]];
    const [ps] = await pedacos([tabela(linhas, { alinhamentos: [...pelaVirgula(5, 1), { linha: 5, coluna: 1, alinhamento: "à direita" }] })]);
    naMesma(["3,5", "1.168,25"].map((n) => virgula(achar(ps, n))));
    naMesma(["2024", "n.d.", "10–20"].map((n) => meio(achar(ps, n))), 0.2);
    const [a, b] = ["1.168,25", "9.999.999,1"].map((n) => achar(ps, n));
    expect(Math.abs(virgula(a) - virgula(b))).toBeGreaterThan(2);
  });

  it("num trabalho em inglês, vale o ponto", async () => {
    const [ps] = await pedacos([tabela([["Row", "Value"], ["a", "3.5"], ["b", "3,168.25"], ["c", "3,168"]], { alinhamentos: pelaVirgula(4, 1) })], "abnt.txt", "en");
    naMesma(["3.5", "3,168.25"].map((n) => virgula(achar(ps, n))));
    expect(Math.abs(achar(ps, "3,168").fim - virgula(achar(ps, "3.5")))).toBeLessThan(0.15);
  });

  it("a coluna que passa de página: as vírgulas no mesmo lugar nas duas", async () => {
    const linhas = [["Linha", "Valor"], ...Array.from({ length: 60 }, (_, k) => [`l${k}`, k % 3 ? `${k},5` : `${k + 1000},25`])];
    const paginas = await pedacos([tabela(linhas, { alinhamentos: pelaVirgula(61, 1) })]);
    const todos = paginas.map((ps) => ps.filter((p) => /^\d+,\d+$/.test(p.texto.trim())).map(virgula));
    expect(todos.filter((v) => v.length > 5).length).toBeGreaterThanOrEqual(2);
    naMesma(todos.flat());
  });

  it("numa coluna estreita, em que o conjunto não cabe, a célula fica no centro e não sai da coluna", async () => {
    const [ps] = await pedacos([tabela([["L", "V", "X"], ["a", "3.168,5", "x"], ["b", "1,23456789", "y"]], { larguras: [20, 12, 20], alinhamentos: pelaVirgula(3, 1) })]);
    naMesma(["V", "3.168,5", "1,23456789"].map((n) => meio(achar(ps, n))), 0.2);
  });

  it("a fórmula se parte na vírgula e não quebra no “×”, como o número digitado", async () => {
    const linhas = [["Linha", "Valor"], ["a", "3,5"], ["b", "$2,61 \\times 10^{-1}$"], ["c", "$\\num{3.168,2(5)}$"]];
    const { doc, modelo, typst } = montar([tabela(linhas, { alinhamentos: pelaVirgula(4, 1) })]);
    expect(typst).toMatch(/"2": \(\[#apud-formula\("2", [^\n]*\)\], \[#apud-formula\(/);
    const [{ pedacos: ps }] = await lerPdf({ doc, modelo, typst });
    const linha = (y: number) => ps.filter((p) => Math.abs(p.y - y) < 3 && p.x > achar(ps, "Linha").fim).map((p) => p.texto.trim()).join("");
    expect(linha(achar(ps, "b").y)).toContain("×");
    expect(linha(achar(ps, "b").y)).toMatch(/^2,61×10/);
  });

  it("o texto que a pessoa copia do PDF é o mesmo", async () => {
    const [ps] = await pedacos([comNumeros()]);
    for (const n of NUMEROS) expect(ps.map((p) => p.texto).join(" ")).toContain(n);
  });

  it("uma nota depois do número fica no lado dela e não se conta duas vezes", async () => {
    const t = comNumeros();
    t.linhas[1][1] = [{ texto: "3,5" }, { nota: { trechos: txt("Estimado.") } }];
    const { doc, modelo, typst } = montar([t, { tipo: "paragrafo", trechos: [{ texto: "Depois" }, { nota: { trechos: txt("Outra nota.") } }] }]);
    const paginas = await lerPdf({ doc, modelo, typst });
    const tudo = paginas.flatMap((x) => x.pedacos);
    expect(tudo.filter((x) => x.texto.includes("Estimado"))).toHaveLength(1);
    expect(tudo.some((x) => x.texto.trim() === "2")).toBe(true);
    expect(tudo.some((x) => x.texto.trim() === "3")).toBe(false);
    naMesma([virgula(achar(tudo, "3,5")), virgula(achar(tudo, "3.168,25"))]);
  });

  it("na folha deitada", async () => {
    const [ps] = await pedacos([comNumeros({ deitada: true } as Partial<Tabela>)]);
    naMesma(NUMEROS.map((n) => virgula(achar(ps, n))));
  });
});

describe("a linha com uma fórmula alta", () => {
  const ALTA = "$\\frac{x^2}{\\frac{1}{2}+y}$";
  it("os textos das células vizinhas ficam na mesma altura, também o da célula de duas linhas", async () => {
    const longo = "palavras que ocupam mais de uma linha na célula estreita";
    const sem = tabela([["A", "B", "C"], ["normal", "outro", "2,5"], ["texto", ALTA, longo]], { larguras: [20, 20, 20], alinhamentos: pelaVirgula(3, 2) });
    const [ps] = await pedacos([sem]);
    const doLongo = ps.filter((p) => longo.startsWith(p.texto.trim()) && p.texto.trim().length > 3)[0];
    naMesma([achar(ps, "texto").y, doLongo.y], 0.2);
    // A fórmula está mais alta que a linha: o texto ao lado dela desceu junto.
    const semFormula = await pedacos([{ ...sem, linhas: sem.linhas.map((l, k) => (k === 2 ? [l[0], tx("z"), l[2]] : l)) }]);
    expect(achar(ps, "texto").y - achar(ps, "normal").y).toBeGreaterThan(achar(semFormula[0], "texto").y - achar(semFormula[0], "normal").y + 2);
  });
  it("uma linha sem fórmula alta não ganha haste nenhuma", () => {
    expect(montar([tabela([["A", "B"], ["x", "$x^2$"], ["y", "z"]])]).typst).not.toContain("haste");
    const { typst } = montar([tabela([["A", "B"], ["x", ALTA], ["y", "z"]])]);
    expect(typst).toContain("#haste-1;x");
    expect(typst).not.toContain("haste-2");
  });
});

describe("a fonte presa à última linha", () => {
  /** A página de cada texto, com a tabela começando em alturas diferentes. */
  const casos = (linhas: number, norma: string, mais: Partial<Tabela>) =>
    Array.from({ length: 12 }, (_, k): Bloco[] => [
      ...Array.from({ length: 12 + k }, (_, i): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: `Parágrafo ${i}.` }] })),
      // A linha coberta por uma junção que vem de cima não tem a célula dela.
      tabela([["A", "B"], ...Array.from({ length: linhas }, (_, i) => [mais.juncoes?.some((j) => i + 1 > j.linha && i + 1 < j.linha + j.linhas) ? "" : `linha ${i}`, `valor ${i}`])], mais),
    ]).map((blocos) => pedacos(blocos, norma, "pt-BR", { "Ilustrações › Tabela › tabela curta": "pode se partir" }));

  for (const [nome, norma, mais, fonte] of [
    ["ABNT", "abnt.txt", {}, "Fonte: Dados da pesquisa."],
    ["ABNT, quadro com todos os fios", "abnt.txt", { excecoes: { fios: "todos os fios" } }, "Fonte: Dados da pesquisa."],
    ["ABNT, com uma nota de várias linhas", "abnt.txt", { nota: tx("Uma nota comprida, que ocupa mais de uma linha. ".repeat(4).trim()) }, "Fonte: Dados da pesquisa."],
    ["ABNT, com a última célula juntada de cima", "abnt.txt", { juncoes: [{ linha: 9, coluna: 0, linhas: 2, colunas: 1 }] }, "Fonte: Dados da pesquisa."],
    ["APA, com as larguras guardadas", "apa.txt", { larguras: [30, 30] }, "Dados da pesquisa."],
  ] as [string, string, Partial<Tabela>, string][])
    it(`${nome}: nunca fica sozinha na página seguinte`, async () => {
      let passou = 0;
      for (const paginas of await Promise.all(casos(10, norma, mais))) {
        const daFonte = paginas.findIndex((ps) => ps.some((p) => p.texto.includes(fonte.slice(0, 12))));
        const comLinhas = paginas.flatMap((ps, i) => (ps.some((p) => /^valor \d/.test(p.texto.trim())) ? [i] : []));
        expect(daFonte).toBeGreaterThanOrEqual(0);
        expect(daFonte).toBe(comLinhas[comLinhas.length - 1]);
        if (comLinhas.length > 1) passou++;
      }
      // Alguma das alturas partiu a tabela: o teste passou pelo caso que importa.
      expect(passou).toBeGreaterThan(0);
    }, 60_000);

  it("uma última linha enorme não se prende: ela continua podendo se partir entre as páginas", async () => {
    const paginas = await pedacos([tabela([["A", "B"], ["a", "b"], ["linha", "palavra ".repeat(1200).trim()]])]);
    const palavras = paginas.flat().reduce((n, p) => n + (p.texto.match(/palavra/g)?.length ?? 0), 0);
    expect(palavras).toBe(1200);
  });

  it("na APA com as larguras guardadas, a nota continua na largura do texto, e não na da tabela", async () => {
    const [ps] = await pedacos([tabela([["A", "B"], ["linha 0", "1"]], { larguras: [30, 30] })], "apa.txt");
    const nota = ps.find((p) => p.texto.startsWith("Nota"))!;
    expect(Math.abs(nota.x - 72)).toBeLessThan(0.5);
    expect(achar(ps, "linha 0").x).toBeGreaterThan(120);
  });

  it("sem fonte e sem nota, a grade é a de sempre", () => {
    const { typst } = montar([tabela([["A", "B"], ["x", "y"]], { fonte: [] })]);
    expect(typst).toContain("let grade(colunas, topo: true) = {");
    expect(typst).toContain("table(columns: colunas,");
  });
});
