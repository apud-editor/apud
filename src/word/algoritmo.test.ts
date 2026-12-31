// O algoritmo no Word e no Markdown (R27d-2): a tabela com um traço por nível, os números automáticos, a referência que lê o número da
// linha e o que não muda num trabalho sem algoritmo. A volta do .docx: trazer/texto/algoritmo-ida-e-volta.test.ts.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { algoritmo, DO_LATEX, trabalhoDeAlgoritmo } from "../../scripts/prova-de-algoritmo";
import { normaDaProvaDeCodigo, p } from "../../scripts/prova-de-codigo";
import type { Bloco } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { documentoParaWordComLista } from "./com-lista";

type Ajuste = [string, string, string];
const ESCRITO: Ajuste = ["ilustracoes.algoritmo", "fim dos blocos", "escrito"];
const word = async (blocos: Bloco[], ajustes: Ajuste[] = []) => {
  const n = normaDaProvaDeCodigo("Times New Roman", ajustes);
  const arquivos = unzipSync(await documentoParaWordComLista(trabalhoDeAlgoritmo(n, "do LaTeX", blocos), n.modelo, { csl: n.csl }));
  return { xml: strFromU8(arquivos["word/document.xml"]), estilos: strFromU8(arquivos["word/styles.xml"]), numeros: strFromU8(arquivos["word/numbering.xml"]) };
};
const markdown = (blocos: Bloco[], ajustes: Ajuste[] = []) => {
  const n = normaDaProvaDeCodigo("Times New Roman", ajustes);
  return documentoParaMarkdownComLista(trabalhoDeAlgoritmo(n, "do LaTeX", blocos), n.modelo, { csl: n.csl }).texto.replace(/^---[\s\S]*?---\s*/, "").trim();
};
const linhas = (xml: string) => [...xml.matchAll(/<w:tr>[\s\S]*?<\/w:tr>/g)].map((m) => m[0]);
const celulas = (linha: string) => [...linha.matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map((m) => m[0]);
const texto = (x: string) => [...x.matchAll(/<(?:w|m):t(?: [^>]*)?>([^<]*)</g)].map((m) => m[1]).join("");
const temTraco = (c: string) => /<w:left w:val="single"/.test(c);

describe("o algoritmo no Word", () => {
  it("uma linha da tabela por passo, que não se parte, com um traço por nível e o texto no nível dele", async () => {
    const { xml } = await word([algoritmo("enquanto a faça\n  se b então\n    pare\nfim de tudo", "Três níveis")]);
    const passos = linhas(xml);
    expect(passos.map(texto)).toEqual(["enquanto a faça", "se b então", "pare", "fim de tudo"]);
    expect(passos.every((l) => l.includes("<w:cantSplit/>"))).toBe(true);
    expect(passos.map((l) => celulas(l).filter(temTraco).length)).toEqual([0, 1, 2, 0]);
    // O texto junta as colunas que sobram: todas as linhas ocupam as mesmas.
    const larguras = passos.map((l) => celulas(l).reduce((s, c) => s + Number(/<w:tcW w:type="dxa" w:w="(\d+)"|<w:tcW [^>]*w:w="(\d+)"/.exec(c)?.slice(1).find(Boolean)), 0));
    expect(new Set(larguras).size).toBe(1);
  });

  it("os números são os automáticos do Word, sem a Entrada e a Saída, e cada algoritmo começa em 1", async () => {
    const { xml } = await word([algoritmo("Entrada: x\nSaída: y\na\nb", "Um"), algoritmo("c", "Dois")]);
    expect(linhas(xml).map((l) => /<w:numPr>/.test(l))).toEqual([false, false, true, true, true]);
    const contagens = linhas(xml).flatMap((l) => /<w:numId w:val="(\d+)"/.exec(l)?.[1] ?? []);
    expect(contagens[0]).toBe(contagens[1]);
    expect(contagens[2]).not.toBe(contagens[0]);
    const { xml: sem } = await word([algoritmo("a\nb", "Um", { semNumeros: true })]);
    expect(linhas(sem).some((l) => l.includes("<w:numPr>"))).toBe(false);
  });

  it.each([[[] as Ajuste[], 6, 10, 0], [[ESCRITO], 6, 12, 2]] as const)("a referência é um campo que lê o número da linha (%j)", async (ajustes, doSe, doFim, fins) => {
    const { xml } = await word(DO_LATEX, [...ajustes] as Ajuste[]);
    const numerados = linhas(xml).filter((l) => l.includes("<w:numPr>"));
    expect(numerados).toHaveLength(doFim);
    const campos = [...xml.matchAll(/<w:fldSimple w:instr="REF (\S+) \\r[^"]*"[^>]*>([\s\S]*?)<\/w:fldSimple>/g)].map((m) => [m[1], texto(m[2])]);
    expect(campos.map(([, n]) => Number(n))).toEqual([doSe, doFim]);
    for (const [marcador, n] of campos) expect(numerados.findIndex((l) => l.includes(`w:name="${marcador}"`)) + 1).toBe(Number(n));
    expect(linhas(xml).filter((l) => texto(l) === "fim")).toHaveLength(fins);
  });

  it("as fórmulas são equações do Word, e o comentário vai em itálico", async () => {
    const { xml } = await word([algoritmo("some $\\frac{a}{b}$ // a parte de cima", "F")]);
    const [passo] = linhas(xml);
    expect(passo).toContain("<m:f>");
    expect(passo).toMatch(/<w:i\/>(?:(?!<\/w:r>)[\s\S])*\/\/ a parte de cima/);
  });

  it("ao lado de uma fórmula alta, o número fica no meio da altura; no passo de várias linhas, na primeira", async () => {
    const { xml } = await word([algoritmo(`some $\\frac{a}{b}$\nsome\n${"palavra ".repeat(40)}$\\frac{a}{b}$`, "Altos")]);
    expect(linhas(xml).map((l) => /<w:vAlign w:val="center"\/>/.test(celulas(l)[0]))).toEqual([true, false, false]);
  });

  it("a largura da fórmula é a do desenho, e não a do código dela; e no passo de várias linhas, o número desce até a primeira", async () => {
    const espaco = (l: string) => Number(/<w:spacing [^>]*w:before="(\d+)"/.exec(celulas(l)[0])![1]);
    const noMeio = (l: string) => /<w:vAlign w:val="center"\/>/.test(celulas(l)[0]);
    // O passo da revisão no Word (31/12/2026): numa linha só, com um código comprido.
    const [antes, soma, fracao, depois] = linhas((await word([algoritmo(`some\n$s\\leftarrow\\displaystyle\\sum_{i=1}^{n}\\frac{x_i^2}{\\sqrt{1+y_i}}$ // a soma\n$\\displaystyle\\frac{a}{b}$ ${"palavra ".repeat(40)}\nsome\nsome`, "Altos")])).xml);
    expect([antes, soma, fracao, depois].map(noMeio)).toEqual([false, true, false, false]);
    expect(espaco(fracao)).toBeGreaterThan(espaco(depois) + 60);
    expect(espaco(soma)).toBe(espaco(depois));
    // A chamada de uma nota quase não ocupa lugar.
    const comNota = algoritmo(`${"palavra ".repeat(8)}$\\displaystyle\\sum_{i=1}^{n}i$`, "Nota");
    comNota.linhas[0].trechos.splice(1, 0, { nota: { trechos: [{ texto: "n" }] } });
    expect(noMeio(linhas((await word([comNota])).xml)[0])).toBe(true);
  });

  it("um fio em cima do título, e o da tabela em cima e embaixo", async () => {
    const { xml } = await word([algoritmo("a\nb\nc", "Fios")]);
    const titulo = [...xml.matchAll(/<w:p>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g)].map((m) => m[0]).find((x) => texto(x).includes("Fios"))!;
    expect(titulo).toMatch(/<w:pBdr><w:top w:val="single"/);
    const deCima = (l: string) => celulas(l).every((c) => /<w:top w:val="single"/.test(c));
    const deBaixo = (l: string) => celulas(l).every((c) => /<w:bottom w:val="single"/.test(c));
    expect(linhas(xml).map((l) => [deCima(l), deBaixo(l)])).toEqual([[true, false], [false, false], [false, true]]);
  });

  it("sem algoritmo, nem o estilo nem a numeração dele entram", async () => {
    const { estilos, numeros } = await word([p("Só texto.")]);
    expect(estilos).not.toContain("Algoritmo");
    expect(numeros).not.toContain('w:color w:val="666666"');
  });
});

describe("o algoritmo no Markdown", () => {
  it("uma lista com os níveis, os números verdadeiros e uma linha em branco entre todas", () => {
    expect(markdown([algoritmo("Entrada: x\nenquanto a faça\n  some\n  pare // aqui\nretorne x", "Um")])).toContain("1. **enquanto** a **faça**\n\n   2. some\n\n   3. **pare** *// aqui*\n\n4. **retorne** x");
  });
  it("com o 'fim' escrito, ele também conta", () => {
    expect(markdown([algoritmo("enquanto a faça\n  some\nretorne x", "Um")], [ESCRITO])).toMatch(/2\. some\n\n3\. \*\*fim\*\*\n\n4\. \*\*retorne\*\* x/);
  });
});
