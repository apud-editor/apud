// O que a janela Exportar avisa das figuras e das tabelas no fim do trabalho (R27o-7).

import { describe, expect, it } from "vitest";
import { artigoDeProva, FIGURAS, NO_FIM, trabalhoCom } from "../../scripts/figuras-e-tabelas-de-prova";
import { avisosDoFormato, type FormatoDeExportacao } from "./formatos";

describe("as figuras e as tabelas no fim do trabalho (R27o-7)", () => {
  const AS_IMAGENS = "As imagens das figuras ficam de fora: no fim do trabalho, saem só as legendas.";
  const avisos = (formato: FormatoDeExportacao, ajustes: Record<string, string>, blocos = artigoDeProva()) => {
    const { doc, modelo } = trabalhoCom(blocos, ajustes);
    return avisosDoFormato(formato, doc, modelo);
  };
  it("só as legendas: a janela avisa que as imagens ficaram de fora, no PDF, no PDF/A e no Word, e só quando há figura", () => {
    for (const formato of ["pdf", "pdfa", "docx"] as const) {
      expect(avisos(formato, { [FIGURAS]: "só as legendas no fim" }), formato).toContain(AS_IMAGENS);
      expect(avisos(formato, NO_FIM), formato).not.toContain(AS_IMAGENS);
      expect(avisos(formato, { [FIGURAS]: "só as legendas no fim" }, [artigoDeProva()[0]]), formato).not.toContain(AS_IMAGENS);
    }
  });
  it("no Markdown, elas saem onde estão no texto; no Word, “onde couber melhor” não conta para as do fim", () => {
    expect(avisos("md", NO_FIM).join(" ")).toContain("saem onde estão no texto");
    expect(avisos("md", {}).join(" ")).not.toContain("saem onde estão no texto");
    const ondeCouber = { "Ilustrações › Figura › lugar na página": "onde couber melhor" };
    const semApendice = artigoDeProva().slice(0, 11);
    expect(avisos("docx", ondeCouber, semApendice).join(" ")).toContain("onde couber melhor");
    expect(avisos("docx", { ...ondeCouber, ...NO_FIM }, semApendice).join(" ")).not.toContain("onde couber melhor");
  });
});
