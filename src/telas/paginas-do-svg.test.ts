import { describe, expect, it } from "vitest";
import { papeisDoSvg, dividirPaginas, paginaNaTela, paginasParaMontar } from "./paginas-do-svg";

const cabeca = '<svg class="typst-doc" viewBox="0 0 596 1700"><defs class="glyph"><path id="g1"></path></defs>';
const pagina = (n: number) => `<g class="typst-page" transform="translate(0, ${n * 858})" data-page-width="596" data-page-height="842"><g><use href="#g1"></use><foreignObject><h5:div class="tsel">${n}</h5:div></foreignObject></g></g>`;
const svg = cabeca + pagina(0) + pagina(1) + "</svg>";

describe("dividirPaginas (0d-3)", () => {
  it("deixa as páginas vazias no esqueleto e guarda o conteúdo de cada uma", () => {
    const r = dividirPaginas(svg)!;
    expect(r.conteudos).toHaveLength(2);
    expect(r.conteudos[0]).toBe('<g><use href="#g1"></use><foreignObject><h5:div class="tsel">0</h5:div></foreignObject></g>');
    expect(r.esqueleto).toBe(
      cabeca +
        '<g class="typst-page" transform="translate(0, 0)" data-page-width="596" data-page-height="842"></g>' +
        '<g class="typst-page" transform="translate(0, 858)" data-page-width="596" data-page-height="842"></g>' +
        "</svg>",
    );
  });
  it("esqueleto + conteúdos reconstroem exatamente o SVG de entrada", () => {
    const r = dividirPaginas(svg)!;
    let i = 0;
    const refeito = r.esqueleto.replace(/(<g class="typst-page"[^>]*>)<\/g>/g, (_, abre) => abre + r.conteudos[i++] + "</g>");
    expect(refeito).toBe(svg);
  });
  it("devolve null quando não reconhece a forma (a tela usa o SVG inteiro)", () => {
    expect(dividirPaginas("<svg></svg>")).toBeNull();
    expect(dividirPaginas("texto qualquer")).toBeNull();
    expect(dividirPaginas(cabeca + '<g class="typst-page" x="1"><g/></svg>')).toBeNull();
  });
});

describe("paginasParaMontar (0d-3)", () => {
  // 5 folhas de 100 pt, espaço de 10, escala 1: topos 0, 110, 220, 330, 440
  const alturas = [100, 100, 100, 100, 100];
  it("pega as páginas à vista", () => {
    expect(paginasParaMontar(alturas, 10, 1, 0, 0, 150, 0)).toEqual([0, 1]);
  });
  it("a margem traz as vizinhas", () => {
    expect(paginasParaMontar(alturas, 10, 1, 0, 0, 150, 100)).toEqual([0, 1, 2]);
  });
  it("depois de rolar, só as de lá", () => {
    expect(paginasParaMontar(alturas, 10, 1, 0, 300, 100, 0)).toEqual([2, 3]);
  });
  it("leva em conta o topo do desenho e a escala", () => {
    // escala 2: folhas de 200 px, espaço de 20: topos 50, 270, 490...
    expect(paginasParaMontar(alturas, 10, 2, 50, 0, 100, 0)).toEqual([0]);
  });
});

describe("paginaNaTela (R6e: o \"Página 3 de 12\" do alto da Prévia)", () => {
  // 5 folhas de 100 pt, espaço de 10, escala 1: topos 0, 110, 220, 330, 440; a janela tem 300 px (o ponto olhado fica 100 px abaixo do alto)
  const alturas = [100, 100, 100, 100, 100];
  it("no começo, a primeira", () => {
    expect(paginaNaTela(alturas, 10, 1, 0, 0, 300)).toBe(1);
  });
  it("rolando, a página que está a um terço da janela", () => {
    expect(paginaNaTela(alturas, 10, 1, 0, 150, 300)).toBe(3); // o ponto está em 250: terceira (220 a 320)
    expect(paginaNaTela(alturas, 10, 1, 0, 40, 300)).toBe(2); // 140: segunda (110 a 210)
  });
  it("entre duas páginas, a de baixo (a que vem)", () => {
    expect(paginaNaTela(alturas, 10, 1, 0, 5, 300)).toBe(2); // 105: no espaço entre a primeira e a segunda
  });
  it("no fim, a última; sem páginas, zero", () => {
    expect(paginaNaTela(alturas, 10, 1, 0, 5000, 300)).toBe(5);
    expect(paginaNaTela([], 10, 1, 0, 0, 300)).toBe(0);
  });
  it("leva em conta o topo do desenho e a escala", () => {
    // escala 2: folhas de 200 px, espaço 20: topos 50, 270, 490; o ponto: 0 + 90 = 90 (primeira); depois de rolar 200: 290 (segunda)
    expect(paginaNaTela(alturas, 10, 2, 50, 0, 270)).toBe(1);
    expect(paginaNaTela(alturas, 10, 2, 50, 200, 270)).toBe(2);
  });
});

it("papeisDoSvg diz o tamanho de cada página, em pé ou deitada (R26a)", () => {
  expect(papeisDoSvg(`<svg>${pagina(1)}${pagina(2).replace('"596"', '"841.89"').replace('"842"', '"595.28"')}</svg>`)).toEqual([
    { largura: 596, altura: 842 },
    { largura: 841.89, altura: 595.28 },
  ]);
});
