// As barras do bloco flutuam sobre o alto do texto (17e-C, item 3): a conta de quanto rolar para o cursor não ficar escondido
// debaixo delas, e as guardas do desenho (nada empurra o texto; o modo foco não as esconde).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { quantoDescerOTexto, RESPIRO_DA_BARRA } from "./barras-do-bloco";

describe("quanto o texto desce para o cursor não ficar sob a barra", () => {
  it("o cursor já está abaixo da barra: nada a rolar", () => {
    expect(quantoDescerOTexto(300, 124, 49)).toBe(0);
    expect(quantoDescerOTexto(124 + 49 + RESPIRO_DA_BARRA, 124, 49)).toBe(0);
  });

  it("o cursor está debaixo da barra: o texto desce até ele ficar logo abaixo dela, com o respiro", () => {
    // A barra cobre de 124 a 173; o cursor está em 140: precisa ir para 181.
    expect(quantoDescerOTexto(140, 124, 49)).toBe(41);
    expect(quantoDescerOTexto(124, 124, 49)).toBe(49 + RESPIRO_DA_BARRA);
  });

  it("o cursor está acima do alto da folha (rolado para fora): não rola, a pessoa não está olhando para ele", () => {
    expect(quantoDescerOTexto(50, 124, 49)).toBe(0);
  });
});

describe("o desenho das barras do bloco", () => {
  const css = readFileSync(new URL("../App.css", import.meta.url), "utf8");
  const editor = readFileSync(new URL("./Editor.tsx", import.meta.url), "utf8");

  it("o quadro delas é solto: não ocupa lugar na coluna, então o texto não pula ao entrar e sair de uma tabela", () => {
    expect(css).toMatch(/\.contexto-flutuante \{[^}]*position: absolute;/);
    expect(css).toMatch(/\.colunas \{\s*position: relative;/);
  });

  it("as três barras do bloco (figura e tabela, página em branco, índice) moram dentro dele, e não mais em cima da área", () => {
    const quadro = editor.slice(editor.indexOf("<BarrasDoBloco"), editor.indexOf("</BarrasDoBloco>"));
    for (const barra of ["BarraDaIlustracao", "BarraDaPaginaEmBranco", "BarraDoIndice"]) {
      expect(quadro).toContain(`<${barra}`);
      expect(editor.split(`<${barra}`).length - 1).toBe(1);
    }
  });

  it("a barra encolhe pela largura do quadro dela (container query), e não pela da janela", () => {
    expect(css).toMatch(/container-type: inline-size;\s*container-name: barra-do-bloco;/);
    // O corte do primeiro nível (os nomes de Juntar e Separar) e o do último (o "Chamar de" e os traços) existem.
    expect(css).toMatch(/@container barra-do-bloco \(max-width: 1460px\)/);
    expect(css).toMatch(/@container barra-do-bloco \(max-width: 1000px\)/);
  });
});

describe("o nome da folha da Abertura (17e-C, item 11)", () => {
  const css = readFileSync(new URL("../App.css", import.meta.url), "utf8");
  it("a etiqueta que aparecia só ao passar o mouse, na margem, saiu do CSS: o nome agora está sempre à vista, no alto do quadro", () => {
    expect(css).not.toMatch(/\.ab-bloco::after/);
    expect(css).toMatch(/\.ab-nome-da-folha \{/);
  });
});
