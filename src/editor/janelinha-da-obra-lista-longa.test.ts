// A lista de obras da janelinha "Referência da obra" tem altura máxima (6 obras) e rola por dentro (R6m-1, polimento).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("a lista de obras da janelinha da referência", () => {
  it("limita a altura da lista e deixa o resto rolar", () => {
    const css = readFileSync("src/estilo/citar.css", "utf8");
    expect(css).toMatch(/\.citar-troca \.ap-menu\[data-em-palco\] \.ap-menu__lista \{[^}]*max-height: 288px/);
  });
});
