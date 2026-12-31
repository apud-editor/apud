// R27e-2: o PDF que entra como figura (ler, conferir, escolher a página).

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { desenharNoNode } from "../pdf/desenho-no-node";
import type { Pdfjs } from "../pdf/leitor";
import { lerFiguraDoArquivo, LIMITE_DA_FIGURA_EM_PDF, type OpcoesDaFigura } from "./figura-em-pdf";
import { codigoDaImagem, ImagemRecusada, TIPOS_ACEITOS, TIPOS_DA_FIGURA } from "./imagens";

// A versão "legacy" do pdf.js roda no Node.
const carregar = () => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>;
const bytesDe = (nome: string) => new Uint8Array(readFileSync(`testes/${nome}`));
const arquivo = (nome: string, bytes = bytesDe(nome)) => new File([bytes as BlobPart], nome.split("/").pop()!, { type: "application/pdf" });
const ler = (f: File, opcoes: OpcoesDaFigura = {}) => lerFiguraDoArquivo(f, { carregar, desenhar: desenharNoNode, ...opcoes });

describe("a figura em PDF", () => {
  it("a janela de arquivo da figura mostra os PDFs, e a da logo, não", () => {
    expect(TIPOS_DA_FIGURA).toContain("application/pdf");
    expect(TIPOS_ACEITOS).not.toContain("pdf");
  });

  it("com uma página só, entra sem perguntar nada, com o tamanho da página em pontos", async () => {
    const escolherPagina = vi.fn();
    const imagem = await ler(arquivo("figuras/estados.pdf"), { escolherPagina });
    expect(escolherPagina).not.toHaveBeenCalled();
    expect(imagem).toMatchObject({ formato: "pdf", nome: "estados.pdf", largura: 245, altura: 173 });
    expect(imagem).not.toHaveProperty("pagina");
    expect(imagem!.id).toBe(await codigoDaImagem(bytesDe("figuras/estados.pdf")));
    // O arquivo fica guardado como veio.
    expect(Buffer.from(imagem!.dados, "base64").equals(Buffer.from(bytesDe("figuras/estados.pdf")))).toBe(true);
  });

  it("com várias, pergunta qual; duas páginas do mesmo arquivo são duas imagens, no tamanho em que cada uma se mostra", async () => {
    const pagina = (n: number) => ler(arquivo("figuras/quatro-paginas.pdf"), { escolherPagina: async (pdf) => (expect(pdf).toMatchObject({ nome: "quatro-paginas.pdf", paginas: 4 }), n) });
    const [primeira, virada, recortada] = [await pagina(1), await pagina(2), await pagina(3)];
    expect(primeira).toMatchObject({ largura: 245, altura: 173 });
    expect(primeira).not.toHaveProperty("pagina");
    expect(virada).toMatchObject({ pagina: 2, largura: 173, altura: 245 });
    expect(recortada).toMatchObject({ pagina: 3, largura: 161, altura: 115 });
    expect(new Set([primeira!.id, virada!.id, recortada!.id]).size).toBe(3);
    expect(virada!.dados).toBe(primeira!.dados);
  });

  it("quem desiste da página não põe nada; sem ninguém para perguntar, entra a primeira, ou a que o texto diz", async () => {
    expect(await ler(arquivo("figuras/quatro-paginas.pdf"), { escolherPagina: async () => null })).toBeNull();
    expect(await ler(arquivo("figuras/quatro-paginas.pdf"))).not.toHaveProperty("pagina");
    expect(await ler(arquivo("figuras/quatro-paginas.pdf"), { pagina: 4 })).toMatchObject({ pagina: 4 });
    // Uma página que o arquivo não tem: a última.
    expect(await ler(arquivo("figuras/quatro-paginas.pdf"), { pagina: 9 })).toMatchObject({ pagina: 4 });
  });

  it("o que não serve diz o que houve, sem falar em ficha", async () => {
    const casos: [File, RegExp, OpcoesDaFigura?][] = [
      [arquivo("pdfs/com-senha.pdf"), /pede senha para abrir/],
      [arquivo("grande.pdf", new Uint8Array(LIMITE_DA_FIGURA_EM_PDF + 1)), /grande demais para uma figura \(mais de 10 MB\)/],
      [arquivo("texto.pdf", new TextEncoder().encode("isto é um texto")), /não parece um PDF/],
      [arquivo("estragado.pdf", new TextEncoder().encode("%PDF-1.4\n" + "abc".repeat(200))), /pode estar estragado/],
      // Cortado no meio (um download que parou).
      [arquivo("cortado.pdf", bytesDe("figuras/estados.pdf").slice(0, 14_900)), /pode estar estragado/],
      // Abre, mas não se desenha: não apareceria na tela nem no Word.
      [arquivo("figuras/estados.pdf"), /pode estar estragado/, { desenhar: async () => undefined }],
      [new File(["x"], "planilha.xlsx"), /Use PNG, JPEG, GIF, WebP, SVG ou PDF\.$/],
    ];
    for (const [f, frase, opcoes] of casos) {
      const erro = await ler(f, opcoes).then(
        () => null,
        (e: unknown) => e,
      );
      expect(erro, f.name).toBeInstanceOf(ImagemRecusada);
      expect((erro as Error).message).toMatch(frase);
      expect((erro as Error).message).not.toMatch(/ficha/i);
    }
  });

  it("o que só proíbe copiar entra", async () => {
    expect(await ler(arquivo("pdfs/so-proibe-copiar.pdf"))).toMatchObject({ formato: "pdf" });
  });
});
