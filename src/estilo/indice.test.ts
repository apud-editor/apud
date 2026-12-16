import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { nomesDoIndice } from "./ler-o-estilo";

const PASTA = join(import.meta.dirname, ".");

describe("o índice do estilo (R5c)", () => {
  it("lista todo arquivo .css da pasta, uma vez só (um esquecido sumiria da tela sem nenhum erro)", () => {
    const naPasta = readdirSync(PASTA)
      .filter((nome) => nome.endsWith(".css") && nome !== "indice.css")
      .sort();
    const noIndice = nomesDoIndice();

    expect(new Set(noIndice).size).toBe(noIndice.length); // nenhum repetido
    expect([...noIndice].sort()).toEqual(naPasta);
  });
});
