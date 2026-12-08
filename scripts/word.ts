// Confere (ou grava, com --gravar) o gabarito do Word. Ver scripts/word-lib.ts.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CASOS_DO_WORD, lerWordGravado, PASTA_DO_WORD, primeiraDiferenca } from "./word-lib";

const gravar = process.argv.includes("--gravar");
let algumaDiferenca = false;
mkdirSync(PASTA_DO_WORD, { recursive: true });

for (const caso of CASOS_DO_WORD) {
  const atual = await caso.gabarito();
  if (gravar) {
    writeFileSync(join(PASTA_DO_WORD, `${caso.nome}.xml`), atual);
    console.log(`gravado: ${caso.nome}.xml`);
    continue;
  }
  const gravado = lerWordGravado(caso.nome);
  if (gravado === undefined) {
    algumaDiferenca = true;
    console.log(`✗ ${caso.nome}: ainda não há gabarito (rode com --gravar)`);
    continue;
  }
  const diferenca = primeiraDiferenca(gravado, atual);
  if (diferenca) {
    algumaDiferenca = true;
    console.log(`✗ ${caso.nome}: o Word mudou, ${diferenca}`);
  } else {
    console.log(`✓ ${caso.nome}: igual ao gabarito`);
  }
}

process.exit(algumaDiferenca ? 1 : 0);
