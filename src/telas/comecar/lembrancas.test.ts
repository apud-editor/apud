import { describe, expect, it } from "vitest";
import { CHAVE_DO_NOVO_TRABALHO, gravarLembrancaDoNovoTrabalho, lerLembrancaDoNovoTrabalho } from "./lembrancas";

const armazem = () => {
  const dados = new Map<string, string>();
  return { dados, getItem: (c: string) => dados.get(c) ?? null, setItem: (c: string, v: string) => void dados.set(c, v) };
};

describe("o que o Novo trabalho lembra", () => {
  it("na primeira vez não lembra nada", () => {
    expect(lerLembrancaDoNovoTrabalho(armazem())).toEqual({});
    expect(lerLembrancaDoNovoTrabalho(null)).toEqual({});
  });

  it("guarda e devolve o tipo, os autores, o modelo e o idioma", () => {
    const a = armazem();
    gravarLembrancaDoNovoTrabalho({ tipo: "resenha", autores: ["Maria Silva", "João Souza"], modelo: "abnt", idioma: "en" }, a);
    expect(lerLembrancaDoNovoTrabalho(a)).toEqual({ tipo: "resenha", autores: ["Maria Silva", "João Souza"], modelo: "abnt", idioma: "en" });
    expect([...a.dados.keys()]).toEqual([CHAVE_DO_NOVO_TRABALHO]);
  });

  it("ignora o tipo que saiu da lista, os autores vazios e o que está torto", () => {
    const a = armazem();
    a.dados.set(CHAVE_DO_NOVO_TRABALHO, JSON.stringify({ tipo: "tipo-que-nao-existe", autores: ["", "  ", "Ana"], modelo: 3, idioma: "" }));
    expect(lerLembrancaDoNovoTrabalho(a)).toEqual({ autores: ["Ana"] });
    a.dados.set(CHAVE_DO_NOVO_TRABALHO, "{não é json");
    expect(lerLembrancaDoNovoTrabalho(a)).toEqual({});
  });
});
