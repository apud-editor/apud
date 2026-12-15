// O idioma do trabalho no PDF (3n-3a; ideia 14 da decisão 37). Os testes leem
// o PDF que o Typst monta: as aspas e a hifenização seguem o lang do idioma, e
// as palavras do modelo, da citação e da lista saem traduzidas. As aspas e a
// hifenização foram medidas aqui (08/12/2026), e não supostas.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { linhas, lerPdf, montar, textoDa, type Pdf } from "../../scripts/pdf-de-teste";
import { comTrechosEmOutroIdioma } from "../../scripts/idioma-de-prova";
import { lerArquivo } from "../arquivos/formato";
import { estilosEmbutidos } from "../modelos/embutidos";
import { normaDoTrabalho } from "../modelos/norma";
import { documentoParaTypstComLista } from "./com-lista";
import type { Trecho } from "../documento/modelo";
import type { DocumentoDeAntes } from "../forma/abertura-na-lista";

const noIdioma = (idioma: string, mudar: (d: DocumentoDeAntes) => DocumentoDeAntes = (d) => d) => (d: DocumentoDeAntes): DocumentoDeAntes => mudar({ ...d, dados: { ...d.dados, idioma } });
const soOParagrafo = (texto: string) => (d: DocumentoDeAntes): DocumentoDeAntes => ({ ...d, blocos: [{ tipo: "paragrafo", trechos: [{ texto }] }] });
const linhasDoTexto = (pdf: Pdf) => pdf.slice(pdf.inicio).flatMap(linhas).map((l) => l.texto).filter((t) => !/^\d+$/.test(t));
const pdfDe = async (arquivo: string, idioma: string, mudar?: (d: DocumentoDeAntes) => DocumentoDeAntes, ajustes: Record<string, string> = {}) => lerPdf(montar(arquivo, ajustes, noIdioma(idioma, mudar)));

describe("as aspas e a hifenização, pelo lang do Typst", () => {
  const ASPAS = "Ela disse \"acolhimento\" e depois 'escuta'.";
  it("as aspas retas viram as do idioma: “ ” em português e inglês, « » em francês, espanhol e italiano, „ “ em alemão", async () => {
    const primeira = async (idioma: string) => linhasDoTexto(await pdfDe("abnt.txt", idioma, soOParagrafo(ASPAS)))[0];
    expect(await primeira("pt-BR")).toBe("Ela disse “acolhimento” e depois ‘escuta’.");
    expect(await primeira("en")).toBe("Ela disse “acolhimento” e depois ‘escuta’.");
    expect(await primeira("fr")).toBe("Ela disse « acolhimento » e depois “escuta”.");
    expect(await primeira("es")).toBe("Ela disse «acolhimento» e depois “escuta”.");
    expect(await primeira("de")).toBe("Ela disse „acolhimento“ e depois ‚escuta‘.");
  }, 60_000);

  it("a hifenização segue os padrões do idioma (com a hifenização ligada): “institucio-nalização” em português, “institu-cionalização” em inglês", async () => {
    const palavras = Array(30).fill("institucionalização").join(" ");
    const fim = async (idioma: string) => linhasDoTexto(await pdfDe("abnt.txt", idioma, soOParagrafo(palavras), { "Texto › hifenização": "sim" }))[0].split(" ").at(-1);
    expect(await fim("pt-BR")).toBe("institucio");
    expect(await fim("en")).toBe("institu");
  }, 60_000);
});

describe("as palavras no PDF", () => {
  it("ABNT em inglês: CONTENTS, REFERENCES, “Figure 1 –”, “Source:” e a folha de rosto sem a natureza; em português, como sempre", async () => {
    const pt = await pdfDe("abnt.txt", "pt-BR");
    const en = await pdfDe("abnt.txt", "en");
    const tudo = (pdf: Pdf) => pdf.map(textoDa).join("\n");
    expect(tudo(pt)).toMatch(/SUMÁRIO[\s\S]*REFERÊNCIAS/);
    expect(tudo(en)).toMatch(/CONTENTS[\s\S]*REFERENCES/);
    expect(tudo(en)).toMatch(/Figure 1 – /);
    expect(tudo(en)).toMatch(/Source: /);
    expect(tudo(en)).toMatch(/Available at: /);
    expect(tudo(en)).not.toMatch(/SUMÁRIO|REFERÊNCIAS|Figura 1|Fonte: |Disponível em/);
    // A folha de rosto (a segunda folha): a natureza montada em português, nenhuma em inglês.
    expect(textoDa(pt[1])).toMatch(/Trabalho apresentado/);
    expect(textoDa(en[1])).not.toMatch(/Trabalho apresentado|presented/);
  }, 60_000);

  it("APA em inglês: References, Table 1, Figure 1 e “as cited in”", async () => {
    const texto = (await pdfDe("apa.txt", "en")).map(textoDa).join("\n");
    for (const p of ["References", "Table 1", "Figure 1", "as cited in"]) expect(texto).toContain(p);
    expect(texto).not.toMatch(/Referências|Tabela 1|como citado em/);
  }, 60_000);
});

// 3n-3b: o trecho em outro idioma. Dentro dele, as aspas e a hifenização seguem o idioma do trecho; fora, o do
// trabalho. As aspas que a pessoa põe dentro do trecho marcado são do trecho. Medido aqui (08/12/2026).
const comOsTrechos = (trechos: Trecho[]) => (d: DocumentoDeAntes): DocumentoDeAntes => ({ ...d, blocos: [{ tipo: "paragrafo", trechos }] });
/** Os pedaços do PDF juntam-se com espaço: tirá-lo antes da pontuação e por dentro das aspas, para comparar a frase. */
const junto = (l: string) => l.replace(/ ([,.;:])/g, "$1").replace(/“ /g, "“").replace(/ ”/g, "”");

describe("o trecho em outro idioma (3n-3b)", () => {
  it("as aspas do trecho seguem o idioma dele: « » no trecho em francês, “ ” no resto do texto em português", async () => {
    const pdf = await pdfDe("abnt.txt", "pt-BR", comOsTrechos([{ texto: 'Ela disse "acolhimento" e depois ' }, { texto: '"le soin"', idioma: "fr" }, { texto: "." }]));
    expect(junto(linhasDoTexto(pdf)[0])).toBe("Ela disse “acolhimento” e depois « le soin ».");
  }, 60_000);

  it("e o contrário: num trabalho em francês, um trecho marcado em português sai com “ ”", async () => {
    const pdf = await pdfDe("abnt.txt", "fr", comOsTrechos([{ texto: 'Elle a dit "accueil" puis ' }, { texto: '"acolhimento"', idioma: "pt-BR" }, { texto: "." }]));
    expect(junto(linhasDoTexto(pdf)[0])).toBe("Elle a dit « accueil » puis “acolhimento”.");
  }, 60_000);

  it("a hifenização do trecho segue o idioma dele (com a hifenização ligada): “institu-cionalização” num trecho em inglês de um trabalho em português", async () => {
    const palavras = Array(30).fill("institucionalização").join(" ");
    const pdf = await pdfDe("abnt.txt", "pt-BR", comOsTrechos([{ texto: palavras, idioma: "en" }]), { "Texto › hifenização": "sim" });
    expect(linhasDoTexto(pdf)[0].split(" ").at(-1)).toBe("institu");
  }, 60_000);

  it("no código, os pedaços vizinhos do mesmo idioma saem num #text só (com o itálico por dentro); a citação corta o trecho; o português leva a região", () => {
    const { typst } = montar("abnt.txt", {}, comOsTrechos([
      { texto: "a ", idioma: "en" },
      { texto: "care", idioma: "en", marcas: ["italico"] },
      { texto: " ethics", idioma: "en" },
      { texto: " e " },
      { texto: "o cuidado", idioma: "pt-BR" },
    ]));
    expect(typst).toContain('#text(lang: "en")[a #emph[care] ethics] e #text(lang: "pt", region: "BR")[o cuidado]');
    const semMarca = montar("abnt.txt", {}, comOsTrechos([{ texto: "a " }, { texto: "care", marcas: ["italico"] }]));
    expect(semMarca.typst).toContain("a #emph[care]");
    expect(semMarca.typst).not.toMatch(/#text\(lang: "en"\)\[a/);
  });

  it("a epígrafe da Abertura marcada em inglês fica com as aspas do inglês, mesmo num trabalho em francês", async () => {
    const pdf = await pdfDe("abnt.txt", "fr", comTrechosEmOutroIdioma);
    const tudo = pdf.map((p) => junto(textoDa(p))).join("\n");
    expect(tudo).toContain("“We know what we are, but know not what we");
    // O parágrafo a mais: o francês com « », e as aspas de fora do “care”, no idioma do trabalho (francês, também « »).
    expect(tudo).toMatch(/« le soin »/);
  }, 60_000);
});

describe("o exemplo para conferir no Windows (testes/exemplos/idioma-por-dentro.apud)", () => {
  it("abre com os trechos marcados, e o PDF sai com « » no trecho em francês e “ ” na epígrafe em inglês e no resto", async () => {
    const lido = lerArquivo(readFileSync(join(import.meta.dirname, "..", "..", "testes", "exemplos", "idioma-por-dentro.apud"), "utf8"));
    if (!lido.ok) throw new Error(lido.erro);
    const t = lido.trabalho;
    expect(t.documento.dados.idioma ?? "pt-BR").toBe("pt-BR");
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const typst = documentoParaTypstComLista(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    const pdf = await lerPdf({ doc: t.documento, modelo: n.modelo, typst });
    const tudo = pdf.map((p) => junto(textoDa(p))).join("\n");
    expect(tudo).toContain("“We know what we are, but know not what we");
    expect(tudo).toContain("Na literatura francesa, o cuidado aparece como « le soin », e na de língua inglesa, como “care”, palavra que");
  }, 60_000);
});
