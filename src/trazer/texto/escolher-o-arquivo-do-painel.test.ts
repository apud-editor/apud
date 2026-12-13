// "A partir de um arquivo…" no programa (R2d-2, M-6): a janela é a do sistema, como a de "Trazer obras ou PDFs", e não um campo de
// arquivo da página: no Windows, esse campo abria uma janela chamada só "Abrir", com o filtro "Arquivos personalizados". Agora a
// janela diz o que faz e quais formatos o Apud abre, e a lista dos formatos continua uma só, no TypeScript (abrir.ts).

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EXTENSOES_DA_ESCOLHA, FORMATOS_PARA_ABRIR, FILTRO_DA_ESCOLHA_DE_TEXTO, TITULO_DA_JANELA_DE_ABRIR } from "./abrir";

const invocar = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invocar(...args) }));

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  invocar.mockReset();
  vi.resetModules();
});

/** O bloco que o Rust devolve (src-tauri/arquivos/src/lib.rs, `empacotar_escolha`). */
function bloco(arquivos: Array<{ nome: string; estado?: number; dados: number[] }>): ArrayBuffer {
  const partes: number[] = [];
  const n32 = (n: number) => partes.push(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255);
  n32(arquivos.length);
  for (const a of arquivos) {
    const nome = new TextEncoder().encode(a.nome);
    n32(nome.length);
    partes.push(...nome);
    partes.push(a.estado ?? 0);
    n32(a.dados.length);
    partes.push(...a.dados);
  }
  return new Uint8Array(partes).buffer;
}

describe("a janela do sistema de “A partir de um arquivo…”", () => {
  it("o título diz o que ela faz, e o filtro, os formatos que o Apud abre (os da lista, na ordem)", () => {
    expect(TITULO_DA_JANELA_DE_ABRIR).toBe("A partir de um arquivo");
    for (const f of FORMATOS_PARA_ABRIR) expect(FILTRO_DA_ESCOLHA_DE_TEXTO).toContain(f.extensoes[0]);
    expect(FILTRO_DA_ESCOLHA_DE_TEXTO).not.toMatch(/personalizados/i);
  });

  it("no programa, manda ao Rust o título, o filtro e as extensões (os formatos e o que vai com eles), sem o ponto", async () => {
    (globalThis as { window?: unknown }).window = { __TAURI_INTERNALS__: {} };
    invocar.mockResolvedValue(new ArrayBuffer(0));
    const { arquivosDeFora } = await import("../../arquivos/armazenamento");
    expect(await arquivosDeFora.escolher()).toBeNull();
    expect(invocar).toHaveBeenLastCalledWith("escolher_arquivos_para_abrir", {
      titulo: TITULO_DA_JANELA_DE_ABRIR,
      filtro: FILTRO_DA_ESCOLHA_DE_TEXTO,
      extensoes: EXTENSOES_DA_ESCOLHA.split(",").map((e) => e.replace(/^\./, "")),
    });
  });

  it("os arquivos que o Rust devolve chegam como File, com o nome e os bytes (o texto e o que vai com ele)", async () => {
    (globalThis as { window?: unknown }).window = { __TAURI_INTERNALS__: {} };
    invocar.mockResolvedValue(bloco([{ nome: "trabalho.md", dados: [35, 32, 79] }, { nome: "figura.png", dados: [1, 2, 3, 4] }]));
    const { arquivosDeFora } = await import("../../arquivos/armazenamento");
    const arquivos = (await arquivosDeFora.escolher())!;
    expect(arquivos.map((a) => a.name)).toEqual(["trabalho.md", "figura.png"]);
    expect(Array.from(new Uint8Array(await arquivos[0]!.arrayBuffer()))).toEqual([35, 32, 79]);
    expect(arquivos[1]!.size).toBe(4);
  });

  it("um arquivo que o Rust não leu (grande demais, não abriu) vira um erro com o motivo, e não um arquivo vazio", async () => {
    (globalThis as { window?: unknown }).window = { __TAURI_INTERNALS__: {} };
    invocar.mockResolvedValue(bloco([{ nome: "enorme.docx", estado: 1, dados: [] }]));
    const { arquivosDeFora } = await import("../../arquivos/armazenamento");
    await expect(arquivosDeFora.escolher()).rejects.toThrow(/enorme\.docx.*grande demais/);
  });
});

describe("o Painel e o Rust", () => {
  it("o Painel escolhe o arquivo pela janela do sistema (arquivosDeFora), e não pelo campo de arquivo da página", () => {
    const painel = readFileSync(`${process.cwd()}/src/telas/Painel.tsx`, "utf8");
    expect(painel).toContain("arquivosDeFora.escolher()");
    expect(painel).not.toMatch(/escolherArquivos\(/);
  });

  it("o comando do Rust abre a janela com a janela do Apud como dona, e não guarda lista de formatos", () => {
    const rust = readFileSync(`${process.cwd()}/src-tauri/src/lib.rs`, "utf8").split("#[cfg(test)]")[0]!;
    const comando = rust.match(/async fn escolher_arquivos_para_abrir[\s\S]*?\n}\n/)?.[0] ?? "";
    expect(comando).toMatch(/janela_de_arquivo\(&app\)/);
    expect(comando).toMatch(/\.set_title\(&titulo\)/);
    expect(comando).not.toMatch(/"(docx|odt|md|html)"/);
    expect(rust).toMatch(/escolher_arquivos_para_abrir,/);
  });
});
