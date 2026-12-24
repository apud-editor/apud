// O texto corrido em Markdown (6d): o escape, as marcas e os links.

import { describe, expect, it } from "vitest";
import { caminhoDoLink, escapar, escrever, linhaDeTitulo, linhaSegura, marcar, pecaBruta, pecaDeTexto } from "./inline";

describe("o escape do Markdown", () => {
  it("põe a barra no que o Markdown leria como marca", () => {
    expect(escapar("a*b* _c_ [d] <e> `f` ~g~ h|i $5 x^2")).toBe("a\\*b\\* \\_c\\_ \\[d\\] \\<e\\> \\`f\\` \\~g\\~ h\\|i \\$5 x\\^2");
    expect(escapar("barra \\ solta")).toBe("barra \\\\ solta");
  });

  it("o @ de uma citação do Pandoc (no começo de uma palavra) leva a barra; o de um e-mail, não", () => {
    expect(escapar("Instagram: @juprado")).toBe("Instagram: \\@juprado");
    expect(escapar("ana@exemplo.org")).toBe("ana@exemplo.org");
  });

  it("o comentário e o destaque do Obsidian e o bloco do Pandoc ficam como texto (R17c)", () => {
    expect(escapar("a %%b%% ==c== 10% x = y")).toBe("a \\%\\%b\\%\\% \\=\\=c\\=\\= 10% x = y");
    expect(linhaSegura("::: aviso")).toBe("\\::: aviso");
    // Num endereço, a barra não é escape: ele vai como está.
    expect(escapar("www.x.com/?id=abc==")).toBe("www.x.com/?id=abc==");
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

  it("com pontuação do lado de dentro e letra do lado de fora, os asteriscos não valem: sai como HTML (R17c)", () => {
    expect(escrever([pecaDeTexto("a"), pecaDeTexto("“x”", { negrito: true }), pecaDeTexto("b")])).toBe("a<strong>“x”</strong>b");
    expect(escrever([pecaDeTexto("(auto)", { italico: true }), pecaDeTexto("biografia")])).toBe("<em>(auto)</em>biografia");
    expect(escrever([pecaDeTexto("“x”", { negrito: true, italico: true }), pecaDeTexto("s", { italico: true })])).toBe("<strong><em>“x”</em></strong>*s*");
    expect(escrever([pecaDeTexto("😀"), pecaDeTexto("%", { negrito: true })])).toBe("😀<strong>%</strong>");
    expect(escrever([pecaDeTexto("z", { negrito: true, italico: true }), pecaDeTexto("a", { italico: true })])).toBe("<strong><em>z</em></strong>*a*");
    // Com espaço, pontuação ou nada do lado de fora, ou letra do lado de dentro, os asteriscos valem.
    expect(escrever([pecaDeTexto("a "), pecaDeTexto("“x”", { negrito: true }), pecaDeTexto(", b")])).toBe("a **“x”**, b");
    expect(escrever([pecaDeTexto("re"), pecaDeTexto("fazer", { italico: true }), pecaDeTexto("mos")])).toBe("re*fazer*mos");
    expect(escrever([pecaDeTexto("“x”", { negrito: true }), pecaDeTexto("2", { sobrescrito: true })])).toBe("**“x”**<sup>2</sup>");
  });

  it("o espaço do começo e do fim de um pedaço marcado fica fora da marca (`**a **b` não vale em leitor nenhum)", () => {
    expect(escrever([pecaDeTexto("antes "), pecaDeTexto(" palavra ", { italico: true }), pecaDeTexto("depois")])).toBe("antes  *palavra* depois");
    expect(escrever([pecaDeTexto("  ", { italico: true })], { comecoDeLinha: false })).toBe("  ");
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

describe("os escapes que faltavam (R0c-10, A-D11 e B-D16)", () => {
  it("o endereço solto no texto não leva barra no meio: vai entre <>, sem a pontuação que vem depois dele", () => {
    expect(escapar("veja https://exemplo.org/a_b_c e mais")).toBe("veja <https://exemplo.org/a_b_c> e mais");
    expect(escapar("(http://exemplo.org/x_y).")).toBe("(<http://exemplo.org/x_y>).");
    expect(escapar("em https://exemplo.org/a_b, depois")).toBe("em <https://exemplo.org/a_b>, depois");
    // O "|" de um endereço partiria a célula de uma tabela.
    expect(escapar("https://exemplo.org/a|b")).toBe("<https://exemplo.org/a%7Cb>");
    // Sem o começo de um endereço, o `_` continua com a barra.
    expect(escapar("a_b e http_x")).toBe("a\\_b e http\\_x");
  });

  it("o endereço que começa por www. também fica sem a barra do `_`", () => {
    expect(escapar("www.exemplo.org/a_b_c")).toBe("www.exemplo.org/a_b_c");
  });

  it("o `&` que abre uma entidade (`&copy;`, `&#169;`) leva a barra; o `&` sozinho, não", () => {
    expect(escapar("&copy; &amp; &#169; &#xA9;")).toBe("\\&copy; \\&amp; \\&#169; \\&#xA9;");
    expect(escapar("R&D, AT&T e a & b; c &")).toBe("R&D, AT&T e a & b; c &");
  });

  it("o espaço e o tab do começo da linha saem (quatro espaços viram bloco de código)", () => {
    expect(linhaSegura("    quatro espaços")).toBe("quatro espaços");
    expect(linhaSegura("\ttab")).toBe("tab");
    expect(linhaSegura("  dois espaços")).toBe("dois espaços");
    expect(escrever([pecaDeTexto("    quatro espaços")])).toBe("quatro espaços");
    expect(escrever([pecaDeTexto("um\n    dois")])).toBe("um\\\ndois");
    // O espaço que não separa palavra (U+00A0) é texto, e fica.
    expect(linhaSegura("\u00a0\u00a0\u00a0\u00a0texto")).toBe("\u00a0\u00a0\u00a0\u00a0texto");
    // O recuo seguido de lista continua protegido, agora sem o recuo.
    expect(linhaSegura("    - item")).toBe("\\- item");
  });

  it("uma linha de `-` ou de `=`, de qualquer tamanho, leva a barra (a linha de baixo viraria título)", () => {
    expect(linhaSegura("--")).toBe("\\--");
    expect(linhaSegura("==")).toBe("\\==");
    expect(linhaSegura("=")).toBe("\\=");
    expect(linhaSegura("----")).toBe("\\----");
    expect(escrever([pecaDeTexto("Linha\n--")])).toBe("Linha\\\n\\--");
    // Dentro da linha, nada muda.
    expect(linhaSegura("a -- b")).toBe("a -- b");
    expect(linhaSegura("=> seta")).toBe("=> seta");
  });

  it("o título que termina em ` #` ganha a barra, para o `#` não ser lido como o fim do título", () => {
    expect(linhaDeTitulo(1, "Linguagem C #")).toBe("# Linguagem C \\#");
    expect(linhaDeTitulo(2, "Nota ##")).toBe("## Nota \\#\\#");
    expect(linhaDeTitulo(1, "#")).toBe("# \\#");
    // O `#` colado na palavra (C#) e o do meio do título ficam.
    expect(linhaDeTitulo(1, "Linguagem C#")).toBe("# Linguagem C#");
    expect(linhaDeTitulo(3, "Item # 3")).toBe("### Item # 3");
  });

  it("no item de uma lista, a linha que vem depois da quebra e a primeira linha também levam o escape", () => {
    const item = (texto: string) => escrever([pecaDeTexto(texto)], { quebra: "\\\n", recuo: "    " });
    expect(item("item\n- sub")).toBe("item\\\n    \\- sub");
    expect(item("item\n    - sub")).toBe("item\\\n    \\- sub");
    expect(item("- primeiro")).toBe("\\- primeiro");
    expect(item("1. primeiro")).toBe("1\\. primeiro");
    expect(item("    cinco espaços")).toBe("cinco espaços");
    expect(item("um\ndois")).toBe("um\\\n    dois");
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
