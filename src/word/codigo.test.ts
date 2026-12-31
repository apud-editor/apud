// O código de programação no Word e no Markdown (R27d-1): o programa letra por letra, os números na coluna deles, a referência que lê o
// número da linha e o que não muda num trabalho sem código. A volta do .docx: trazer/texto/codigo-ida-e-volta.test.ts.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import "../codigo/gramaticas";
import { codigo, ENGANOSO, EULER, h, normaDaProvaDeCodigo, p, trabalhoDeCodigo } from "../../scripts/prova-de-codigo";
import type { Bloco } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { documentoParaWordComLista } from "./com-lista";

const norma = (...ajustes: [string, string, string][]) => normaDaProvaDeCodigo("Times New Roman", ajustes);
const word = async (blocos: Bloco[], n = norma()) => {
  const arquivos = unzipSync(await documentoParaWordComLista(trabalhoDeCodigo(n, "beiradas", blocos), n.modelo, { csl: n.csl }));
  return { xml: strFromU8(arquivos["word/document.xml"]), estilos: strFromU8(arquivos["word/styles.xml"]), numeros: strFromU8(arquivos["word/numbering.xml"]) };
};
const markdown = (blocos: Bloco[]) => documentoParaMarkdownComLista(trabalhoDeCodigo(norma(), "beiradas", blocos), norma().modelo, { csl: norma().csl }).texto.replace(/^---[\s\S]*?---\s*/, "").trim();

const semEscape = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const paragrafos = (xml: string) => [...xml.matchAll(/<w:p>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g)].map((m) => m[0]);
const texto = (paragrafo: string) => semEscape([...paragrafo.replace(/<w:tabs>[\s\S]*?<\/w:tabs>/g, "").matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:tab\/>/g)].map((m) => m[1] ?? "\t").join(""));
const noEstilo = (xml: string) => paragrafos(xml).filter((x) => /<w:pStyle w:val="Codigo"\/>/.test(x));

describe("o código no Word", () => {
  it.each([true, false])("o programa, letra por letra, uma linha por parágrafo (com os números: %s)", async (numerarLinhas) => {
    const { xml } = await word([codigo(ENGANOSO, "O que engana", { linguagem: "c", ...(numerarLinhas ? { numerarLinhas: true as const } : {}) })]);
    const linhas = noEstilo(xml).filter((x) => !/<w:numPr>/.test(x)).map(texto);
    expect(linhas.join("\n")).toBe(ENGANOSO);
    expect(noEstilo(xml).filter((x) => /<w:numPr>/.test(x))).toHaveLength(numerarLinhas ? ENGANOSO.split("\n").length : 0);
  });

  it("cada código começa a contagem dele em 1", async () => {
    const { xml } = await word([codigo("a\nb", "Um", { numerarLinhas: true }), codigo("c\nd", "Dois", { numerarLinhas: true })]);
    const contagens = new Set([...xml.matchAll(/<w:numId w:val="(\d+)"\/>/g)].map((m) => m[1]));
    expect(contagens.size).toBe(2);
  });

  it("a referência à linha é um campo que lê o número dela", async () => {
    const { xml } = await word([p("Veja a @{lin-passo}."), codigo(EULER, "Euler", { id: "python", linguagem: "python", numerarLinhas: true, linhasCitadas: [{ id: "lin-passo", linha: 6 }] })]);
    const [marcador] = [...xml.matchAll(/REF (\S+) [^<]*\\[nrw]/g)].map((m) => m[1]);
    expect(marcador).toBeTruthy();
    const doNumero = noEstilo(xml).filter((x) => /<w:numPr>/.test(x));
    expect(doNumero.findIndex((x) => x.includes(`w:name="${marcador}"`))).toBe(6);
    expect(texto(paragrafos(xml).find((x) => x.includes("Veja a"))!)).toBe("Veja a linha 7 do Código 1.");
  });

  it("com a numeração das linhas desligada, só o código fica num campo: um campo na linha leria a frase errada", async () => {
    const { xml } = await word([p("Veja a @{lin-passo}."), codigo(EULER, "Euler", { id: "python", linguagem: "python", linhasCitadas: [{ id: "lin-passo", linha: 6 }] })]);
    const frase = paragrafos(xml).find((x) => x.includes("Veja a"))!;
    expect(texto(frase)).toBe("Veja a linha 7 do Código 1.");
    const campos = [...frase.matchAll(/<w:fldSimple[^>]*>((?:(?!<\/w:fldSimple>)[\s\S])*)/g)].map((m) => texto(m[1]));
    expect(campos).toEqual(["Código 1"]);
  });

  it("a linha comprida continua mais para dentro, sem nada escrito no meio dela", async () => {
    const { xml } = await word([codigo(`    x = "${"palavra ".repeat(30)}"`, "Comprida")]);
    const [linha] = noEstilo(xml);
    const [, dentro, sai] = /<w:ind [^>]*w:left="(\d+)"[^>]*w:hanging="(\d+)"/.exec(linha)!;
    expect(dentro).toBe(sai);
    expect(Number(dentro)).toBeGreaterThan(400);
    expect(linha).not.toContain("↪");
  });

  it("no título em maiúsculas o código fica como foi escrito, e no meio da frase não tem corretor", async () => {
    const { xml, estilos } = await word([h(1, "O comando `select` no título"), p("Use `git -m \"a\"` aqui.")]);
    expect(texto(paragrafos(xml).find((x) => x.includes("select"))!)).toContain("select");
    const trecho = [...xml.matchAll(/<w:r>(?:(?!<\/w:r>)[\s\S])*<\/w:r>/g)].map((m) => m[0]).find((r) => r.includes("select"))!;
    expect(trecho).toMatch(/<w:caps w:val="(?:0|false)"\/>/);
    expect(texto(paragrafos(xml).find((x) => x.includes("git"))!)).toBe('Use git -m "a" aqui.');
    expect(estilos).toMatch(/w:styleId="CodigoNoTexto"[\s\S]*?<w:noProof/);
  });

  it("sem código, nem os estilos nem a numeração dele entram", async () => {
    const { estilos, numeros } = await word([p("Só texto.")]);
    expect(estilos).not.toMatch(/Codigo|Courier/);
    expect(numeros).not.toContain("Courier");
  });
});

describe("o código no Markdown", () => {
  it("um bloco cercado, com a linguagem e o título; a cerca cresce quando o código tem crases", () => {
    const md = markdown([codigo("a  = 1\n\n\tb", "Título", { linguagem: "python" }), codigo("```\nx\n```", "Com crases")]);
    expect(md).toContain("```python\na  = 1\n\n\tb\n```");
    expect(md).toContain("````\n```\nx\n```\n````");
    expect(md).toContain("Código 1");
  });

  it("no meio da frase, entre crases, sem nada escapado", () => {
    expect(markdown([p("Use `a_b*c <d>` e `x`.")])).toContain("Use `a_b*c <d>` e `x`.");
    const comCrase: Bloco = { tipo: "paragrafo", trechos: [{ texto: "Use " }, { texto: "a`b", marcas: ["codigo"] }] };
    expect(markdown([comCrase])).toContain("Use ``a`b``");
  });
});
