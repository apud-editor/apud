// O conversor do Markdown escreve o mesmo .md que o gabarito (testes/prova/markdown):
// o texto, os arquivos que vão junto (imagens e .bib) e os avisos de cada caso.
// Ver scripts/markdown-lib.ts; para gravar de novo: npm run markdown -- --gravar.

import { describe, expect, it } from "vitest";
import { CASOS_DO_MARKDOWN, lerMarkdownGravado, primeiraDiferenca } from "../../scripts/markdown-lib";

describe("gabarito do Markdown", () => {
  for (const caso of CASOS_DO_MARKDOWN) {
    it(caso.nome, async () => {
      const gravado = lerMarkdownGravado(caso.nome);
      expect(gravado, `falta testes/prova/markdown/${caso.nome}.md (npm run markdown -- --gravar)`).toBeDefined();
      expect(primeiraDiferenca(gravado!, await caso.gabarito())).toBeUndefined();
    });
  }
});
