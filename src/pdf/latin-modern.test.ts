// A Latin Modern, a letra do LaTeX, no PDF, no PDF/A e no Word (R22). O compilador é o do navegador, o mesmo do programa,
// só com as letras que o Apud entrega: o dos outros testes também lê as letras do computador, e passaria por engano num
// computador com o LaTeX instalado.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { strFromU8, unzipSync } from "fflate";
import { createTypstCompiler, initOptions, loadFonts } from "@myriaddreamin/typst.ts";
import { beforeAll, describe, expect, it } from "vitest";
import { carregarNorma, comoNaNorma, documentoDeProva, documentoDoArtigo, PASTA_TESTES } from "../../scripts/prova-lib";
import { trabalhoDeTeste } from "../../scripts/trabalho-de-teste";
import { documentoParaTypstComLista as documentoParaTypst } from "../conversor/com-lista";
import { arquivosDasImagens } from "../conversor/elementos";
import { FONTES_DO_APUD } from "../conversor/motor";
import { PADRAO_DO_PDFA, pdfNoPadrao } from "../conversor/padrao-do-pdf";
import type { Bloco, Documento, Marca, Trecho } from "../documento/modelo";
import { trabalhoParaPdfa } from "../exportar/pdfa";
import { documentoParaWordComLista } from "../word/com-lista";
import { larguraDoTexto } from "../word/largura-do-texto";

const NA_ABNT = { "Texto › fonte": "Latin Modern" };
const NA_APA = { "Texto › fonte": "Latin Modern", "Texto › tamanho": "10 pt" };
const OS_QUATRO = ["LMRoman10-Bold", "LMRoman10-BoldItalic", "LMRoman10-Italic", "LMRoman10-Regular"];

// O trabalho de teste e o artigo não têm negrito com itálico.
const OS_TRES = OS_QUATRO.filter((l) => l !== "LMRoman10-BoldItalic");
// Em 12 pt (R27o-3), o texto sai no desenho de 12; o de 10 fica nas notas, na fonte das figuras e nos elevados.
const COM_O_DE_12 = ["LMRoman10-Bold", "LMRoman10-Regular", "LMRoman12-Bold", "LMRoman12-Italic", "LMRoman12-Regular"];

const casos = [
  { nome: "o trabalho de teste em ABNT", norma: carregarNorma("abnt.txt", NA_ABNT), doc: trabalhoDeTeste().documento, letra: "12pt", estilos: COM_O_DE_12 },
  { nome: "o documento de prova em APA", norma: carregarNorma("apa.txt", NA_APA), doc: documentoDeProva().documento, letra: "10pt", estilos: OS_QUATRO },
  { nome: "o artigo em APA", norma: carregarNorma("apa.txt", NA_APA), doc: documentoDoArtigo(join(PASTA_TESTES, "artigos", "revista-apa")).documento, letra: "10pt", estilos: OS_TRES },
].map((c) => ({ ...c, doc: comoNaNorma(c.doc, c.norma.modelo) }));

/** As letras de dentro do PDF, sem o prefixo do pedaço ("ABCDEF+"). */
const letrasDoPdf = (pdf: Uint8Array): string[] => [...new Set([...Buffer.from(pdf).toString("latin1").matchAll(/\/BaseFont ?\/(?:[A-Z]{6}\+)?([^\s/>]+)/g)].map((m) => m[1].replace(/-Identity-H$/, "")))].sort();

describe("a Latin Modern no PDF, só com as letras que vêm com o programa", () => {
  const compilador = createTypstCompiler();
  beforeAll(async () => {
    await compilador.init({
      getModule: () => ({ module_or_path: readFileSync("node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm") }) as unknown as WebAssembly.Module,
      beforeBuild: [initOptions.disableDefaultFontAssets(), loadFonts(FONTES_DO_APUD.map((n) => new Uint8Array(readFileSync(`public/fontes/${n}`))))],
    });
  }, 60_000);

  const pdf = async (typst: string): Promise<Uint8Array> => {
    compilador.addSource("/trabalho.typ", typst);
    const r = await compilador.compile({ mainFilePath: "/trabalho.typ", format: 1, diagnostics: "unix" });
    expect(r.diagnostics?.filter((d) => /unknown font/.test(String(d))) ?? []).toEqual([]);
    return r.result as Uint8Array;
  };
  const imagens = (doc: Documento, modelo: (typeof casos)[number]["norma"]["modelo"]) => {
    for (const a of arquivosDasImagens(doc, modelo)) compilador.mapShadow(a.caminho, a.dados);
  };

  it("sai nos quatro estilos, com acentos, aspas e o ordinal, sem outra letra", async () => {
    expect(letrasDoPdf(await pdf('#set text(font: ("Latin Modern Roman", "Liberation Serif"))\nAção “útil” – 2.ª, n.º 3 *ênfase* _ênfase_ *_ênfase_*'))).toEqual(OS_QUATRO);
  });

  it("o que ela não tem sai na Liberation Serif: nada some", async () => {
    expect(letrasDoPdf(await pdf('#set text(font: ("Latin Modern Roman", "Liberation Serif"))\nÇão α ≤ β ≥ γ ≠ H₂O'))).toEqual(["LMRoman10-Regular", "LiberationSerif"]);
  });

  it.each(casos)("$nome sai só com ela, no PDF e no PDF/A", async ({ doc, norma, letra, estilos }) => {
    imagens(doc, norma.modelo);
    const typst = documentoParaTypst(doc, norma.modelo, { titulo: "Trabalho", csl: norma.csl });
    expect(typst).toContain(`font: ("Latin Modern Roman${letra === "12pt" ? " 12" : ""}", "Liberation Serif"), size: ${letra}`);
    // A capa, os títulos, as notas, as legendas, as referências e o número da página: nenhum fica em outra letra.
    expect(letrasDoPdf(await pdf(typst))).toEqual(estilos);

    const t = trabalhoParaPdfa(doc, norma.modelo);
    imagens(t.doc, t.modelo);
    compilador.addSource("/trabalho.typ", documentoParaTypst(t.doc, t.modelo, { titulo: "Trabalho", csl: norma.csl, paraPdfa: true }));
    const r = pdfNoPadrao(compilador, "/trabalho.typ", PADRAO_DO_PDFA);
    expect(r.diagnostics).toBeUndefined();
    expect(letrasDoPdf(r.result!)).toEqual(estilos);
  }, 120_000);

  // R27o-3: o desenho de cada pedaço. Cada trabalho tem só um pedaço do assunto, para a letra dele aparecer sozinha na lista.
  const p = (...trechos: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos });
  const t = (texto: string, ...marcas: Marca[]): Trecho => ({ texto, ...(marcas.length ? { marcas } : {}) });
  const TEXTO = p(t("Texto."));
  const LETRA = { "Texto › fonte": "Latin Modern" };
  const pedacos: [nome: string, blocos: Bloco[], ajustes: Record<string, string>, letras: string[]][] = [
    ["em 12 pt, o desenho de 12", [TEXTO], {}, ["LMRoman12-Regular"]],
    ["em 11 pt, também", [TEXTO], { "Texto › tamanho": "11 pt" }, ["LMRoman12-Regular"]],
    ["em 10 pt, o de 10", [TEXTO], { "Texto › tamanho": "10 pt" }, ["LMRoman10-Regular"]],
    ["o negrito com itálico, que só existe em 10", [p(t("Texto e "), t("os dois", "negrito", "italico"))], {}, ["LMRoman10-BoldItalic", "LMRoman12-Regular"]],
    ["o elevado, em 10", [p(t("m"), t("2", "sobrescrito"))], {}, ["LMRoman10-Regular", "LMRoman12-Regular"]],
    ["o subscrito, em 10", [p(t("H"), t("2", "subscrito"), t("O"))], {}, ["LMRoman10-Regular", "LMRoman12-Regular"]],
    ["o elevado em negrito, em 10", [p(t("m"), t("2", "negrito", "sobrescrito"))], {}, ["LMRoman10-Bold", "LMRoman12-Regular"]],
    ["a citação longa de 10 pt", [{ tipo: "citacaoLonga", paragrafos: [[t("Um trecho citado.")]] } as Bloco], {}, ["LMRoman10-Regular"]],
    ["um parágrafo só, em 9 pt", [TEXTO, { ...p(t("Menor.")), excecoes: { tamanho: "9 pt" } } as Bloco], {}, ["LMRoman10-Regular", "LMRoman12-Regular"]],
    ["o título com itálico dentro do negrito", [{ tipo: "titulo", nivel: 1, trechos: [t("Um "), t("caso", "italico")] } as Bloco, TEXTO], {}, ["LMRoman10-BoldItalic", "LMRoman12-Bold", "LMRoman12-Regular"]],
    ["o título na sem serifa, com o texto na Roman", [{ tipo: "titulo", nivel: 1, trechos: [t("Um título")] } as Bloco, TEXTO], { "Títulos › Nível 1 › fonte": "Latin Modern Sans" }, ["LMRoman12-Regular", "LMSans10-Bold"]],
    ["o título com um elevado, na sem serifa", [{ tipo: "titulo", nivel: 1, trechos: [t("Em m"), t("2", "sobrescrito")] } as Bloco, TEXTO], { "Títulos › Nível 1 › fonte": "Latin Modern Sans" }, ["LMRoman12-Regular", "LMSans10-Bold"]],
    ["o título com o tamanho dele, de 10 pt", [{ tipo: "titulo", nivel: 1, trechos: [t("Um título")], excecoes: { tamanho: "10 pt" } } as Bloco, TEXTO], {}, ["LMRoman10-Bold", "LMRoman12-Regular"]],
  ];
  it.each(pedacos)("%s", async (_, blocos, ajustes, letras) => {
    const norma = carregarNorma("abnt.txt", { ...LETRA, ...ajustes });
    const doc: Documento = { ...comoNaNorma(trabalhoDeTeste().documento, norma.modelo), blocos };
    const typst = documentoParaTypst(doc, norma.modelo, { titulo: "Trabalho", csl: norma.csl }).replace(/\n  foreground: [^\n]*/, "");
    expect(letrasDoPdf(await pdf(typst))).toEqual(letras);
  }, 60_000);

  it("o número das linhas de um algoritmo, que é pequeno, usa o desenho de 10; nas outras letras, nada muda", async () => {
    const algoritmo = { tipo: "algoritmo", titulo: [t("Busca")], fonte: [], linhas: [{ nivel: 0, trechos: [t("leia x")] }] } as Bloco;
    const numeros = (ajustes: Record<string, string>) => {
      const norma = carregarNorma("abnt.txt", ajustes);
      return documentoParaTypst({ ...comoNaNorma(trabalhoDeTeste().documento, norma.modelo), blocos: [algoritmo] }, norma.modelo, { titulo: "Trabalho", csl: norma.csl }).split("\n").find((l) => l.startsWith("#let apud-numeros-dos-passos"))!;
    };
    expect(numeros(LETRA)).toContain('fill: luma(40%), font: ("Latin Modern Roman"');
    expect(numeros({})).toContain("fill: luma(40%), top-edge");
  });

  it("com o texto noutra letra, só os títulos na Latin Modern Sans, também no sumário e no título sem número, no PDF e no PDF/A", async () => {
    const norma = carregarNorma("abnt.txt", { "Texto › fonte": "Arial", "Títulos › Nível 1 › fonte": "Latin Modern Sans", "Abertura › Peças › Título › fonte": "Latin Modern Sans" });
    const doc = comoNaNorma(trabalhoDeTeste().documento, norma.modelo);
    imagens(doc, norma.modelo);
    const typst = documentoParaTypst(doc, norma.modelo, { titulo: "Trabalho", csl: norma.csl });
    expect(typst).toContain(`#show heading.where(level: 1): set text(font: ("Latin Modern Sans", "Liberation Serif"))`);
    expect(typst).not.toContain("heading.where(level: 2): set text(font");
    expect(typst).not.toContain("supplement");
    expect(letrasDoPdf(await pdf(typst))).toEqual(["LMSans10-Bold", "LMSans10-Regular", "LiberationSans", "LiberationSans-Bold", "LiberationSans-Italic"]);
    const a = trabalhoParaPdfa(doc, norma.modelo);
    imagens(a.doc, a.modelo);
    compilador.addSource("/trabalho.typ", documentoParaTypst(a.doc, a.modelo, { titulo: "Trabalho", csl: norma.csl, paraPdfa: true }));
    expect(pdfNoPadrao(compilador, "/trabalho.typ", PADRAO_DO_PDFA).diagnostics).toBeUndefined();
  }, 120_000);

  it("só os títulos sem número com letra própria: eles levam a marca, e o sumário os acha por ela", async () => {
    const norma = carregarNorma("abnt.txt", { "Títulos › Nível 1 › Título sem número › fonte": "Latin Modern Sans" });
    const typst = documentoParaTypst(comoNaNorma(trabalhoDeTeste().documento, norma.modelo), norma.modelo, { titulo: "Trabalho", csl: norma.csl });
    expect(typst).toContain(`#show heading.where(supplement: [apud-sem-numero]): set text(font: ("Latin Modern Sans", "Liberation Serif"))`);
    expect(typst).toMatch(/heading\(level: 1, numbering: none, outlined: true, supplement: \[apud-sem-numero\]\)\[Referências\]|supplement: \[apud-sem-numero\]\)\[REFERÊNCIAS\]/);
    expect(typst).toContain("let letra(x) = if it.element.supplement == [apud-sem-numero]");
  });
});

describe("a Latin Modern no Word", () => {
  it.each(casos)("$nome leva o nome que o Word conhece e a letra que fica no lugar dela", async ({ doc, norma }) => {
    const arquivos = unzipSync(await documentoParaWordComLista(doc, norma.modelo, { csl: norma.csl }));
    const tabela = strFromU8(arquivos["word/fontTable.xml"]);
    expect(tabela).toMatch(/<w:fonts\b[^>]*[^/]><w:font w:name="LM Roman 10"><w:altName w:val="Times New Roman"\/><w:panose1 w:val="02020603050405020304"\/><w:charset w:val="00"\/><w:family w:val="roman"\/><w:pitch w:val="variable"\/><\/w:font><\/w:fonts>$/);
    // O nome da tela e o do Typst não aparecem em nenhuma parte do arquivo como letra.
    const letras = new Set(Object.entries(arquivos).flatMap(([nome, b]) => (nome.endsWith(".xml") ? [...strFromU8(b).matchAll(/w:(?:ascii|hAnsi|cs|eastAsia)="([^"]*)"/g)].map((m) => m[1]) : [])));
    expect([...letras]).toEqual(["LM Roman 10"]);
  });

  it("a letra dos títulos e a da capa vão nos estilos e na tabela de letras, com a substituta sem serifa (R27o-3)", async () => {
    const norma = carregarNorma("abnt.txt", { "Títulos › Nível 1 › fonte": "Latin Modern Sans", "Títulos › Nível 1 › Título sem número › fonte": "Georgia", "Abertura › Peças › Título › fonte": "Latin Modern Sans" });
    const arquivos = unzipSync(await documentoParaWordComLista(comoNaNorma(trabalhoDeTeste().documento, norma.modelo), norma.modelo, { csl: norma.csl }));
    const ler = (nome: string) => strFromU8(arquivos[nome]);
    expect(ler("word/fontTable.xml")).toContain(`<w:font w:name="LM Sans 10"><w:altName w:val="Arial"/><w:panose1 w:val="020B0604020202020204"/><w:charset w:val="00"/><w:family w:val="swiss"/>`);
    const estilo = (id: string) => ler("word/styles.xml").match(new RegExp(`<w:style [^>]*w:styleId="${id}"[\\s\\S]*?</w:style>`))![0];
    for (const id of ["Heading1", "TOC1"]) expect(estilo(id), id).toContain('w:ascii="LM Sans 10"');
    for (const id of ["Heading2", "TOC2"]) expect(estilo(id), id).not.toContain("w:ascii=");
    expect(estilo("TituloSemNumero")).toContain('w:ascii="Georgia"');
    // No sumário, REFERÊNCIAS tem a letra dos títulos sem número, e não a do nível 1.
    const documento = ler("word/document.xml");
    const entrada = [...documento.matchAll(/<w:p>(?:(?!<\/w:p>)[\s\S])*?<w:pStyle w:val="TOC1"\/>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g)].map((m) => m[0]);
    expect(entrada.filter((e) => e.includes('w:ascii="Georgia"')).length).toBeGreaterThan(0);
    expect(entrada.filter((e) => !e.includes('w:ascii="Georgia"')).length).toBeGreaterThan(0);
    // O título da capa.
    expect(documento).toContain('w:ascii="LM Sans 10"');
  });

  it("com as outras letras, a tabela de letras do arquivo fica como era", async () => {
    const norma = carregarNorma("abnt.txt");
    const arquivos = unzipSync(await documentoParaWordComLista(comoNaNorma(trabalhoDeTeste().documento, norma.modelo), norma.modelo, { csl: norma.csl }));
    expect(strFromU8(arquivos["word/fontTable.xml"])).not.toContain("<w:font ");
  });

  /** As larguras das letras de um arquivo .otf, pelas tabelas `cmap` (formato 4), `hhea` e `hmtx`. */
  function largurasDoArquivo(arquivo: string): (letra: string) => number {
    const b = readFileSync(`public/fontes/${arquivo}`);
    const tabela = (nome: string) => {
      for (let o = 12; ; o += 16) if (b.toString("latin1", o, o + 4) === nome) return b.readUInt32BE(o + 8);
    };
    const [cmap, hhea, hmtx] = ["cmap", "hhea", "hmtx"].map(tabela);
    const quantas = b.readUInt16BE(hhea + 34);
    const sub = Array.from({ length: b.readUInt16BE(cmap + 2) }, (_, i) => cmap + b.readUInt32BE(cmap + 4 + i * 8 + 4)).find((o) => b.readUInt16BE(o) === 4)!;
    const x2 = b.readUInt16BE(sub + 6);
    return (letra) => {
      const c = letra.codePointAt(0)!;
      for (let i = 0; i < x2; i += 2) {
        if (b.readUInt16BE(sub + 14 + i) < c) continue;
        const comeco = b.readUInt16BE(sub + 16 + x2 + i);
        const delta = b.readUInt16BE(sub + 16 + 2 * x2 + i);
        const onde = sub + 16 + 3 * x2 + i;
        const desvio = b.readUInt16BE(onde);
        const g = desvio ? b.readUInt16BE(onde + desvio + 2 * (c - comeco)) : c;
        return b.readUInt16BE(hmtx + 4 * Math.min((g + delta) & 0xffff, quantas - 1));
      }
      throw new Error(`o arquivo não tem ${letra}`);
    };
  }

  it("mede com as larguras do arquivo, no normal e no negrito", () => {
    const letras = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,:;-–—()%/"];
    for (const [arquivo, negrito] of [["lmroman10-regular.otf", false], ["lmroman10-bold.otf", true], ["lmsans10-regular.otf", false], ["lmsans10-bold.otf", true]] as const) {
      const doArquivo = largurasDoArquivo(arquivo);
      const letra = arquivo.startsWith("lmsans") ? "Latin Modern Sans" : "Latin Modern";
      expect(letras.map((l) => [l, Math.round(larguraDoTexto(l, letra, 1000, negrito))])).toEqual(letras.map((l) => [l, doArquivo(l)]));
    }
    expect(larguraDoTexto("Figura 10 – ", "Latin Modern", 12)).toBeGreaterThan(larguraDoTexto("Figura 10 – ", "Times New Roman", 12));
  });
});
