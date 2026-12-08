// O conversor do Word escreve o mesmo .docx que o gabarito (testes/prova/word):
// o document.xml, o styles.xml e o numbering.xml de cada caso, formatados.
// Ver scripts/word-lib.ts; para gravar de novo: npm run word -- --gravar.

import { describe, expect, it } from "vitest";
import { CASOS_DO_WORD, lerWordGravado, primeiraDiferenca } from "../../scripts/word-lib";

describe("gabarito do Word", () => {
  for (const caso of CASOS_DO_WORD) {
    it(caso.nome, async () => {
      const gravado = lerWordGravado(caso.nome);
      expect(gravado, `falta testes/prova/word/${caso.nome}.xml (npm run word -- --gravar)`).toBeDefined();
      expect(primeiraDiferenca(gravado!, await caso.gabarito())).toBeUndefined();
    });
  }
});
