// O texto que entra e o endereço que sai (R0c-1): os caracteres de controle e os links só http, https e mailto.

import { describe, expect, it } from "vitest";
import { referenciaParaTypst } from "../conversor/typst";
import { escrever } from "../markdown/inline";
import { pecasDaLista } from "../word/corrido";
import { enderecoQueAbre, semControles } from "./texto-limpo";

describe("os caracteres de controle", () => {
  it("somem; a quebra manual do Word vira a quebra que o lugar aceita", () => {
    expect(semControles("a\u000bb\u0000c\u0007d\u001fe\u007ff\u0085g\uFFFEh\uFFFFi")).toBe("a bcdefghi");
    expect(semControles("a\u000bb", "\n")).toBe("a\nb");
    // O Tab, a quebra de linha e os acentos ficam; um emoji (duas metades juntas) também.
    expect(semControles("a\tb\nc\r\nção 🐝")).toBe("a\tb\nc\r\nção 🐝");
    expect(semControles("x\uD83Dy")).toBe("xy");
  });
});

describe("os links só com http, https e mailto (B-6.3, B-S1)", () => {
  it("o endereço que abre e o que não abre", () => {
    expect(enderecoQueAbre("https://doi.org/10.1/x")).toBe("https://doi.org/10.1/x");
    expect(enderecoQueAbre(" HTTP://exemplo.org ")).toBe("HTTP://exemplo.org");
    expect(enderecoQueAbre("mailto:ana@exemplo.org")).toBe("mailto:ana@exemplo.org");
    for (const e of ["javascript:alert(1)", " JavaScript:alert(1)", "java\tscript:alert(1)", "data:text/html,oi", "file:///C:/x", "www.ibge.gov.br", "https://a\u0000b", "", undefined]) expect(enderecoQueAbre(e)).toBeUndefined();
  });

  const ref = (endereco: string) => ({ id: "x", pedacos: [{ texto: "Disponível em: " }, { texto: "o site", endereco }] });

  it("no PDF e na Prévia (o Typst)", () => {
    expect(referenciaParaTypst(ref("https://exemplo.org"))).toContain('#link("https://exemplo.org")');
    const ruim = referenciaParaTypst(ref("javascript:alert(1)"));
    expect(ruim).not.toContain("#link");
    expect(ruim).toContain('#"o site"');
  });

  it("no Word", () => {
    expect(pecasDaLista(ref("https://exemplo.org").pedacos)[1]).toMatchObject({ endereco: "https://exemplo.org" });
    expect(pecasDaLista(ref("javascript:alert(1)").pedacos)[1]).not.toHaveProperty("endereco");
  });

  it("no Markdown", () => {
    expect(escrever([{ texto: "o site", endereco: "https://exemplo.org" }])).toBe("[o site](https://exemplo.org)");
    expect(escrever([{ texto: "o site", endereco: "javascript:alert(1)" }])).toBe("o site");
  });
});
