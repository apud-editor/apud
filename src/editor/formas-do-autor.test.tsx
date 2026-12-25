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
const refs = [
  livro("pavan", "Pavan", "Leonel", 2025),
  livro("lima", "Lima", "Ana", 2018),
  { ...livro("juliana", "Pavan", "Juliana Martins", 2024), autores: [{ sobrenome: "Pavan", prenomes: "Juliana Martins", nomeConhecido: "Juliana Pavan" }] },
  { id: "ministerio", tipo: "livro", autores: [{ instituicao: "Ministério da Saúde" }], titulo: "Obra do ministério", data: { ano: 2020 } } as Referencia,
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
    expect(html).toContain('class="on" aria-pressed="true" data-dica="Entre parênteses"');
    // A página fica na prévia, embaixo.
    expect(html).toContain("(Pavan, 2025, p. 4)");
  });

  it("na narrativa, a forma guardada é a acesa; na APA, as formas da APA", () => {
    const html = janelinha({ tipo: "narrativa", obra: { referencia: "pavan" }, autor: "só o ano" }, "apa.txt");
    expect(html).toContain('class="on" aria-pressed="true" data-dica="Só o ano (o nome você escreve na frase)"');
    expect(html).toContain(">Leonel Pavan (2025)</button>");
  });

  it("na obra com o nome conhecido (5g-2): cinco botões, o nome conhecido e o do cadastro", () => {
    const html = janelinha({ tipo: "parenteses", obras: [{ referencia: "juliana" }] });
    for (const forma of ["(Pavan, 2024)", "Pavan (2024)", "Juliana Pavan (2024)", "Juliana Martins Pavan (2024)", "(2024)"]) expect(html).toContain(`>${forma}</button>`);
    expect(html).toContain('data-dica="Nome pelo qual é conhecida no texto"');
    expect(html).toContain('data-dica="Nome completo do cadastro no texto"');
    expect(html).not.toContain('data-dica="Nome completo no texto"');
  });

  it("na obra com o nome conhecido, a forma do cadastro guardada é a acesa (ABNT e APA)", () => {
    for (const norma of ["abnt.txt", "apa.txt"]) {
      const html = janelinha({ tipo: "narrativa", obra: { referencia: "juliana" }, autor: "nome do cadastro" }, norma);
      expect(html).toContain('class="on" aria-pressed="true" data-dica="Nome completo do cadastro no texto"');
      expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    }
  });

  it("sem o nome conhecido, quatro botões; a forma do cadastro guardada acende o “nome completo”", () => {
    const html = janelinha({ tipo: "narrativa", obra: { referencia: "pavan" }, autor: "nome do cadastro" });
    expect(html.match(/<button type="button"[^>]*aria-pressed/g)).toHaveLength(4);
    expect(html).toContain('class="on" aria-pressed="true" data-dica="Nome completo no texto"');
    expect(html).not.toContain("Nome completo do cadastro no texto");
  });

  // R19c: numa instituição, "autor no texto" e "nome completo" escrevem o mesmo texto; fica um botão só, o primeiro.
  it("instituição: a forma repetida sai, e a citação que a usava acende a que ficou, sem mudar nada", () => {
    for (const autor of [undefined, "nome completo", "nome do cadastro"] as const) {
      const html = janelinha({ tipo: "narrativa", obra: { referencia: "ministerio" }, autor });
      expect(html.match(/>Ministério da Saúde \(2020\)<\/button>/g)).toHaveLength(1);
      expect(html.match(/<button type="button"[^>]*aria-pressed/g)).toHaveLength(3);
      expect(html).toContain('class="on" aria-pressed="true" data-dica="Autor no texto"');
      expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    }
  });

  it("com várias obras, e na citação de citação, a linha não aparece", () => {
    expect(janelinha({ tipo: "parenteses", obras: [{ referencia: "pavan" }, { referencia: "lima" }] })).not.toContain("Como entra no texto");
    expect(janelinha({ tipo: "apud", original: "Freud, 1915", obra: { referencia: "pavan" } })).not.toContain("Como entra no texto");
  });
});

describe("a marca \"fora da lista\" na janelinha da citação (5f-4c)", () => {
  const citacao: Citacao = { tipo: "parenteses", obras: [{ referencia: "pavan" }, { referencia: "lima" }] };

  it("sem o `aoForaDaLista`, a janelinha não mostra a marca", () => {
    expect(janelinha(citacao)).not.toContain("lista de referências");
  });

  // R8e (linha 7): a opção foi para o "⋯" da obra, com um nome que diz de que lista se trata; a obra fora da lista
  // mostra a etiqueta à vista (o que está em uso nunca fica escondido).
  it("cada obra citada ganha a sua opção no “⋯”: 'Não mostrar' ou, se já está fora, a etiqueta e 'Mostrar'", () => {
    const html = janelinha(citacao, "abnt.txt", { lista: ["lima"], aoMudar: nada });
    // Pavan está na lista (oferece tirar); Lima está fora (mostra a etiqueta).
    expect(html.match(/Não mostrar na lista de referências/g)).toHaveLength(1);
    expect(html.match(/>Mostrar na lista de referências/g)).toHaveLength(1);
    expect(html.match(/fora da lista de referências/g)).toHaveLength(1);
    expect(html).not.toContain("tirar da lista de referências");
  });
});
