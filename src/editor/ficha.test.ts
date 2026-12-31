// Pôr a ficha catalográfica: imagem ou PDF (etapa 3h-2). Só a ficha aceita PDF;
// a figura do texto continua só com imagens.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Pdfjs } from "../pdf/leitor";
import { ehArquivoPdf, ImagemRecusada, LIMITE_DA_FICHA_EM_PDF, lerFichaDoArquivo, TIPOS_ACEITOS, TIPOS_DA_FICHA, tipoDoFormato, enderecoDaImagem } from "./imagens";

const A4 = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n";

describe("os tipos de arquivo aceitos", () => {
  it("o PDF tem o tipo certo; a ficha o aceita, e a logo, não", () => {
    expect(tipoDoFormato("pdf")).toBe("application/pdf");
    expect(TIPOS_ACEITOS).not.toContain("pdf");
    expect(TIPOS_ACEITOS).not.toContain("image/pdf");
    expect(TIPOS_DA_FICHA).toBe(`${TIPOS_ACEITOS},application/pdf`);
    expect(enderecoDaImagem({ id: "x", formato: "pdf", dados: "JVBERi0=" })).toBe("data:application/pdf;base64,JVBERi0=");
  });

  it("reconhece o PDF pelo tipo ou pelo nome", () => {
    expect(ehArquivoPdf("application/pdf", "x")).toBe(true);
    expect(ehArquivoPdf("", "FICHA.PDF")).toBe(true);
    expect(ehArquivoPdf("image/png", "ficha.png")).toBe(false);
  });
});

describe("ler a ficha do arquivo", () => {
  it("o PDF guarda o tamanho da primeira página (para a ficha em A4 ser reconhecida como página inteira)", async () => {
    const ficha = await lerFichaDoArquivo(new File([A4], "ficha.pdf", { type: "application/pdf" }));
    expect(ficha).toMatchObject({ formato: "pdf", nome: "ficha.pdf", largura: 595, altura: 842 });
    expect(Buffer.from(ficha.dados, "base64").toString("latin1")).toBe(A4);
    expect(ficha.id).toMatch(/^[0-9a-f]{16}$/);
  });

  it("um PDF cujo tamanho não dá para ler fica sem o tamanho, e não é recusado", async () => {
    const ficha = await lerFichaDoArquivo(new File(["%PDF-1.4\nsó um cabeçalho\n%%EOF"], "ficha.pdf", { type: "application/pdf" }));
    expect(ficha).toMatchObject({ formato: "pdf", nome: "ficha.pdf" });
    expect(ficha.largura).toBeUndefined();
  });

  it("recusa o que não parece um PDF, com a mensagem em português", async () => {
    await expect(lerFichaDoArquivo(new File(["isto é um texto"], "ficha.pdf", { type: "application/pdf" }))).rejects.toThrow(ImagemRecusada);
    await expect(lerFichaDoArquivo(new File(["isto é um texto"], "ficha.pdf", { type: "application/pdf" }))).rejects.toThrow(/não parece um PDF/);
  });

  it("recusa o PDF de mais de 10 MB", async () => {
    const grande = new File([new Uint8Array(LIMITE_DA_FICHA_EM_PDF + 1)], "ficha.pdf", { type: "application/pdf" });
    await expect(lerFichaDoArquivo(grande)).rejects.toThrow(/grande demais/);
  });
});

describe("o PDF que pede senha para abrir (R14a)", () => {
  // A versão "legacy" do pdf.js roda no Node.
  const carregar = () => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>;
  const pdf = (nome: string) => new File([new Uint8Array(readFileSync(`testes/pdfs/${nome}`))], nome, { type: "application/pdf" });

  it("é recusado na escolha, com a frase", async () => {
    for (const folhaPronta of [false, true]) {
      await expect(lerFichaDoArquivo(pdf("com-senha.pdf"), folhaPronta, carregar)).rejects.toThrow(
        new ImagemRecusada("Este PDF pede senha para abrir. Salve uma cópia sem senha e escolha de novo."),
      );
    }
  });

  it("o que só proíbe copiar e imprimir abre sem senha e é aceito", async () => {
    await expect(lerFichaDoArquivo(pdf("so-proibe-copiar.pdf"), true, carregar)).resolves.toMatchObject({ formato: "pdf", nome: "so-proibe-copiar.pdf" });
  });

  it("se o leitor falhar por outra causa, segue como antes", async () => {
    await expect(lerFichaDoArquivo(pdf("com-senha.pdf"), true, () => Promise.reject(new Error("sem leitor")))).resolves.toMatchObject({ formato: "pdf" });
  });
});
