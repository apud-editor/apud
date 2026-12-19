// O compilador do Typst que os testes e os scripts usam (R8h, linha 77): um só
// lugar onde ele nasce, com as letras da pasta `public/fontes` (as que o Apud
// entrega). Os testes e os gabaritos não devem depender das letras de cada
// computador; ver `src/pdf/fontes-dos-testes.test.ts`, que confere isso.
//
// Limite que sobrou: o `NodeCompiler` (typst-ts-node-compiler) sempre lê
// também as letras instaladas no computador e não tem como desligar isso. Se
// uma versão futura ganhar uma opção para ignorá-las, ela entra aqui, e só aqui.

import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";

/** A pasta das letras que o Apud entrega. */
export const PASTA_DAS_FONTES = join(import.meta.dirname, "..", "public", "fontes");

/** O compilador dos testes; `raiz` é a pasta de onde o Typst lê arquivos (as imagens). */
export function criarCompiladorDeTeste(raiz?: string): NodeCompiler {
  return NodeCompiler.create({ ...(raiz ? { workspace: raiz } : {}), fontArgs: [{ fontPaths: [PASTA_DAS_FONTES] }] });
}
