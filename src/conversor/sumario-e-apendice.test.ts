// 3n-2b: o título do apêndice e do anexo com as maiúsculas só no rótulo
// (decisão 38, item 4) e o sumário com um destaque próprio por nível e as
// entradas recuadas (ideia 20). A ABNT fixa os dois como estão (NBR 14724:2024,
// 4.2.3.3; NBR 6027:2012): quem muda é o modelo da faculdade. Os testes leem o
// PDF que o Typst monta (scripts/pdf-de-teste.ts).

import { describe, expect, it } from "vitest";
import { CM, lerPdf, linhas, montar, montarNoModeloDaPessoa, textoDa, type Pdf } from "../../scripts/pdf-de-teste";
import { comApendicesEAnexos } from "../../scripts/abertura-de-prova";

/** A página do sumário (a primeira com o título "SUMÁRIO"). */
const sumario = (pdf: Pdf) => pdf.find((p) => linhas(p).some((l) => l.texto === "SUMÁRIO"))!;
/** A linha que contém o texto, na página dada. */
const linhaCom = (p: Pdf[number], texto: string) => linhas(p).find((l) => l.texto.includes(texto));
/** O texto do PDF depois do sumário. */
const depoisDoSumario = (pdf: Pdf) => pdf.slice(pdf.indexOf(sumario(pdf)) + 1).map(textoDa).join(" ");

describe("o apêndice e o anexo com as maiúsculas só no rótulo (3n-2b, decisão 38, item 4)", () => {
  it("ABNT: o título todo em maiúsculas, no texto e no sumário, como o exemplo da NBR 14724:2024 (4.2.3.3)", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comApendicesEAnexos));
    expect(depoisDoSumario(pdf)).toContain("APÊNDICE A — ROTEIRO DA ENTREVISTA");
    expect(linhaCom(sumario(pdf), "APÊNDICE A")?.texto).toContain("APÊNDICE A — ROTEIRO DA ENTREVISTA");
  });

  it("só no rótulo: “APÊNDICE A — Roteiro da entrevista” no texto e no sumário; o anexo, que fica no título todo, não muda", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["depois.apendice", "maiúsculas", "só no rótulo"]], comApendicesEAnexos));
    const texto = depoisDoSumario(pdf);
    expect(texto).toContain("APÊNDICE A — Roteiro da entrevista");
    expect(texto).toContain("APÊNDICE B — Termo de consentimento");
    expect(texto).toContain("ANEXO A — PARECER DO COMITÊ");
    const s = sumario(pdf);
    expect(linhaCom(s, "APÊNDICE A")?.texto).toContain("APÊNDICE A — Roteiro da entrevista");
    expect(linhaCom(s, "ANEXO A")?.texto).toContain("ANEXO A — PARECER DO COMITÊ");
    // Os títulos do texto continuam em maiúsculas.
    expect(linhaCom(s, "INTRODUÇÃO")).toBeDefined();
  });
});

describe("o sumário com um destaque por nível e as entradas recuadas (3n-2b, ideia 20)", () => {
  it("ABNT: “como no título” e alinhadas pelo número mais longo: os títulos começam todos na mesma coluna", async () => {
    const pdf = await lerPdf(montar("abnt.txt"));
    const s = sumario(pdf);
    const n1 = linhaCom(s, "INTRODUÇÃO")!;
    const n3 = linhaCom(s, "Atividades realizadas")!;
    // O número fica na margem, nos dois níveis.
    expect(Math.abs(n1.x - n3.x)).toBeLessThan(1);
  });

  it("um destaque próprio no nível 2: o sumário em minúsculas e maiúsculas, e o título do texto continua em maiúsculas", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["abertura.sumario", "destaque, nível 2", "normal"]]));
    const s = sumario(pdf);
    expect(linhaCom(s, "O serviço de saúde mental")).toBeDefined();
    expect(linhaCom(s, "O SERVIÇO DE SAÚDE MENTAL")).toBeUndefined();
    expect(depoisDoSumario(pdf)).toContain("O SERVIÇO DE SAÚDE MENTAL");
    // O nível 1 continua como no título.
    expect(linhaCom(s, "INTRODUÇÃO")).toBeDefined();
  });

  it("recuadas por nível: cada nível começa um recuo (1 cm) mais para dentro que o de cima", async () => {
    const pdf = await lerPdf(
      montarNoModeloDaPessoa("abnt.txt", [
        ["abertura.sumario", "entradas", "recuadas por nível"],
        ["abertura.sumario", "recuo de cada nível", "1 cm"],
      ]),
    );
    const s = sumario(pdf);
    const x = (texto: string) => linhaCom(s, texto)!.x;
    expect(x("O SERVIÇO DE SAÚDE MENTAL") - x("DESENVOLVIMENTO")).toBeCloseTo(1 * CM, 0);
    expect(x("Atividades realizadas") - x("O SERVIÇO DE SAÚDE MENTAL")).toBeCloseTo(1 * CM, 0);
  });
});
