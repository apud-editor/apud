// R6a: as regras do estilo da moldura que nenhum teste de tela desenha (o jsdom não mede).
import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../../estilo/ler-o-estilo";

const css = lerOEstilo();
const regra = (seletor: string) => {
  const i = css.indexOf(seletor + " {");
  expect(i, seletor).toBeGreaterThanOrEqual(0);
  return css.slice(i, css.indexOf("}", i));
};

describe("o Ver elementos sem espaço à esquerda do texto (reforma-decisoes-visual.md, seção 7)", () => {
  it("com o Ver elementos, a etiqueta sobe para cima do bloco, à esquerda, e os blocos ganham 20 px", () => {
    const etiqueta = regra(".md-colunas > .folha[data-sem-etiqueta] .texto.ver-elementos > *::after");
    expect(etiqueta).toMatch(/bottom:\s*100%/);
    expect(etiqueta).toMatch(/left:\s*0/);
    expect(etiqueta).not.toMatch(/display:\s*none/);
    expect(regra(".md-colunas > .folha[data-sem-etiqueta] .texto.ver-elementos > *")).toMatch(/margin-top:.*var\(--esp-20\)/);
  });

  it("sem o Ver elementos, só a etiqueta do cursor e a do mouse saem", () => {
    expect(regra(".md-colunas > .folha[data-sem-etiqueta] .texto:not(.ver-elementos) > *::after")).toMatch(/display:\s*none/);
    // A regra de antes, que escondia tudo, inclusive com o Ver elementos ligado, não volta.
    expect(css).not.toContain(".md-colunas > .folha[data-sem-etiqueta] .texto > *::after {");
  });
});

describe("o zoom do texto (R20b)", () => {
  it("o texto e a Abertura crescem, e as medidas em px da tela se dividem pelo zoom", () => {
    const texto = regra(".md-colunas > .folha .texto,\n.md-colunas > .folha .ab");
    expect(texto).toMatch(/zoom: var\(--zoom-do-texto, 1\)/);
    for (const nome of ["width", "margin-left", "padding-left", "padding-right"]) expect(texto).toMatch(new RegExp(`${nome}: calc\\(.*/ var\\(--zoom-do-texto, 1\\)\\)`));
  });
  it("o que é do programa e mora dentro do texto leva o zoom contrário", () => {
    const i = css.indexOf("zoom: calc(1 / var(--zoom-do-texto, 1))");
    const seletor = css.slice(css.lastIndexOf("}", i), i);
    for (const peca of [".divisa-da-coluna", ".balao-da-divisa", ".espaco-tamanhos", ".ab-margem", ".ab-peca-margem", ".ab-mais__botao", ".texto > *::after", "[data-palavras]::before"]) expect(seletor, peca).toContain(peca);
  });
  it("a pinça não aumenta o programa inteiro em lugar nenhum", () => {
    expect(regra("\nhtml")).toBeTruthy();
    expect(css).toMatch(/\nhtml \{\s*touch-action: pan-x pan-y;/);
  });
});
