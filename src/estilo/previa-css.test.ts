// O estilo da Prévia na R8d: a página não se perde ao mudar de largura, e a troca "Texto | Prévia" abaixo de 1200 px.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALTURA_DA_TROCA } from "../telas/moldura/lugar-do-texto";

const previa = readFileSync("src/estilo/previa.css", "utf-8");
const moldura = readFileSync("src/estilo/moldura.css", "utf-8");
const regra = (css: string, seletor: string) =>
  css.match(new RegExp(`(?:^|\\n|\\})\\s*${seletor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

describe("a Prévia não se perde (R8d, linha 60 da lista final)", () => {
  it("o miolo que rola não deixa o navegador segurar a página junto com a Prévia (a correção ia duas vezes)", () => {
    expect(regra(previa, ".previa-miolo")).toMatch(/overflow-anchor:\s*none/);
  });
});

describe("a troca \"Texto | Prévia\" abaixo de 1200 px (R8d, linha 25)", () => {
  it("no lugar do texto, a página da Prévia não passa do tamanho real", () => {
    expect(regra(previa, ".previa[data-no-lugar] .previa-paginas")).toMatch(/max-width:\s*793px/);
  });
  it("com \"Texto\" escolhido, só o alto da Prévia aparece, e o resto não pega o mouse", () => {
    expect(regra(previa, '.previa[data-vista="texto"] > :not(.md-gaveta__cabecalho)')).toContain("visibility: hidden");
    expect(regra(moldura, ".md-gaveta[data-so-o-alto] > .md-gaveta__dentro")).toContain("pointer-events: none");
    expect(regra(moldura, ".md-gaveta[data-so-o-alto] .md-gaveta__cabecalho")).toContain("pointer-events: auto");
    expect(regra(moldura, ".md-gaveta[data-so-o-alto] .md-gaveta__cabecalho")).toContain("background: var(--superficie)");
  });
  it("o texto desce a altura da faixa da troca, para a faixa não cobrir a primeira linha", () => {
    expect(regra(moldura, ".md-colunas[data-troca-da-previa] > .folha")).toContain(`margin-top: ${ALTURA_DA_TROCA}px`);
  });
});
