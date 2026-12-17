import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { faltamDadosDaObra } from "./faltam";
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
