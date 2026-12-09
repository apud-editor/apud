// O texto corrido em Markdown (6d): o escape, as marcas e os links.

import { describe, expect, it } from "vitest";
import { caminhoDoLink, escapar, escrever, linhaSegura, marcar, pecaBruta, pecaDeTexto } from "./inline";

describe("o escape do Markdown", () => {
  it("põe a barra no que o Markdown leria como marca", () => {
    expect(escapar("a*b* _c_ [d] <e> `f` ~g~ h|i $5 x^2")).toBe("a\\*b\\* \\_c\\_ \\[d\\] \\<e\\> \\`f\\` \\~g\\~ h\\|i \\$5 x\\^2");
    expect(escapar("barra \\ solta")).toBe("barra \\\\ solta");
  });

  it("o @ de uma citação do Pandoc (no começo de uma palavra) leva a barra; o de um e-mail, não", () => {
    expect(escapar("Instagram: @juprado")).toBe("Instagram: \\@juprado");
    expect(escapar("ana@exemplo.org")).toBe("ana@exemplo.org");
  });

  it("o que viraria lista, título, citação ou linha horizontal no começo da linha leva a barra", () => {
    expect(linhaSegura("# não é título")).toBe("\\# não é título");
    expect(linhaSegura("- não é lista")).toBe("\\- não é lista");
    expect(linhaSegura("+ não é lista")).toBe("\\+ não é lista");
    expect(linhaSegura("> não é citação")).toBe("\\> não é citação");
    expect(linhaSegura("1. não é lista")).toBe("1\\. não é lista");
    expect(linhaSegura("2) não é lista")).toBe("2\\) não é lista");
    expect(linhaSegura("---")).toBe("\\---");
    // No meio da linha, nada muda.
    expect(linhaSegura("em 1999. Depois - ou # não")).toBe("em 1999. Depois - ou # não");
    expect(linhaSegura("2020 foi um ano")).toBe("2020 foi um ano");
  });

  it("o texto escrito leva o escape do começo da linha em cada linha do parágrafo, e o título (sem começo de linha), não", () => {
    expect(escrever([pecaDeTexto("1. Introdução")])).toBe("1\\. Introdução");
    expect(escrever([pecaDeTexto("1. Introdução")], { comecoDeLinha: false })).toBe("1. Introdução");
    expect(escrever([pecaDeTexto("linha um\n- linha dois")])).toBe("linha um\\\n\\- linha dois");
  });
});

describe("as marcas", () => {
  it("itálico, negrito e os dois juntos", () => {
    expect(escrever([pecaDeTexto("a", { italico: true }), pecaDeTexto(" b ", { negrito: true }), pecaDeTexto("c", { negrito: true, italico: true })])).toBe("*a* **b** ***c***");
  });

  it("sobrescrito, subscrito e sublinhado saem como HTML, que o Obsidian, o GitHub e o Pandoc leem", () => {
    expect(escrever([pecaDeTexto("m"), pecaDeTexto("2", { sobrescrito: true }), pecaDeTexto("H"), pecaDeTexto("2", { subscrito: true }), pecaDeTexto("x", { sublinhado: true })])).toBe("m<sup>2</sup>H<sub>2</sub><u>x</u>");
  });

  it("o espaço do começo e do fim de um pedaço marcado fica fora da marca (`**a **b` não vale em leitor nenhum)", () => {
    expect(escrever([pecaDeTexto("antes "), pecaDeTexto(" palavra ", { italico: true }), pecaDeTexto("depois")])).toBe("antes  *palavra* depois");
    expect(escrever([pecaDeTexto("  ", { italico: true })])).toBe("  ");
  });

  it("pedaços vizinhos com as mesmas marcas viram um só, para não sair `*a**b*`", () => {
    expect(escrever([pecaDeTexto("a", { italico: true }), pecaDeTexto("b", { italico: true })])).toBe("*ab*");
  });

  it("o que a marca cobre também leva o escape", () => {
    expect(escrever([pecaDeTexto("a_b", { italico: true })])).toBe("*a\\_b*");
  });

  it("um pedaço já em Markdown (a citação do Pandoc, a chamada de nota) não leva escape nem marca", () => {
    expect(escrever([pecaBruta("[@silva2020, p. 15]"), pecaDeTexto(" e "), pecaBruta("[^1]")])).toBe("[@silva2020, p. 15] e [^1]");
  });

  it("marcar acrescenta uma marca ao que já tem e não mexe no pedaço já escrito", () => {
    expect(escrever(marcar([pecaDeTexto("x", { italico: true }), pecaBruta("[^1]")], { negrito: true }))).toBe("***x***[^1]");
  });
});

describe("os endereços", () => {
  it("o endereço sozinho vira link entre <>, e o texto com o endereço, link com o texto", () => {
    expect(escrever([{ texto: "https://exemplo.org/a_b", endereco: "https://exemplo.org/a_b" }])).toBe("<https://exemplo.org/a_b>");
    expect(escrever([{ texto: "10.0000/pe", endereco: "https://doi.org/10.0000/pe" }])).toBe("[10.0000/pe](https://doi.org/10.0000/pe)");
    expect(escrever([{ texto: "a", endereco: "https://exemplo.org/a (b)" }])).toBe("[a](https://exemplo.org/a%20%28b%29)");
  });
});

describe("o caminho de uma imagem no link", () => {
  it("o espaço e os parênteses do nome do trabalho não quebram o link", () => {
    expect(caminhoDoLink("imagens/figura-1.png")).toBe("imagens/figura-1.png");
    expect(caminhoDoLink("Relato (versão 2)-imagens/figura-1.png")).toBe("Relato%20%28vers%C3%A3o%202%29-imagens/figura-1.png");
  });
});

describe("a quebra de linha", () => {
  it("vale o que o lugar pede: barra no parágrafo, espaço no título, <br> na célula", () => {
    const p = [pecaDeTexto("a\nb")];
    expect(escrever(p)).toBe("a\\\nb");
    expect(escrever(p, { quebra: " ", comecoDeLinha: false })).toBe("a b");
    expect(escrever(p, { quebra: "<br>", comecoDeLinha: false })).toBe("a<br>b");
  });
});
