import { describe, expect, it } from "vitest";
import { ehArquivoAberto, mensagemDoErroDeExportar, mensagemDoPdfComSenha } from "./erro";

describe("o aviso de erro ao exportar (pendência 5: salvar por cima de um arquivo aberto no Word)", () => {
  const doWindows = new Error("Não consegui salvar o arquivo: o arquivo está aberto em outro programa, como o Word.");

  it("reconhece o arquivo aberto em outro programa", () => {
    expect(ehArquivoAberto(doWindows.message)).toBe(true);
    expect(ehArquivoAberto("o disco está cheio")).toBe(false);
  });

  it("no Word, diz o que fazer: fechar o arquivo no Word e tentar de novo", () => {
    expect(mensagemDoErroDeExportar("docx", doWindows)).toBe("Não consegui salvar o documento do Word: ele está aberto no Word. Feche-o lá e tente de novo.");
  });

  it("no PDF e no PDF/A, nomeia o leitor de PDF; no Markdown, outro programa", () => {
    expect(mensagemDoErroDeExportar("pdf", doWindows)).toContain("aberto no leitor de PDF. Feche-o lá e tente de novo.");
    expect(mensagemDoErroDeExportar("pdfa", doWindows)).toContain("Não consegui salvar o PDF/A");
    expect(mensagemDoErroDeExportar("md", doWindows)).toContain("aberto em outro programa. Feche-o lá e tente de novo.");
  });

  it("outro erro: o que o programa disse, sem repetir o começo", () => {
    expect(mensagemDoErroDeExportar("pdf", new Error("Não consegui salvar o arquivo: o disco está cheio."))).toBe("Não consegui exportar o PDF: o disco está cheio.");
    expect(mensagemDoErroDeExportar("docx", "falhou")).toBe("Não consegui exportar o documento do Word: falhou.");
  });
});

describe("o motor recusa um PDF com senha (R14a)", () => {
  const doMotor =
    "/trabalho.typ:49:79: error: failed to load PDF (the PDF is encrypted or password-protected in @ws/p0:0.0.0/imagens/5-9b4d0a448e905e31.pdf), hints: such PDFs are currently not supported\n/trabalho.typ:8:17: warning: unknown font family: times new roman";
  const geral = "Um PDF usado neste trabalho pede senha para abrir. Troque-o por uma cópia sem senha.";

  it("vira a frase em português", () => {
    expect(mensagemDoPdfComSenha(doMotor)).toBe(geral);
    expect(mensagemDoErroDeExportar("pdf", new Error(doMotor))).toBe(`Não consegui exportar o PDF: ${geral}`);
  });

  it("diz a folha, quando o trabalho mostra qual é", () => {
    const doc = { blocos: [{ tipo: "capa" as const, pdf: "9b4d0a448e905e31" }] };
    expect(mensagemDoPdfComSenha(doMotor, doc)).toBe("O PDF usado em “Capa” pede senha para abrir. Troque-o por uma cópia sem senha.");
  });

  it("o PDF de uma versão nova demais, que nem desenhado entrou, também se diz em português", () => {
    const novo = "/trabalho.typ:9:3: error: the version of the PDF is too high, hints: the current export target is PDF 1.7, while the PDF has version PDF 2.0";
    expect(mensagemDoErroDeExportar("pdf", new Error(novo))).toBe("Não consegui exportar o PDF: Um PDF usado neste trabalho é de uma versão nova demais (PDF 2.0). Salve-o de novo como PDF 1.7 e troque-o.");
  });

  it("os outros erros ficam como estão", () => {
    expect(mensagemDoPdfComSenha("o disco está cheio")).toBeNull();
  });
});
