import { describe, expect, it } from "vitest";
import { arquivoDoNome, mesmoNome, nomeLivre } from "./nomes-dos-trabalhos";

describe("os nomes dos trabalhos (R14d)", () => {
  it("maiúsculas e espaços a mais não contam; os acentos, sim", () => {
    expect(mesmoNome(" TCC  final", "tcc final ")).toBe(true);
    expect(mesmoNome("Ação", "AÇÃO")).toBe(true);
    expect(mesmoNome("Avo", "Avó")).toBe(false);
  });

  it("o primeiro número livre, na tela e no arquivo", () => {
    expect(nomeLivre("TCC", ["TCC"], ["TCC.apud"])).toBe("TCC (2)");
    expect(nomeLivre("TCC", ["TCC", "tcc (2)"], [])).toBe("TCC (3)");
    // O arquivo ocupado por outro nome também conta: os dois saem com o mesmo número.
    expect(nomeLivre("TCC", ["TCC"], ["TCC.apud", "tcc (2).apud"])).toBe("TCC (3)");
    expect(nomeLivre("TCC (2)", ["TCC (2)"], [])).toBe("TCC (3)");
    expect(nomeLivre("Relatório (2024)", ["Relatório (2024)"], [])).toBe("Relatório (2024) (2)");
  });

  it("um nome comprido é encurtado para o número caber no arquivo", () => {
    const longo = "a".repeat(200);
    const livre = nomeLivre(longo, [longo], [arquivoDoNome(longo)]);
    expect(livre).toBe(`${"a".repeat(116)} (2)`);
    expect(arquivoDoNome(livre)).toBe(`${livre}.apud`);
  });

  it("o arquivo segue as regras do Windows", () => {
    expect(arquivoDoNome("TCC: parte 1?")).toBe("TCC parte 1.apud");
    expect(arquivoDoNome("???")).toBe("Trabalho sem título.apud");
    expect(arquivoDoNome("con")).toBe("Trabalho sem título con.apud");
  });
});
