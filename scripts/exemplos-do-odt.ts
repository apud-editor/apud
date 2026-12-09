// Os exemplos de .odt dos testes da 16e (testes/odt/): outros programas gravam o .odt, e o Apud o lê.
//
// São .odt de verdade, gravados por quem os grava (o guia está em testes/odt/LEIA-ME.md):
// - o LibreOffice abre um .docx e salva como .odt: os três trabalhos do marco (testes/artigos), exportados em
//   .docx pelo próprio Apud, e os exemplos de .docx da 16b (a estrutura, as revisões e os comentários);
// - o Pandoc converte um texto em Markdown em .odt (o jeito de escrever o .odt de um segundo programa).
// Precisa do LibreOffice (`soffice`) e do Pandoc (`pandoc`) instalados. Para gravar de novo:
// `npx tsx scripts/exemplos-do-odt.ts`.

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { pedidoDoApud } from "./word-lib";

const RAIZ = process.cwd();
const PASTA = join(RAIZ, "testes", "odt");
const TRABALHOS = ["univali-abnt", "revista-apa", "tcc-saude-vancouver"];
const DOS_EXEMPLOS_DO_WORD = ["estrutura", "revisoes-e-comentarios"];

/** Um PNG de 4 × 4 pixels (vermelho), para a figura do Pandoc. */
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGM4o6QERwzEcQDE4xEBYJBBnwAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

const MARKDOWN_DO_PANDOC = `---
title: Um trabalho do Pandoc
---

# Introdução

Texto com *itálico*, **negrito**, H~2~O, x^2^ e uma nota.[^1]

> Uma citação longa.
>
> Outro parágrafo.

1. Primeiro
   - sub
2. Segundo

| a | b |
|---|---|
| 1 | 2 |

Table: Os números

![Uma figura](figura.png)

[^1]: A nota.
`;

const temporaria = mkdtempSync(join(tmpdir(), "apud-odt-"));
const gravar = (de: string, para: string) => {
  copyFileSync(de, join(PASTA, para));
  console.log(`gravado: testes/odt/${para}`);
};

try {
  mkdirSync(PASTA, { recursive: true });

  // O LibreOffice, com o perfil na pasta temporária, para não mexer no da pessoa.
  for (const pasta of TRABALHOS) {
    const p = pedidoDoApud(pasta);
    const bytes = await documentoParaWordComLista(p.doc, p.modelo, { ...p.opcoes, avisar: () => {} });
    writeFileSync(join(temporaria, `${pasta}.docx`), bytes);
  }
  for (const nome of DOS_EXEMPLOS_DO_WORD) copyFileSync(join(RAIZ, "testes", "docx", `${nome}.docx`), join(temporaria, `${nome}.docx`));
  const perfil = `-env:UserInstallation=file://${join(temporaria, "perfil")}`;
  for (const nome of [...TRABALHOS, ...DOS_EXEMPLOS_DO_WORD]) {
    execFileSync("soffice", [perfil, "--headless", "--convert-to", "odt", "--outdir", temporaria, join(temporaria, `${nome}.docx`)], { stdio: "inherit" });
    gravar(join(temporaria, `${nome}.odt`), TRABALHOS.includes(nome) ? `marco-${nome}.odt` : `${nome}.odt`);
  }

  // O Pandoc.
  writeFileSync(join(temporaria, "figura.png"), PNG);
  writeFileSync(join(temporaria, "pandoc.md"), MARKDOWN_DO_PANDOC);
  execFileSync("pandoc", ["pandoc.md", "-o", "pandoc.odt"], { cwd: temporaria, stdio: "inherit" });
  gravar(join(temporaria, "pandoc.odt"), "pandoc.odt");
} finally {
  rmSync(temporaria, { recursive: true, force: true });
}
