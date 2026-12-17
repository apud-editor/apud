// O título repetido mostra que está selecionado (R0c-12, percepção 9 do Francisco): clicar na linha fina e apertar
// Delete tira o título repetido, mas o clique não mostrava nada. A linha só se acendia com `:focus-visible`, que o
// navegador não liga num clique do mouse (só no Tab). Na R6c, a quebra de página da Abertura deixou de ser um botão (é
// a linha tracejada entre dois cartões), e os dois passaram a acender com o contorno do bloco selecionado.
//
// Na revisão das fotos da R6c, o Francisco achou o título repetido "fora do padrão do editor" (centrado, com fundo ao
// passar o mouse e a cor de destaque ao ser clicado): "ou coloque ele igual outro título ou transforme em um bloco".
// Agora ele é as duas coisas: tem a letra do Título 1 do texto, à esquerda, e se porta como um bloco do texto: o
// contorno do bloco selecionado sem mudar a cor, e o nome "Título repetido" na margem (com o mouse em cima, selecionado
// ou com "Ver elementos"), no lugar e na letra da etiqueta dos blocos.

import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../estilo/ler-o-estilo";

const css = lerOEstilo();

/** As declarações da regra com este seletor exato (os espaços e as quebras de linha não contam). */
function regra(seletor: string): string | undefined {
  const semComentarios = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, sel, corpo] of semComentarios.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (sel.trim().replace(/\s+/g, " ") === seletor) return corpo.replace(/\s+/g, " ").trim();
  }
  return undefined;
}
/** O valor de uma propriedade numa lista de declarações. */
function valor(declaracoes: string | undefined, prop: string): string | undefined {
  return declaracoes?.match(new RegExp(`(?:^|; )${prop}: ([^;]+);`))?.[1];
}

describe("o título repetido selecionado (percepção 9)", () => {
  it("acende ao ser clicado (com :focus, e não só com :focus-visible), com o contorno do bloco selecionado", () => {
    const selecionado = regra("button.ab-titulo-repetido:focus");
    expect(selecionado).toBeDefined();
    expect(valor(selecionado, "box-shadow")).toBe(valor(regra(".texto.ProseMirror-focused > .bloco-selecionado:not(.quebra)"), "box-shadow"));
    // Como um bloco do texto, a letra não muda de cor.
    expect(valor(selecionado, "color")).toBeUndefined();
  });
});

describe("o título repetido igual a um título do texto (revisão das fotos da R6c)", () => {
  const titulo = regra(".ab-titulo-repetido");
  const lugar = regra(".ab-titulo-repetido-lugar");

  it("tem a letra do Título 1: o mesmo tamanho, sobre a mesma base, o mesmo peso e a mesma altura de linha", () => {
    expect(valor(lugar, "font-size")).toBe(valor(regra(".texto"), "font-size"));
    expect(valor(titulo, "font-size")).toBe(valor(regra(".texto h1"), "font-size"));
    const dosTitulos = regra(".texto h1, .texto h2, .texto h3, .texto h4, .texto h5");
    expect(valor(titulo, "font-weight")).toBe(valor(dosTitulos, "font-weight"));
    expect(valor(titulo, "line-height")).toBe(valor(dosTitulos, "line-height"));
  });

  it("fica à esquerda, como os títulos do texto, e sem fundo ao passar o mouse", () => {
    expect(css).not.toMatch(/\.ab-titulo-repetido[^{]*\{[^}]*(text-align: center|justify-content: center)/);
    expect(regra("button.ab-titulo-repetido:hover")).toBeUndefined();
  });

  it("leva o nome “Título repetido” na margem, como a etiqueta dos blocos, e só com o mouse, selecionado ou com “Ver elementos”", () => {
    const etiqueta = regra(".ab-titulo-repetido::after");
    expect(valor(etiqueta, "content")).toBe('"Título repetido"');
    const doBloco = regra(".texto > *::after");
    for (const p of ["right", "width", "top", "font-size", "color", "text-align"]) expect(valor(etiqueta, p)).toBe(valor(doBloco, p));
    expect(valor(etiqueta, "opacity")).toBe("0");
    expect(valor(regra("button.ab-titulo-repetido:hover::after, button.ab-titulo-repetido:focus::after, .ab-titulo-repetido-lugar.ver-elementos .ab-titulo-repetido::after"), "opacity")).toBe("1");
  });
});
