// O PDF/A pelo compilador do navegador (6e): o mesmo compilador que o programa
// usa (o typst.ts em wasm), ligado aqui dentro do Node. Confere que a escolha do
// padrão chega ao PDF e que o PDF comum não muda. É o teste que avisa se uma
// versão nova do typst.ts mexer no caminho por dentro (compiler.snapshot e set_pdf_opts).

import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { createTypstCompiler, initOptions, loadFonts } from "@myriaddreamin/typst.ts";
import { pdfDeProva } from "../pdf/pdf-de-prova";
import { mensagensDoErro, PADRAO_DO_PDFA, pdfNoPadrao } from "./padrao-do-pdf";

const compilador = createTypstCompiler();

beforeAll(async () => {
  const fontes = ["LiberationSerif-Regular.ttf", "LiberationSerif-Bold.ttf"].map((n) => new Uint8Array(readFileSync(`public/fontes/${n}`)));
  await compilador.init({
    getModule: () => ({ module_or_path: readFileSync("node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm") }) as unknown as WebAssembly.Module,
    beforeBuild: [initOptions.disableDefaultFontAssets(), loadFonts(fontes)],
  });
}, 60_000);

const comoTexto = (pdf: Uint8Array) => Buffer.from(pdf).toString("latin1");

const TRABALHO = `#set document(title: "Onde fica o sujeito", author: ("Ana Souza", "Rui Prado"))
#set text(font: "Liberation Serif")
= Introdução
Texto do trabalho.`;

describe("o padrão do PDF no compilador do navegador", () => {
  it("o PDF/A sai com a marca do padrão, o título e os autores", () => {
    compilador.addSource("/pdfa.typ", TRABALHO);
    const r = pdfNoPadrao(compilador, "/pdfa.typ", PADRAO_DO_PDFA);
    expect(r.result).toBeInstanceOf(Uint8Array);
    const texto = comoTexto(r.result!);
    expect(texto).toMatch(/pdfaid:part>2</);
    expect(texto).toMatch(/pdfaid:conformance>B</);
    expect(texto).toContain("Onde fica o sujeito");
    expect(texto).toContain("Ana Souza");
    expect(texto).toContain("Rui Prado");
  }, 60_000);

  it("o PDF comum não leva a marca do PDF/A", async () => {
    compilador.addSource("/comum.typ", TRABALHO);
    const r = await compilador.compile({ mainFilePath: "/comum.typ", format: 1, diagnostics: "unix" });
    expect(r.result).toBeInstanceOf(Uint8Array);
    expect(comoTexto(r.result!)).not.toContain("pdfaid");
  }, 60_000);

  it("a escolha vale só para a montagem dela: o PDF comum depois do PDF/A segue sem a marca", async () => {
    compilador.addSource("/seguido.typ", TRABALHO);
    pdfNoPadrao(compilador, "/seguido.typ", PADRAO_DO_PDFA);
    const r = await compilador.compile({ mainFilePath: "/seguido.typ", format: 1, diagnostics: "unix" });
    expect(comoTexto(r.result!)).not.toContain("pdfaid");
  }, 60_000);

  it("um PDF usado como imagem passa no PDF comum e não passa no PDF/A: o Apud o tira antes (semPdfsComoImagem)", async () => {
    compilador.addSource("/com-pdf.typ", `#image("/imagens/0-capa.pdf", width: 5cm)`);
    compilador.mapShadow("/imagens/0-capa.pdf", pdfDeProva({ paginas: [[{ texto: "CAPA EM PDF", tamanho: 30 }]] }));
    const comum = await compilador.compile({ mainFilePath: "/com-pdf.typ", format: 1, diagnostics: "unix" });
    expect(comum.result).toBeInstanceOf(Uint8Array);
    const r = pdfNoPadrao(compilador, "/com-pdf.typ", PADRAO_DO_PDFA);
    expect(r.result).toBeFalsy();
    expect(JSON.stringify(r.diagnostics)).toContain("embedding PDFs is currently not supported");
  }, 60_000);
});

describe("as mensagens do erro do compilador", () => {
  it("fica só a frase, sem o formato interno em volta", () => {
    const bruto = new Error('[SourceDiagnostic { severity: Error, span: DiagSpan { span: Span(1) }, message: "embedding PDFs is currently not supported in this export mode", trace: [], hints: ["try converting"] }, SourceDiagnostic { message: "outra \\"frase\\"" }]');
    expect(mensagensDoErro(bruto)).toEqual(["embedding PDFs is currently not supported in this export mode", 'outra "frase"']);
  });
  it("um erro sem esse formato vai inteiro", () => {
    expect(mensagensDoErro(new Error("memória esgotada"))).toEqual(["memória esgotada"]);
    expect(mensagensDoErro("falhou")).toEqual(["falhou"]);
  });
});
