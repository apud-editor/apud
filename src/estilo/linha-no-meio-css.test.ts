// A "Linha do cursor no meio da tela" (R20c): o espaço que ela põe em volta do texto. Ele só existe embaixo. Em cima, dava para
// rolar além da Abertura, e sobrava quase meia tela vazia (R27m).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/estilo/texto-na-tela.css", "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
const regras = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ seletor: m[1]!.replace(/\s+/g, " ").trim(), corpo: m[2]! })).filter((r) => r.seletor.includes("data-linha-no-meio"));

describe("o espaço da linha do cursor no meio da tela", () => {
  it("embaixo, a última linha chega à altura do cursor", () => {
    expect(regras.find((r) => r.seletor === "html[data-linha-no-meio] .na-tela > .folha .texto")?.corpo).toContain("padding-bottom: 58vh");
  });
  it("em cima não há espaço: a rolagem para na Abertura, como com a opção desligada", () => {
    for (const r of regras) expect(r.corpo, r.seletor).not.toMatch(/(padding|margin)(-top|-block|-block-start)?:/);
  });
});
