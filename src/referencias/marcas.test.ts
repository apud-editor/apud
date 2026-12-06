// As marcas "nas referências" e "consultada" de uma obra sem citação (5d-2).

import { describe, expect, it } from "vitest";
import { comAMarca, comForaDaLista, foraDaListaDasQueExistem, marcasDasQueExistem, situacaoDaObra, temObraSemCitacao } from "./marcas";

describe("marcar uma obra que não é citada", () => {
  it("põe, troca e tira a marca; sem nenhuma, o campo some", () => {
    const a = comAMarca(undefined, "silva", "nas referências");
    expect(a).toEqual({ silva: "nas referências" });
    expect(comAMarca(a, "silva", "consultada")).toEqual({ silva: "consultada" });
    expect(comAMarca(a, "costa", "consultada")).toEqual({ silva: "nas referências", costa: "consultada" });
    expect(comAMarca(a, "silva", null)).toBeUndefined();
    expect(comAMarca(undefined, "silva", null)).toBeUndefined();
  });

  it("apagar a fonte apaga a marca dela", () => {
    expect(marcasDasQueExistem({ silva: "consultada", costa: "nas referências" }, ["costa"])).toEqual({ costa: "nas referências" });
    expect(marcasDasQueExistem({ silva: "consultada" }, [])).toBeUndefined();
    expect(marcasDasQueExistem(undefined, ["a"])).toBeUndefined();
  });

  it("só conta a marca de uma obra que existe", () => {
    expect(temObraSemCitacao({ silva: "consultada" }, ["silva"])).toBe(true);
    expect(temObraSemCitacao({ silva: "consultada" }, ["costa"])).toBe(false);
    expect(temObraSemCitacao(undefined, ["silva"])).toBe(false);
  });

  it("a gaveta diz o que é da obra: citada, marcada ou ainda não citada (a marca não vale para obra citada)", () => {
    expect(situacaoDaObra(0, undefined)).toBe("ainda não citada");
    expect(situacaoDaObra(1, undefined)).toBe("citada 1 vez");
    expect(situacaoDaObra(3, "consultada")).toBe("citada 3 vezes");
    expect(situacaoDaObra(0, "nas referências")).toBe("entra nas referências, sem citação");
    expect(situacaoDaObra(0, "consultada")).toBe("consultada, sem citação");
  });
});

describe("a marca \"fora da lista\" (5f-4b)", () => {
  it("põe, repete sem duplicar e tira", () => {
    const a = comForaDaLista(undefined, "silva", true);
    expect(a).toEqual(["silva"]);
    expect(comForaDaLista(a, "silva", true)).toEqual(["silva"]);
    expect(comForaDaLista(a, "costa", true)).toEqual(["silva", "costa"]);
    expect(comForaDaLista(a, "silva", false)).toBeUndefined();
    expect(comForaDaLista(undefined, "silva", false)).toBeUndefined();
  });
  it("só guarda as obras que ainda existem", () => {
    expect(foraDaListaDasQueExistem(["a", "b"], ["b", "c"])).toEqual(["b"]);
    expect(foraDaListaDasQueExistem(["a"], ["b"])).toBeUndefined();
    expect(foraDaListaDasQueExistem(undefined, ["b"])).toBeUndefined();
  });
});

describe("a situação da obra com os blocos \"Referência da obra\" (5f-4b)", () => {
  it("diz em quantos blocos a obra está", () => {
    expect(situacaoDaObra(0, undefined, 1)).toBe("em 1 bloco");
    expect(situacaoDaObra(0, undefined, 3)).toBe("em 3 blocos");
    expect(situacaoDaObra(2, undefined, 1)).toBe("citada 2 vezes · em 1 bloco");
    expect(situacaoDaObra(0, "consultada", 2)).toBe("consultada, sem citação · em 2 blocos");
  });
  it("sem blocos, nada muda", () => {
    expect(situacaoDaObra(0, undefined, 0)).toBe("ainda não citada");
    expect(situacaoDaObra(1, undefined)).toBe("citada 1 vez");
  });
});
