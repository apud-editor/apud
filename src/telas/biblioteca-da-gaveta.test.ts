import { describe, expect, it } from "vitest";
import { fraseDeUsadaEm } from "./biblioteca-da-gaveta";

describe("\"usada em\" na aba Biblioteca", () => {
  it("um, dois ou muitos trabalhos; nenhum, nada", () => {
    expect(fraseDeUsadaEm(undefined)).toBeNull();
    expect(fraseDeUsadaEm([])).toBeNull();
    expect(fraseDeUsadaEm(["Relato"])).toBe("usada em Relato");
    expect(fraseDeUsadaEm(["Relato", "Artigo"])).toBe("usada em Relato e Artigo");
    expect(fraseDeUsadaEm(["A", "B", "C"])).toBe("usada em A, B e mais 1");
    expect(fraseDeUsadaEm(["A", "B", "C", "D", "E"])).toBe("usada em A, B e mais 3");
  });
});
