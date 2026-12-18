// R6l: o Editor de modelo usa só as peças comuns (src/pecas/) e as variáveis do sistema de design. Nada de antes da reforma:
// o botão .btn, as faixas .faixa-erro e .faixa-ok, a Janela e a janela do nome antigas, os ícones de src/editor/icones.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const arquivos = [
  "src/telas/EditorDeModelo.tsx",
  "src/telas/EscolhaDoEstilo.tsx",
  "src/telas/TabelaDoIdioma.tsx",
  ...readdirSync("src/telas/editor-de-modelo")
    .filter((n) => /\.tsx?$/.test(n) && !/\.test\./.test(n))
    .map((n) => join("src/telas/editor-de-modelo", n)),
];
const codigo = (a: string) => readFileSync(a, "utf-8");

describe("o Editor de modelo sem as peças de antes da reforma", () => {
  it("nenhum .btn, .faixa-erro, .faixa-ok, a Janela antiga, a JanelaDoNome antiga ou os ícones de src/editor/icones", () => {
    for (const a of arquivos) {
      const c = codigo(a);
      expect(c, `${a}: .btn`).not.toMatch(/className="[^"]*\bbtn\b/);
      expect(c, `${a}: faixa`).not.toMatch(/faixa-(erro|ok)/);
      expect(c, `${a}: Janela antiga`).not.toMatch(/from "(\.\/|\.\.\/telas\/)Janela"/);
      expect(c, `${a}: JanelaDoNome antiga`).not.toContain("JanelasDosModelos");
      expect(c, `${a}: ícones antigos`).not.toMatch(/editor\/icones/);
    }
  });

  it("a Janela e a janela do nome antigas de src/telas não têm mais a JanelaDoNome", () => {
    expect(codigo("src/telas/JanelasDosModelos.tsx")).not.toContain("export function JanelaDoNome");
  });

  it("os estilos antigos do Editor de modelo saíram do índice, e o novo está nele", () => {
    const indice = codigo("src/estilo/indice.css");
    for (const velho of ["editor-de-modelo-capa.css", "editor-de-modelo-paineis.css", "editor-de-modelo-idiomas-e-exportar.css"]) expect(indice).not.toContain(velho);
    expect(indice).toContain('@import "./editor-de-modelo.css";');
  });
});
