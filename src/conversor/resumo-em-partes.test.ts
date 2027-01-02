// @vitest-environment jsdom
// O resumo em partes (R27o-8, item 61): cada parágrafo sai no seu, no PDF, no Word e no Markdown, com o nome da parte em negrito
// escrito pela pessoa; a ida e volta pelo Word e pelo Markdown guarda os parágrafos, e o de um parágrafo sai como sempre.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { lerPdf, linhas } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { contarTrabalho } from "../documento/contagem";
import { comAbertura, comTexto } from "../documento/lista";
import { documentoVazio, type Documento, type Resumo, type TrechoDoResumo } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { notaDoResumoEmPartes } from "../telas/abertura";
import { abrirArquivo } from "../trazer/texto/abrir";
import { documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista } from "./com-lista";

const parte = (nome: string, texto: string): TrechoDoResumo[] => [{ texto: `${nome}:`, marcas: ["negrito"] }, { texto: ` ${texto}` }];
const PARTES = [parte("Objetivo", "medir o acolhimento."), [...parte("Métodos", "a conta "), { formula: "x^2" }, { texto: " em duas escolas." }], parte("Conclusão", "o acolhimento ajuda.")];
const resumo = (paragrafos: TrechoDoResumo[][], palavrasChave = ["cuidado", "escola"]): Resumo => ({ tipo: "resumo", idioma: "pt-BR", paragrafos, palavrasChave });
const trabalho = (r: Resumo, tipo: "artigo" | "tcc" = "artigo"): Documento => {
  const base = documentoVazio();
  return comAbertura(comTexto({ ...base, dados: { ...base.dados, tipo, titulo: "O cuidado", autores: ["Maria da Silva"] } }, [{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] }, { tipo: "paragrafo", trechos: [{ texto: "A primeira frase." }] }]), [r]);
};
const abnt = carregarNorma("abnt.txt", {});
const apa = carregarNorma("apa.txt", {});
type Norma = typeof abnt;
const typst = (d: Documento, n: Norma) => documentoParaTypstComLista(d, n.modelo, { titulo: "O cuidado", csl: n.csl });
const word = (d: Documento, n: Norma) => documentoParaWordComLista(d, n.modelo, { csl: n.csl });
const paragrafosDoWord = (b: Uint8Array) => (strFromU8(unzipSync(b)["word/document.xml"]).match(/<w:p[ >].*?<\/w:p>/gs) ?? []).map((p) => ({ xml: p, texto: [...p.matchAll(/<w:t[^>]*>([^<]*)/g)].map((m) => m[1]).join("") }));

describe("o resumo em partes", () => {
  it("no PDF, cada parte começa uma linha, na mesma distância das outras linhas do resumo", async () => {
    for (const n of [abnt, apa]) {
      const ls = linhas((await lerPdf({ doc: trabalho(resumo(PARTES)), modelo: n.modelo, typst: typst(trabalho(resumo(PARTES)), n) }))[0]);
      const [o, m, c] = ["Objetivo:", "Métodos:", "Conclusão:"].map((t) => ls.find((l) => l.texto.startsWith(t))!);
      expect([o, m, c].every(Boolean)).toBe(true);
      expect(Math.abs(o.y - m.y)).toBeCloseTo(Math.abs(m.y - c.y), 0);
      expect(new Set([o.x, m.x, c.x].map(Math.round)).size).toBe(1);
    }
  });

  it("no Word, um parágrafo para cada parte, com a mesma forma", async () => {
    const ps = paragrafosDoWord(await word(trabalho(resumo(PARTES)), abnt));
    const partes = ["Objetivo:", "Métodos:", "Conclusão:"].map((t) => ps.find((p) => p.texto.startsWith(t))!);
    expect(partes.every(Boolean)).toBe(true);
    const forma = (x: string) => /<w:pPr>.*?<\/w:pPr>/s.exec(x)?.[0];
    expect(new Set(partes.map((p) => forma(p.xml))).size).toBe(1);
    expect(partes[0].xml).toMatch(/<w:b\/>.*?Objetivo:/s);
  });

  it("sem palavras-chave, o espaço do fim vem só depois da última parte", async () => {
    const doc = trabalho(resumo(PARTES, []));
    const ls = linhas((await lerPdf({ doc, modelo: abnt.modelo, typst: typst(doc, abnt) }))[0]);
    const y = (t: string) => ls.find((l) => l.texto.startsWith(t))!.y;
    expect(Math.abs(y("Objetivo:") - y("Métodos:"))).toBeCloseTo(Math.abs(y("Métodos:") - y("Conclusão:")), 0);
    const depois = paragrafosDoWord(await word(doc, abnt)).filter((p) => /^(Objetivo|Métodos|Conclusão):/.test(p.texto)).map((p) => /w:after="(\d+)"/.exec(p.xml)?.[1]);
    expect(depois.slice(0, 2)).toEqual([undefined, undefined]);
    expect(Number(depois[2])).toBeGreaterThan(0);
  });

  it("vai e volta pelo Word e pelo Markdown com os mesmos parágrafos", async () => {
    const doc = trabalho(resumo(PARTES));
    const texto = (r?: { tipo: string }) => (r as Resumo | undefined)?.paragrafos.map((p) => p.map((t) => ("formula" in t ? `$${t.formula.replace("{2}", "2")}$` : t.marcas?.includes("negrito") ? `**${t.texto}**` : t.texto)).join(""));
    const arquivos: [string, Uint8Array][] = [["t.docx", await word(doc, abnt)], ["t.md", new TextEncoder().encode(documentoParaMarkdownComLista(doc, abnt.modelo, { csl: abnt.csl }).texto)]];
    for (const [nome, bytes] of arquivos) {
      const r = await abrirArquivo(nome, bytes, { apoio: [] });
      if ("erro" in r) throw new Error(r.erro);
      expect(texto(r.trazido.abertura.find((b) => b.tipo === "resumo")), nome).toEqual(texto(resumo(PARTES)));
    }
  });

  it("o nome da parte sozinho numa linha em negrito não vira o título do resumo; o título, com ou sem partes, continua título", async () => {
    const abrir = async (md: string) => {
      const r = await abrirArquivo("t.md", new TextEncoder().encode(md), { apoio: [] });
      if ("erro" in r) throw new Error(r.erro);
      const b = r.trazido.abertura.find((x): x is Resumo => x.tipo === "resumo");
      return [b?.titulo, b?.paragrafos.length];
    };
    const fim = "**Keywords:** care.\n\n# Introdução\n\nTexto.\n";
    expect(await abrir(`# Abstract\n\n**Objective**\n\nTo measure.\n\n**Methods**\n\nTwo schools.\n\n${fim}`)).toEqual([undefined, 4]);
    expect(await abrir(`# Abstract\n\n**The care**\n\nTo measure.\n\n${fim}`)).toEqual(["The care", 1]);
    expect(await abrir(`# Abstract\n\n**The care**\n\n**Objective**\n\nTo measure.\n\n**Methods**\n\nTwo schools.\n\n${fim}`)).toEqual(["The care", 4]);
    // O título e um parágrafo comum antes do nome de uma parte; e um nome de parte sozinho, sem outro.
    expect(await abrir(`# Abstract\n\n**The care in two public schools**\n\nTo measure.\n\n**Methods**\n\nTwo schools.\n\n${fim}`)).toEqual(["The care in two public schools", 3]);
    expect(await abrir(`# Abstract\n\n**Objective**\n\nTo measure.\n\n${fim}`)).toEqual([undefined, 2]);
  });

  it("a contagem soma as partes sem colar a última palavra de uma na primeira da outra", () => {
    const conta = (r: Resumo) =>
      contarTrabalho({ abertura: { blocos: [r] }, blocos: [], titulo: "", citacao: () => ({ corpo: "" }), referenciaCruzada: () => "", rotuloDoResumo: () => "Resumo", referencias: null }).linhas.find((l) => l.id === "resumo-0")!.palavras;
    expect(conta(resumo([[{ texto: "um dois" }], [{ texto: "três" }]]))).toBe(3);
  });

  it("a nota discreta aparece só com mais de um parágrafo, num modelo que pede um só", () => {
    const nota = (r: Resumo, n: Norma, nome: string) => notaDoResumoEmPartes(r, n.modelo, nome);
    expect(nota(resumo(PARTES), abnt, "ABNT")).toBe("A ABNT pede o resumo num parágrafo só: sai no PDF do jeito que você escreveu.");
    expect(nota(resumo(PARTES.slice(0, 1)), abnt, "ABNT")).toBeNull();
    expect(nota(resumo(PARTES), apa, "APA")).toBeNull();
  });
});
