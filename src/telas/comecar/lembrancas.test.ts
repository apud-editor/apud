import { describe, expect, it } from "vitest";
import { aprenderNomesDeAutor, CHAVE_DO_NOVO_TRABALHO, esquecerNomeDeAutor, gravarLembrancaDoNovoTrabalho, lerLembrancaDoNovoTrabalho, lerNomesDeAutor, nomesQueCombinam } from "./lembrancas";

const armazem = () => {
  const dados = new Map<string, string>();
  return { dados, getItem: (c: string) => dados.get(c) ?? null, setItem: (c: string, v: string) => void dados.set(c, v) };
};

describe("o que o Novo trabalho lembra", () => {
  it("na primeira vez não lembra nada", () => {
    expect(lerLembrancaDoNovoTrabalho(armazem())).toEqual({});
    expect(lerLembrancaDoNovoTrabalho(null)).toEqual({});
  });

  it("guarda e devolve o tipo, o modelo e o idioma, sem mexer nos nomes conhecidos", () => {
    const a = armazem();
    aprenderNomesDeAutor(["Maria Silva"], a);
    gravarLembrancaDoNovoTrabalho({ tipo: "resenha", modelo: "abnt", idioma: "en" }, a);
    expect(lerLembrancaDoNovoTrabalho(a)).toEqual({ tipo: "resenha", modelo: "abnt", idioma: "en" });
    expect(lerNomesDeAutor(a)).toEqual(["Maria Silva"]);
    expect([...a.dados.keys()]).toEqual([CHAVE_DO_NOVO_TRABALHO]);
  });

  it("ignora o tipo que saiu da lista, os nomes vazios e o que está torto", () => {
    const a = armazem();
    a.dados.set(CHAVE_DO_NOVO_TRABALHO, JSON.stringify({ tipo: "tipo-que-nao-existe", autores: ["", "  ", "Ana"], modelo: 3, idioma: "" }));
    expect(lerLembrancaDoNovoTrabalho(a)).toEqual({});
    expect(lerNomesDeAutor(a)).toEqual(["Ana"]);
    a.dados.set(CHAVE_DO_NOVO_TRABALHO, "{não é json");
    expect(lerLembrancaDoNovoTrabalho(a)).toEqual({});
  });
});

describe("os nomes de autor conhecidos (R18a)", () => {
  it("os autores que o Novo trabalho lembrava antes viram as primeiras sugestões, e o que se esquece não volta", () => {
    const a = armazem();
    a.dados.set(CHAVE_DO_NOVO_TRABALHO, JSON.stringify({ tipo: "artigo", autores: ["Maria Silva", "João Souza"], modelo: "abnt" }));
    expect(lerNomesDeAutor(a)).toEqual(["Maria Silva", "João Souza"]);
    esquecerNomeDeAutor("Maria Silva", a);
    esquecerNomeDeAutor("João Souza", a);
    expect(lerNomesDeAutor(a)).toEqual([]);
    expect(lerLembrancaDoNovoTrabalho(a)).toEqual({ tipo: "artigo", modelo: "abnt" });
  });

  it("os usados por último vêm primeiro, sem repetir (nem com outro acento ou maiúscula)", () => {
    const a = armazem();
    aprenderNomesDeAutor(["Jose Lima", "Ana Costa"], a);
    aprenderNomesDeAutor(["  Bruno   Reis ", "", "josé lima", "José Lima"], a);
    expect(lerNomesDeAutor(a)).toEqual(["Bruno Reis", "josé lima", "Ana Costa"]);
    aprenderNomesDeAutor(["", " "], a);
    expect(lerNomesDeAutor(a)).toEqual(["Bruno Reis", "josé lima", "Ana Costa"]);
  });

  it("a busca ignora acentos e maiúsculas, acha pelo sobrenome e pelo começo de cada palavra", () => {
    const nomes = ["Maria da Conceição Ávila", "João Souza", "Mário Sá"];
    expect(nomesQueCombinam(nomes, "")).toEqual(nomes);
    expect(nomesQueCombinam(nomes, "AVI")).toEqual(["Maria da Conceição Ávila"]);
    expect(nomesQueCombinam(nomes, "avila mar")).toEqual(["Maria da Conceição Ávila"]);
    expect(nomesQueCombinam(nomes, "mar")).toEqual(["Maria da Conceição Ávila", "Mário Sá"]);
    expect(nomesQueCombinam(nomes, "ouza")).toEqual([]);
    // O nome já escrito, neste campo ou em outro da mesma janela, não é sugerido.
    expect(nomesQueCombinam(nomes, "joao souza")).toEqual([]);
    expect(nomesQueCombinam(nomes, "", ["João Souza", ""])).toEqual(["Maria da Conceição Ávila", "Mário Sá"]);
  });
});
