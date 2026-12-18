// 3n-4b: Configurações › Dados. Os dados do artigo (NBR 6022) numa seção só deles, que só aparece no artigo (ou se já
// há algo escrito); a área de concentração mora na folha de aprovação, com o texto dela.

import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { dadosVazios, type DadosDoTrabalho } from "../documento/modelo";
import CamposDosDados from "./CamposDosDados";

const desenhar = (d: DadosDoTrabalho, completo = true) => renderToStaticMarkup(<CamposDosDados dados={d} aoMudar={() => {}} nomeDaNorma="ABNT" completo={completo} />);
const secao = (html: string, titulo: string) => html.match(new RegExp(`<section class="cfg-grupo" aria-label="${titulo}">.*?</section>`, "s"))?.[0];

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

describe("Configurações › Dados: a natureza em outro idioma (3n-4d)", () => {
  const natureza = (d: DadosDoTrabalho) => desenhar(d).match(/<div class="pc-linha cfg-linha dd-linha" data-cheia=""><div class="pc-rotulo-linha"><label for="[^"]*natureza".*?<\/p>/s)![0];

  it("em português, a dica de sempre: o Apud monta a frase", () => {
    const html = natureza({ ...dadosVazios(), tipo: "tcc" });
    expect(html).toContain("Deixe em branco: o Apud monta a frase");
    expect(html).not.toContain("só monta esta frase em português");
  });

  it("em outro idioma, a dica diz que o Apud não monta a frase, no lugar da de sempre", () => {
    for (const idioma of ["en", "es", "fr", "it", "de"]) {
      const html = natureza({ ...dadosVazios(), tipo: "tcc", idioma });
      expect(html).toContain("O Apud só monta esta frase em português. Em outro idioma, escreva a sua; em branco, ela não sai.");
      expect(html).not.toContain("Deixe em branco: o Apud monta a frase");
      // O texto cinza do campo não promete a frase montada.
      expect(html).not.toContain("o Apud monta a frase.");
    }
  });
});
