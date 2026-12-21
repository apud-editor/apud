// Os dados ignorados (R11b) não vão nos arquivos de obras exportados: o BibTeX, o RIS e o CSL-JSON saem iguais com e sem a marca.
import { describe, expect, it } from "vitest";
import type { Referencia } from "../documento/modelo";
import { textoParaLevar } from "./arquivo";

const obras: Referencia[] = [
  { id: "costa2021", tipo: "artigo", autores: [{ sobrenome: "Costa", prenomes: "Ana" }], titulo: "Escuta no CAPS", publicacao: { titulo: "Psicologia & Sociedade", volume: "33" }, data: { ano: 2021 } },
  { id: "anonimo", tipo: "livro", autores: [], titulo: "Manual", data: { ano: 2010 } },
];
const marcadas = obras.map((o) => ({ ...o, ignorados: ["autor", "paginas"] }));

describe("os arquivos de obras exportados (R11b)", () => {
  for (const formato of ["csl-json", "bibtex", "ris"] as const) {
    it(`${formato}: igual com e sem os dados ignorados`, async () => {
      const texto = await textoParaLevar(formato, marcadas);
      expect(texto).toBe(await textoParaLevar(formato, obras));
      expect(texto).not.toContain("ignorados");
    });
  }
});
