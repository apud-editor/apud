// Confere (ou grava) o gabarito da conferência ABNT ↔ APA. Ver scripts/conferencia-lib.ts.

import { mkdirSync, writeFileSync } from "node:fs";
import { ARQUIVO_DO_GABARITO, casosQueMudaram, gabaritoDeAgora, lerGabaritoGravado, modelosDaPasta, PASTA_DA_CONFERENCIA } from "./conferencia-lib";

const atual = await gabaritoDeAgora(modelosDaPasta());
if (process.argv.includes("--mostrar")) {
  console.log(atual);
  process.exit(0);
}
if (process.argv.includes("--gravar")) {
  mkdirSync(PASTA_DA_CONFERENCIA, { recursive: true });
  writeFileSync(ARQUIVO_DO_GABARITO, atual);
  console.log(`gravado: ${ARQUIVO_DO_GABARITO}`);
  process.exit(0);
}
const gravado = lerGabaritoGravado();
if (gravado === undefined) {
  console.log("✗ ainda não há gabarito (rode com --gravar)");
  process.exit(1);
}
const mudaram = casosQueMudaram(gravado, atual);
for (const m of mudaram) console.log(`✗ ${m.caso} mudou.\n  antes:\n${m.antes}\n  agora:\n${m.agora}\n`);
console.log(mudaram.length ? `✗ ${mudaram.length} caso(s) mudaram.` : "✓ todos os casos iguais ao gabarito.");
process.exit(mudaram.length ? 1 : 0);
