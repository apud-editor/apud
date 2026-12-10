// A janelinha do ⚙ e o quadro da barra, desenhados sem navegador (etapa 2c da v2).

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { carregarModelo } from "../../scripts/prova-lib";
import { JanelinhaDoBloco, QuadroDosValores } from "./Ajustes";
import { excecoesDoBloco, linhasDaJanelinha, nomeDoBloco, origemDaJanelinha, type BlocoAjustavel } from "./janelinha";

const abnt = carregarModelo("abnt.txt");
const nada = () => {};

function janelinha(
  bloco: BlocoAjustavel,
  aplicarA: "todos" | "este",
  extra: { avisos?: string[]; erro?: string | null; podeMover?: { cima: boolean; baixo: boolean }; transformar?: boolean } = {},
) {
  return renderToStaticMarkup(
    createElement(JanelinhaDoBloco, {
      nome: nomeDoBloco(bloco),
      origem: origemDaJanelinha(abnt, bloco, aplicarA),
      linhas: linhasDaJanelinha(abnt, "disciplina", bloco, aplicarA),
      aplicarA,
      excecoes: excecoesDoBloco(bloco),
      avisos: extra.avisos ?? [],
      erro: extra.erro ?? null,
      aoMudarAplicarA: nada,
      aoEscolher: nada,
      aoVoltar: nada,
      aoFechar: nada,
      podeMover: extra.podeMover ?? { cima: true, baixo: true },
      aoMover: nada,
      ...(extra.transformar ? { transformar: { tipoAtual: "texto", aoEscolher: nada } } : {}),
    }),
  );
}

const paragrafo: BlocoAjustavel = { elemento: "paragrafo", tipo: "parágrafo" };
const titulo: BlocoAjustavel = { elemento: "titulos.nivel1", tipo: "título", nivel: 1 };

describe("a janelinha do parágrafo", () => {
  const html = janelinha(paragrafo, "todos");

  it("é uma janela com o nome do bloco no alto, sem as duas linhas de explicação (17e-B)", () => {
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-label="Ajustes: Parágrafo"');
    expect(html).not.toContain("Vale no PDF");
    expect(html).not.toContain('class="janelinha-origem"');
    // De onde vem o valor não some: fica ao passar o mouse no nome.
    expect(html).toMatch(/<strong title="Do modelo ABNT[^"]*">Parágrafo<\/strong>/);
  });

  it("o pé com “Mais opções…” fica fora do meio que rola, sempre à vista (17e-B)", () => {
    const aoMeio = html.indexOf('class="janelinha-corpo"');
    const aoPe = html.indexOf('class="janelinha-pe"');
    expect(aoMeio).toBeGreaterThan(0);
    expect(aoPe).toBeGreaterThan(aoMeio);
    // O que rola termina antes do pé; “Mais opções…” só aparece depois do pé começar.
    expect(html.indexOf("Mais opções…")).toBeGreaterThan(aoPe);
    expect(html.slice(aoMeio, aoPe)).not.toContain("Mais opções…");
  });

  it("escolhe entre “Todos os iguais” e “Só este”, e diz qual está valendo", () => {
    expect(html).toMatch(/<button[^>]*class="on"[^>]*aria-pressed="true"[^>]*>Todos os iguais<\/button>/);
    expect(html).toMatch(/aria-pressed="false"[^>]*>Só este<\/button>/);
  });

  it("mostra espaçamento, alinhamento e recuo, com o valor do modelo marcado", () => {
    expect(html).toContain("Espaçamento entre linhas");
    expect(html).toMatch(/aria-pressed="true"[^>]*>1,5<\/button>/);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Justificado<\/button>/);
    expect(html).toContain("Recuo da primeira linha");
  });

  it("não oferece “Voltar ao do modelo” sem exceção, e o painel completo ainda está apagado", () => {
    expect(html).not.toContain("Voltar ao do modelo");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Mais opções…<\/button>/);
  });
});

describe("a fonte e o tamanho do trabalho no ⚙ do parágrafo (3b)", () => {
  const html = janelinha(paragrafo, "este");

  it("ficam numa parte própria, “O trabalho todo”, que vale mesmo em “Só este”", () => {
    expect(html).toContain('aria-label="O trabalho todo"');
    const parte = html.slice(html.indexOf('aria-label="O trabalho todo"'));
    expect(parte).toContain("A fonte e o tamanho valem para todo o texto, em qualquer bloco.");
    expect(parte).toMatch(/aria-pressed="true"[^>]*>Times New Roman<\/button>/);
    for (const f of ["Arial", "Calibri", "Georgia"]) expect(parte).toMatch(new RegExp(`aria-pressed="false"[^>]*>${f}</button>`));
    expect(parte).toMatch(/aria-pressed="true"[^>]*>12<\/button>/);
  });

  it("a citação longa tem a janelinha dela, sem a parte do trabalho todo", () => {
    const citacao = janelinha({ elemento: "citacaoLonga", tipo: "citação longa" }, "todos");
    expect(citacao).toContain('aria-label="Ajustes: Citação longa"');
    expect(citacao).toContain("Recuo à esquerda");
    expect(citacao).toContain("Espaço antes e depois");
    expect(citacao).not.toContain("O trabalho todo");
  });
});

describe("mover para cima e para baixo (2d)", () => {
  /** O botão com esse nome (o de mover só tem o ícone: o nome é o aria-label), pelo HTML (cada botão vai de `<button` até `</button>`). */
  const botao = (html: string, nome: string) => html.split("<button").find((b) => b.includes(`aria-label="${nome}"`)) ?? "";

  it("a janelinha oferece os dois botões, na mesma linha do “Transformar em…”", () => {
    const html = janelinha(paragrafo, "todos", { transformar: true });
    expect(html).toContain('aria-label="Transformar e mudar de lugar"');
    const linha = html.slice(html.indexOf('aria-label="Transformar e mudar de lugar"'));
    expect(linha.indexOf("Transformar em…")).toBeLessThan(linha.indexOf('aria-label="Mover para cima"'));
    expect(linha.indexOf('aria-label="Mover para cima"')).toBeLessThan(linha.indexOf('aria-label="Mover para baixo"'));
    // Os botões de mover só têm o ícone.
    expect(botao(html, "Mover para cima")).toContain("<svg");
    expect(botao(html, "Mover para cima")).not.toContain(">Mover para cima<");
  });

  it("sem “Transformar em…” (a figura, a tabela), os botões de mover ficam na linha deles", () => {
    const html = janelinha(paragrafo, "todos");
    expect(html).toContain('aria-label="Mudar de lugar"');
    expect(botao(html, "Mover para cima")).not.toBe("");
    expect(botao(html, "Mover para baixo")).not.toBe("");
    expect(botao(html, "Mover para cima")).not.toContain("disabled");
    expect(botao(html, "Mover para baixo")).not.toContain("disabled");
  });

  it("no primeiro bloco o de cima fica apagado; no último, o de baixo", () => {
    const primeiro = janelinha(paragrafo, "todos", { podeMover: { cima: false, baixo: true } });
    expect(botao(primeiro, "Mover para cima")).toContain("disabled");
    expect(botao(primeiro, "Mover para baixo")).not.toContain("disabled");
    const ultimo = janelinha(paragrafo, "todos", { podeMover: { cima: true, baixo: false } });
    expect(botao(ultimo, "Mover para baixo")).toContain("disabled");
    expect(botao(ultimo, "Mover para cima")).not.toContain("disabled");
  });
});

describe("a janelinha do título", () => {
  const html = janelinha(titulo, "todos");

  it("tem interruptores para destaque, número, maiúsculas e página nova", () => {
    for (const rotulo of ["Negrito", "Itálico", "Sublinhado", "Numerar sozinho", "Maiúsculas sozinho", "Começar em página nova"]) expect(html).toContain(rotulo);
    expect(html).toMatch(/role="switch"[^>]*aria-checked="true"[^>]*>(?:<span>)?Numerar sozinho/);
    expect(html).toMatch(/role="switch"[^>]*aria-checked="false"[^>]*>(?:<span>)?Itálico/);
  });
});

describe("a janelinha de um bloco com exceção", () => {
  const bloco: BlocoAjustavel = { ...titulo, excecoes: { posição: "centralizado" } };

  it("em “só este”, marca a linha e oferece “Voltar ao do modelo”", () => {
    const html = janelinha(bloco, "este");
    expect(html).toContain("Só neste título: posição.");
    expect(html).toContain("só neste");
    expect(html).toContain("Voltar ao do modelo");
  });

  it("em “todos”, mostra o valor do modelo e não marca a linha", () => {
    const html = janelinha(bloco, "todos");
    expect(html).not.toContain("só neste</span>");
    expect(html).toContain("Voltar ao do modelo");
  });
});

describe("avisos e erros", () => {
  it("o aviso de sair da norma aparece na janelinha", () => {
    const html = janelinha(paragrafo, "este", { avisos: ["A ABNT pede “1,5”. Com “duplo”, o trabalho sai da norma neste ponto."] });
    expect(html).toContain('role="status"');
    expect(html).toContain("A ABNT pede");
  });

  it("um erro aparece como alerta", () => {
    expect(janelinha(paragrafo, "todos", { erro: "não deu" })).toContain('role="alert"');
  });
});

describe("o quadro da barra", () => {
  const html = renderToStaticMarkup(createElement(QuadroDosValores, { texto: "No PDF: Times New Roman · 12 · esp. 1,5 · Justificado", aoAbrir: nada }));

  it("mostra os valores e diz que abre os ajustes, com o atalho", () => {
    expect(html).toContain("No PDF: Times New Roman · 12 · esp. 1,5 · Justificado");
    expect(html).toContain("Abrir os ajustes");
    expect(html).toContain('aria-keyshortcuts="Alt+F"');
    expect(html).toContain('title="Abre os ajustes deste elemento (Alt+F)"');
  });
});

describe("a janelinha da figura e da tabela, com o grupo “Legenda” (3n-4c)", () => {
  it("o subtítulo “Legenda” sai uma vez, antes das três linhas, e os botões dos alinhamentos aparecem", () => {
    for (const bloco of [{ elemento: "ilustracoes.figura", tipo: "figura" }, { elemento: "ilustracoes.tabela", tipo: "tabela" }] as BlocoAjustavel[]) {
      const html = janelinha(bloco, "todos");
      expect(html.match(/janelinha-grupo/g)).toHaveLength(1);
      const legenda = html.indexOf("Legenda");
      expect(legenda).toBeGreaterThan(html.indexOf("Espaço antes e depois"));
      for (const rotulo of ["Identificação", "Alinhar a identificação", "Alinhar a fonte"]) expect(html.indexOf(rotulo), rotulo).toBeGreaterThan(legenda);
      for (const botao of ["Em cima", "Embaixo", "Esquerda", "Centro", "Direita"]) expect(html, botao).toContain(botao);
    }
  });

  it("os outros blocos não ganham o subtítulo", () => {
    expect(janelinha(paragrafo, "todos")).not.toContain("janelinha-grupo");
  });
});
