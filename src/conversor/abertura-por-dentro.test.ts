// 3n-1b: a Abertura por dentro. A posição da dedicatória e da epígrafe, a
// epígrafe no texto e a página em branco. Os testes leem o PDF que o Typst
// monta (scripts/pdf-de-teste.ts): o texto e o lugar de cada pedaço.

import { describe, expect, it } from "vitest";
import { CM, inicioDoTexto, LARGURA_A4, lerPdf, linhaQueComeca, linhas, montar, textoDa, type PaginaDoPdf, type Pdf } from "../../scripts/pdf-de-teste";
import type { Bloco, Documento } from "../documento/modelo";

/** A altura da folha A4, em pontos. */
const ALTURA_A4 = 841.89;

/** A página do PDF em que um texto aparece. */
const paginaCom = (pdf: Pdf, texto: string) => pdf.findIndex((p) => textoDa(p).includes(texto));

/** O número da página, no alto à direita (ABNT), ou undefined. */
const numeroDaPagina = (p: PaginaDoPdf) => {
  const n = p.pedacos.find((x) => /^\d+$/.test(x.texto.trim()) && x.y < 3 * CM && x.x > LARGURA_A4 - 3 * CM);
  return n ? Number(n.texto) : undefined;
};

/** O documento com um bloco a mais logo depois do primeiro parágrafo do texto. */
const comBlocoDepoisDoPrimeiroParagrafo = (bloco: Bloco) => (d: Documento) => {
  const i = d.blocos.findIndex((b) => b.tipo === "paragrafo");
  return { ...d, blocos: [...d.blocos.slice(0, i + 1), bloco, ...d.blocos.slice(i + 1)] };
};

describe("a posição da dedicatória e da epígrafe (3n-1b, ideia 17)", () => {
  const DEDICATORIA = "Às equipes dos serviços de saúde mental";

  it("embaixo e recuada à direita (o valor de todos os modelos): o código de sempre, no pé da folha, do meio para a direita", async () => {
    const { typst } = montar("abnt.txt");
    expect(typst).toContain("align(bottom, pad(left: 50%, {");
    const pdf = await lerPdf(montar("abnt.txt"));
    const linha = linhaQueComeca(pdf[paginaCom(pdf, DEDICATORIA)], DEDICATORIA)!;
    expect(linha.y).toBeGreaterThan(ALTURA_A4 / 2);
    expect(linha.x).toBeGreaterThan(LARGURA_A4 / 2 - CM);
  });

  it("em cima, no meio e embaixo: sem o recuo, na margem esquerda, na altura pedida", async () => {
    const altura = async (posicao: string) => {
      const pdf = await lerPdf(montar("abnt.txt", { "Abertura › Dedicatória › posição": posicao }));
      return linhaQueComeca(pdf[paginaCom(pdf, DEDICATORIA)], DEDICATORIA)!;
    };
    const [cima, meio, baixo] = [await altura("em cima"), await altura("no meio"), await altura("embaixo")];
    for (const l of [cima, meio, baixo]) expect(l.x).toBeCloseTo(3 * CM, 0);
    expect(cima.y).toBeLessThan(5 * CM);
    expect(Math.abs(meio.y - ALTURA_A4 / 2)).toBeLessThan(3 * CM);
    expect(baixo.y).toBeGreaterThan(ALTURA_A4 - 6 * CM);
  });

  it("a epígrafe tem a regra dela, separada da dedicatória", () => {
    const { typst } = montar("abnt.txt", { "Abertura › Epígrafe › posição": "em cima" });
    expect(typst).toContain("align(top, {");
    expect(typst).toContain("align(bottom, pad(left: 50%, {");
  });
});

describe("a epígrafe no começo de um capítulo (3n-1b, decisão 38 item 8)", () => {
  const epigrafe: Bloco = { tipo: "epigrafe", paragrafos: [[{ texto: "A clínica começa pela escuta." }]], autoria: "Autora Fictícia" };

  it("sai na ordem do texto, recuada do meio, com a autoria à direita, na mesma página do capítulo", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo(epigrafe)));
    const i = paginaCom(pdf, "A clínica começa pela escuta.");
    expect(i).toBeGreaterThanOrEqual(inicioDoTexto(pdf));
    const frase = linhaQueComeca(pdf[i], "A clínica começa")!;
    const autoria = linhaQueComeca(pdf[i], "Autora Fictícia")!;
    expect(frase.x).toBeGreaterThan(LARGURA_A4 / 2 - CM);
    expect(autoria.fim).toBeCloseTo(LARGURA_A4 - 2 * CM, 0);
    expect(autoria.y).toBeGreaterThan(frase.y);
  });

  it("vazia, não sai; sem o bloco, o código não muda", () => {
    const vazia = montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo({ tipo: "epigrafe", paragrafos: [[]], autoria: " " })).typst;
    expect(vazia).toBe(montar("abnt.txt").typst);
  });

  it("sem a autoria no modelo, a autoria não sai; com a posição sem recuo, fica na largura do texto", async () => {
    const pdf = await lerPdf(montar("abnt.txt", { "Abertura › Epígrafe › autoria": "não", "Abertura › Epígrafe › posição": "em cima" }, comBlocoDepoisDoPrimeiroParagrafo(epigrafe)));
    const i = paginaCom(pdf, "A clínica começa pela escuta.");
    expect(textoDa(pdf[i])).not.toContain("Autora Fictícia");
    expect(linhaQueComeca(pdf[i], "A clínica começa")!.x).toBeCloseTo(3 * CM, 0);
  });
});

describe("a página em branco no texto (3n-1b, ideia 22)", () => {
  /** A página em branco do PDF (sem nenhum texto, depois do começo do texto) e as vizinhas. */
  const emBranco = (pdf: Pdf) => {
    const i = pdf.findIndex((p, k) => k > inicioDoTexto(pdf) && linhas(p).length === 0);
    return { i, antes: numeroDaPagina(pdf[i - 1]), depois: numeroDaPagina(pdf[i + 1]) };
  };

  it("uma página vazia de verdade, sem o número, que conta: a seguinte pula um número", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo({ tipo: "paginaEmBranco" })));
    // Uma página vazia só (o texto de depois começa na seguinte, e o resto do texto pode ocupar uma página a mais).
    expect(pdf.filter((p, k) => k > inicioDoTexto(pdf) && linhas(p).length === 0)).toHaveLength(1);
    const { i, antes, depois } = emBranco(pdf);
    expect(i).toBeGreaterThan(0);
    expect(pdf[i].pedacos).toEqual([]);
    expect(depois).toBe(antes! + 2);
  });

  it("“mostrar o número”: a página em branco leva o número dela", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo({ tipo: "paginaEmBranco", mostrarNumero: true })));
    const i = pdf.findIndex((p, k) => k > inicioDoTexto(pdf) && linhas(p).length === 1 && numeroDaPagina(p) !== undefined);
    expect(numeroDaPagina(pdf[i])).toBe(numeroDaPagina(pdf[i - 1])! + 1);
  });

  it("“não contar”: só de frente, a seguinte continua a contagem; em frente e verso, toda folha conta", async () => {
    const naoConta: Bloco = { tipo: "paginaEmBranco", contar: false };
    const soDeFrente = emBranco(await lerPdf(montar("abnt.txt", {}, comBlocoDepoisDoPrimeiroParagrafo(naoConta))));
    expect(soDeFrente.depois).toBe(soDeFrente.antes! + 1);
    const { typst } = montar("abnt.txt", { "Página › impressão": "frente e verso" }, comBlocoDepoisDoPrimeiroParagrafo(naoConta));
    expect(typst).not.toContain("n => n - 1");
  });
});
