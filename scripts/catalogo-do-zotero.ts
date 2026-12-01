// Gera o catálogo de estilos do Zotero que vai dentro do Apud (parte 4b-4).
//
// Uso: npm run catalogo -- <pasta do repositório citation-style-language/styles>
//
// O repositório é público; um clone raso basta:
//   git clone --depth 1 https://github.com/citation-style-language/styles
// O catálogo é gerado de novo a cada versão do Apud (escolha do Francisco,
// 01/12/2026) e grava public/catalogo/indice.json, public/catalogo/estilos.bin e
// src/citacoes/catalogo-fonte.json (de onde vêm os estilos, para o "Sobre o Apud").

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ArquivoDeEstilo } from "./catalogo-lib";
import { montarCatalogo } from "./catalogo-lib";

const pasta = process.argv[2];
if (!pasta) {
  console.error("Uso: npm run catalogo -- <pasta do repositório citation-style-language/styles>");
  process.exit(1);
}
const raiz = resolve(pasta);

const ler = (sub: string, dependente: boolean): ArquivoDeEstilo[] =>
  readdirSync(join(raiz, sub))
    .filter((n) => n.endsWith(".csl"))
    .sort()
    .map((nome) => ({ nome, dependente, conteudo: readFileSync(join(raiz, sub, nome), "utf8") }));

let commit = "desconhecido";
try {
  commit = execFileSync("git", ["-C", raiz, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
} catch {
  // sem git: o commit fica desconhecido
}

const arquivos = [...ler("", false), ...ler("dependent", true)];
console.log(`${arquivos.length} estilos lidos (${arquivos.filter((a) => a.dependente).length} dependentes). Compactando…`);
const { indice, pacote, semPai } = montarCatalogo(arquivos, {
  repositorio: "https://github.com/citation-style-language/styles",
  commit,
  data: new Date().toISOString().slice(0, 10),
});
if (semPai.length) {
  console.error(`${semPai.length} estilos dependentes sem o pai no catálogo: ${semPai.slice(0, 10).join(", ")}…`);
  process.exit(1);
}
const saida = join(import.meta.dirname, "..", "public", "catalogo");
mkdirSync(saida, { recursive: true });
const json = JSON.stringify(indice);
writeFileSync(join(saida, "indice.json"), json);
writeFileSync(join(saida, "estilos.bin"), pacote);
// De onde vêm os estilos, em um arquivo pequeno que a janela "Sobre o Apud" mostra (sem abrir o índice inteiro).
writeFileSync(join(import.meta.dirname, "..", "src", "citacoes", "catalogo-fonte.json"), `${JSON.stringify({ ...indice.fonte, estilos: indice.estilos.length }, null, 2)}\n`);
console.log(`índice: ${(json.length / 1e6).toFixed(2)} MB; pacote: ${(pacote.length / 1e6).toFixed(2)} MB em ${indice.blocos.length} blocos; commit ${commit.slice(0, 8)}`);
