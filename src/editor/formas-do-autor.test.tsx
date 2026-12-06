// A linha "Como entra no texto" na janelinha da citação (5c-2), desenhada sem
// navegador: aparece só na citação de uma obra, com as quatro formas escritas
// pelo motor com o nome da própria obra, e deixa a página na prévia.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { previaDaCitacao } from "../citacoes/todas";
import type { Citacao, Referencia } from "../documento/modelo";
import { botoesSemRepetir } from "./FormasDoAutor";
import JanelinhaDaCitacao from "./JanelinhaDaCitacao";

const livro = (id: string, sobrenome: string, prenomes: string, ano: number): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes }], titulo: `Obra ${id}`, data: { ano } });
const refs: Referencia[] = [
  livro("pavan", "Pavan", "Leonel", 2025),
  livro("lima", "Lima", "Ana", 2018),
  { ...livro("juliana", "Pavan", "Juliana Martins", 2024), autores: [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: "Juliana Pavan" }] },
  { id: "penha", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "Lei nº 11.340, de 7 de agosto de 2006", nomeConhecido: "Lei Maria da Penha", data: { ano: 2006 } },
  { id: "cf", tipo: "lei", autores: [{ instituicao: "Brasil" }], titulo: "[Constituição (1988)]. Constituição da República Federativa do Brasil", data: { ano: 1988 } },
];
const nada = () => {};

function janelinha(citacao: Citacao, norma = "abnt.txt", fora?: { lista: string[]; aoMudar: (id: string, fora: boolean) => void }) {
  const perfil = carregarNorma(norma).perfil;
  return renderToStaticMarkup(
    <JanelinhaDaCitacao
      estado={{ aberta: true, chave: 1, pos: 1, citacao, posicao: { x: 10, y: 10, acima: 0 } }}
      referencias={refs}
      previa={(c) => previaDaCitacao([], refs, perfil, c)}
      aoAplicar={nada}
      aoAbrirJanela={nada}
      aoRemover={nada}
      aoFechar={nada}
      {...(fora ? { foraDaLista: fora.lista, aoForaDaLista: fora.aoMudar } : {})}
    />,
  );
}

describe("a janelinha da citação com a forma do autor", () => {
  it("entre parênteses, com uma obra: as quatro formas, com a de agora acesa", () => {
    const html = janelinha({ tipo: "parenteses", obras: [{ referencia: "pavan", localizador: { tipo: "pagina", valor: "4" } }] });
    expect(html).toContain("Como entra no texto");
    for (const forma of ["(Pavan, 2025)", "Pavan (2025)", "Leonel Pavan (2025)", "(2025)"]) expect(html).toContain(`>${forma}</button>`);
    expect(html).toContain('class="on" aria-pressed="true" title="Entre parênteses"');
    // A página fica na prévia, embaixo.
    expect(html).toContain("(Pavan, 2025, p. 4)");
  });

  it("na narrativa, a forma guardada é a acesa; na APA, as formas da APA", () => {
    const html = janelinha({ tipo: "narrativa", obra: { referencia: "pavan" }, autor: "só o ano" }, "apa.txt");
    expect(html).toContain('class="on" aria-pressed="true" title="Só o ano (o nome você escreve na frase)"');
    expect(html).toContain(">Leonel Pavan (2025)</button>");
  });

  it("na obra com o nome conhecido (5g-2): cinco botões, o nome conhecido e o do cadastro", () => {
    const html = janelinha({ tipo: "parenteses", obras: [{ referencia: "juliana" }] });
    for (const forma of ["(Pavan, 2024)", "Pavan (2024)", "Juliana Pavan (2024)", "Juliana Martins Pavan (2024)", "(2024)"]) expect(html).toContain(`>${forma}</button>`);
    expect(html).toContain('title="Nome pelo qual é conhecida no texto"');
    expect(html).toContain('title="Nome completo do cadastro no texto"');
    expect(html).not.toContain('title="Nome completo no texto"');
  });

  it("na obra com o nome conhecido, a forma do cadastro guardada é a acesa (ABNT e APA)", () => {
    for (const norma of ["abnt.txt", "apa.txt"]) {
      const html = janelinha({ tipo: "narrativa", obra: { referencia: "juliana" }, autor: "nome do cadastro" }, norma);
      expect(html).toContain('class="on" aria-pressed="true" title="Nome completo do cadastro no texto"');
      expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    }
  });

  it("sem o nome conhecido, quatro botões; a forma do cadastro guardada acende o “nome completo”", () => {
    const html = janelinha({ tipo: "narrativa", obra: { referencia: "pavan" }, autor: "nome do cadastro" });
    expect(html.match(/<button type="button"[^>]*aria-pressed/g)).toHaveLength(4);
    expect(html).toContain('class="on" aria-pressed="true" title="Nome completo no texto"');
    expect(html).not.toContain("Nome completo do cadastro no texto");
  });

  it("com várias obras, e na citação de citação, a linha não aparece", () => {
    expect(janelinha({ tipo: "parenteses", obras: [{ referencia: "pavan" }, { referencia: "lima" }] })).not.toContain("Como entra no texto");
    expect(janelinha({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "pavan" } })).not.toContain("Como entra no texto");
  });
});

describe("a marca \"fora da lista\" na janelinha da citação (5f-4c)", () => {
  const citacao: Citacao = { tipo: "parenteses", obras: [{ referencia: "pavan" }, { referencia: "lima" }] };

  it("sem o `aoForaDaLista`, a janelinha não mostra a marca", () => {
    expect(janelinha(citacao)).not.toContain("tirar da lista de referências");
  });

  it("cada obra citada ganha a sua marca: 'tirar da lista' ou, se já está fora, o selo e 'pôr na lista'", () => {
    const html = janelinha(citacao, "abnt.txt", { lista: ["lima"], aoMudar: nada });
    // Pavan está na lista (oferece tirar); Lima está fora (mostra o selo).
    expect(html.match(/tirar da lista de referências/g)).toHaveLength(1);
    expect(html.match(/fora da lista/g)).toHaveLength(1);
    expect(html).toContain("pôr na lista");
  });
});

describe("pelo nome (5g-3): a linha da lei, sem botões repetidos", () => {
  const botoes = (html: string) => [...html.matchAll(/<button type="button"[^>]*aria-pressed="(true|false)" title="([^"]*)"[^>]*>(.*?)<\/button>/g)].map((m) => [m[2], m[3].replace(/<[^>]+>/g, ""), m[1] === "true"]);

  it("ABNT: a jurisdição, os três nomes da lei e só o ano; o nome completo de pessoa some (daria “Brasil (2006)” de novo)", () => {
    expect(botoes(janelinha({ tipo: "parenteses", obras: [{ referencia: "penha" }] }))).toEqual([
      ["Entre parênteses", "(Brasil, 2006)", true],
      ["Autor no texto", "Brasil (2006)", false],
      ["Nome completo da lei no texto", "Lei nº 11.340, de 7 de agosto de 2006 (Brasil, 2006)", false],
      ["Nome curto da lei no texto", "Lei nº 11.340 (Brasil, 2006)", false],
      ["Nome pelo qual a lei é conhecida no texto", "Lei Maria da Penha (Brasil, 2006)", false],
      ["Só o ano (o nome você escreve na frase)", "(2006)", false],
    ]);
  });

  it("APA: o curto é o “Autor no texto” (a APA já cita a lei pelo nome) e some; guardado, acende o “Autor no texto”", () => {
    expect(botoes(janelinha({ tipo: "narrativa", obra: { referencia: "penha" }, autor: "nome curto da obra" }, "apa.txt"))).toEqual([
      ["Entre parênteses", "(Lei nº 11.340, 2006)", false],
      ["Autor no texto", "Lei nº 11.340 (2006)", true],
      ["Nome completo da lei no texto", "Lei nº 11.340, de 7 de agosto de 2006 (2006)", false],
      ["Nome pelo qual a lei é conhecida no texto", "Lei Maria da Penha (2006)", false],
      ["Só o ano (o nome você escreve na frase)", "(2006)", false],
    ]);
  });

  it("a Constituição sem nome popular: um botão só do nome, sem o curto (igual ao completo)", () => {
    const titulos = botoes(janelinha({ tipo: "narrativa", obra: { referencia: "cf" }, autor: "nome da obra" })).map(([t, , acesa]) => [t, acesa]);
    expect(titulos).toEqual([
      ["Entre parênteses", false],
      ["Autor no texto", false],
      ["Nome completo da lei no texto", true],
      ["Só o ano (o nome você escreve na frase)", false],
    ]);
  });

  it("sem repetidos: fica o primeiro de cada texto, e acende o primeiro com o texto da forma guardada", () => {
    const formas = ["parenteses", "sobrenome", "nome completo", "só o ano"] as const;
    expect(botoesSemRepetir(formas, ["(A, 1)", "A (1)", "A (1)", "(1)"], "nome completo")).toEqual({ formas: ["parenteses", "sobrenome", "só o ano"], acesa: "sobrenome" });
    // Enquanto as prévias não chegam, todos os botões.
    expect(botoesSemRepetir(formas, null, "nome completo")).toEqual({ formas: [...formas], acesa: "nome completo" });
    expect(botoesSemRepetir(formas, ["(A, 1)", null, "A (1)", "(1)"], "só o ano").formas).toHaveLength(4);
  });
});
