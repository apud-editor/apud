// M-76 (R6n-2): a área de clique mínima de 24 × 24 px nos botões feitos à mão. A medida de verdade (no Chrome, com o mouse
// apontando em volta de cada botão) é `scripts/medir-areas-de-clique.mjs`; este teste só guarda que a regra continua no lugar.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "area-de-clique.css"), "utf8");

describe("a área de clique mínima (M-76)", () => {
  it("entra no estilo do app", () => {
    expect(readFileSync(join(__dirname, "indice.css"), "utf8")).toContain('@import "./area-de-clique.css";');
  });

  it.each([".md-selo", ".md-estado__palavras", ".tm-usado", ".ob-usada", ".sb-endereco"])("%s ganha a área transparente em volta, sem mudar o desenho", (seletor) => {
    expect(css).toContain(`${seletor}::after`);
    expect(new RegExp(`(^|\\n)${seletor.replace(".", "\\.")}[,\\s][^{]*\\{[^}]*position: relative`).test(css) || css.includes(`${seletor},`)).toBe(true);
    expect(css).toMatch(/content: "";\s*position: absolute;\s*inset: var\(--folga-de-clique, 0\) 0;/);
  });

  it("o selo do modelo fica com 2 px a mais em cima e embaixo (a 1000 px o título encosta nele)", () => {
    expect(css).toMatch(/\.md-selo \{\s*--folga-de-clique: -2px;/);
  });

  it("o “Usada em” corta o texto com reticências: o corte deixa a área nova passar", () => {
    expect(css).toMatch(/\.ob-usada \{\s*overflow: clip;\s*overflow-clip-margin: 2px;/);
  });
});
