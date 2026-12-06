// Parte 5f-5a: um PDF feito pelo próprio Apud (o Typst) também se lê: o título nos dados, o texto e o DOI.

import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { describe, expect, it } from "vitest";
import { lerObraDoPdf } from "./ler-obra";
import type { Pdfjs } from "./leitor";

const carregar = () => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>;

describe("um PDF feito pelo Typst", () => {
  it("dá o título dos dados, o DOI do texto e a primeira página", async () => {
    const compilador = NodeCompiler.create({ fontArgs: [{ fontPaths: [join(import.meta.dirname, "..", "..", "public", "fontes")] }] });
    const r = compilador.compile({
      mainFileContent: [
        `#set document(title: "Letramento digital na formação docente", author: "Maria Souza")`,
        `#set page(paper: "a4")`,
        `#text(size: 20pt)[Letramento digital na formação docente]`,
        `#v(1em)`,
        `Maria Souza. DOI: https://doi.org/10.1590/letramento.2021.7`,
      ].join("\n"),
    });
    expect(r.result).toBeTruthy();
    const pdf = compilador.pdf(r.result!);
    const lido = await lerObraDoPdf("letramento.pdf", new Uint8Array(pdf), carregar);
    expect(lido).toMatchObject({
      tipo: "lido",
      leitura: { identificador: { tipo: "doi", doi: "10.1590/letramento.2021.7" }, titulo: "Letramento digital na formação docente", semTexto: false },
    });
  });
});
