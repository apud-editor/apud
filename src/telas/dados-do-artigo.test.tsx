// 3n-4b: Configurações › Dados. Os dados do artigo (NBR 6022) numa seção só deles, que só aparece no artigo (ou se já
// há algo escrito); a área de concentração mora na folha de aprovação, com o texto dela.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { dadosVazios, type DadosDoTrabalho } from "../documento/modelo";
import CamposDosDados from "./CamposDosDados";

const desenhar = (d: DadosDoTrabalho, completo = true) => renderToStaticMarkup(<CamposDosDados dados={d} aoMudar={() => {}} nomeDaNorma="ABNT" completo={completo} />);
const secao = (html: string, titulo: string) => html.match(new RegExp(`<fieldset class="grupo-form"><legend>${titulo}</legend>.*?</fieldset>`, "s"))?.[0];

describe("Configurações › Dados: a seção do artigo", () => {
  it("aparece quando o trabalho é um artigo, com a data de submissão e a identificação", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "artigo" });
    const artigo = secao(html, "Artigo");
    expect(artigo).toBeDefined();
    expect(artigo).toContain("Data de submissão");
    expect(artigo).toContain("Identificação e disponibilidade");
  });

  it("não aparece num TCC (e os dois campos não ficam soltos na grade)", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc" });
    expect(secao(html, "Artigo")).toBeUndefined();
    expect(html).not.toContain("Data de submissão");
    expect(html).not.toContain("Identificação e disponibilidade");
  });

  it("continua à vista se já há algo escrito, para a pessoa poder apagar", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc", identificacaoEDisponibilidade: "doi:10.1/x" });
    expect(secao(html, "Artigo")).toContain("Identificação e disponibilidade");
  });

  it("não aparece no assistente (dados resumidos)", () => {
    expect(secao(desenhar({ ...dadosVazios(), tipo: "artigo" }, false), "Artigo")).toBeUndefined();
  });

  it("a área de concentração e o texto da folha de aprovação ficam na seção da folha de aprovação", () => {
    const html = desenhar({ ...dadosVazios(), tipo: "tcc" });
    const folha = secao(html, "Folha de aprovação")!;
    expect(folha).toContain("Área de concentração");
    expect(folha).toContain("Texto da folha de aprovação");
    // E só ali: fora da seção, a grade não a tem mais.
    expect(html.replace(folha, "")).not.toContain("Área de concentração");
  });
});
