// O tamanho da primeira página de um PDF (a ficha catalográfica em PDF, 3h-2).
// Os PDFs são montados aqui, pequenos: um simples, com objetos em claro, e um
// com os objetos dentro de um fluxo comprimido (como os PDFs mais novos).

import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { pareceUmPdf, tamanhoDaPrimeiraPagina } from "./pdf";

const bytes = (texto: string) => new Uint8Array(Buffer.from(texto, "latin1"));

/** Um PDF com os objetos em claro. `objetos` já vêm como "N 0 obj ... endobj". */
const pdf = (...objetos: string[]) => bytes(`%PDF-1.4\n${objetos.join("\n")}\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`);

const catalogo = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj";

describe("o tamanho da primeira página de um PDF", () => {
  it("lê o MediaBox da página (A4 em pontos, arredondado)", async () => {
    const a4 = pdf(catalogo, "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj", "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] >>\nendobj");
    expect(await tamanhoDaPrimeiraPagina(a4)).toEqual({ largura: 595, altura: 842 });
  });

  it("usa o MediaBox herdado do nó de cima, quando a página não tem o dela", async () => {
    const herdado = pdf(catalogo, "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 /MediaBox [0 0 354 213] >>\nendobj", "3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj");
    expect(await tamanhoDaPrimeiraPagina(herdado)).toEqual({ largura: 354, altura: 213 });
  });

  it("usa a primeira página da árvore, e não a de menor número", async () => {
    // O objeto 3 é a segunda página (A4); o 4 é a primeira (uma ficha pequena).
    const duas = pdf(
      catalogo,
      "2 0 obj\n<< /Type /Pages /Kids [4 0 R 3 0 R] /Count 2 >>\nendobj",
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >>\nendobj",
      "4 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 354 213] >>\nendobj",
    );
    expect(await tamanhoDaPrimeiraPagina(duas)).toEqual({ largura: 354, altura: 213 });
  });

  it("desce por mais de um nível de páginas", async () => {
    const fundo = pdf(
      catalogo,
      "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 /MediaBox [0 0 100 100] >>\nendobj",
      "3 0 obj\n<< /Type /Pages /Parent 2 0 R /Kids [4 0 R] /Count 1 >>\nendobj",
      "4 0 obj\n<< /Type /Page /Parent 3 0 R /MediaBox [0 0 420 595] >>\nendobj",
    );
    expect(await tamanhoDaPrimeiraPagina(fundo)).toEqual({ largura: 420, altura: 595 });
  });

  it("troca os lados de uma página girada em 90 graus", async () => {
    const girada = pdf(catalogo, "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj", "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Rotate 90 >>\nendobj");
    expect(await tamanhoDaPrimeiraPagina(girada)).toEqual({ largura: 842, altura: 595 });
  });

  it("lê PDF com os objetos dentro de um fluxo comprimido (ObjStm)", async () => {
    const objetos = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >>"];
    let corpo = "";
    const posicoes: number[] = [];
    for (const o of objetos) {
      posicoes.push(corpo.length);
      corpo += `${o}\n`;
    }
    const cabecalho = objetos.map((_, i) => `${i + 1} ${posicoes[i]}`).join(" ") + "\n";
    const dados = deflateSync(Buffer.from(cabecalho + corpo, "latin1"));
    const inicio = Buffer.from(`%PDF-1.5\n4 0 obj\n<< /Type /ObjStm /N 3 /First ${cabecalho.length} /Filter /FlateDecode /Length ${dados.length} >>\nstream\n`, "latin1");
    const fim = Buffer.from("\nendstream\nendobj\n%%EOF\n", "latin1");
    const arquivo = new Uint8Array(Buffer.concat([inicio, dados, fim]));
    expect(await tamanhoDaPrimeiraPagina(arquivo)).toEqual({ largura: 595, altura: 842 });
  });

  it("sem catálogo legível, usa a primeira página que aparece", async () => {
    const solto = pdf("3 0 obj\n<< /Type /Page /MediaBox [0 0 300 400] >>\nendobj");
    expect(await tamanhoDaPrimeiraPagina(solto)).toEqual({ largura: 300, altura: 400 });
  });

  it("devolve null para o que não é PDF, para PDF sem página e para PDF estragado", async () => {
    expect(await tamanhoDaPrimeiraPagina(bytes("não sou um PDF"))).toBeNull();
    expect(await tamanhoDaPrimeiraPagina(bytes(""))).toBeNull();
    expect(await tamanhoDaPrimeiraPagina(pdf(catalogo))).toBeNull();
    expect(await tamanhoDaPrimeiraPagina(bytes("%PDF-1.4\n1 0 obj\n<< /Type /Catalog"))).toBeNull();
  });

  it("pareceUmPdf olha o cabeçalho", () => {
    expect(pareceUmPdf(bytes("%PDF-1.7\n..."))).toBe(true);
    expect(pareceUmPdf(bytes("\n\n%PDF-1.7\n..."))).toBe(true);
    expect(pareceUmPdf(bytes("PNG"))).toBe(false);
  });
});
