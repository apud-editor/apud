import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { faltamDadosDaObra, obrasQueSaem } from "./faltam";
import type { Bloco } from "../documento/modelo";
import type { ChaveMostrada } from "./previa-do-formulario";

const modelo = (chaves: ChaveMostrada[]) => ({ camposMostrados: async () => new Set<ChaveMostrada>(chaves) });
const livro: Referencia = { id: "a", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Obra", data: { ano: 2019 }, editora: "Editora X", cidade: "São Paulo" } as Referencia;

describe("faltamDadosDaObra", () => {
  it("a obra com o que o modelo usa não tem falta", async () => {
    expect(await faltamDadosDaObra(livro, modelo(["titulo", "editora", "cidade"]))).toBe(false);
  });
  it("sem autor, ou sem ano, falta", async () => {
    expect(await faltamDadosDaObra({ ...livro, autores: [] }, modelo([]))).toBe(true);
    expect(await faltamDadosDaObra({ ...livro, data: undefined }, modelo([]))).toBe(true);
  });
  it("um campo vazio que o modelo mostra faz falta; o que ele não mostra, não", async () => {
    const semEditora = { ...livro, editora: undefined } as Referencia;
    expect(await faltamDadosDaObra(semEditora, modelo(["editora"]))).toBe(true);
    expect(await faltamDadosDaObra(semEditora, modelo(["titulo"]))).toBe(false);
  });
});

describe("obrasQueSaem (R9b, W19)", () => {
  it("a citada e a marcada saem; a “ainda não citada” não", () => {
    const outra = { ...livro, id: "b" } as Referencia;
    const marcada = { ...livro, id: "c" } as Referencia;
    const citacao = { tipo: "parenteses", obras: [{ referencia: "a" }] };
    const blocos = [{ tipo: "paragrafo", trechos: [{ texto: "Como diz " }, { citacao }] }] as unknown as Bloco[];
    expect(obrasQueSaem([livro, outra, marcada], blocos, { c: "nas referências" }).map((r) => r.id)).toEqual(["a", "c"]);
  });
});
