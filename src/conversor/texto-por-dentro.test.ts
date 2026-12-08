// 3n-2c: o texto por dentro. O tamanho dos títulos nível por nível (ideia 16),
// o espaço antes e depois do parágrafo (ideia 15) e a sub-lista sob o texto da
// alínea (decisão 38, item 7). Os três modelos do Apud ficam como estavam:
// quem muda é o modelo da faculdade. Os testes leem o PDF que o Typst monta
// (scripts/pdf-de-teste.ts).

import { describe, expect, it } from "vitest";
import { lerPdf, linhas, montar, montarNoModeloDaPessoa, type Pdf } from "../../scripts/pdf-de-teste";
import type { Documento } from "../documento/modelo";

/** A primeira linha do texto (da página do texto em diante) que começa com o texto dado. */
function linhaDoTexto(pdf: Pdf, comeco: string) {
  for (const p of pdf.slice(pdf.inicio)) {
    const l = linhas(p).find((x) => x.texto.startsWith(comeco) || x.texto.replace(/^[\d.]+ /, "").startsWith(comeco));
    if (l) return l;
  }
  throw new Error(`“${comeco}” não está no texto`);
}
const tamanho = (pdf: Pdf, comeco: string) => Math.round(linhaDoTexto(pdf, comeco).tamanho * 10) / 10;

/** O documento de prova com um "só este" num título. */
const comExcecaoNoTitulo =
  (titulo: string, excecoes: Record<string, string>) =>
  (d: Documento): Documento => ({
    ...d,
    blocos: d.blocos.map((b) => (b.tipo === "titulo" && b.trechos.some((t) => "texto" in t && t.texto.includes(titulo)) ? { ...b, excecoes: { ...b.excecoes, ...excecoes } } : b)),
  });

describe("o tamanho dos títulos nível por nível (3n-2c, ideia 16)", () => {
  it("ABNT: todos os níveis no tamanho do texto, como hoje", async () => {
    const pdf = await lerPdf(montar("abnt.txt"));
    for (const t of ["INTRODUÇÃO", "O SERVIÇO DE SAÚDE MENTAL", "Atividades realizadas", "Escuta inicial", "Primeiros contatos"]) expect(tamanho(pdf, t)).toBe(12);
  });

  it("um modelo com 14 pt no nível 1 e 13 pt no nível 2: cada nível no seu, o título sem número como o nível 1 e o sumário no tamanho do texto", async () => {
    const pdf = await lerPdf(
      montarNoModeloDaPessoa("abnt.txt", [
        ["titulos.nivel1", "tamanho", "14 pt"],
        ["titulos.nivel2", "tamanho", "13 pt"],
      ]),
    );
    expect(tamanho(pdf, "INTRODUÇÃO")).toBe(14);
    expect(tamanho(pdf, "O SERVIÇO DE SAÚDE MENTAL")).toBe(13);
    expect(tamanho(pdf, "Atividades realizadas")).toBe(12);
    expect(tamanho(pdf, "REFERÊNCIAS")).toBe(14);
    const sumario = pdf.find((p) => linhas(p).some((l) => l.texto === "SUMÁRIO"))!;
    expect(linhas(sumario).find((l) => l.texto.includes("INTRODUÇÃO"))!.tamanho).toBeCloseTo(12, 1);
  });

  it("“só este”: o tamanho de um título só; os outros do mesmo nível ficam como o modelo", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["titulos.nivel2", "tamanho", "13 pt"]], comExcecaoNoTitulo("O serviço de saúde mental", { tamanho: "16 pt" })));
    expect(tamanho(pdf, "O SERVIÇO DE SAÚDE MENTAL")).toBe(16);
    expect(tamanho(pdf, "O ACOLHIMENTO COMO PRÁTICA CLÍNICA")).toBe(13);
  });

  it("APA: os níveis 4 e 5, que correm no parágrafo, ganham o tamanho do nível, e o texto do parágrafo fica no do texto", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("apa.txt", [["titulos.nivel5", "tamanho", "14 pt"]]));
    const pagina = pdf.find((p) => p.pedacos.some((x) => x.texto.startsWith("Primeiros contatos")))!;
    const titulo = pagina.pedacos.find((x) => x.texto.startsWith("Primeiros contatos"))!;
    expect(titulo.tamanho).toBeCloseTo(14, 1);
    // O parágrafo começa na mesma linha, no tamanho do texto.
    const doParagrafo = pagina.pedacos.filter((x) => Math.abs(x.y - titulo.y) < 3 && x !== titulo);
    expect(doParagrafo.map((x) => x.texto).join(" ")).toContain("Nos primeiros contatos");
    for (const x of doParagrafo) expect(x.tamanho).toBeCloseTo(12, 1);
    expect(pagina.pedacos.find((x) => x.texto.startsWith("Escuta inicial"))!.tamanho).toBeCloseTo(12, 1);
  });
});

/** O documento de prova com o texto trocado por um título e parágrafos de uma linha só. */
const soParagrafos =
  (...paragrafos: Array<string | [string, Record<string, string>]>) =>
  (d: Documento): Documento => ({
    ...d,
    blocos: [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] },
      ...paragrafos.map((p) => (typeof p === "string" ? { tipo: "paragrafo" as const, trechos: [{ texto: p }] } : { tipo: "paragrafo" as const, trechos: [{ texto: p[0] }], excecoes: p[1] })),
    ],
  });
/** A altura de cada linha que começa com as palavras dadas. */
const alturas = (pdf: Pdf, ...comecos: string[]) => comecos.map((c) => linhaDoTexto(pdf, c).y);
const distancias = (ys: number[]) => ys.slice(1).map((y, i) => Math.round((y - ys[i]) * 100) / 100);

describe("o espaço antes e depois do parágrafo (3n-2c, ideia 15)", () => {
  const PARAGRAFOS = ["Alfa um.", "Beta dois.", "Gama três.", "Delta quatro."];

  it("na ABNT e na APA, sem espaço: o código dos parágrafos não leva bloco (sai como antes)", async () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const m = montar(arquivo, {}, soParagrafos(...PARAGRAFOS));
      expect(m.typst).not.toContain("#block(above: ");
    }
  });

  it("6 pt antes e 12 pt depois no Texto: entre dois parágrafos, a linha mais os dois somados (18 pt), como no Word", async () => {
    const sem = distancias(alturas(await lerPdf(montarNoModeloDaPessoa("abnt.txt", [], soParagrafos(...PARAGRAFOS))), "Alfa", "Beta", "Gama", "Delta"));
    const com = distancias(
      alturas(
        await lerPdf(
          montarNoModeloDaPessoa(
            "abnt.txt",
            [
              ["texto", "espaço antes", "6 pt"],
              ["texto", "espaço depois", "12 pt"],
            ],
            soParagrafos(...PARAGRAFOS),
          ),
        ),
        "Alfa",
        "Beta",
        "Gama",
        "Delta",
      ),
    );
    for (let i = 0; i < sem.length; i++) expect(com[i] - sem[i]).toBeCloseTo(18, 0);
  });

  it("“só este”: 2 linhas antes de um parágrafo só; os outros ficam como estavam", async () => {
    const ys = (pdf: Pdf) => distancias(alturas(pdf, "Alfa", "Beta", "Gama", "Delta"));
    const sem = ys(await lerPdf(montar("abnt.txt", {}, soParagrafos(...PARAGRAFOS))));
    const com = ys(await lerPdf(montar("abnt.txt", {}, soParagrafos("Alfa um.", "Beta dois.", ["Gama três.", { "espaço antes": "2 linhas" }], "Delta quatro."))));
    expect(com[0]).toBeCloseTo(sem[0], 1);
    // Duas linhas da ABNT (1,5): 2 × 1,5 × 12 pt × 1,15 (a altura da linha simples) ≈ 41 pt a mais.
    expect(com[1] - sem[1]).toBeGreaterThan(30);
    expect(com[2]).toBeCloseTo(sem[2], 1);
  });

  it("o espaço do Texto não vaza: a citação longa e as palavras-chave têm o espaço delas escrito, nos três modelos", async () => {
    const { carregarModelo } = await import("../../scripts/prova-lib");
    const { valorEfetivo, deOndeVem } = await import("../modelos/herdar");
    for (const arquivo of ["abnt.txt", "apa.txt", "em-branco.txt"]) {
      const modelo = carregarModelo(arquivo);
      for (const [el, p] of [
        ["citacaoLonga", "espaço antes"],
        ["citacaoLonga", "espaço depois"],
        ["abertura.resumo.palavrasChave", "espaço antes"],
      ]) {
        expect(deOndeVem(modelo, el, p)).not.toBe("texto");
        expect(valorEfetivo(modelo, el, p)).toBeDefined();
      }
    }
  });
});
