// 6a-1c: o conversor do Typst só traduz a forma resolvida (src/forma/) para o
// Typst. Ele não lê o modelo: nada de herança, de "só este" nem de um Leitor
// próprio. Quem precisar de um valor novo do modelo o põe na forma resolvida,
// para o Word (6a-2) ler o mesmo.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const typst = readFileSync(new URL("../conversor/typst.ts", import.meta.url), "utf8");

describe("typst.ts não lê o modelo", () => {
  it.each([
    ["a herança (valorEfetivo)", /\bvalorEfetivo\b/],
    ["o “só este” (valorNoBloco)", /\bvalorNoBloco\b/],
    ["o módulo da herança", /modelos\/herdar/],
    ["o módulo das exceções", /modelos\/excecoes/],
    ["um Leitor próprio", /class\s+Leitor/],
    ["o Leitor da forma", /forma\/leitor/],
  ])("sem %s", (_, padrao) => {
    expect(typst).not.toMatch(padrao);
  });
});
