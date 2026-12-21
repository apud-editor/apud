// R9a, W1: no programa, os controles da janela do Windows (–, □, ✕) ficam no canto de cima à direita, por cima de tudo. Cada
// barra que chega a esse canto deixa o lugar deles livre, com folga, para um clique perto do ícone das Preferências (ou do
// "Exportar…", ou do "Sair do foco") não fechar o Apud. O jsdom não mede: o teste lê o estilo.
import { describe, expect, it } from "vitest";
import { lerOEstilo } from "./ler-o-estilo";

const css = lerOEstilo();
const regra = (seletor: string) => {
  const i = css.indexOf(seletor + " {");
  expect(i, seletor).toBeGreaterThanOrEqual(0);
  return css.slice(i, css.indexOf("}", i));
};
const px = (texto: string, propriedade: string) => {
  const m = texto.match(new RegExp(`${propriedade}:\\s*(\\d+)px`));
  expect(m, `${propriedade} em px`).not.toBeNull();
  return Number(m![1]);
};

describe("os controles da janela não ficam em cima de nenhum botão (R9a, W1)", () => {
  const controles = regra(".jn-botao");
  const larguraDosControles = 3 * px(controles, "width");
  const FOLGA = 16;

  it("os três botões juntos medem 138 px", () => {
    expect(larguraDosControles).toBe(138);
  });

  it.each([
    [".jn-sem-barra .foco-sair", "right"],
  ])("%s deixa o lugar dos controles livre, com folga", (seletor, propriedade) => {
    expect(px(regra(seletor), propriedade)).toBeGreaterThanOrEqual(larguraDosControles + FOLGA);
  });

  // R10c: no cabeçalho, só a linha de cima deixa o lugar (a margem dela mais a folga do cabeçalho); a de baixo, com
  // "Exportar…", fica embaixo dos controles e vai até a beira.
  it("a linha de cima do cabeçalho deixa o lugar dos controles livre, com folga", () => {
    const folgaDoCabecalho = 16; // o padding-right do cabeçalho (var(--esp-16))
    expect(px(regra(".jn-sem-barra .md-cabecalho__linha--topo"), "margin-right") + folgaDoCabecalho).toBeGreaterThanOrEqual(larguraDosControles + FOLGA);
  });

  // R10c: a barra do alto tem a faixa de cima livre: o que fica embaixo (aba de 36 px a 6 px da linha) começa abaixo dos
  // controles da janela (32 px de altura).
  it("a barra do alto deixa a faixa dos controles livre em cima", () => {
    const barra = regra(".tt-barra");
    expect(barra).toMatch(/align-items:\s*flex-end/);
    expect(px(barra, "height") - 6 - 36).toBeGreaterThanOrEqual(32); // --altura-32: a altura dos botões da janela
  });
});
