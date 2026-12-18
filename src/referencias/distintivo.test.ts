import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { resumosComDistintivo } from "./distintivo";

const obra = (id: string, parcial: Partial<Referencia>): Referencia => ({ id, tipo: "livro", autores: [], titulo: id, ...parcial });
const pavanJ = obra("a", { autores: [{ sobrenome: "Pavan", prenomes: "Juliana" }], titulo: "Grupos", data: { ano: 2025 } });
const pavanL = obra("b", { autores: [{ sobrenome: "Pavan", prenomes: "Luís" }], titulo: "Redes", data: { ano: 2025 }, tipo: "artigo", publicacao: { titulo: "Revista Brasileira", volume: "4" } });
const silva = obra("c", { autores: [{ sobrenome: "Silva", prenomes: "João" }], titulo: "Clínica", data: { ano: 2019 } });

describe("o que distingue uma obra de outra (M-21)", () => {
  it("duas obras do mesmo sobrenome ganham a inicial no autor", () => {
    const r = resumosComDistintivo([pavanJ, pavanL, silva]);
    expect(r.get("a")!.autores).toBe("Pavan, J.");
    expect(r.get("b")!.autores).toBe("Pavan, L.");
  });
  it("um sobrenome só fica como está", () => {
    expect(resumosComDistintivo([pavanJ, silva]).get("c")!.autores).toBe("Silva");
    expect(resumosComDistintivo([pavanJ, silva]).get("a")!.autores).toBe("Pavan");
  });
  it("no mesmo ano, a linha de baixo traz a revista e o volume (quando a obra os tem)", () => {
    const r = resumosComDistintivo([pavanJ, pavanL]);
    expect(r.get("b")!.pista).toBe("Revista Brasileira, v. 4");
    expect(r.get("a")!.pista).toBe("");
  });
  it("os volumes de um livro, no mesmo ano, ganham o volume (R6j, M-50)", () => {
    const v1 = obra("v1", { autores: [{ sobrenome: "Foucault", prenomes: "Michel" }], titulo: "História da sexualidade", volume: "1", data: { ano: 1988 } });
    const v2 = { ...v1, id: "v2", volume: "2" };
    const r = resumosComDistintivo([v1, v2]);
    expect(r.get("v1")!.pista).toBe("v. 1");
    expect(r.get("v2")!.pista).toBe("v. 2");
  });
  it("em anos diferentes não há pista", () => {
    const outra = { ...pavanL, data: { ano: 2020 } };
    expect(resumosComDistintivo([pavanJ, outra]).get("b")!.pista).toBe("");
  });
  it("a letra do ano que o motor deu entra no ano", () => {
    expect(resumosComDistintivo([pavanJ, pavanL], [pavanJ, pavanL], { a: "2025a", b: "2025b" }).get("a")!.ano).toBe("2025a");
  });
  it("a lista pode ser menor que o universo: o mesmo sobrenome na biblioteca também pede a inicial", () => {
    expect(resumosComDistintivo([pavanJ], [pavanJ, pavanL]).get("a")!.autores).toBe("Pavan, J.");
  });
  it("a obra duas vezes (a do trabalho e a cópia da biblioteca) não pede inicial", () => {
    expect(resumosComDistintivo([pavanJ], [pavanJ, { ...pavanJ }]).get("a")!.autores).toBe("Pavan");
  });
});
