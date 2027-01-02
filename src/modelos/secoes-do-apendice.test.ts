// R27o-3 (item 28): as seções numeradas dentro de um apêndice ou anexo ("A.1", "A.1.1"), na conta e nas três saídas.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { linhas, lerPdf } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { documentoVazio, type Bloco, type Documento, type Excecoes, type NivelDeTitulo } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { documentoParaWordComLista } from "../word/com-lista";
import { alvosDoTrabalho } from "./alvos";
import { formasDosTitulos } from "../percurso/titulos";

const LIGADAS = { "Depois do texto › Apêndice › numerar as seções": "sim", "Depois do texto › Anexo › numerar as seções": "sim" };
const titulo = (nivel: NivelDeTitulo, texto: string, mais: { id?: string; excecoes?: Excecoes } = {}): Bloco => ({ tipo: "titulo", nivel, trechos: [{ texto }], ...mais });
const parte = (tipo: "apendice" | "anexo", texto: string): Bloco => ({ tipo, trechos: [{ texto }] });
const p = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
const doc = (blocos: Documento["blocos"]): Documento => {
  const vazio = documentoVazio();
  return { ...vazio, dados: { ...vazio.dados, tipo: "tcc", titulo: "Um trabalho" }, blocos };
};
const abnt = (regras: Record<string, string> = LIGADAS) => carregarNorma("abnt.txt", regras).modelo;
const numeros = (blocos: Bloco[], modelo = abnt()) => [...formasDosTitulos(doc(blocos), modelo).values()].map((f) => f.numero);

const TRABALHO: Documento["blocos"] = [
  { tipo: "sumario" },
  titulo(1, "Introdução"),
  { tipo: "paragrafo", trechos: [{ texto: "Ver o " }, { referenciaCruzada: { alvo: "sec-x" } }, { texto: "." }] },
  titulo(2, "Objetivo"),
  parte("apendice", "Roteiro"),
  titulo(2, "Perguntas", { id: "sec-x" }),
  titulo(3, "Abertas"),
  titulo(2, "Respostas"),
  parte("apendice", "Dados"),
  titulo(2, "Campo"),
  parte("anexo", "Lei"),
  titulo(2, "Artigos"),
];

describe("a conta", () => {
  it("recomeça em cada parte, e não gasta os números do texto", () => {
    const blocos = TRABALHO.slice(1) as Bloco[];
    expect(numeros([...blocos, titulo(1, "x")])).toEqual(["1", "1.1", "A.1", "A.1.1", "A.2", "B.1", "A.0.1", "A.1"]);
    expect(numeros(blocos)).toEqual(["1", "1.1", "A.1", "A.1.1", "A.2", "B.1", "A.1"]);
    expect(numeros(blocos, abnt({}))).toEqual(["1", "1.1", undefined, undefined, undefined, undefined, undefined]);
  });

  it("o nível mais alto da parte é o primeiro; o “só este” tira o número; o anexo tem a opção dele", () => {
    const um = [parte("apendice", "R"), titulo(1, "a"), titulo(2, "b"), titulo(1, "c", { excecoes: { "numerar sozinho": "não" } }), titulo(1, "d")];
    expect(numeros(um)).toEqual(["A.1", "A.1.1", undefined, "A.2"]);
    const soOApendice = abnt({ "Depois do texto › Apêndice › numerar as seções": "sim" });
    expect(numeros([...um.slice(0, 2), parte("anexo", "L"), titulo(1, "x")], soOApendice)).toEqual(["A.1", undefined]);
  });

  it("a referência escreve “Apêndice A.1”; só o número, “A.1”", () => {
    const conta = alvosDoTrabalho(doc(TRABALHO), abnt());
    expect(conta.daReferencia({ alvo: "sec-x" }).texto).toBe("Apêndice A.1");
    expect(conta.daReferencia({ alvo: "sec-x", soNumero: true }).texto).toBe("A.1");
    expect(alvosDoTrabalho(doc(TRABALHO), abnt({})).daReferencia({ alvo: "sec-x" }).texto).toBe("“Perguntas”");
  });
});

describe("as saídas", () => {
  const pdf = async (modelo = abnt()) => (await lerPdf({ doc: doc(TRABALHO), modelo, typst: documentoParaTypstComLista(doc(TRABALHO), modelo, { titulo: "T" }) })).map((pg) => linhas(pg).map((l) => l.texto));
  const word = async (modelo = abnt()) => {
    const arquivos = unzipSync(await documentoParaWordComLista(doc(TRABALHO), modelo, {}));
    return { documento: strFromU8(arquivos["word/document.xml"]), numeracao: strFromU8(arquivos["word/numbering.xml"]) };
  };
  const paragrafos = (xml: string) => [...xml.matchAll(/<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g)].map((m) => m[0]);
  const texto = (xml: string) => [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:tab\/>/g)].map((m) => m[1] ?? " ").join("");

  it("no PDF: o número no título e no sumário, com o apêndice ainda lá", async () => {
    const paginas = await pdf();
    const sumario = paginas[0].join("\n");
    for (const entrada of ["1.1 OBJETIVO", "APÊNDICE A — ROTEIRO", "A.1 PERGUNTAS", "A.1.1 Abertas", "A.2 RESPOSTAS", "APÊNDICE B — DADOS", "B.1 CAMPO", "ANEXO A — LEI", "A.1 ARTIGOS"]) expect(sumario).toMatch(new RegExp(entrada.replace(/ /g, "\\s*"), "i"));
    expect(paginas.slice(1).flat().join("\n")).toMatch(/A\.1\.1 ?Abertas/);
    expect(paginas.flat().join("\n")).toMatch(/Ver o Apêndice A\.1 ?\./);
    // Sem a opção, elas ficam fora do sumário, como sempre.
    expect((await pdf(abnt({})))[0].join("\n")).not.toMatch(/perguntas/i);
  });

  it("no Word: a numeração de cada parte é dela, o título entra no sumário e a referência lê o número", async () => {
    const { documento, numeracao } = await word();
    const ps = paragrafos(documento);
    const doTitulo = (t: string) => ps.filter((x) => new RegExp(`^${t}$`, "i").test(texto(x))).at(-1)!;
    for (const t of ["Perguntas", "Abertas", "Respostas", "Campo", "Artigos"]) {
      expect(doTitulo(t), t).toMatch(/<w:numPr>/);
      expect(doTitulo(t), t).not.toContain('<w:outlineLvl w:val="9"/>');
    }
    const lista = (t: string) => doTitulo(t).match(/<w:numId w:val="(\d+)"/)![1];
    expect(lista("Perguntas")).toBe(lista("Respostas"));
    expect(new Set(["Perguntas", "Campo", "Artigos"].map(lista)).size).toBe(3);
    for (const molde of ["A.%1", "A.%1.%2", "B.%1"]) expect(numeracao).toContain(`<w:lvlText w:val="${molde}"/>`);
    const entradas = ps.filter((x) => /<w:pStyle w:val="TOC\d"\/>/.test(x)).map(texto);
    expect(entradas.some((x) => /^A\.1\s*Perguntas/i.test(x)), entradas.join(" | ")).toBe(true);
    expect(entradas.some((x) => /^\s*APÊNDICE A/i.test(x)), entradas.join(" | ")).toBe(true);
    expect(documento).toMatch(/REF \S+ \\r \\h/);
    expect((await word(abnt({}))).numeracao).not.toContain("A.%1");
  });

  it("no Markdown, o número vai no título", () => {
    const md = (modelo = abnt()) => documentoParaMarkdownComLista(doc(TRABALHO), modelo, {}).texto;
    expect(md()).toMatch(/^## A\.1 Perguntas$/m);
    expect(md()).toMatch(/^### A\.1\.1 Abertas$/m);
    expect(md()).toContain("Ver o Apêndice A.1.");
    expect(md(abnt({}))).toMatch(/^## Perguntas$/m);
  });

  it("no cabeçalho, a seção escrita no nível 1 não toma o lugar do título do apêndice", async () => {
    const blocos: Documento["blocos"] = [titulo(1, "Introdução"), parte("apendice", "Roteiro"), titulo(1, "Perguntas"), { tipo: "quebra" }, p("Outra página.")];
    const modelo = abnt({ ...LIGADAS, "Página › Cabeçalho › título da seção": "sim" });
    const paginas = await lerPdf({ doc: doc(blocos), modelo, typst: documentoParaTypstComLista(doc(blocos), modelo, { titulo: "T" }) });
    const ultima = linhas(paginas.at(-1)!).map((l) => l.texto).join("\n");
    expect(ultima).toMatch(/roteiro/i);
    expect(ultima).not.toMatch(/perguntas/i);
  });
});
