import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { doEndereco } from "./wasm";

// O carregador do wasm só aceita sem aviso um objeto simples (3n-0): antes, o
// Apud passava o endereço sozinho, e o console mostrava o aviso em toda prévia.
describe("o endereço do .wasm para o carregador", () => {
  it("é um objeto simples com o endereço", () => {
    const m = doEndereco("/assets/typst_ts_web_compiler_bg.wasm") as unknown;
    expect(Object.getPrototypeOf(m)).toBe(Object.prototype);
    expect(m).toEqual({ module_or_path: "/assets/typst_ts_web_compiler_bg.wasm" });
  });

  it.each(["typst-ts-web-compiler/pkg/typst_ts_web_compiler.mjs", "typst-ts-renderer/pkg/typst_ts_renderer.mjs"])(
    "é a forma que o carregador de %s lê sem aviso",
    (arquivo) => {
      const carregador = readFileSync(`node_modules/@myriaddreamin/${arquivo}`, "utf8");
      // A conferência do carregador: só o objeto simples escapa do aviso.
      expect(carregador).toMatch(/Object\.getPrototypeOf\(module_or_path\) === Object\.prototype\)\s*\{\s*\(\{module_or_path\} = module_or_path\)/);
    },
  );
});
