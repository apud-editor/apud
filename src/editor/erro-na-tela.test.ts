import { describe, expect, it } from "vitest";
import { erroNaTela } from "./erro-na-tela";

describe("erroNaTela (R19b)", () => {
  it("começa com maiúscula, também depois das aspas", () => {
    expect(erroNaTela("“tamanho” precisa ser uma medida em pt.")).toBe("“Tamanho” precisa ser uma medida em pt.");
    expect(erroNaTela("as exceções do bloco estão estragadas")).toBe("As exceções do bloco estão estragadas");
  });

  it("não mexe no que já começa assim", () => {
    expect(erroNaTela("“Texto › tamanho” precisa ser…")).toBe("“Texto › tamanho” precisa ser…");
    expect(erroNaTela("")).toBe("");
  });
});
