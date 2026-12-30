// O que se digita na fórmula sem saber código (R27a-2): as palavras e os sinais que viram o que dizem.

import { describe, expect, it } from "vitest";
import { palavraCompleta, PALAVRAS, SINAIS_COMPOSTOS, semTeclaMorta, SINAL_DA_TECLA, sinalCompleto } from "./escrever";
import { lerFormula } from "./ler";

describe("as palavras", () => {
  it("as do dia a dia viram o que dizem, com acento ou sem", () => {
    for (const [escrito, vira] of [["raiz", "\\sqrt{#?}"], ["soma", "\\sum"], ["integral", "\\int"], ["sen", "\\operatorname{sen}"], ["tg", "\\operatorname{tg}"], ["alfa", "\\alpha"], ["infinito", "\\infty"], ["média", "\\bar{#?}"], ["Δ", null]] as const)
      expect(palavraCompleta(escrito)?.vira ?? null, escrito).toBe(vira);
  });

  it("no meio de letras, só as que não se confundem com um produto", () => {
    expect(palavraCompleta("xalfa")).toEqual({ palavra: "alfa", vira: "\\alpha" });
    expect(palavraCompleta("beta")).toEqual({ palavra: "beta", vira: "\\beta" });
    for (const x of ["api", "xtg", "abc", "mu", "xy"]) expect(palavraCompleta(x), x).toBeNull();
  });

  it("tudo o que elas escrevem o nosso leitor entende", () => {
    for (const [de, vira] of Object.entries({ ...PALAVRAS, ...SINAIS_COMPOSTOS, ...SINAL_DA_TECLA })) expect(lerFormula(`x ${vira.replace(/#\?/g, "a")}`).erro, de).toBeUndefined();
  });
});

describe("os sinais", () => {
  it("o mais comprido vence, e um sinal sozinho não é composto", () => {
    expect(sinalCompleto("x<=")).toEqual({ palavra: "<=", vira: "\\leq" });
    expect(sinalCompleto("<=>")).toEqual({ palavra: "<=>", vira: "\\Leftrightarrow" });
    expect(sinalCompleto("=")).toBeNull();
  });

  it("o circunflexo do teclado brasileiro, que chega junto da letra", () => {
    expect(semTeclaMorta("xâ")).toBe("x^a");
    expect(semTeclaMorta("ção")).toBe("ção");
  });
});
