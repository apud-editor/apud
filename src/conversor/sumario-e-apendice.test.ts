// 3n-2b: o título do apêndice e do anexo com as maiúsculas só no rótulo
// (decisão 38, item 4) e o sumário com um destaque próprio por nível e as
// entradas recuadas (ideia 20). A ABNT fixa os dois como estão (NBR 14724:2024,
// 4.2.3.3; NBR 6027:2012): quem muda é o modelo da faculdade. Os testes leem o
// PDF que o Typst monta (scripts/pdf-de-teste.ts).

import { describe, expect, it } from "vitest";
import { CM, lerPdf, linhas, montar, montarNoModeloDaPessoa, textoDa, type Pdf } from "../../scripts/pdf-de-teste";
import { comApendicesEAnexos } from "../../scripts/abertura-de-prova";
import { carregarNorma, comoNaNormaDeAntes } from "../../scripts/prova-lib";
import type { Bloco } from "../documento/modelo";
import type { DocumentoDeAntes } from "../forma/abertura-na-lista";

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

describe("os títulos 4 e 5 da APA no sumário (6c; decisão do Claude, 09/12/2026)", () => {
  // O PDF faz como o Word: o título 4 ou 5 entra no sumário quando o sumário mostra o nível dele, sempre sem o
  // ponto do fim, corra ele no parágrafo ou não. No texto, o ponto continua.
  const comSumario = (d: DocumentoDeAntes): DocumentoDeAntes => {
    const sumario = d.abertura.blocos.find((b) => b.tipo === "sumario")!;
    const doc = comoNaNormaDeAntes(d, carregarNorma("apa.txt").modelo);
    return { ...doc, abertura: { ...doc.abertura, blocos: [...doc.abertura.blocos, sumario] } };
  };

  it("o que corre no parágrafo e o que fica sozinho entram sem o ponto, com a página; no texto, com o ponto", async () => {
    const pdf = await lerPdf(montar("apa.txt", {}, comSumario, true));
    const pagina = pdf.find((p) => linhas(p).some((l) => l.texto === "Sumário"))!;
    const entrada = (t: string) => linhas(pagina).find((l) => l.texto.startsWith(t))?.texto;
    // Nível 4 sozinho (seguido do 5), nível 5 e nível 4 que correm no parágrafo. O sinal que prende o número à ligação (R27o-1) não aparece.
    for (const t of ["Escuta inicial", "Primeiros contatos", "Encaminhamento"]) expect(entrada(t)?.replace("\u2060", "")).toMatch(new RegExp(`^${t} [. ]+\\d+$`));
    const depois = pdf.slice(pdf.indexOf(pagina) + 1);
    const texto = depois.map(textoDa).join(" ");
    // O ponto do título sozinho sai num pedaço à parte (o sumário o esconde), encostado no título.
    const pedacos = depois.flatMap((p) => p.pedacos);
    const titulo = pedacos.findIndex((p) => p.texto === "Escuta inicial");
    expect(pedacos[titulo + 1].texto).toBe(".");
    expect(pedacos[titulo + 1].x - pedacos[titulo].fim).toBeLessThan(0.5);
    expect(texto).toContain("Primeiros contatos. Nos primeiros contatos");
    expect(texto).toContain("Encaminhamento. A rede");
  });

  it("sem sumário, o título que corre no parágrafo não ganha o título escondido, e o ponto fica como antes", () => {
    const { typst } = montar("apa.txt");
    expect(typst).not.toContain("apud-final");
    expect(typst).not.toContain("#place(hide(heading(");
  });
});

describe("a coluna do número no sumário e nas listas (R0c-11: B-D17 e A-M2 = B-M1)", () => {
  const doisNiveis: [string, string, string][] = [["abertura.sumario", "níveis", "2 níveis"]];
  /** Onde começa o título da entrada (o pedaço de texto dele, depois do número). */
  const inicioDoTitulo = (pdf: Pdf, titulo: string) => sumario(pdf).pedacos.find((p) => p.texto.includes(titulo))!.x;
  const semOsNiveisDeBaixo = (d: DocumentoDeAntes): DocumentoDeAntes => ({ ...d, blocos: d.blocos.filter((b) => b.tipo !== "titulo" || b.nivel <= 2) });

  it("B-D17: com 2 níveis, os títulos de nível 3 a 5 (que o sumário não mostra) não alargam a coluna do número", async () => {
    const com = await lerPdf(montarNoModeloDaPessoa("abnt.txt", doisNiveis));
    const sem = await lerPdf(montarNoModeloDaPessoa("abnt.txt", doisNiveis, semOsNiveisDeBaixo));
    // O documento de prova tem "2.1.1 Atividades realizadas" (nível 3) e títulos de nível 4 e 5: o maior número
    // que o sumário mostra é "2.1", e o título começa logo depois dele, como num trabalho sem os níveis de baixo.
    expect(inicioDoTitulo(com, "INTRODUÇÃO")).toBeCloseTo(inicioDoTitulo(sem, "INTRODUÇÃO"), 1);
    expect(inicioDoTitulo(com, "O SERVIÇO DE SAÚDE MENTAL")).toBeCloseTo(inicioDoTitulo(sem, "O SERVIÇO DE SAÚDE MENTAL"), 1);
  });

  it("B-D17: o número escrito num título de dentro do apêndice (que fica fora do sumário) não alarga a coluna", async () => {
    const comTituloNoApendice = (d: DocumentoDeAntes): DocumentoDeAntes => {
      const c = comApendicesEAnexos(d);
      const i = c.blocos.findIndex((b) => b.tipo === "apendice");
      const titulo: Bloco = { tipo: "titulo", nivel: 2, trechos: [{ texto: "10.10.10.10 Perguntas de abertura do roteiro" }] };
      return { ...c, blocos: [...c.blocos.slice(0, i + 1), titulo, ...c.blocos.slice(i + 1)] };
    };
    const com = await lerPdf(montar("abnt.txt", {}, comTituloNoApendice));
    const sem = await lerPdf(montar("abnt.txt", {}, comApendicesEAnexos));
    expect(inicioDoTitulo(com, "INTRODUÇÃO")).toBeCloseTo(inicioDoTitulo(sem, "INTRODUÇÃO"), 1);
  });

  it("com todos os níveis, a coluna continua a do número mais longo (o de nível 5)", async () => {
    const pdf = await lerPdf(montar("abnt.txt"));
    const doisNiveisPdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", doisNiveis));
    expect(inicioDoTitulo(pdf, "INTRODUÇÃO")).toBeGreaterThan(inicioDoTitulo(doisNiveisPdf, "INTRODUÇÃO") + 10);
  });

  it("A-M2 = B-M1: a largura é medida uma vez, fora da regra de cada entrada (no sumário e nas listas)", () => {
    const { typst } = montar("abnt.txt");
    const doSumario = typst.slice(typst.indexOf("show outline.entry"));
    expect(typst.indexOf("let largura")).toBeLessThan(typst.indexOf("show outline.entry"));
    expect(doSumario.slice(0, doSumario.indexOf("outline(title"))).not.toContain(".map(x => measure(x).width)");
    // As listas de ilustrações e de tabelas.
    const comAsListas = (d: DocumentoDeAntes): DocumentoDeAntes => ({ ...d, abertura: { ...d.abertura, blocos: [{ tipo: "listaDeIlustracoes" }, { tipo: "listaDeTabelas" }, ...d.abertura.blocos] } });
    const comListas = montar("abnt.txt", {}, comAsListas, true).typst;
    const linha = comListas.indexOf("let linha(etiqueta, prefixo, titulo)");
    expect(linha).toBeGreaterThan(-1);
    const regra = comListas.slice(linha, comListas.indexOf("\n  }", linha));
    expect(regra).not.toContain("measure(x).width");
  });
});
