// 6b-1c: a primeira página de um PDF desenhada numa imagem PNG, a 300 ppp, no
// Node (o pdf.js "legacy" e a tela do @napi-rs/canvas; no programa, o mesmo
// código roda num worker, desenho-no-navegador.ts).

import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { describe, expect, it } from "vitest";
import { escalaDoDesenho, LARGURA_DA_MINIATURA, PIXELS_NO_MAXIMO } from "./desenho";
import { desenharNoNode } from "./desenho-no-node";
import { pdfDeProva } from "./pdf-de-prova";
import { tamanhoNoArquivo } from "../word/imagens";

/** Os pixels de um PNG, decodificados pela tela do Node, para ver se a página tem tinta. */
async function pixelsEscuros(png: Uint8Array): Promise<number> {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const imagem = await loadImage(Buffer.from(png));
  const tela = createCanvas(imagem.width, imagem.height);
  const ctx = tela.getContext("2d");
  ctx.drawImage(imagem, 0, 0);
  const { data } = ctx.getImageData(0, 0, imagem.width, imagem.height);
  let escuros = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i] < 128 && data[i + 1] < 128 && data[i + 2] < 128) escuros++;
  return escuros;
}

describe("desenhar a primeira página de um PDF", () => {
  it("uma ficha feita pelo Typst (fontes embutidas): A4 a 300 ppp, com o texto", async () => {
    const compilador = NodeCompiler.create({ fontArgs: [{ fontPaths: [join(import.meta.dirname, "..", "..", "public", "fontes")] }] });
    const r = compilador.compile({ mainFileContent: `#set page(paper: "a4")\n#align(bottom)[#rect(width: 12.5cm)[Silva, Maria.\\ Título da ficha. 80 f.]]\n#pagebreak()\nSegunda página` });
    const pdf = new Uint8Array(compilador.pdf(r.result!));
    const pagina = await desenharNoNode(pdf);
    expect(pagina).toBeDefined();
    // A4: 595,3 × 841,9 pontos × 300/72.
    expect(pagina!.largura).toBe(2480);
    expect(pagina!.altura).toBe(3508);
    expect(tamanhoNoArquivo(pagina!.png)).toEqual({ largura: 2480, altura: 3508 });
    expect(await pixelsEscuros(pagina!.png)).toBeGreaterThan(2000);
  });

  it("um PDF com a Helvetica não embutida (o de um gerador de ficha): as letras vêm das fontes do pdf.js", async () => {
    const pdf = pdfDeProva({ paginas: [[{ texto: "Ficha catalografica de prova", tamanho: 24 }, { texto: "Silva, Maria. Titulo. 2026." }]] });
    const pagina = await desenharNoNode(pdf);
    expect(pagina).toMatchObject({ largura: 2479, altura: 3508 });
    expect(await pixelsEscuros(pagina!.png)).toBeGreaterThan(2000);
  });

  it("um arquivo que não é PDF, ou com senha, não se desenha", async () => {
    expect(await desenharNoNode(new TextEncoder().encode("não sou um PDF"))).toBeUndefined();
    const { readFileSync } = await import("node:fs");
    const comSenha = new Uint8Array(readFileSync(join(import.meta.dirname, "..", "..", "testes", "pdfs", "com-senha.pdf")));
    expect(await desenharNoNode(comSenha)).toBeUndefined();
  });

  it("uma página grande demais (um pôster A0) é desenhada numa resolução menor", () => {
    expect(escalaDoDesenho(595.3, 841.9)).toBeCloseTo(300 / 72);
    const a0 = { largura: 2383.9, altura: 3370.4 };
    const escala = escalaDoDesenho(a0.largura, a0.altura);
    expect(escala).toBeLessThan(300 / 72);
    expect(a0.largura * escala * a0.altura * escala).toBeCloseTo(PIXELS_NO_MAXIMO, -3);
  });
});

describe("a miniatura da primeira página (17b)", () => {
  it("com a largura pedida, desenha uma imagem pequena, na proporção da página e com tinta", async () => {
    const pdf = pdfDeProva({ paginas: [[{ texto: "Ficha catalografica de prova", tamanho: 24 }, { texto: "Silva, Maria. Titulo. 2026." }]] });
    const pagina = await desenharNoNode(pdf, { largura: LARGURA_DA_MINIATURA });
    expect(pagina).toBeDefined();
    expect(pagina!.largura).toBe(LARGURA_DA_MINIATURA);
    // A4: a altura segue a proporção da página (841,9 / 595,3).
    expect(pagina!.altura).toBe(Math.round((LARGURA_DA_MINIATURA * 3508) / 2479));
    expect(tamanhoNoArquivo(pagina!.png)).toEqual({ largura: pagina!.largura, altura: pagina!.altura });
    expect(await pixelsEscuros(pagina!.png)).toBeGreaterThan(50);
    // Sem a largura, continua a 300 ppp (o que vai para o Word e o PDF/A).
    expect((await desenharNoNode(pdf))!.largura).toBe(2479);
  });

  it("um PDF estragado não desenha, e a miniatura fica sem imagem", async () => {
    expect(await desenharNoNode(new Uint8Array([1, 2, 3]), { largura: LARGURA_DA_MINIATURA })).toBeUndefined();
  });
});
