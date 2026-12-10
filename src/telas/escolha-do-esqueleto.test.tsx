// A lista compacta dos esqueletos no Novo trabalho (17e-C, item 13): o nome e o número de seções numa linha, a orientação ao passar
// o mouse, "combina com …" nos que servem ao tipo escolhido, "Em branco" na frente e nenhum marcado sozinho além dele.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TIPOS_DE_TRABALHO } from "../documento/modelo";
import { esqueletosDoApud } from "../esqueletos/disponiveis";
import EscolhaDoEsqueleto, { EM_BRANCO, ESQUELETOS_DO_TIPO, combinaComOTipo } from "./EscolhaDoEsqueleto";

const doApud = esqueletosDoApud();
const disponiveis = { doApud, daPessoa: [], ilegiveis: [] };
const desenhar = (p: Partial<Parameters<typeof EscolhaDoEsqueleto>[0]> = {}) =>
  renderToStaticMarkup(createElement(EscolhaDoEsqueleto, { disponiveis, escolhido: EM_BRANCO, aoEscolher: () => {}, comEmBranco: true, compacta: true, ...p }));

describe("os esqueletos que combinam com cada tipo de trabalho", () => {
  it("todo código da tabela é de um esqueleto que vem no Apud (um nome que sumiu não passa em silêncio)", () => {
    const ids = doApud.map((e) => e.id);
    for (const tipo of TIPOS_DE_TRABALHO) {
      expect(ESQUELETOS_DO_TIPO[tipo].length).toBeGreaterThan(0);
      for (const id of ESQUELETOS_DO_TIPO[tipo]) expect(ids, `${tipo}: ${id}`).toContain(id);
    }
  });

  it("combina só com o tipo certo, e os esqueletos da pessoa não combinam com nenhum", () => {
    const tcc = doApud.find((e) => e.id === "apud:tcc")!;
    expect(combinaComOTipo(tcc, "tcc")).toBe(true);
    expect(combinaComOTipo(tcc, "artigo")).toBe(false);
    expect(combinaComOTipo(tcc, undefined)).toBe(false);
    expect(combinaComOTipo({ ...tcc, id: "pessoa:tcc.apudesqueleto", daPessoa: true }, "tcc")).toBe(false);
  });
});

describe("a lista compacta", () => {
  it("uma linha por esqueleto: o nome e o número de seções; a orientação não fica escrita à vista, só ao passar o mouse", () => {
    const html = desenhar();
    for (const e of doApud) {
      expect(html).toContain(`<b>${e.esqueleto.nome}</b>`);
      expect(html).toMatch(new RegExp(`${e.esqueleto.nome.replace(/[()]/g, "\\$&")}</b><span class="dica-form">\\d+ seções?</span>`));
      // A orientação está no title da linha (o mouse) e num texto só para o leitor de tela, e não numa frase à vista.
      expect(html).toContain(`title="${e.esqueleto.descricao}"`);
      expect(html).not.toContain(`<span class="dica-form">${e.esqueleto.descricao}`);
    }
    expect(html).toContain('class="cartoes  compacta"');
  });

  it("“Em branco” vem na frente e é o único marcado, sem nenhum esqueleto escolhido sozinho", () => {
    const html = desenhar({ tipo: "tcc" });
    expect(html.indexOf("Em branco")).toBeLessThan(html.indexOf(doApud[0].esqueleto.nome));
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toMatch(/<input type="radio" name="esqueleto-de-texto" checked=""[^>]*\/><span><b>Em branco/);
  });

  it("com o tipo escolhido, “combina com …” marca os que servem e eles vêm antes dos outros", () => {
    const html = desenhar({ tipo: "tcc" });
    expect(html.match(/combina com TCC/g)).toHaveLength(ESQUELETOS_DO_TIPO.tcc.length);
    const posicao = (id: string) => html.indexOf(`<b>${doApud.find((e) => e.id === id)!.esqueleto.nome}</b>`);
    const outro = doApud.find((e) => !ESQUELETOS_DO_TIPO.tcc.includes(e.id))!;
    for (const id of ESQUELETOS_DO_TIPO.tcc) expect(posicao(id)).toBeLessThan(html.indexOf(`<b>${outro.esqueleto.nome}</b>`));
    expect(desenhar({ tipo: "artigo" })).toContain("combina com artigo");
    expect(desenhar({ tipo: "disciplina" })).toContain("combina com trabalho de disciplina");
    expect(desenhar({ tipo: "estagio" })).toContain("combina com relatório de estágio");
  });

  it("sem o tipo (ou sem a lista compacta), nada de “combina com”, e a janela do menu Inserir segue com a orientação à vista", () => {
    expect(desenhar()).not.toContain("combina com");
    const larga = desenhar({ compacta: false, comEmBranco: false, umaColuna: true });
    expect(larga).not.toContain("compacta");
    expect(larga).toContain(`<span class="dica-form">${doApud[0].esqueleto.descricao}`);
  });
});
