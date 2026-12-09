// 6a-1c: o conversor do Typst só traduz a forma resolvida (src/forma/) para o
// Typst. Ele não lê o modelo: nada de herança, de "só este" nem de um Leitor
// próprio. Quem precisar de um valor novo do modelo o põe na forma resolvida,
// para o Word (6a-2) ler o mesmo. Desde a 6a-2, vale também para o conversor
// do Word (src/word/), do Markdown (src/markdown/) e para o percurso que os três dividem (src/percurso/).

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Os arquivos de código (sem os testes) de uma pasta de src/. */
const daPasta = (pasta: string) =>
  readdirSync(new URL(`../${pasta}/`, import.meta.url))
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .map((f) => `${pasta}/${f}`);

const ARQUIVOS = ["conversor/typst.ts", ...daPasta("word"), ...daPasta("markdown"), ...daPasta("percurso")];

const PADROES: [string, RegExp][] = [
  ["a herança (valorEfetivo)", /\bvalorEfetivo\b/],
  ["o “só este” (valorNoBloco)", /\bvalorNoBloco\b/],
  ["o módulo da herança", /modelos\/herdar/],
  ["o módulo das exceções", /modelos\/excecoes/],
  ["um Leitor próprio", /class\s+Leitor/],
  ["o Leitor da forma", /forma\/leitor/],
];

describe.each(ARQUIVOS)("%s não lê o modelo", (arquivo) => {
  const codigo = readFileSync(new URL(`../${arquivo}`, import.meta.url), "utf8");
  it.each(PADROES)("sem %s", (_, padrao) => {
    expect(codigo).not.toMatch(padrao);
  });
});

it("os arquivos do Word e do percurso estão na lista", () => {
  expect(ARQUIVOS).toEqual(expect.arrayContaining(["word/word.ts", "word/estilos.ts", "word/corrido.ts", "percurso/titulos.ts", "percurso/citacoes.ts", "markdown/markdown.ts", "markdown/inline.ts"]));
});
