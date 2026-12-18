// A janelinha do ⚙ (R6k: na peça Janelinha, três linhas por tipo de bloco) e as linhas que ela e o painel completo leem
// (editor/janelinha.ts), desenhadas sem navegador.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { JanelinhaDeAjustes, linhasDoEngrenagem } from "./JanelinhaDeAjustes";
import { linhasDaPeca } from "../telas/pecas";
import { excecoesDoBloco, linhasDaJanelinha, nomeDoBloco, type BlocoAjustavel } from "./janelinha";

const abnt = carregarModelo("abnt.txt");
const nada = () => {};
const ancora = { current: null };

function janelinha(bloco: BlocoAjustavel, aplicarA: "todos" | "este", extra: { erro?: string | null; avancadas?: boolean } = {}) {
  return renderToStaticMarkup(
    createElement(JanelinhaDeAjustes, {
      nome: nomeDoBloco(bloco),
      ancora,
      linhas: linhasDoEngrenagem(linhasDaJanelinha(abnt, "disciplina", bloco, aplicarA), bloco),
      aoEscolher: nada,
      excecoes: excecoesDoBloco(bloco),
      aoVoltar: nada,
      aoFechar: nada,
      erro: extra.erro ?? null,
      ...(extra.avancadas ? { aoAvancadas: nada } : {}),
    }),
  );
}

const rotulos = (bloco: BlocoAjustavel) => linhasDoEngrenagem(linhasDaJanelinha(abnt, "disciplina", bloco, "este"), bloco).map((l) => l.rotulo);

const paragrafo: BlocoAjustavel = { elemento: "paragrafo", tipo: "parágrafo" };
const titulo: BlocoAjustavel = { elemento: "titulos.nivel1", tipo: "título", nivel: 1 };
const citacao: BlocoAjustavel = { elemento: "citacaoLonga", tipo: "citação longa" };

describe("o ⚙ mostra só os valores do tipo de bloco, em até três linhas (UX 3.4)", () => {
  it("parágrafo: entrelinha, alinhamento e recuo da primeira linha", () => {
    expect(rotulos(paragrafo)).toEqual(["Entrelinha", "Alinhamento", "Recuo da primeira linha"]);
  });
  it("título: tamanho, negrito e página nova", () => {
    expect(rotulos(titulo)).toEqual(["Tamanho", "Negrito", "Começar em página nova"]);
  });
  it("citação longa: tamanho, entrelinha e recuo à esquerda", () => {
    expect(rotulos(citacao)).toEqual(["Tamanho", "Entrelinha", "Recuo à esquerda"]);
  });
  it("a letra e o tamanho do texto (do trabalho todo) não estão no ⚙: são da barra", () => {
    const todos = linhasDaJanelinha(abnt, "disciplina", paragrafo, "este");
    expect(todos.some((l) => l.doTrabalho)).toBe(true);
    expect(linhasDoEngrenagem(todos, paragrafo).some((l) => l.doTrabalho)).toBe(false);
  });
  it("nenhum tipo passa de três linhas", () => {
    const tipos: BlocoAjustavel[] = [paragrafo, titulo, citacao, { elemento: "listas", tipo: "lista" }, { elemento: "ilustracoes.figura", tipo: "figura" }, { elemento: "ilustracoes.tabela", tipo: "tabela" }, { elemento: "nota", tipo: "nota" }];
    for (const b of tipos) expect(rotulos(b).length, b.tipo).toBeLessThanOrEqual(3);
  });
});

describe("a janelinha desenhada", () => {
  const html = janelinha(paragrafo, "este", { avancadas: true });

  it("é uma janelinha com o nome do bloco no título, sem “Aplicar a”, sem “Transformar em…” e sem setas de mover", () => {
    expect(html).toContain('role="dialog"');
    expect(html).toMatch(/<h2[^>]*>Parágrafo<\/h2>/);
    expect(html).not.toContain("Aplicar a");
    expect(html).not.toContain("Transformar");
    expect(html).not.toContain("Mover para");
    expect(html).not.toContain("O trabalho todo");
  });
  it("mostra as três linhas com o valor do modelo marcado", () => {
    expect(html).toMatch(/aria-checked="true"[^>]*>1,5</);
    expect(html).toContain("Alinhamento");
    expect(html).toContain("Recuo da 1ª linha");
  });
  it("sem exceção não oferece “Voltar ao modelo”; as opções avançadas ficam no pé", () => {
    expect(html).not.toContain("Voltar ao modelo");
    expect(html).toContain("Opções avançadas…");
  });
  it("com exceção em “só este”, a linha fica marcada e o pé oferece “Voltar ao modelo”", () => {
    const html2 = janelinha({ ...titulo, excecoes: { posição: "centralizado", tamanho: "16 pt" } }, "este");
    expect(html2).toContain("Voltar ao modelo");
    expect(html2).toMatch(/aj-linha"[^>]*data-diferente/);
  });
  it("um erro aparece como alerta", () => {
    expect(janelinha(paragrafo, "este", { erro: "não deu" })).toContain('role="alert"');
  });
});

describe("as linhas do painel completo (a mesma fonte do ⚙)", () => {
  it("o título tem interruptores para destaque, número, maiúsculas e página nova", () => {
    const linhas = linhasDaJanelinha(abnt, "disciplina", titulo, "todos");
    for (const rotulo of ["Negrito", "Itálico", "Sublinhado", "Numerar sozinho", "Maiúsculas sozinho", "Começar em página nova"]) expect(linhas.map((l) => l.rotulo)).toContain(rotulo);
    expect(linhas.find((l) => l.rotulo === "Numerar sozinho")?.opcoes[0].ativa).toBe(true);
    expect(linhas.find((l) => l.rotulo === "Itálico")?.opcoes[0].ativa).toBe(false);
  });
  it("a figura e a tabela têm o grupo “Legenda” (3n-4c) depois das outras linhas", () => {
    for (const bloco of [{ elemento: "ilustracoes.figura", tipo: "figura" }, { elemento: "ilustracoes.tabela", tipo: "tabela" }] as BlocoAjustavel[]) {
      const linhas = linhasDaJanelinha(abnt, "disciplina", bloco, "todos");
      const daLegenda = linhas.filter((l) => l.grupo === "Legenda").map((l) => l.rotulo);
      expect(daLegenda).toEqual(["Identificação", "Alinhar a identificação", "Alinhar a fonte"]);
    }
    expect(linhasDaJanelinha(abnt, "disciplina", paragrafo, "todos").some((l) => l.grupo)).toBe(false);
  });
  it("a fonte e o tamanho do trabalho valem para o texto todo, mesmo em “só este”", () => {
    const fonte = linhasDaJanelinha(abnt, "disciplina", paragrafo, "este").filter((l) => l.doTrabalho);
    expect(fonte.length).toBeGreaterThan(0);
    expect(fonte.flatMap((l) => l.opcoes).some((o) => o.rotulo === "Arial")).toBe(true);
  });
  it("em “só este” a linha com exceção é marcada; em “todos”, não", () => {
    const b: BlocoAjustavel = { ...titulo, excecoes: { posição: "centralizado" } };
    expect(linhasDaJanelinha(abnt, "disciplina", b, "este").find((l) => l.rotulo === "Posição")?.deExcecao).toBe(true);
  });
});

describe("o ⚙ da peça cabe na janelinha (R6k)", () => {
  const html = (marca: string) => {
    const linhas = linhasDaPeca(abnt, { tipo: "dado", campo: "titulo" } as never, "este");
    const saida = renderToStaticMarkup(createElement(JanelinhaDeAjustes, { nome: "Título", ancora, linhas, aoEscolher: nada, excecoes: [], aoVoltar: nada, aoFechar: nada }));
    return saida.includes(marca);
  };
  it("o alinhamento (antes “Posição na página”) é uma fileira de três ícones, sem a opção rara “Do meio para a direita”", () => {
    const saida = renderToStaticMarkup(
      createElement(JanelinhaDeAjustes, { nome: "Título", ancora, linhas: linhasDaPeca(abnt, { tipo: "dado", campo: "titulo" } as never, "este"), aoEscolher: nada, excecoes: [], aoVoltar: nada, aoFechar: nada }),
    );
    expect(saida).toContain(">Alinhamento</span>");
    expect(saida).not.toContain("Posição na página");
    expect(saida).not.toMatch(/data-empilhada="colunas"/);
    for (const nome of ["À esquerda", "Centralizada", "À direita"]) expect(saida).toContain(`aria-label="${nome}"`);
    expect(saida).not.toContain("Do meio para a direita");
  });
  it("as quatro opções curtas (“Espaço antes”) ficam numa linha só, com o nome em cima", () => {
    expect(html('data-empilhada=""')).toBe(true);
  });
  it("Negrito, Itálico, Sublinhado e Maiúsculas são uma linha “Estilo”, com um botão de cada (B, I, U, AA)", () => {
    expect(html('class="ap-grupo-de-ligados"')).toBe(true);
    const linhas = linhasDaPeca(abnt, { tipo: "dado", campo: "titulo" } as never, "este");
    const saida = renderToStaticMarkup(createElement(JanelinhaDeAjustes, { nome: "Título", ancora, linhas, aoEscolher: nada, excecoes: [], aoVoltar: nada, aoFechar: nada }));
    for (const nome of ["Negrito", "Itálico", "Sublinhado", "Maiúsculas"]) expect(saida).toMatch(new RegExp(`aria-pressed="(true|false)" aria-label="${nome}"`));
  });
  it("o pé tem “Opções avançadas…” à esquerda e o “⋯” com as ações raras, fechadas", () => {
    const saida = renderToStaticMarkup(
      createElement(JanelinhaDeAjustes, { nome: "Título", ancora, linhas: [], aoEscolher: nada, excecoes: [], aoVoltar: nada, aoAvancadas: nada, aoFechar: nada, mais: createElement("span", null, "Apagar a peça") }),
    );
    expect(saida).toContain("Opções avançadas…");
    expect(saida).toContain('aria-label="Mais ações"');
    expect(saida).toMatch(/class="aj-mais" hidden=""/);
  });
});
