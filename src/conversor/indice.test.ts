// 3n-2b: o índice remissivo (NBR 6034:2004, o trecho que o Francisco colou em
// 08/12/2026). Os termos marcados no texto deixam uma marca invisível; o bloco
// do índice lê as páginas delas e as escreve em ordem, as seguidas juntas
// ("12, 23-27, 47"). Os testes leem o PDF que o Typst monta e conferem cada
// número com o número impresso na página onde o termo está.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getSchema } from "@tiptap/core";
import { Node as NoPM } from "@tiptap/pm/model";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { lerArquivo } from "../arquivos/formato";
import { blocosDoEditor, editorDosBlocos } from "../documento/tiptap";
import { ControleDaBarra, extensoesDoApud } from "../editor/extensoes";
import { marcarTermo, trechoDoTermo } from "../editor/termo-do-indice";
import { normaDoTrabalho } from "../modelos/norma";
import { estilosEmbutidos } from "../modelos/embutidos";
import type { DocumentoDeAntes } from "../forma/abertura-na-lista";
import { documentoParaTypstComLista } from "./com-lista";
import { linhas, lerPdf, montar, montarNoModeloDaPessoa, textoDa, CM, type Pdf } from "../../scripts/pdf-de-teste";
import { entradasDoIndice, etiquetasDoIndice, ocorrenciasNoTexto, ordemDoIndice } from "../documento/indice";
import type { Bloco, Indice, TermoDoIndice, Trecho, TrechoDeTexto } from "../documento/modelo";

const t = (texto: string): TrechoDeTexto => ({ texto });
const termo = (texto: string, indice: TermoDoIndice = {}): TrechoDeTexto => ({ texto, indice });
const p = (...trechos: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos });
const quebra: Bloco = { tipo: "quebra" };

const INDICE: Indice = {
  tipo: "indice",
  lista: "todos",
  remissivas: [
    { de: "Psicanálise", para: "Teoria psicanalítica" },
    { de: "Transferência", para: "Acolhimento", tambem: true },
  ],
};

/**
 * O texto: a transferência nas folhas 1, 3, 4, 5 e 7 do texto (contadas a
 * partir da introdução), a contratransferência (subcabeçalho) na 4, Freud (um
 * nome, na forma invertida) na 1 e numa nota da 3, o acolhimento num título.
 */
function comIndice(indice: Indice = INDICE) {
  return (d: DocumentoDeAntes): DocumentoDeAntes => ({
    ...d,
    blocos: [
      { tipo: "titulo", nivel: 1, trechos: [t("Introdução")] },
      p(t("A "), termo("transferência", { forma: "Transferência" }), t(" foi descrita por "), termo("Sigmund Freud", { forma: "Freud, Sigmund", tipo: "nome" }), t(".")),
      quebra,
      p(t("Uma folha sem termos.")),
      quebra,
      p(t("De novo a "), termo("transferência", { forma: "Transferência" }), t("."), { nota: { trechos: [t("Ver "), termo("Freud", { forma: "Freud, Sigmund", tipo: "nome" }), t(", 1912.")] } }),
      quebra,
      p(t("A "), termo("contra", { forma: "Transferência", sub: "contratransferência" }), termo("transferência", { forma: "Transferência", sub: "contratransferência" }), t(" e a "), termo("Transferência"), t(".")),
      quebra,
      p(termo("Transferência"), t(" outra vez, e a "), termo("teoria psicanalítica", { forma: "Teoria psicanalítica" }), t(".")),
      quebra,
      { tipo: "titulo", nivel: 2, trechos: [t("O "), termo("acolhimento", { forma: "Acolhimento" })] },
      p(t("Uma folha com um título.")),
      quebra,
      p(t("A "), termo("transferência", { forma: "Transferência" }), t(" no fim.")),
      { tipo: "referencias" },
      { ...indice },
    ],
  });
}

/** O número impresso na página (no alto, à direita, na ABNT). */
const numeroImpresso = (pg: Pdf[number]) => linhas(pg).find((l) => l.y < 3 * CM && /^\d+$/.test(l.texto))?.texto;
/** Os números impressos das páginas do texto que têm o pedaço. */
const paginasCom = (pdf: Pdf, texto: string, ate: number) =>
  pdf
    .slice(pdf.inicio, ate)
    .filter((pg) => textoDa(pg).includes(texto))
    .map(numeroImpresso);
/** As linhas a partir da página dada, sem o espaço que o pdfjs põe entre os links das páginas ("8 , 10" → "8, 10"). */
const linhasDesde = (pdf: Pdf, onde: number) =>
  pdf
    .slice(onde)
    .flatMap(linhas)
    .map((l) => l.texto.replace(/ ([,.])/g, "$1"));
/** A primeira página cujo texto tem o título dado. */
const paginaDoTitulo = (pdf: Pdf, titulo: string) => pdf.findIndex((pg, i) => i >= pdf.inicio && linhas(pg).some((l) => l.texto === titulo));

describe("a ordem do índice (NBR 6033, palavra por palavra)", () => {
  it("“Monte Alegre” antes de “Montes”; “Monte, Ana” antes de “Montealto”; os números em ordem de número", () => {
    const termos = ["Montes", "Montealto", "Monte, Ana", "Monte Alegre", "Monte-Branco", "Monte Zebu", "Capítulo 10", "Capítulo 2", "água", "Ábaco"];
    expect([...termos].sort(ordemDoIndice)).toEqual(["Ábaco", "água", "Capítulo 2", "Capítulo 10", "Monte Alegre", "Monte, Ana", "Monte-Branco", "Monte Zebu", "Montealto", "Montes"]);
  });
});

describe("as ocorrências e as entradas", () => {
  it("pedaços vizinhos com a mesma marca são uma ocorrência só; sem forma, vale o texto junto", () => {
    const o = ocorrenciasNoTexto([t("A "), { texto: "Monte ", marcas: ["negrito"], indice: {} }, { texto: "Alegre", indice: {} }, t(".")]);
    expect([...o.entries()]).toEqual([[2, { forma: "Monte Alegre", nome: false }]]);
  });

  it("a remissiva “ver” cria a entrada sem páginas, na categoria do termo para onde leva; o “ver também” vai na entrada de origem", () => {
    const blocos = comIndice()({ blocos: [] } as unknown as DocumentoDeAntes).blocos;
    const { assuntos, nomes } = entradasDoIndice(INDICE, etiquetasDoIndice(blocos));
    expect(assuntos.map((e) => e.forma)).toEqual(["Acolhimento", "Psicanálise", "Teoria psicanalítica", "Transferência"]);
    expect(nomes.map((e) => e.forma)).toEqual(["Freud, Sigmund"]);
    const psi = assuntos.find((e) => e.forma === "Psicanálise")!;
    expect(psi.etiqueta).toBeUndefined();
    expect(psi.ver).toEqual(["Teoria psicanalítica"]);
    const tr = assuntos.find((e) => e.forma === "Transferência")!;
    expect(tr.verTambem).toEqual(["Acolhimento"]);
    expect(tr.subs.map((s) => s.forma)).toEqual(["contratransferência"]);
  });
});

describe("o índice no PDF (NBR 6034:2004)", () => {
  it("ABNT, índice geral: o título no sumário, os assuntos e os nomes separados, as páginas certas e as seguidas juntas", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comIndice()));
    const onde = paginaDoTitulo(pdf, "ÍNDICE DE ASSUNTOS E NOMES");
    expect(onde).toBeGreaterThan(0);
    // O título entra no sumário.
    expect(pdf.slice(0, pdf.inicio).some((pg) => textoDa(pg).includes("ÍNDICE DE ASSUNTOS E NOMES"))).toBe(true);
    const ls = linhasDesde(pdf, onde);
    const linha = (comeco: string) => ls.find((l) => l.startsWith(comeco));
    // Transferência: folhas 1, 3, 4, 5 e 7 do texto ⇒ "a, c-e, g" (com o número que a página imprime).
    const [a, , c, d, e, , g] = Array.from({ length: 7 }, (_, i) => numeroImpresso(pdf[pdf.inicio + i]));
    expect(paginasCom(pdf, "transferência", onde).length).toBeGreaterThan(0);
    expect(linha("Transferência")).toBe(`Transferência, ${a}, ${c}-${e}, ${g}. Ver também Acolhimento`);
    expect(d).toBe(String(Number(c) + 1));
    // O subcabeçalho na linha de baixo, recuado, com as páginas dele.
    expect(linha("contratransferência")).toBe(`contratransferência, ${d}`);
    const x = (comeco: string) => pdf.slice(onde).flatMap(linhas).find((l) => l.texto.startsWith(comeco))!.x;
    expect(x("contratransferência") - x("Transferência")).toBeCloseTo(0.5 * CM, 0);
    // O "ver", sem páginas; o termo de um título, com a página do título (uma vez só).
    expect(linha("Psicanálise")).toBe("Psicanálise ver Teoria psicanalítica");
    expect(linha("Teoria psicanalítica")).toBe(`Teoria psicanalítica, ${e}`);
    expect(linha("Acolhimento")).toBe(`Acolhimento, ${numeroImpresso(pdf[paginaDoTitulo(pdf, "1.1 O ACOLHIMENTO")])}`);
    // O nome, no texto e numa nota de rodapé.
    expect(linha("Freud, Sigmund")).toBe(`Freud, Sigmund, ${a}, ${c}`);
    // Os assuntos primeiro, depois os nomes, cada grupo com o subtítulo.
    const i = (s: string) => ls.indexOf(s);
    expect(i("Assuntos")).toBeGreaterThan(-1);
    expect(i("Assuntos")).toBeLessThan(ls.findIndex((l) => l.startsWith("Acolhimento")));
    expect(ls.findIndex((l) => l.startsWith("Transferência"))).toBeLessThan(i("Nomes"));
    expect(i("Nomes")).toBeLessThan(ls.findIndex((l) => l.startsWith("Freud")));
  });

  it("só os assuntos, e as páginas uma por uma", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["depois.indice", "páginas seguidas", "uma por uma"]], comIndice({ tipo: "indice", lista: "assuntos" })));
    const onde = paginaDoTitulo(pdf, "ÍNDICE DE ASSUNTOS");
    expect(onde).toBeGreaterThan(0);
    const ls = linhasDesde(pdf, onde);
    const [a, , c, d, e, , g] = Array.from({ length: 7 }, (_, i) => numeroImpresso(pdf[pdf.inicio + i]));
    expect(ls.find((l) => l.startsWith("Transferência"))).toBe(`Transferência, ${a}, ${c}, ${d}, ${e}, ${g}`);
    expect(ls.some((l) => l.startsWith("Freud"))).toBe(false);
    expect(ls).not.toContain("Assuntos");
  });

  it("o título com um termo sai igual, e o sumário não repete a marca", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comIndice()));
    const sumario = pdf.slice(0, pdf.inicio).map(textoDa).join(" ");
    expect(sumario.match(/1\.1 O ACOLHIMENTO/g)).toHaveLength(1);
  });

  it("as marcas não mexem no texto: a página do título e a do parágrafo saem iguais com e sem o termo marcado", async () => {
    const semMarcas = (d: DocumentoDeAntes): DocumentoDeAntes => {
      const c = comIndice()(d);
      const tirar = <T extends Trecho>(ts: T[]): T[] => ts.map((x) => ("indice" in x ? { texto: x.texto } : "nota" in x ? { nota: { trechos: tirar(x.nota.trechos) } } : x) as T);
      return { ...c, blocos: c.blocos.map((b) => (b.tipo === "paragrafo" || b.tipo === "titulo" ? { ...b, trechos: tirar(b.trechos) } : b)) };
    };
    const [com, sem] = await Promise.all([lerPdf(montar("abnt.txt", {}, comIndice())), lerPdf(montar("abnt.txt", {}, semMarcas))]);
    const ondeCom = paginaDoTitulo(com, "1.1 O ACOLHIMENTO");
    expect(ondeCom).toBe(paginaDoTitulo(sem, "1.1 O ACOLHIMENTO"));
    // A marca parte o texto em dois pedaços no PDF ("Freud" e "."): o lugar de cada linha é o que conta.
    const forma = (pg: Pdf[number]) => linhas(pg).map((l) => ({ texto: l.texto.replace(/ ([,.])/g, "$1"), x: l.x.toFixed(2), y: l.y.toFixed(2), fim: l.fim.toFixed(2) }));
    for (let i = com.inicio; i < ondeCom + 2; i++) expect(forma(com[i])).toEqual(forma(sem[i]));
  });

  it("sem o bloco do índice, as marcas não saem (o código fica como antes)", () => {
    const com = montar("abnt.txt", {}, comIndice()).typst;
    const sem = montar("abnt.txt", {}, (d) => ({ ...comIndice()(d), blocos: comIndice()(d).blocos.filter((b) => b.tipo !== "indice") })).typst;
    expect(com).toContain("<apud-termo-");
    expect(sem).not.toContain("apud-termo");
  });
});

describe("o exemplo para conferir no Windows (testes/exemplos/indice-por-dentro.apud)", () => {
  it("abre com o índice geral e os termos marcados, e o PDF sai com o índice no fim e no sumário", async () => {
    const lido = lerArquivo(readFileSync(join(import.meta.dirname, "..", "..", "testes", "exemplos", "indice-por-dentro.apud"), "utf8"));
    if (!lido.ok) throw new Error(lido.erro);
    const t = lido.trabalho;
    expect(t.documento.blocos.at(-1)).toMatchObject({ tipo: "indice", lista: "todos" });
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const typst = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    const pdf = await lerPdf({ doc: t.documento, modelo: n.modelo, typst });
    const onde = paginaDoTitulo(pdf, "ÍNDICE DE ASSUNTOS E NOMES");
    expect(onde).toBe(pdf.length - 1);
    const ls = linhasDesde(pdf, onde);
    expect(ls).toContain("Acolhida ver Acolhimento");
    expect(ls.find((l) => l.startsWith("Vínculo"))).toMatch(/^Vínculo, \d+(-\d+)?\. Ver também Transferência$/);
    expect(ls.indexOf("Escuta") + 1).toBe(ls.findIndex((l) => l.startsWith("inicial, ")));
    expect(ls.find((l) => l.startsWith("Freud, Sigmund, "))).toBeDefined();
  });
});

describe("o termo marcado pela tela chega ao PDF (3n-4c-2)", () => {
  it("marcar uma palavra pelo editor (a forma e o tipo escolhidos na janelinha) põe o termo no índice, com a página dele", async () => {
    const esquema = getSchema(extensoesDoApud(new ControleDaBarra()));
    let e = EditorState.create({
      doc: NoPM.fromJSON(esquema, editorDosBlocos([{ tipo: "titulo", nivel: 1, trechos: [t("Introdução")] }, p(t("Sigmund Freud fundou a psicanálise.")), { tipo: "referencias" }, { tipo: "indice", lista: "todos" }])),
    });
    // O cursor dentro de "Sigmund Freud" (a palavra inteira, sem seleção), e depois a seleção das duas palavras.
    const inicio = 1 + "Introdução".length + 2 + 1;
    e = e.apply(e.tr.setSelection(TextSelection.create(e.doc, inicio, inicio + "Sigmund Freud".length)));
    const r = trechoDoTermo(e);
    if (!r.ok) throw new Error(r.motivo);
    e = e.apply(marcarTermo(e, r.trecho, { forma: "Freud, Sigmund", sub: "", tipo: "nome" })!);
    const blocos = blocosDoEditor(e.doc.toJSON());
    const pdf = await lerPdf(montar("abnt.txt", {}, (d) => ({ ...d, blocos })));
    const onde = paginaDoTitulo(pdf, "ÍNDICE DE ASSUNTOS E NOMES");
    expect(onde).toBeGreaterThan(0);
    const ls = linhasDesde(pdf, onde);
    expect(ls.find((l) => l.startsWith("Freud, Sigmund"))).toBe(`Freud, Sigmund, ${numeroImpresso(pdf[pdf.inicio])}`);
    // É um nome: sai no grupo dos nomes.
    expect(ls.indexOf("Nomes")).toBeGreaterThan(-1);
  });
});

describe("o termo marcado no título do apêndice e do anexo (R0c-11, B-D18)", () => {
  /** O texto do índice com um termo no título de um apêndice e outro no de um anexo, e o índice no fim. */
  const comTermosNasPartes = (d: DocumentoDeAntes): DocumentoDeAntes => {
    const c = comIndice()(d);
    const indice = c.blocos.at(-1)!;
    return {
      ...c,
      blocos: [
        ...c.blocos.slice(0, -1),
        { tipo: "apendice", trechos: [t("Roteiro da "), termo("entrevista", { forma: "Entrevista" })] },
        p(t("Primeira pergunta do roteiro.")),
        { tipo: "anexo", trechos: [t("Parecer do "), termo("comitê de ética", { forma: "Comitê de ética" })] },
        p(t("Texto do parecer.")),
        indice,
      ],
    };
  };

  it("as ocorrências do título do apêndice e do anexo entram nas entradas", () => {
    const blocos = comTermosNasPartes({ blocos: [] } as unknown as DocumentoDeAntes).blocos;
    const { assuntos } = entradasDoIndice(INDICE, etiquetasDoIndice(blocos));
    expect(assuntos.map((e) => e.forma)).toEqual(expect.arrayContaining(["Entrevista", "Comitê de ética"]));
    expect(assuntos.find((e) => e.forma === "Entrevista")!.etiqueta).toBeDefined();
  });

  it("no PDF, o índice traz o termo com a página do apêndice e a do anexo, e o sumário mostra o título uma vez só", async () => {
    const pdf = await lerPdf(montar("abnt.txt", {}, comTermosNasPartes));
    const onde = paginaDoTitulo(pdf, "ÍNDICE DE ASSUNTOS E NOMES");
    const ls = linhasDesde(pdf, onde);
    const apendice = pdf.findIndex((pg, i) => i >= pdf.inicio && textoDa(pg).includes("APÊNDICE A — ROTEIRO DA ENTREVISTA"));
    const anexo = pdf.findIndex((pg, i) => i >= pdf.inicio && textoDa(pg).includes("ANEXO A — PARECER DO COMITÊ DE ÉTICA"));
    expect(apendice).toBeGreaterThan(0);
    expect(anexo).toBeGreaterThan(apendice);
    expect(ls.find((l) => l.startsWith("Entrevista"))).toBe(`Entrevista, ${numeroImpresso(pdf[apendice])}`);
    expect(ls.find((l) => l.startsWith("Comitê de ética"))).toBe(`Comitê de ética, ${numeroImpresso(pdf[anexo])}`);
    const sumario = pdf.slice(0, pdf.inicio).map(textoDa).join(" ");
    expect(sumario.match(/APÊNDICE A — ROTEIRO DA ENTREVISTA/g)).toHaveLength(1);
    expect(sumario.match(/ANEXO A — PARECER DO COMITÊ DE ÉTICA/g)).toHaveLength(1);
  });

  it("com as maiúsculas só no rótulo (o título do apêndice numa regra própria), o termo também entra", async () => {
    const pdf = await lerPdf(montarNoModeloDaPessoa("abnt.txt", [["depois.apendice", "maiúsculas", "só no rótulo"]], comTermosNasPartes));
    const ls = linhasDesde(pdf, paginaDoTitulo(pdf, "ÍNDICE DE ASSUNTOS E NOMES"));
    const apendice = pdf.findIndex((pg, i) => i >= pdf.inicio && textoDa(pg).includes("APÊNDICE A — Roteiro da entrevista"));
    expect(apendice).toBeGreaterThan(0);
    expect(ls.find((l) => l.startsWith("Entrevista"))).toBe(`Entrevista, ${numeroImpresso(pdf[apendice])}`);
  });
});

describe("as aspas no índice do PDF (R0c-11: a referência do Word)", () => {
  it("o termo, o subcabeçalho e a remissiva com aspas saem com as aspas curvas, pelo Typst", async () => {
    const comAspas = (d: DocumentoDeAntes): DocumentoDeAntes => {
      const c = comIndice({ ...INDICE, remissivas: [...(INDICE.remissivas ?? []), { de: "Abolição", para: 'Lei "Áurea"' }] })(d);
      return { ...c, blocos: [p(t("A "), termo("Lei Áurea", { forma: 'Lei "Áurea"', sub: "d'Ávila" }), t(".")), ...c.blocos] };
    };
    const pdf = await lerPdf(montar("abnt.txt", {}, comAspas));
    const ls = linhasDesde(pdf, paginaDoTitulo(pdf, "ÍNDICE DE ASSUNTOS E NOMES"));
    expect(ls).toContain("Lei “Áurea”");
    expect(ls.find((l) => l.startsWith("d’Ávila, "))).toBeDefined();
    expect(ls).toContain("Abolição ver Lei “Áurea”");
  });
});
