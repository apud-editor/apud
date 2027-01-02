// M-32 (R2d-2): o texto-guia (o "placeholder") de um campo vazio não se desenha por cima de outro texto. Sem navegador aqui, a
// conferência é sobre as regras do CSS que o decidem (a prova na tela foi feita num Chrome, no registro da parte).

import { describe, expect, it } from "vitest";
import { lerOEstilo } from "../estilo/ler-o-estilo";

const css = lerOEstilo().replace(/\/\*[\s\S]*?\*\//g, "");
/** As declarações da regra cujo seletor é exatamente este (a última, se houver mais de uma). */
const regra = (seletor: string): string => {
  const achadas = [...css.matchAll(/(?:^|\n)([^{}\n][^{}]*)\{([^}]*)\}/g)].filter((m) => m[1]!.trim() === seletor).map((m) => m[2]!);
  return achadas.join("\n");
};

describe("o texto-guia do título do apêndice e do anexo", () => {
  it("vai depois do rótulo que o modelo põe (“APÊNDICE A”), e não flutua por cima dele", () => {
    const guia = regra(".texto > .parte-depois.is-empty::before");
    expect(guia).toMatch(/float:\s*none/);
    expect(guia).toMatch(/height:\s*auto/);
    expect(guia).toMatch(/order:\s*2/);
    expect(regra(".texto > .parte-depois.is-empty")).toMatch(/display:\s*flex/);
  });
  it("com o título embaixo do rótulo, o texto-guia fica na linha de baixo", () => {
    expect(regra(".texto > .parte-depois.is-empty[data-titulo-embaixo]")).toMatch(/flex-direction:\s*column/);
  });
});

describe("o texto-guia dos campos da Abertura (a errata, os resumos…)", () => {
  // R27o-6: o texto-guia flutua, para o cursor ficar na linha dele, mas o campo o contém (flow-root) e cresce com ele. Medido num
  // Chrome de verdade em testes/navegador/abertura-no-teclado.test.ts.
  it("fica dentro do campo, sem altura zero: o campo cresce junto, sem invadir o que vem abaixo", () => {
    const guia = regra(".campo-da-abertura p.is-editor-empty:first-child::before");
    expect(guia).not.toMatch(/height:\s*0/);
    expect(guia).toMatch(/max-width:\s*100%/);
    expect(regra(".campo-da-abertura p.is-editor-empty:first-child")).toMatch(/display:\s*flow-root/);
  });
});
