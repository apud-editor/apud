// As aspas curvas do Word saem como as do Typst no PDF (6a-2). As frases
// esperadas foram tiradas do compilador do Typst do Apud, com o mesmo texto
// em cada idioma: `#text(lang: "fr")["duplas" e 'simples' e "x 'y' z" d'água]`.

import { describe, expect, it } from "vitest";
import { nomeEntreAspas, TrocaDeAspas } from "./aspas";

const FRASE = `"duplas" e 'simples' e "x 'y' z" d'água`;

describe("as aspas curvas, como o Typst", () => {
  it.each([
    ["pt-BR", "“duplas” e ‘simples’ e “x ‘y’ z” d’água"],
    ["en-US", "“duplas” e ‘simples’ e “x ‘y’ z” d’água"],
    ["es-ES", "«duplas» e “simples” e «x “y” z» d’água"],
    ["fr-FR", "« duplas » e “simples” e « x “y” z » d’água"],
    ["it-IT", "«duplas» e “simples” e «x “y” z» d’água"],
    ["de-DE", "„duplas“ e ‚simples‘ e „x ‚y‘ z“ d’água"],
  ])("%s", (idioma, esperado) => {
    expect(new TrocaDeAspas().trocar(FRASE, idioma)).toBe(esperado);
  });

  it("o parágrafo continua de um pedaço para o outro (a aspa fecha no pedaço seguinte, no idioma dele)", () => {
    const a = new TrocaDeAspas();
    expect([a.trocar('como "', "pt-BR"), a.trocar("care", "en-US"), a.trocar('", palavra', "pt-BR")].join("")).toBe("como “care”, palavra");
  });

  it("depois de um número, a aspa é o primo (5'10\")", () => {
    expect(new TrocaDeAspas().trocar(`5'10"`, "pt-BR")).toBe("5′10″");
  });
});

describe("nomeEntreAspas (o nome de um trabalho, de uma pasta ou de um modelo, dentro de uma frase da tela)", () => {
  it("um nome sem aspas fica entre as curvas", () => {
    expect(nomeEntreAspas("Relato")).toBe("“Relato”");
  });
  it("as aspas retas de dentro viram as de dentro (simples), e o apóstrofo continua apóstrofo", () => {
    expect(nomeEntreAspas('Roteiro Claude: o "acolhimento" no SUS')).toBe("“Roteiro Claude: o ‘acolhimento’ no SUS”");
    expect(nomeEntreAspas("Gotas d'água")).toBe("“Gotas d’água”");
  });
});
