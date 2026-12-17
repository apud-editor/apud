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
});
