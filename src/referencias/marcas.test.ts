// As marcas "nas referências" e "consultada" de uma obra sem citação (5d-2).

import { describe, expect, it } from "vitest";
import { comAMarca, marcasDasQueExistem, situacaoDaObra, temObraSemCitacao } from "./marcas";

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
