// O estilo do Localizar e substituir (R6d): a atual mais forte e com contorno, as outras mais claras, tudo pelas variáveis.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/estilo/localizar.css", "utf-8");
const regra = (seletor: string) => css.match(new RegExp(`${seletor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

describe("o estilo do Localizar", () => {
  it("as palavras achadas usam `achado`; a atual, `achado-atual` com o contorno `achado-contorno`", () => {
    expect(regra(".texto .achado")).toContain("background: var(--achado)");
    expect(regra(".texto .achado.achado-atual")).toContain("background: var(--achado-atual)");
    expect(regra(".texto .achado.achado-atual")).toContain("var(--achado-contorno)");
  });
  it("a barrinha e o cartão flutuam com a sombra das peças que flutuam", () => {
    expect(regra(".localizar")).toContain("box-shadow: var(--sombra-flutua)");
    expect(regra(".localizar")).toContain("background: var(--superficie)");
  });
  it("o ponto de ancoragem não ocupa lugar no texto nem na gaveta", () => {
    expect(regra(".localizar-lugar")).toMatch(/width:\s*0/);
  });
  it("o cartão do Ctrl+H tem no máximo 312 px e não cobre a ponta das linhas do texto a 1400 px (R8d, linha 26 da lista final)", () => {
    // Medido no Chrome com o trabalho de teste: com 340 px o cartão cobria 6 px do texto a 1400 px e 23 px a 1366.
    const largura = Number(regra(".localizar--cartao").match(/width:\s*(\d+)px/)?.[1]);
    expect(largura).toBeGreaterThan(0);
    expect(largura).toBeLessThanOrEqual(312);
  });
  it("a linha de apoio do cartão (\"3 em citações não mudam\") usa as variáveis do sistema de design", () => {
    const apoio = regra(".localizar__apoio");
    expect(apoio).toContain("var(--letra-");
    expect(apoio).not.toMatch(/#[0-9a-f]{3,6}/i);
  });
});
