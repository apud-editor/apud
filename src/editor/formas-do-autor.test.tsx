// A linha "Como entra no texto" na janelinha da citação (5c-2), desenhada sem
// navegador: aparece só na citação de uma obra, com as quatro formas escritas
// pelo motor com o nome da própria obra, e deixa a página na prévia.

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { previaDaCitacao } from "../citacoes/todas";
import type { Citacao, Referencia } from "../documento/modelo";
import JanelinhaDaCitacao from "./JanelinhaDaCitacao";

const livro = (id: string, sobrenome: string, prenomes: string, ano: number): Referencia => ({ id, tipo: "livro", autores: [{ sobrenome, prenomes }], titulo: `Obra ${id}`, data: { ano } });
const refs = [livro("pavan", "Pavan", "Leonel", 2025), livro("lima", "Lima", "Ana", 2018)];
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
