// O idioma do trabalho no PDF (3n-3a; ideia 14 da decisão 37). Os testes leem
// o PDF que o Typst monta: as aspas e a hifenização seguem o lang do idioma, e
// as palavras do modelo, da citação e da lista saem traduzidas. As aspas e a
// hifenização foram medidas aqui (08/12/2026), e não supostas.

import { describe, expect, it } from "vitest";
import { linhas, lerPdf, montar, textoDa, type Pdf } from "../../scripts/pdf-de-teste";
import type { Documento } from "../documento/modelo";

const noIdioma = (idioma: string, mudar: (d: Documento) => Documento = (d) => d) => (d: Documento): Documento => mudar({ ...d, dados: { ...d.dados, idioma } });
const soOParagrafo = (texto: string) => (d: Documento): Documento => ({ ...d, blocos: [{ tipo: "paragrafo", trechos: [{ texto }] }] });
const linhasDoTexto = (pdf: Pdf) => pdf.slice(pdf.inicio).flatMap(linhas).map((l) => l.texto).filter((t) => !/^\d+$/.test(t));
const pdfDe = async (arquivo: string, idioma: string, mudar?: (d: Documento) => Documento, ajustes: Record<string, string> = {}) => lerPdf(montar(arquivo, ajustes, noIdioma(idioma, mudar)));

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
