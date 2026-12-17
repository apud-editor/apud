import { describe, expect, it } from "vitest";
import { ehArquivoAberto, mensagemDoErroDeExportar } from "./erro";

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
