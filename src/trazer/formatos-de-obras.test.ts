// Os formatos de obras (A-M10): uma lista só, no TypeScript (`DADOS_DO_FORMATO`, em arquivo.ts). Tudo o que
// precisa dos nomes e das extensões sai dela, inclusive o que o Rust recebe: as janelas "Abrir" e "Salvar como".
// Acrescentar um formato mexe em um lugar.

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DADOS_DO_FORMATO, EXTENSOES_PARA_TRAZER, FILTRO_DA_ESCOLHA_DE_OBRAS, FORMATOS_DE_OBRAS, formatoDoArquivo } from "./arquivo";
import { EXTENSOES_DA_ESCOLHA } from "./arquivos-soltos";

const invocar = vi.fn();
vi.mock("@tauri-apps/api/core", () => ({ invoke: (...args: unknown[]) => invocar(...args) }));

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  invocar.mockReset();
  vi.resetModules();
});

describe("a lista dos formatos de obras", () => {
  it("as extensões para trazer, as da janela e o formato de cada nome saem dos dados dos formatos", () => {
    const todas = FORMATOS_DE_OBRAS.flatMap((f) => DADOS_DO_FORMATO[f].extensoes);
    expect([...EXTENSOES_PARA_TRAZER]).toEqual(todas);
    expect([...EXTENSOES_DA_ESCOLHA]).toEqual([...todas, ".pdf"]);
    for (const f of FORMATOS_DE_OBRAS) {
      // A extensão com que se grava é uma das que se lêem, e a primeira.
      expect(DADOS_DO_FORMATO[f].extensoes[0]).toBe(DADOS_DO_FORMATO[f].extensao);
      for (const e of DADOS_DO_FORMATO[f].extensoes) expect(formatoDoArquivo(`obras${e.toUpperCase()}`)).toBe(f);
    }
  });

  it("o nome do filtro da janela diz os formatos, na ordem da lista", () => {
    expect(FILTRO_DA_ESCOLHA_DE_OBRAS).toBe("Obras (CSL-JSON, BibTeX, RIS) e PDFs");
  });

  it("o Rust não guarda lista de formatos: os nomes e as extensões chegam da interface", () => {
    const rust = (arquivo: string) => readFileSync(new URL(`../../src-tauri/${arquivo}`, import.meta.url), "utf8").split("#[cfg(test)]")[0];
    for (const arquivo of ["src/lib.rs", "arquivos/src/lib.rs"]) {
      const texto = rust(arquivo);
      expect(texto, arquivo).not.toMatch(/"(bib|ris|csl)"/);
      expect(texto, arquivo).not.toMatch(/"(BibTeX|CSL-JSON|RIS)"/);
    }
  });

  it("no programa, ‘Levar’ e ‘Trazer’ mandam ao Rust o nome do formato e as extensões que a lista tem", async () => {
    (globalThis as { window?: unknown }).window = { __TAURI_INTERNALS__: {} };
    invocar.mockResolvedValue(null);
    const { arquivosDeObras } = await import("../arquivos/armazenamento");
    await arquivosDeObras.levar("Obras.bib", "texto");
    expect(invocar).toHaveBeenLastCalledWith("mandar_obras", expect.any(Uint8Array), { headers: { nome: "Obras.bib", filtro: "BibTeX", extensoes: "bib" } });
    await arquivosDeObras.levar("Obras.json", "texto");
    expect(invocar).toHaveBeenLastCalledWith("mandar_obras", expect.any(Uint8Array), { headers: { nome: "Obras.json", filtro: "CSL-JSON", extensoes: "json,csl" } });
    invocar.mockResolvedValue(new ArrayBuffer(0));
    await arquivosDeObras.escolher();
    expect(invocar).toHaveBeenLastCalledWith("escolher_obras", { filtro: "Obras (CSL-JSON, BibTeX, RIS) e PDFs", extensoes: ["json", "csl", "bib", "ris"] });
  });
});
