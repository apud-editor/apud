import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { Referencia } from "../documento/modelo";
import { DADOS_DO_FORMATO, FORMATOS_DE_OBRAS, formatoDoArquivo, lerArquivoDeFora, textoParaLevar } from "./arquivo";

const ler = (arquivo: string) => JSON.parse(readFileSync(new URL(`../../testes/prova/${arquivo}`, import.meta.url), "utf8")) as Referencia[];
const todas = [...ler("referencias.json"), ...ler("tipos-da-5f-1b.json"), ...ler("tipos-da-5f-1b-2.json")];
// Um sorteio que muda a cada chamada, como o de verdade (um fixo faria o código novo repetir sem parar).
let n = 0;
const sorteio = () => (n++ % 997) / 997;
const opcoes = () => ({ existentes: [] as string[], sorteio });

describe("o formato de um arquivo, pelo nome", () => {
  it("conhece os três formatos, em qualquer caixa", () => {
    expect(formatoDoArquivo("Minha biblioteca.json")).toBe("csl-json");
    expect(formatoDoArquivo("zotero.CSL")).toBe("csl-json");
    expect(formatoDoArquivo("refs.bib")).toBe("bibtex");
    expect(formatoDoArquivo("C:\\pasta\\REFS.RIS")).toBe("ris");
  });
  it("não conhece o resto", () => {
    expect(formatoDoArquivo("trabalho.apud")).toBeNull();
    expect(formatoDoArquivo("semextensao")).toBeNull();
    expect(formatoDoArquivo("refs.bib.txt")).toBeNull();
  });
  it("cada formato levado tem a extensão que a leitura reconhece", () => {
    for (const f of FORMATOS_DE_OBRAS) expect(formatoDoArquivo(`x${DADOS_DO_FORMATO[f].extensao}`)).toBe(f);
  });
});

describe("trazer e levar pelos três formatos", () => {
  it("as 48 obras de prova vão e voltam, com o título e o número de autores", async () => {
    for (const formato of FORMATOS_DE_OBRAS) {
      const texto = await textoParaLevar(formato, todas);
      const lido = await lerArquivoDeFora(`prova${DADOS_DO_FORMATO[formato].extensao}`, texto, opcoes());
      expect("erro" in lido, formato).toBe(false);
      if ("erro" in lido) continue;
      expect(lido.erros, formato).toEqual([]);
      expect(lido.obras, formato).toHaveLength(todas.length);
      lido.obras.forEach((o, i) => expect(o.referencia.autores.length, `${formato} ${todas[i].id}`).toBe(todas[i].autores.length));
    }
  });

  it("os códigos das obras trazidas não repetem os que já existem", async () => {
    const texto = await textoParaLevar("csl-json", todas);
    const lido = await lerArquivoDeFora("a.json", texto, { existentes: todas.map((r) => r.id), sorteio });
    if ("erro" in lido) throw new Error(lido.erro);
    const ids = new Set(todas.map((r) => r.id));
    expect(lido.obras.some((o) => ids.has(o.referencia.id))).toBe(false);
  });
});

describe("o arquivo que não serve", () => {
  it("diz o motivo, em português, de uma extensão desconhecida", async () => {
    const r = await lerArquivoDeFora("notas.txt", "oi", opcoes());
    expect(r).toEqual({ erro: expect.stringContaining("não é um arquivo de obras") });
  });
  it("diz que o arquivo está vazio", async () => {
    const r = await lerArquivoDeFora("vazio.bib", "  \n", opcoes());
    expect(r).toEqual({ erro: expect.stringContaining("vazio") });
  });
  it("não aceita um .json que não é CSL-JSON, nem um .bib ou .ris quebrados", async () => {
    expect("erro" in (await lerArquivoDeFora("a.json", "isto não é json", opcoes()))).toBe(true);
    expect("erro" in (await lerArquivoDeFora("a.bib", "texto solto", opcoes()))).toBe(true);
    expect("erro" in (await lerArquivoDeFora("a.ris", "texto solto", opcoes()))).toBe(true);
  });
});
