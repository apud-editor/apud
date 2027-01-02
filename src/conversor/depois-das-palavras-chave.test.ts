// O espaço depois das palavras-chave (R27o-2, item 20), medido no PDF e no Word: sai quando algo vem embaixo na mesma
// página, e só aí.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { carregarNorma } from "../../scripts/prova-lib";
import { lerPdf, linhas } from "../../scripts/pdf-de-teste";
import type { Bloco, Documento, Resumo } from "../documento/modelo";
import { documentoVazio } from "../documento/modelo";
import { comAbertura, comTexto } from "../documento/lista";
import { valorEfetivo } from "../modelos/herdar";
import { aplicarMudancas, oQueMudou } from "../modelos/mudou";
import { painelDoElemento } from "../modelos/painel";
import { documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista } from "./com-lista";

const resumo = (idioma: string, palavrasChave: string[], texto = "Este trabalho trata do cuidado."): Resumo => ({ tipo: "resumo", idioma, paragrafos: [[{ texto }]], palavrasChave });
const paragrafo: Bloco = { tipo: "paragrafo", trechos: [{ texto: "A primeira frase do texto." }] };

function trabalho(tipo: "artigo" | "tcc", abertura: Resumo[], texto: Bloco[] = [paragrafo]): Documento {
  const base = documentoVazio();
  return comAbertura(comTexto({ ...base, dados: { ...base.dados, tipo, titulo: "O cuidado", autores: ["Maria da Silva"] } }, texto), abertura);
}
const norma = (arquivo: string, ajustes: Record<string, string> = {}) => carregarNorma(arquivo, ajustes);
type Norma = ReturnType<typeof norma>;
const typstDe = (doc: Documento, n: Norma) => documentoParaTypstComLista(doc, n.modelo, { titulo: "O cuidado", csl: n.csl });
/** Quanto a linha que começa por `embaixo` fica abaixo da que começa por `emCima`, em pontos. */
async function distancia(doc: Documento, n: Norma, emCima: string, embaixo: string): Promise<number> {
  const pdf = await lerPdf({ doc, modelo: n.modelo, typst: typstDe(doc, n) });
  const ls = linhas(pdf[0]);
  const y = (comeco: string) => ls.find((l) => l.texto.startsWith(comeco))!.y;
  return Math.abs(y(emCima) - y(embaixo));
}
const SEM = { "Abertura › Resumo › Palavras-chave › espaço depois": "nenhuma" };
/** Uma linha do resumo: 12 pt, simples. */
const LINHA = 12 * 1.15;

describe("o espaço depois das palavras-chave no PDF", () => {
  it("na ABNT, o texto do artigo começa uma linha abaixo delas", async () => {
    const doc = trabalho("artigo", [resumo("pt-BR", ["cuidado", "saúde"])]);
    const antes = await distancia(doc, norma("abnt.txt", SEM), "Palavras-chave", "A primeira");
    const agora = await distancia(doc, norma("abnt.txt"), "Palavras-chave", "A primeira");
    expect(agora - antes).toBeCloseTo(LINHA, 0);
  });

  it("sem palavras-chave, o mesmo espaço vem depois do texto do resumo", async () => {
    const doc = trabalho("artigo", [resumo("pt-BR", [])]);
    const antes = await distancia(doc, norma("abnt.txt", SEM), "Este trabalho", "A primeira");
    const agora = await distancia(doc, norma("abnt.txt"), "Este trabalho", "A primeira");
    expect(agora - antes).toBeCloseTo(LINHA, 0);
  });

  it("entre o resumo e o título do resumo em outro idioma, na mesma página, vale o maior dos espaços", async () => {
    const doc = trabalho("artigo", [resumo("pt-BR", ["cuidado"]), resumo("en", ["care"])]);
    const semTitulo = { "Títulos › espaço antes": "nenhuma" };
    const colado = await distancia(doc, norma("abnt.txt", { ...SEM, ...semTitulo }), "Palavras-chave", "ABSTRACT");
    expect((await distancia(doc, norma("abnt.txt", semTitulo), "Palavras-chave", "ABSTRACT")) - colado).toBeCloseTo(LINHA, 0);
    // Com a linha que o título já tem antes dele, nada se soma.
    expect(await distancia(doc, norma("abnt.txt"), "Palavras-chave", "ABSTRACT")).toBeCloseTo(await distancia(doc, norma("abnt.txt", SEM), "Palavras-chave", "ABSTRACT"), 1);
  });

  it("em duas colunas, com o resumo por cima delas, o espaço escolhido também vale", async () => {
    const doc = trabalho("artigo", [resumo("pt-BR", ["cuidado"])]);
    const com = (espaco: string) => distancia(doc, norma("abnt.txt", { "Página › colunas": "duas", "Abertura › Resumo › Palavras-chave › espaço depois": espaco }), "Palavras-chave", "A primeira");
    const uma = await com("1 linha");
    expect(uma).toBeCloseTo(await distancia(doc, norma("abnt.txt"), "Palavras-chave", "A primeira"), 0);
    expect((await com("3 linhas")) - uma).toBeCloseTo(2 * LINHA, 0);
    expect((await com("30 pt")) - uma).toBeCloseTo(30 - LINHA, 0);
  });

  it("o recuo e o alinhamento das palavras-chave não mudam", async () => {
    const doc = trabalho("artigo", [resumo("pt-BR", ["cuidado"])]);
    const comRecuo = { "Abertura › Resumo › Palavras-chave › recuo da primeira linha": "1,25 cm" };
    const x = async (n: Norma) => linhas((await lerPdf({ doc, modelo: n.modelo, typst: typstDe(doc, n) }))[0]).find((l) => l.texto.startsWith("Palavras-chave"))!.x;
    expect(await x(norma("abnt.txt", comRecuo))).toBeCloseTo(await x(norma("abnt.txt", { ...SEM, ...comRecuo })), 1);
  });

  it("numa página só dele, o resumo sai sem espaço nenhum depois, e não nasce uma página vazia", async () => {
    const doc = trabalho("tcc", [resumo("pt-BR", ["cuidado"])]);
    expect(typstDe(doc, norma("abnt.txt"))).toBe(typstDe(doc, norma("abnt.txt", SEM)));
  });

  it("com as palavras-chave no fim da página, o texto começa no alto da seguinte, sem uma linha vazia", async () => {
    const n = norma("abnt.txt");
    // Um resumo que enche a página até as palavras-chave, e o texto logo depois.
    for (let vezes = 88; vezes <= 110; vezes++) {
      const doc = trabalho("artigo", [resumo("pt-BR", ["cuidado"], "Uma frase do resumo que enche a linha. ".repeat(vezes))]);
      const pdf = await lerPdf({ doc, modelo: n.modelo, typst: typstDe(doc, n) });
      if (!linhas(pdf[0]).some((l) => l.texto.startsWith("Palavras-chave")) || linhas(pdf[0]).some((l) => l.texto.startsWith("A primeira"))) continue;
      const sozinho = await lerPdf({ doc: trabalho("artigo", []), modelo: n.modelo, typst: typstDe(trabalho("artigo", []), n) });
      const y = (p: (typeof pdf)[number]) => linhas(p).find((l) => l.texto.startsWith("A primeira"))!.y;
      expect(y(pdf[1])).toBeCloseTo(y(sozinho[0]), 0);
      return;
    }
    throw new Error("nenhum tamanho de resumo deixou o texto na página seguinte");
  });

  it("nos outros modelos, nasce sem espaço: o código sai igual", () => {
    for (const arquivo of ["apa.txt"]) {
      const doc = trabalho("artigo", [resumo("pt-BR", ["cuidado"])]);
      expect(typstDe(doc, norma(arquivo))).toBe(typstDe(doc, norma(arquivo, SEM)));
    }
  });
});

describe("um trabalho de antes, cuja cópia do modelo não tem o espaço", () => {
  const ELEMENTO = "abertura.resumo.palavrasChave";
  const deAntes = (): Norma => {
    const n = norma("abnt.txt", { "Texto › espaço depois": "12 pt", "Parágrafo › espaço depois": "nenhuma" });
    const propriedades = new Map(n.modelo.valores.get(ELEMENTO));
    propriedades.delete("espaço depois");
    return { ...n, modelo: { ...n.modelo, valores: new Map(n.modelo.valores).set(ELEMENTO, propriedades) } };
  };

  it("sai sem espaço, como sempre saiu, mesmo com espaço no Texto, e o painel diz isso", () => {
    const n = deAntes();
    const doc = trabalho("artigo", [resumo("pt-BR", ["cuidado"])]);
    expect(typstDe(doc, n)).toBe(typstDe(doc, norma("abnt.txt", { "Texto › espaço depois": "12 pt", "Parágrafo › espaço depois": "nenhuma", ...SEM })));
    const linha = painelDoElemento(n.modelo, n.modelo, "abertura.resumo").secoes.flatMap((s) => (s.elemento === ELEMENTO ? Object.values(s.abas).flat() : [])).find((l) => l.propriedade === "espaço depois");
    expect(linha?.valor.toLowerCase()).toContain("nenhum");
  });

  it("o modelo novo da ABNT não o põe nele, e não pergunta nada", () => {
    const n = deAntes();
    const atual = norma("abnt.txt").modelo;
    expect(oQueMudou(n.modelo, atual, {})?.perguntar.filter((m) => "elemento" in m && m.elemento === ELEMENTO) ?? []).toEqual([]);
    expect(valorEfetivo(aplicarMudancas(n.modelo, atual, []), ELEMENTO, "espaço depois")?.texto).toBe("nenhuma");
  });
});

describe("o espaço depois das palavras-chave no Word", () => {
  async function depoisDe(doc: Documento, n: Norma, comeco: string): Promise<number> {
    const xml = strFromU8(unzipSync(await documentoParaWordComLista(doc, n.modelo, { csl: n.csl, titulo: "O cuidado" }))["word/document.xml"]);
    const p = (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? []).find((x) => x.replace(/<[^>]+>/g, "").startsWith(comeco))!;
    return Number(p.match(/<w:spacing[^>]*w:after="(\d+)"/)?.[1] ?? 0);
  }

  it("uma linha (e o que falta da linha do texto), só com algo embaixo na mesma página", async () => {
    const n = norma("abnt.txt");
    const comTexto = await depoisDe(trabalho("artigo", [resumo("pt-BR", ["cuidado"])]), n, "Palavras-chave");
    expect(comTexto).toBeGreaterThanOrEqual(Math.round(LINHA * 20));
    expect(comTexto).toBeLessThan(Math.round(LINHA * 20 * 1.6));
    expect(await depoisDe(trabalho("artigo", [resumo("pt-BR", [])]), n, "Este trabalho")).toBe(comTexto);
    expect(await depoisDe(trabalho("tcc", [resumo("pt-BR", ["cuidado"])]), n, "Palavras-chave")).toBe(0);
    expect(await depoisDe(trabalho("artigo", [resumo("pt-BR", ["cuidado"])]), norma("apa.txt"), "Palavras-chave")).toBe(0);
  });
});
