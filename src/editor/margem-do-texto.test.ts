// R8c, linha 23: a alça e o ⚙ do bloco ficam lado a lado na margem, cada um com 24 px de largura, sem um cobrir o outro, mesmo na
// margem mínima (50 px). Antes, na margem mínima o ⚙ ia para x = 16 e cobria 12 px da alça (que ficava em x = 4).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lugaresDaAlcaEDoEngrenagem } from "./Ajustes";
import { MARGEM_MINIMA } from "../telas/moldura/lugar-do-texto";

describe("a alça e o ⚙ na margem do texto (R8c)", () => {
  it.each([MARGEM_MINIMA, 56, 64, 90, 142])("com o bloco em x = %i, cada um tem 24 px e nenhum cobre o outro", (x) => {
    const { alca, engrenagem } = lugaresDaAlcaEDoEngrenagem(x);
    expect(alca).toBeGreaterThanOrEqual(0);
    expect(alca + 24).toBeLessThanOrEqual(engrenagem); // a alça termina onde o ⚙ começa
    expect(engrenagem + 24).toBeLessThanOrEqual(x); // o ⚙ termina antes do bloco
  });

  it("os dois botões têm 24 px de largura no CSS", () => {
    const css = readFileSync("src/estilo/texto-do-editor.css", "utf-8");
    expect(css).toMatch(/\.alca\s*\{[^}]*width: 24px;/);
    expect(css).toMatch(/\.engrenagem\s*\{[^}]*width: 24px;/);
  });
});
