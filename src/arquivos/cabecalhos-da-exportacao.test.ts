import { describe, expect, it } from "vitest";
import { cabecalhosDaExportacao } from "./armazenamento";

describe("o pedido de exportação ao programa (M-54, R6g)", () => {
  it("leva o nome sugerido, e a pasta lembrada quando há", () => {
    expect(cabecalhosDaExportacao("Relato.pdf")).toEqual({ nome: "Relato.pdf" });
    expect(cabecalhosDaExportacao("Relato.pdf", "C:\\Entregas")).toEqual({ nome: "Relato.pdf", pasta: encodeURIComponent("C:\\Entregas") });
  });

  it("nome e pasta com acento ou espaço atravessam sem se estragar (vão codificados)", () => {
    const c = cabecalhosDaExportacao("Relatório de estágio.docx", "C:\\Minhas Entregas\\Faculdade é legal");
    expect(decodeURIComponent(c.nome)).toBe("Relatório de estágio.docx");
    expect(decodeURIComponent(c.pasta)).toBe("C:\\Minhas Entregas\\Faculdade é legal");
    expect(c.nome).toMatch(/^[\x20-\x7e]+$/);
    expect(c.pasta).toMatch(/^[\x20-\x7e]+$/);
  });

  it("uma pasta vazia não vira cabeçalho", () => {
    expect(cabecalhosDaExportacao("a.pdf", "")).toEqual({ nome: "a.pdf" });
  });
});
