// R0d-5: no Word, faltava o espaço em volta da citação longa.
//
// O caso do Francisco: o artigo de uma revista, num modelo feito sobre a APA,
// com o texto em entrelinha dupla e a citação longa em letra menor, entrelinha
// simples e sem espaço antes e depois. No PDF, o espaço em volta da citação é
// o intervalo normal entre parágrafos mais o espaço do modelo; no Word, a
// citação levava só o espaço do modelo (zero). Medido com o paginador da
// `docx` (`docx/layout`, o mesmo da R0d-1): antes da citação, os dois já
// batiam, porque o Word põe o espaço da entrelinha embaixo de cada linha, e a
// última linha do texto o leva; depois dela, a linha simples não leva nada, e
// cada citação deixava a página do Word 13,8 pt mais curta. Com várias
// citações, as páginas do Word começavam algumas linhas adiante.
//
// Aqui, o paginador e o PDF (o Typst, lido pelo pdfjs) têm de começar cada
// página pela mesma linha, nesse modelo, na APA de fábrica e na ABNT.

import { layoutDocument } from "docx/layout";
import { describe, expect, it } from "vitest";
import { lerPdf, linhas } from "../../scripts/pdf-de-teste";
import { carregarNorma, comoNaNorma, documentoDeProva, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import type { Bloco, Documento } from "../documento/modelo";
import type { NormaDoTrabalho } from "../modelos/norma";
import { documentoDoWordComLista } from "./com-lista";

/** Um texto inventado: 60 parágrafos, com uma citação longa a cada quatro (com `soEsta`, todas com o "só esta"). */
function comCitacoes(norma: NormaDoTrabalho, soEsta?: Record<string, string>): Documento {
  const prova = comoNaNorma(documentoDeProva().documento, norma.modelo);
  const blocos: Bloco[] = [{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] }];
  for (let i = 1; i <= 60; i++) {
    blocos.push({
      tipo: "paragrafo",
      trechos: [{ texto: `Parágrafo ${i} do texto inventado, com frases de tamanho comum para encher a linha e mostrar onde cada página começa no PDF e no Word, sem nada de especial no meio.` }],
    });
    if (i % 4 === 0)
      blocos.push({
        tipo: "citacaoLonga",
        paragrafos: [[{ texto: `Citação ${i}: um trecho longo de outra obra, inventado para o teste, que ocupa algumas linhas na letra menor da citação e mostra o espaço em volta dela no PDF e no Word, antes e depois do bloco recuado.` }]],
        ...(soEsta ? { excecoes: soEsta } : {}),
      });
  }
  return { ...prova, blocos, referencias: [] };
}

/** Sem espaços nem hífens: o PDF e o paginador partem e juntam as palavras de jeitos diferentes. */
const junto = (s: string) => s.replace(/[\s­-]+/g, "").slice(0, 30);

/** A primeira linha de cada página, no PDF e no paginador. */
async function primeirasLinhas(doc: Documento, norma: NormaDoTrabalho) {
  const opcoes = { csl: norma.csl };
  const pdf = await lerPdf({ doc, modelo: norma.modelo, typst: documentoParaTypstComLista(doc, norma.modelo, opcoes) });
  const { pages } = layoutDocument(documentoDoWordComLista(doc, norma.modelo, opcoes), { guess: true });
  // No PDF, o número da página (no alto, na APA; no pé, na ABNT) fica de fora.
  const doPdf = pdf.map((p) => junto(linhas(p).filter((l) => !/^\d+$/.test(l.texto.trim()))[0]?.texto ?? ""));
  const doWord = pages.map((p) => junto(p.body.flatMap((b) => (b.type === "paragraph" ? b.lines.map((l) => l.text) : []))[0] ?? ""));
  return { doPdf, doWord };
}

const revista = () =>
  normaDoModeloDaPessoa(
    modeloDaPessoaCom("apa.txt", "Modelo da revista", [
      ["citacaoLonga", "tamanho", "10 pt"],
      ["citacaoLonga", "entrelinha", "simples"],
      ["citacaoLonga", "espaço antes", "0 linha"],
      ["citacaoLonga", "espaço depois", "0 linha"],
    ]),
  );

describe("a citação longa com o mesmo espaço em volta no PDF e no Word (R0d-5)", () => {
  it.each([
    ["o modelo da revista (citação em letra menor, simples e sem espaço)", revista, undefined],
    ["a APA de fábrica", () => carregarNorma("apa.txt"), undefined],
    ["a ABNT (1,5, com uma linha antes e depois)", () => carregarNorma("abnt.txt"), undefined],
    ["a APA de fábrica, com as citações em letra menor e simples pelo \"só esta\"", () => carregarNorma("apa.txt"), { tamanho: "10 pt", entrelinha: "simples" }],
  ])("%s: cada página do Word começa pela mesma linha do PDF", async (_nome, norma, soEsta) => {
    const n = norma();
    const { doPdf, doWord } = await primeirasLinhas(comCitacoes(n, soEsta), n);
    expect(doWord.length).toBeGreaterThan(5);
    expect(doWord).toEqual(doPdf);
  }, 60_000);
});
