// As janelas do sistema (salvar, abrir) abrem no meio do Apud (R2d-2, M-8). No Windows, "Salvar o documento do Word" e "Trazer obras ou
// PDFs" apareciam pequenas, no canto de cima da tela: as chamadas de `app.dialog().file()` não diziam de que janela eram. Sem o
// Windows aqui, o teste confere o código do Rust: toda janela de arquivo nasce de um só lugar, que põe a janela do Apud como dona.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** O lib.rs do programa, sem os testes. */
const programa = readFileSync(new URL("../../src-tauri/src/lib.rs", import.meta.url), "utf8").split("#[cfg(test)]")[0]!;

describe("as janelas do sistema têm a janela do Apud como dona", () => {
  it("só um lugar abre `dialog().file()`: o que põe a janela dona (set_parent)", () => {
    const aberturas = programa.match(/\.dialog\(\)\s*\.file\(\)/g) ?? [];
    expect(aberturas).toHaveLength(1);
    const funcao = programa.match(/fn janela_de_arquivo\b[\s\S]*?\n}\n/)?.[0] ?? "";
    expect(funcao).toMatch(/\.dialog\(\)\s*\.file\(\)/);
    expect(funcao).toMatch(/get_webview_window\("main"\)/);
    expect(funcao).toMatch(/\.set_parent\(/);
  });

  it("as nove janelas (exportar, Markdown, mandar e importar modelo, levar, trazer obras, “A partir de um arquivo…”, a pasta nova dos trabalhos, R6h, e a cópia do trabalho que não salva, R8b) usam esse lugar", () => {
    const usos = programa.match(/janela_de_arquivo\(&app\)/g) ?? [];
    expect(usos).toHaveLength(9);
    for (const titulo of ["Salvar o Markdown e os arquivos dele", "Mandar o modelo", "Importar um modelo", "Levar as obras", "Trazer obras ou PDFs", "Escolher a pasta dos trabalhos", "Salvar uma cópia do trabalho"]) {
      expect(programa, titulo).toMatch(new RegExp(`janela_de_arquivo\\(&app\\)\\s*\\.set_title\\("${titulo}"\\)`));
    }
    expect(programa).toMatch(/janela_de_arquivo\(&app\)\s*\.set_title\(e\.titulo\)/);
    // “A partir de um arquivo…” (M-6): o título chega da interface.
    expect(programa).toMatch(/janela_de_arquivo\(&app\)\.set_title\(&titulo\)/);
  });
});
