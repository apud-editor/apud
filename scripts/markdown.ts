// Confere (ou grava, com --gravar) o gabarito do Markdown. Ver scripts/markdown-lib.ts.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CASOS_DO_MARKDOWN, lerMarkdownGravado, PASTA_DO_MARKDOWN, primeiraDiferenca } from "./markdown-lib";

const gravar = process.argv.includes("--gravar");
let algumaDiferenca = false;
mkdirSync(PASTA_DO_MARKDOWN, { recursive: true });

for (const caso of CASOS_DO_MARKDOWN) {
  const atual = await caso.gabarito();
  if (gravar) {
    writeFileSync(join(PASTA_DO_MARKDOWN, `${caso.nome}.md`), atual);
    console.log(`gravado: ${caso.nome}.md`);
    continue;
  }
  const gravado = lerMarkdownGravado(caso.nome);
  if (gravado === undefined) {
    algumaDiferenca = true;
    console.log(`✗ ${caso.nome}: ainda não há gabarito (rode com --gravar)`);
    continue;
  }
  const diferenca = primeiraDiferenca(gravado, atual);
  if (diferenca) {
    algumaDiferenca = true;
    console.log(`✗ ${caso.nome}: o Markdown mudou, ${diferenca}`);
  } else {
    console.log(`✓ ${caso.nome}: igual ao gabarito`);
  }
}

process.exit(algumaDiferenca ? 1 : 0);
