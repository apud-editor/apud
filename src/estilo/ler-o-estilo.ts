// O estilo do app inteiro está dividido por peça em src/estilo/ (R5c), na ordem que indice.css importa. Os testes
// que antes liam o App.css de uma vez só chamam lerOEstilo() e recebem o texto de todo mundo, nessa mesma ordem.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PASTA = dirname(fileURLToPath(import.meta.url));

/** Os nomes dos arquivos de src/estilo/indice.css, na ordem em que ele os importa. */
export function nomesDoIndice(): string[] {
  const indice = readFileSync(join(PASTA, "indice.css"), "utf-8");
  return [...indice.matchAll(/@import\s+"\.\/([^"]+)";/g)].map((m) => m[1]);
}

/** O texto de todos os arquivos de src/estilo/, concatenado na ordem do índice (a mesma ordem do App.css de antes da R5c). */
export function lerOEstilo(): string {
  return nomesDoIndice()
    .map((nome) => readFileSync(join(PASTA, nome), "utf-8"))
    .join("");
}
