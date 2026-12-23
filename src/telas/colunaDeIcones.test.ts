// A coluna de ícones da direita e os ícones da barra, desenhados sem navegador.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ColunaDeIcones from "./ColunaDeIcones";

const nada = () => {};
const coluna = (aberto: "previa" | "referencias" | null) =>
  renderToStaticMarkup(
    createElement(ColunaDeIcones, { aberto, aoAlternar: nada }),
  );

describe("a tira de ícones (R6a)", () => {
  it("tem Prévia, Referências, Anotações (R15d) e Opções do bloco, nesta ordem (R14e), cada um com nome e atalho", () => {
    const html = coluna(null);
    const nomes = [...html.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]).filter((n) => n !== "Painéis");
    // R8a, linha 19: a tira inteira fica numa área com nome; os quatro botões vêm depois, nesta ordem.
    expect(nomes.shift()).toBe("Atalhos dos painéis");
    expect(nomes).toEqual(["Prévia (Alt+P)", "Referências (Alt+R)", "Anotações (Alt+A)", "Opções do bloco (Alt+O)"]);
    expect(html).toContain('aria-keyshortcuts="Alt+P"');
    expect(html).toContain('aria-keyshortcuts="Alt+R"');
  });

  it("marca só o painel que está aberto", () => {
    expect(coluna(null).match(/aria-pressed="true"/g)).toBeNull();
    const previa = coluna("previa");
    expect(previa.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(previa).toMatch(/aria-label="Prévia \(Alt\+P\)"[^>]*aria-pressed="true"/);
    expect(coluna("referencias")).toMatch(/aria-label="Referências \(Alt\+R\)"[^>]*aria-pressed="true"/);
  });

  it("não usa texto no lugar do ícone (só o desenho e o nome para leitor de tela)", () => {
    const html = coluna(null);
    expect(html).toContain("<svg");
    expect(html).not.toMatch(/>Prévia</);
    expect(html).not.toMatch(/>Referências</);
  });
});
