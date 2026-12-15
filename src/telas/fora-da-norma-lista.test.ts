// A lista "Fora da norma" do trabalho (etapa 3e-3): os nomes dos lugares e para onde se vai.

import { describe, expect, it } from "vitest";
import type { Documento } from "../documento/modelo";
import { descreverLugar, paraOndeIr } from "./fora-da-norma-lista";

const documento = {
  blocos: [
    // A Abertura (as peças e o título repetido, que a fecha) e, depois, o texto.
    { tipo: "capa" },
    { tipo: "quebra" },
    { tipo: "resumo", idioma: "pt-BR" },
    { tipo: "titulo", nivel: 1, repetido: true },
    { tipo: "titulo", nivel: 2, trechos: [{ texto: "Método" }] },
    { tipo: "paragrafo", trechos: [{ texto: "Um parágrafo bem comprido, que passa dos quarenta e quatro caracteres do resumo." }, { nota: { trechos: [{ texto: "n" }] } }] },
    { tipo: "quebra" },
  ],
} as unknown as Documento;

describe("o nome do lugar de cada bloco", () => {
  it("título, parágrafo (resumido) e bloco sem texto", () => {
    expect(descreverLugar({ parte: "texto", bloco: 0 }, documento)).toBe("Título 2 · Método");
    expect(descreverLugar({ parte: "texto", bloco: 1 }, documento)).toMatch(/^Parágrafo · Um parágrafo bem comprido.+…$/);
    expect(descreverLugar({ parte: "texto", bloco: 2 }, documento)).toBe("Quebra de página");
  });

  it("nota, abertura e peça dizem onde ficam", () => {
    expect(descreverLugar({ parte: "nota", bloco: 0, nota: 0 }, documento)).toBe("Nota de rodapé 1 de “Título 2 · Método”");
    expect(descreverLugar({ parte: "abertura", bloco: 0 }, documento)).toBe("Abertura · Capa");
    expect(descreverLugar({ parte: "peça", bloco: 0, faixa: "topo", peca: 1 }, documento)).toBe("Capa · peça da parte de cima (2ª)");
    expect(descreverLugar({ parte: "abertura", bloco: 1 }, documento)).toMatch(/^Abertura · Resumo/);
  });

  it("um lugar que não existe mais não quebra", () => {
    expect(descreverLugar({ parte: "texto", bloco: 99 }, documento)).toBe("Texto");
    expect(descreverLugar({ parte: "abertura", bloco: 99 }, documento)).toBe("Abertura · Abertura");
  });

  it("Ir ao bloco: texto e nota vão ao texto; abertura e peça, à Abertura", () => {
    expect(paraOndeIr({ parte: "texto", bloco: 3 })).toEqual({ onde: "texto", bloco: 3 });
    expect(paraOndeIr({ parte: "nota", bloco: 4, nota: 0 })).toEqual({ onde: "texto", bloco: 4 });
    expect(paraOndeIr({ parte: "abertura", bloco: 1 })).toEqual({ onde: "abertura", bloco: 1 });
    expect(paraOndeIr({ parte: "peça", bloco: 0, faixa: "pe", peca: 0 })).toEqual({ onde: "abertura", bloco: 0 });
  });
});
