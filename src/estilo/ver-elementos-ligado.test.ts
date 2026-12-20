import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Pendência 25 (R6k): o "Ver elementos" ligado mostra a tinta (`texto`, sobre `marcado`; era o `destaque` até a etapa 10) na barra, também com o mouse em cima. O botão quieto muda a cor
// no hover com `:not(:disabled)` (peso 0,4,0); a regra do ligado precisa ter o mesmo peso e vir depois, senão o hover a apaga.
describe("o “Ver elementos” ligado na barra", () => {
  const css = readFileSync("src/estilo/moldura.css", "utf8");
  const indice = readFileSync("src/estilo/indice.css", "utf8");

  it("a regra do ligado tem o peso da regra de hover do botão quieto", () => {
    expect(css).toMatch(/\.md-barra__ver\[data-ligado\] > \.ap-botao:not\(:disabled\) \{[^}]*color: var\(--texto\)/);
  });

  it("e vem depois das peças no índice", () => {
    expect(indice.indexOf("./moldura.css")).toBeGreaterThan(indice.indexOf("./pecas-botao.css"));
  });
});
