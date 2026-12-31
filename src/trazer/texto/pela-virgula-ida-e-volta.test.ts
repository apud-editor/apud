// @vitest-environment jsdom
// Os números "Pela vírgula" no Word (R27e-2): a tabulação decimal, ou o recuo quando ela não acharia a vírgula; e a volta do .docx.

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { normaDaProvaDeCodigo, trabalhoDeCodigo } from "../../../scripts/prova-de-codigo";
import type { Bloco, Tabela, Trecho } from "../../documento/modelo";
import { documentoParaMarkdownComLista } from "../../markdown/com-lista";
import { documentoParaWordComLista } from "../../word/com-lista";
import { abrirArquivo } from "./abrir";

type Celula = string | Trecho[];
const trechos = (c: Celula): Trecho[] => (typeof c === "string" ? (c ? [{ texto: c }] : []) : c);
const f = (formula: string): Trecho[] => [{ formula }];
/** Uma tabela com o nome da linha na primeira coluna e, nas outras, estas; `alinhadas`: as que são "Pela vírgula". */
function tabela(cabecalho: Celula[], linhas: Celula[][], alinhadas: number[] = [1], mais: Partial<Tabela> = {}): Tabela {
  return {
    tipo: "tabela",
    cabecalho: 1,
    linhas: [cabecalho, ...linhas].map((l) => l.map(trechos)),
    alinhamentos: linhas.flatMap((_, l) => alinhadas.map((coluna) => ({ linha: l + 1, coluna, alinhamento: "pela vírgula" as const }))),
    titulo: [{ texto: "Medidas" }],
    fonte: [{ texto: "Os autores." }],
    ...mais,
  };
}
const paraWord = async (blocos: Bloco[], idioma?: string) => {
  const n = normaDaProvaDeCodigo("Times New Roman", []);
  const doc = trabalhoDeCodigo(n, "do LaTeX", blocos);
  if (idioma) doc.dados = { ...doc.dados, idioma };
  const bytes = await documentoParaWordComLista(doc, n.modelo, { csl: n.csl });
  const arquivos = unzipSync(bytes);
  return { doc, n, bytes, arquivos, xml: strFromU8(arquivos["word/document.xml"]), estilos: strFromU8(arquivos["word/styles.xml"]) };
};
/** O parágrafo de cada célula da coluna, no corpo: o estilo, a tabulação e o recuo (em twips) e o lado. */
function coluna(xml: string, qual: number) {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const tbl = [...doc.getElementsByTagName("w:tbl")].find((t) => t.textContent!.includes("Medidas")) ?? doc.getElementsByTagName("w:tbl")[0];
  const linhas = [...tbl.getElementsByTagName("w:tr")].map((tr) => [...tr.children].filter((c) => c.nodeName === "w:tc")).filter((l) => l.length > qual);
  return linhas.map((l) => {
    const p = l[qual].getElementsByTagName("w:pPr")[0];
    const um = (nome: string, atributo: string) => p.getElementsByTagName(nome)[0]?.getAttribute(atributo) ?? undefined;
    const tab = p.getElementsByTagName("w:tab")[0];
    return { estilo: um("w:pStyle", "w:val"), lado: um("w:jc", "w:val"), ...(tab ? { tab: `${tab.getAttribute("w:val")} ${tab.getAttribute("w:pos")}` } : {}), ...(um("w:ind", "w:left") ? { recuo: Number(um("w:ind", "w:left")) } : {}), largura: Number(l[qual].getElementsByTagName("w:tcW")[0]?.getAttribute("w:w")) };
  });
}
const abrir = async (bytes: Uint8Array) => {
  const r = await abrirArquivo("t.docx", bytes, { apoio: [] });
  if ("erro" in r) throw new Error(r.erro);
  return r.trazido.blocos.filter((b): b is Tabela => b.tipo === "tabela");
};

describe("no Word", () => {
  it("a coluna de números comuns usa a tabulação decimal, no mesmo lugar em todas; o traço fica no centro; o cabeçalho, como estava", async () => {
    const { xml, estilos } = await paraWord([tabela(["Ensaio", "2024"], [["A", "0,5"], ["B", "3.168,2"], ["C", "12*"], ["D", "–"]])]);
    const [cabecalho, ...corpo] = coluna(xml, 1);
    expect(cabecalho).toMatchObject({ estilo: "TextoDaTabela", lado: "center" });
    expect(cabecalho.tab).toBeUndefined();
    expect(new Set(corpo.slice(0, 3).map((c) => c.tab)).size).toBe(1);
    expect(corpo[0]).toMatchObject({ estilo: "NumeroDaTabela", lado: "left", tab: expect.stringMatching(/^decimal \d+$/) });
    expect(corpo[3]).toMatchObject({ estilo: "NumeroDaTabela", lado: "center" });
    expect(corpo[3].tab).toBeUndefined();
    // O conjunto fica no meio: "3.168" antes (4 algarismos e um ponto) e ",2" depois, de 12 pt de letra.
    const lugar = Number(corpo[0].tab!.split(" ")[1]) / 20;
    const respiro = 2 * 0.4 * 12;
    expect(lugar).toBeCloseTo((corpo[0].largura / 20 - respiro - 27 - 9) / 2 + 27, 0);
    expect(estilos).toContain('w:styleId="NumeroDaTabela"');
  });

  it("com uma fórmula ou um espaço de milhar, todas as células da coluna usam o recuo, e nenhuma a tabulação", async () => {
    for (const outra of [f("2{,}61 \\times 10^{-1}"), "12 345,6"] as Celula[]) {
      const { xml } = await paraWord([tabela(["Ensaio", "Erro"], [["A", "0,5"], ["B", outra], ["C", "150,25"]])]);
      const corpo = coluna(xml, 1).slice(1);
      expect(corpo.map((c) => c.tab)).toEqual([undefined, undefined, undefined]);
      expect(corpo.every((c) => c.recuo !== undefined && c.lado === "left")).toBe(true);
      // "0" tem dois algarismos a menos que "150": 2 × 6 pt, com a letra de 12.
      expect(corpo[0].recuo! - corpo[2].recuo!).toBeCloseTo(240, -1);
    }
  });

  it("o conjunto que não cabe na coluna fica no centro", async () => {
    const { xml } = await paraWord([tabela(["Ensaio", "Erro"], [["A", "1234567890123,5"], ["B", "0,1234567890123"]], [1], { larguras: [80, 15] })]);
    expect(coluna(xml, 1).slice(1).map((c) => [c.lado, c.tab, c.recuo])).toEqual([["center", undefined, undefined], ["center", undefined, undefined]]);
  });

  it("a tabela sem nenhum sai como antes: sem o estilo novo", async () => {
    const { xml, estilos } = await paraWord([tabela(["Ensaio", "Erro"], [["A", "0,5"]], [])]);
    expect(estilos).not.toContain("NumeroDaTabela");
    expect(coluna(xml, 1)[1]).toMatchObject({ estilo: "TextoDaTabela", lado: "center" });
    expect(xml).not.toContain('w:val="decimal"');
  });
});

describe("a volta do .docx", () => {
  it("o do próprio programa volta “Pela vírgula” nas mesmas células, com a tabulação, com o recuo e no centro", async () => {
    const ida = [
      tabela(["Ensaio", "Erro", "Nota"], [["A", "0,5", "x"], ["B", "–", "y"]]),
      tabela(["Ensaio", "Erro", "Nota"], [["A", "0,5", "7"], ["B", f("2{,}61 \\times 10^{-1}"), "8,5"]], [1, 2]),
    ];
    const { bytes } = await paraWord(ida);
    const volta = await abrir(bytes);
    expect(volta.map((t) => t.alinhamentos)).toEqual(ida.map((t) => t.alinhamentos));
    expect(volta[0].linhas[1][1]).toEqual([{ texto: "0,5" }]);
  });

  it("o de outro programa, com a tabulação decimal, entra com o alinhamento que tinha", async () => {
    const { arquivos } = await paraWord([tabela(["Ensaio", "Erro"], [["A", "0,5"], ["B", "12,25"]])]);
    arquivos["word/document.xml"] = strToU8(strFromU8(arquivos["word/document.xml"]).replaceAll("NumeroDaTabela", "Normal"));
    const [volta] = await abrir(zipSync(arquivos));
    expect(volta.linhas[2][1]).toEqual([{ texto: "12,25" }]);
    expect(volta.alinhamentos).toBeUndefined();
  });
});

it("no Markdown, “Pela vírgula” não muda nada", () => {
  const n = normaDaProvaDeCodigo("Times New Roman", []);
  const texto = (alinhadas: number[]) => documentoParaMarkdownComLista(trabalhoDeCodigo(n, "do LaTeX", [tabela(["Ensaio", "Erro"], [["A", "0,5"], ["B", "12,25"]], alinhadas)]), n.modelo, { csl: n.csl }).texto;
  expect(texto([1])).toBe(texto([]));
});
