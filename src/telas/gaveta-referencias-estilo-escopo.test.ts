// A gaveta Referências refeita (R6i) divide o casco `.gaveta` com a aba Biblioteca e o formulário da obra, que são da R6j.
// O estilo novo não pode mexer neles: a comparação com o `main`, pixel a pixel, achou três diferenças (a borda da
// esquerda, o tamanho e a altura da letra do casco e o `.dica-form` de toda a gaveta). Este teste barra as três. Na R6j,
// a aba Biblioteca e o formulário ganharam o estilo deles em `obras.css` (`.bib-gaveta`, `.form-ref`), presos a eles: o
// casco continua sem letra própria.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Desde a R6m-2 o casco e o resto da gaveta moram em obras.css (a gaveta de referências saiu do citar.css).
const css = ["citar.css", "obras.css"].map((a) => readFileSync(new URL(`../estilo/${a}`, import.meta.url), "utf8")).join("\n");
const regras = Array.from(css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)).map((m) => ({ seletor: m[1].trim(), corpo: m[2] }));
const doCasco = regras.find((r) => r.seletor === ".gaveta.gaveta-referencias")!;

describe("o estilo novo da gaveta Referências fica no que a R6i refez", () => {
  it("o casco não ganha borda, família, tamanho nem altura da letra (a moldura e a aba Biblioteca já têm os deles)", () => {
    expect(doCasco).toBeDefined();
    for (const propriedade of ["border", "font-family", "font-size", "line-height"]) expect(doCasco.corpo, propriedade).not.toContain(propriedade);
  });

  it("o .dica-form só muda dentro da aba Neste trabalho", () => {
    const soltas = regras.filter((r) => r.seletor.split(",").some((s) => s.includes(".dica-form") && !s.includes("#painel-da-gaveta-trabalho")));
    expect(soltas.map((r) => r.seletor)).toEqual([]);
  });

  it("o .gaveta-titulo, que a moldura (R6a) já estiliza, não é refeito aqui", () => {
    expect(regras.filter((r) => r.seletor.includes(".gaveta-titulo"))).toEqual([]);
  });

  it("sem as abas (sem a biblioteca), a lista fica no mesmo lugar, e a dica embaixo dela ganha o estilo novo (R6j, pendência 34c)", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { default: Gaveta } = await import("./Gaveta");
    const html = renderToStaticMarkup(
      createElement(Gaveta, { referencias: [], escolhas: [], nomeDaNorma: "ABNT", lerBlocos: () => [], aoSalvar: () => {}, aoApagar: () => {}, aoAbrirEscolhas: () => {}, aoFechar: () => {} } as never),
    );
    expect(html).toContain('<div id="painel-da-gaveta-trabalho" data-painel-da-gaveta="">');
    expect(html).not.toContain('role="tabpanel"');
  });
});
