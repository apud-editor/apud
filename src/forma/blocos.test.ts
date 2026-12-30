// O conversor aberto a tipos novos de bloco (6a-1a, decisão 33): um bloco que
// o conversor não conhece não sai, a exportação continua, e o aviso diz qual.
// E a forma resolvida não guarda nada do Typst.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { carregarNorma, documentoDeProva, naLista } from "../../scripts/prova-lib";
import { comTexto, textoDe } from "../documento/lista";
import type { Bloco } from "../documento/modelo";
import { documentoParaTypstComLista as documentoParaTypst } from "../conversor/com-lista";
import { BLOCOS_DO_TYPST, blocosQueNaoSaem, type AvisoDoConversor } from "./blocos";

const deAmanha = { tipo: "bloco-de-amanha", formula: "x^2" } as unknown as Bloco;

describe("um tipo de bloco que o conversor não conhece", () => {
  it("não sai no PDF, a exportação continua e o aviso diz a posição e o tipo", () => {
    const { modelo, csl } = carregarNorma("abnt.txt");
    const doc = naLista(documentoDeProva().documento, modelo);
    const sem = documentoParaTypst(doc, modelo, { csl });
    const comODeAmanha = comTexto(doc, [...textoDe(doc).slice(0, 2), deAmanha, ...textoDe(doc).slice(2)]);
    const avisos: AvisoDoConversor[] = [];
    const typst = documentoParaTypst(comODeAmanha, modelo, { csl, avisar: (a) => avisos.push(a) });
    expect(avisos).toEqual([{ bloco: 2, tipo: "bloco-de-amanha", mensagem: "Um bloco do tipo “bloco-de-amanha” (o 3º do texto) não sai no PDF: esta versão do programa ainda não sabe escrevê-lo." }]);
    expect(typst).not.toContain("x^2");
    // O resto sai como sem o bloco: só a linha de comentário a mais (os números da prévia contam a posição).
    expect(typst.replace("// O bloco 3 (blocodeamanha): este conversor ainda não o escreve.\n", "")).toBe(sem);
  });

  it("blocosQueNaoSaem lista os blocos de fora da lista de um conversor (o do Word vai declarar a dele)", () => {
    const doc = naLista(documentoDeProva().documento, carregarNorma("abnt.txt").modelo);
    expect(blocosQueNaoSaem(doc, BLOCOS_DO_TYPST, "PDF")).toEqual([]);
    const avisos = blocosQueNaoSaem(comTexto(doc, [deAmanha, ...textoDe(doc)]), BLOCOS_DO_TYPST, "Word");
    expect(avisos.map((a) => [a.bloco, a.tipo])).toEqual([[0, "bloco-de-amanha"]]);
    expect(avisos[0].mensagem).toContain("não sai no Word");
  });

  it("todos os tipos de bloco do documento de prova são conhecidos pelo Typst", () => {
    for (const b of textoDe(naLista(documentoDeProva().documento, carregarNorma("abnt.txt").modelo))) expect(BLOCOS_DO_TYPST.has(b.tipo), b.tipo).toBe(true);
  });
});

describe("a forma resolvida não guarda nada do Typst", () => {
  const pasta = import.meta.dirname;
  const arquivos = readdirSync(pasta).filter((a) => a.endsWith(".ts") && !a.endsWith(".test.ts"));
  it.each(arquivos)("%s", (arquivo) => {
    const codigo = readFileSync(join(pasta, arquivo), "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*") && !l.trim().startsWith("/*"))
      .join("\n");
    // Nem código Typst (#set, #strong, place(...)), nem medidas escritas para ele ("1.25cm", "0.575em", "1fr"), nem alinhamentos dele.
    expect(codigo).not.toMatch(/#(set|show|let|strong|emph|block|pagebreak)\b/);
    expect(codigo).not.toMatch(/\d(em|fr)\b|`\$\{[^}]*\}(cm|pt|em)`/);
    expect(codigo).not.toMatch(/"(left|right|center|top|bottom|horizon)"/);
    expect(codigo).not.toMatch(/conversor\/typst/);
  });
});
