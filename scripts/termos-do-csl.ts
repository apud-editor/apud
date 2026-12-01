// Gera src/citacoes/termos-do-csl.ts a partir dos arquivos de termos do CSL
// (modelos/estilos/termos/locales-*.xml).
//
// Os termos são as palavras que o processador de CSL escreve em cada idioma
// ("Disponível em", "acesso em", os meses, "org.", "s.d."). Vêm do repositório
// citation-style-language/locales, com a licença CC BY-SA 3.0, como os estilos.
// O módulo gerado leva o texto dos arquivos, para o motor da lista rodar igual
// no worker do navegador, no Node (scripts) e nos testes, sem ler arquivos.
//
// Uso: npm run termos-do-csl          grava o módulo
//      npm run termos-do-csl -- --conferir   só confere se o módulo está em dia

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PASTA = join(import.meta.dirname, "..", "modelos", "estilos", "termos");
const SAIDA = join(import.meta.dirname, "..", "src", "citacoes", "termos-do-csl.ts");

export function moduloDosTermos(): string {
  const arquivos = readdirSync(PASTA).filter((n) => /^locales-[A-Za-z-]+\.xml$/.test(n)).sort();
  const linhas = [
    "// Gerado por scripts/termos-do-csl.ts a partir de modelos/estilos/termos/. Não edite à mão:",
    "// troque o arquivo .xml e rode `npm run termos-do-csl`.",
    "//",
    "// Os termos do CSL (citation-style-language/locales), licença CC BY-SA 3.0.",
    "",
    "/** O texto de cada arquivo de termos, pelo idioma (\"pt-BR\", \"en-US\"). */",
    "export const TERMOS_DO_CSL: Record<string, string> = {",
  ];
  for (const nome of arquivos) {
    const idioma = nome.replace(/^locales-|\.xml$/g, "");
    const texto = readFileSync(join(PASTA, nome), "utf8");
    if (/[`\\]|\$\{/.test(texto)) throw new Error(`${nome} tem um caractere que não cabe no módulo gerado`);
    linhas.push(`  ${JSON.stringify(idioma)}: \`${texto}\`,`);
  }
  linhas.push("};", "");
  return linhas.join("\n");
}

if (process.argv[1]?.endsWith("termos-do-csl.ts")) {
  const novo = moduloDosTermos();
  if (process.argv.includes("--conferir")) {
    const atual = readFileSync(SAIDA, "utf8");
    if (atual !== novo) {
      console.log("✗ src/citacoes/termos-do-csl.ts está diferente dos arquivos de termos: rode npm run termos-do-csl");
      process.exit(1);
    }
    console.log("✓ os termos do CSL estão em dia");
  } else {
    writeFileSync(SAIDA, novo);
    console.log("gravado: src/citacoes/termos-do-csl.ts");
  }
}
