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
