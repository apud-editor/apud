// A errata com a Prévia aberta (R0d-4, item 56 do roteiro): as colunas de texto ("Onde se lê", "Leia-se") ficavam
// com quase nada de largura, porque Folha e Linha (92 px cada) e a coluna do "Tirar" (56 px) comiam a coluna estreita
// do editor, e as palavras quebravam letra a letra ("acoli/ment/o"). Nenhum teste desenha a tela; este confere a regra
// do CSS, e a conferência da tela é no Chrome.

import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../estilo/ler-o-estilo";

const css = lerOEstilo();
const regra = (seletor: string): string => {
  const i = css.indexOf(`\n${seletor} {`);
  if (i < 0) throw new Error(`a regra ${seletor} não está no estilo`);
  return css.slice(i, css.indexOf("}", i));
};
const largura = (bloco: string) => Number(/width:\s*(\d+)px/.exec(bloco)?.[1]);

describe("a tabelinha da Abertura (a errata, as siglas, os símbolos) numa coluna estreita", () => {
  it("Folha e Linha ficam estreitas, para as colunas de texto terem a largura que sobra", () => {
    expect(largura(regra(".ab-tabela th.estreita,\n.ab-tabela td.estreita"))).toBeLessThanOrEqual(56);
  });
  it("a coluna curta (a sigla, o símbolo) cabe o nome do cabeçalho e uma sigla de cinco letras, sem cobrir a coluna do lado (M-32, R6c)", () => {
    // Antes, a coluna da sigla era "estreita" (40 px): "RAPS" quebrava e "Símbolo" passava por cima de "Significado".
    expect(largura(regra(".ab-tabela th.curta,\n.ab-tabela td.curta"))).toBeGreaterThanOrEqual(112);
    const th = regra(".ab-tabela th");
    expect(th).toMatch(/overflow-wrap:\s*break-word/);
  });
  it("a coluna do “Tirar” é pequena", () => {
    expect(largura(regra(".ab-tabela .ab-tabela-acao"))).toBeLessThanOrEqual(48);
  });
  it("as células quebram só entre palavras; a palavra que não cabe sozinha na linha é a única que se parte", () => {
    const celulas = regra(".ab .ab-tabela input,\n.ab-celula-estatica,\n.ab-celula-campo .area-da-abertura");
    expect(celulas).not.toMatch(/overflow-wrap:\s*anywhere/);
    expect(celulas).toMatch(/overflow-wrap:\s*break-word/);
  });
});
