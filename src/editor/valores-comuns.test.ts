import { describe, expect, it } from "vitest";
import { mudarTodos } from "../modelos/excecoes";
import { carregarModelo } from "../../scripts/prova-lib";
import { entrelinhaParaATela, lerAEntrelinha, lerOTamanho, mesmoNumero, tamanhoParaATela } from "./valores-comuns";

describe("o tamanho escrito à mão", () => {
  it.each([
    ["12", "12 pt"],
    ["12 pt", "12 pt"],
    ["10,5", "10,5 pt"],
    ["10.5pt", "10,5 pt"],
    ["6", "6 pt"],
    ["72", "72 pt"],
  ])("aceita %s", (escrito, esperado) => expect(lerOTamanho(escrito)).toEqual({ ok: true, escrito: esperado }));

  it("diz o limite em uma frase curta", () => {
    expect(lerOTamanho("5")).toEqual({ ok: false, erro: "O tamanho vai de 6 a 72 pt." });
    expect(lerOTamanho("73")).toEqual({ ok: false, erro: "O tamanho vai de 6 a 72 pt." });
  });
  it("só aceita meio em meio ponto, porque o Word só guarda assim", () => {
    expect(lerOTamanho("10,3").ok).toBe(false);
    expect(lerOTamanho("12,5").ok).toBe(true);
  });
  it("não aceita letras", () => expect(lerOTamanho("grande").ok).toBe(false));
});

describe("a entrelinha escrita à mão", () => {
  it.each([["1"], ["1,15"], ["1,37"], ["1.5"], ["2"], ["3"], ["simples"], ["duplo"]])("aceita %s", (escrito) => expect(lerAEntrelinha(escrito).ok).toBe(true));
  it.each([["0,9"], ["3,1"], ["muito"]])("recusa %s com uma frase curta", (escrito) => {
    const r = lerAEntrelinha(escrito);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro.length).toBeLessThan(60);
  });
  it("o motor lê o que o campo escreve (inclusive 1,15 e 1,37)", () => {
    const m = carregarModelo("abnt.txt");
    for (const t of ["1", "1,15", "1,37", "3", "2"]) {
      const lido = lerAEntrelinha(t);
      expect(lido.ok).toBe(true);
      if (lido.ok) expect(mudarTodos(m, {}, "paragrafo", "entrelinha", lido.escrito).ok, t).toBe(true);
    }
  });
  it("o motor lê o tamanho escrito à mão (10,5 e 12,5)", () => {
    const m = carregarModelo("abnt.txt");
    for (const t of ["10,5", "12,5", "6", "72"]) {
      const lido = lerOTamanho(t);
      expect(lido.ok).toBe(true);
      if (lido.ok) expect(mudarTodos(m, {}, "citacaoLonga", "tamanho", lido.escrito).ok, t).toBe(true);
    }
  });
});

describe("os valores como a tela os mostra", () => {
  it("a entrelinha é sempre número", () => {
    expect(entrelinhaParaATela("simples")).toBe("1");
    expect(entrelinhaParaATela("duplo")).toBe("2");
    expect(entrelinhaParaATela("1,5")).toBe("1,5");
  });
  it("o tamanho sai sem “pt”", () => expect(tamanhoParaATela("12 pt")).toBe("12"));
  it("compara números escritos de jeitos diferentes", () => {
    expect(mesmoNumero("1,5", "1.5")).toBe(true);
    expect(mesmoNumero("12", "12 pt")).toBe(true);
    expect(mesmoNumero("12", "11")).toBe(false);
  });
});
