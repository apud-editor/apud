// O número da página e o cabeçalho ficam sempre dentro da margem, sem encostar no texto (R27o-2). Enquanto a distância do modelo
// couber, nada muda; quando não, eles vão para mais perto da borda, e o texto continua na margem pedida. No PDF e no Word.
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { CM, lerPdf, linhas, type PaginaDoPdf, type Pdf } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoVazio, type Bloco, type Documento } from "../documento/modelo";
import { avisoDaLinha } from "../editor/exemplos-do-painel";
import { documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";

const paragrafo = (deitada?: true): Bloco => ({ tipo: "paragrafo", trechos: [{ texto: "Texto com a perna do g e do p, que enche a página inteira. ".repeat(12) }], ...(deitada ? { deitada } : {}) });
const texto: Bloco[] = [
  { tipo: "titulo", nivel: 1, trechos: [{ texto: "Página, geografia e geologia" }] },
  ...Array.from({ length: 12 }, () => paragrafo()),
  { tipo: "quebra" },
  ...Array.from({ length: 2 }, () => paragrafo()),
  ...Array.from({ length: 6 }, () => paragrafo(true)),
];
const trabalho = (): Documento => ({ ...documentoVazio(), dados: { ...documentoVazio().dados, titulo: "Geografia da página", tituloCurto: "Geografia da página", autores: ["Ana Gouveia"] }, blocos: texto });

const norma = (ajustes: Record<string, string>, arquivo = "abnt.txt") => carregarNorma(arquivo, ajustes);
function pdfDe(ajustes: Record<string, string>, arquivo?: string): Promise<Pdf> {
  const n = norma(ajustes, arquivo);
  const doc = trabalho();
  return lerPdf({ doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { csl: n.csl }) });
}
async function margensDoWord(ajustes: Record<string, string>, arquivo?: string) {
  const n = norma(ajustes, arquivo);
  const xml = strFromU8(unzipSync(await documentoParaWordComLista(trabalho(), n.modelo, { csl: n.csl }))["word/document.xml"]);
  return [...xml.matchAll(/<w:pgMar ([^>]*)\/>/g)].map(([, a]) => Object.fromEntries([...a.matchAll(/w:(\w+)="(-?\d+)"/g)].map(([, k, v]) => [k, (Number(v) * 2.54) / 1440])) as Record<string, number>);
}

const MARGEM = "Página › margem superior";
const PE = "Página › margem inferior";
const POSICAO = "Página › Número da página › posição";
const DISTANCIA = "Página › Número da página › distância vertical";

/** O número da página: a linha mais alta (ou a mais baixa), e a linha do texto mais perto dela. */
const doAlto = (p: PaginaDoPdf) => linhas(p).slice(0, 2);
const doPe = (p: PaginaDoPdf) => linhas(p).slice(-2).reverse();

describe("o número da página dentro da margem (R27o-2)", () => {
  it("ABNT com a margem de cima em 2 cm: o número sobe, em todas as páginas, e o texto fica a 2 cm", async () => {
    const pdf = await pdfDe({ [MARGEM]: "2 cm" });
    expect(pdf.length).toBeGreaterThan(4);
    expect(pdf.some((p) => p.largura > p.altura), "uma página deitada").toBe(true);
    for (const [i, p] of pdf.entries()) {
      const [numero, primeira] = doAlto(p);
      expect(numero.texto, `página ${i + 1}`).toBe(String(i + 1));
      // O pé do número, e o alto da primeira linha (a letra de 12 tem 0,8 de altura).
      expect(numero.y, `página ${i + 1}`).toBeLessThan(2 * CM - 5);
      expect(primeira.y - 0.8 * 12).toBeCloseTo(2 * CM, 0);
    }
  });

  it("no verso, no cabeçalho e no pé, o mesmo", async () => {
    const verso = await pdfDe({ [MARGEM]: "2 cm", "Página › impressão": "frente e verso" });
    for (const p of verso.filter((x) => x.pedacos.length)) expect(doAlto(p)[0].y).toBeLessThan(2 * CM - 5);
    const cabecalho = await pdfDe({ [MARGEM]: "1,5 cm", "Página › Cabeçalho › título curto": "sempre", "Página › Cabeçalho › título da seção": "sim", "Página › Cabeçalho › sobrenome do autor": "antes do número" }, "apa.txt");
    for (const [i, p] of cabecalho.entries()) {
      const [alto, primeira] = doAlto(p);
      expect(alto.texto).toBe(`GEOGRAFIA DA PÁGINA – PÁGINA, GEOGRAFIA E GEOLOGIA Gouveia ${i + 1}`);
      // A perna do "g" também não encosta.
      expect(alto.y + 0.25 * 12).toBeLessThan(1.5 * CM - 4);
      expect(primeira.y).toBeGreaterThan(1.5 * CM);
    }
    const pe = await pdfDe({ [POSICAO]: "centro inferior" });
    for (const [i, p] of pe.entries()) {
      const [numero, ultima] = doPe(p);
      expect(numero.texto).toBe(String(i + 1));
      // O alto do número fica abaixo do texto, que acaba a 2 cm da borda.
      expect(numero.y - 0.7 * 10).toBeGreaterThan(p.altura - 2 * CM + 5);
      expect(ultima.y).toBeLessThan(p.altura - 2 * CM);
      expect(numero.y).toBeLessThan(p.altura);
    }
  });

  it("enquanto a distância couber, ela é a do modelo", async () => {
    for (const ajustes of [{}, { [MARGEM]: "2 cm", [DISTANCIA]: "1,25 cm" }] as Array<Record<string, string>>) {
      const [numero] = doAlto((await pdfDe(ajustes))[1]);
      // O alto do número (a maiúscula da Times tem 0,66) fica na distância pedida.
      expect(numero.y - 0.66 * 10).toBeCloseTo((DISTANCIA in ajustes ? 1.25 : 2) * CM, 0);
    }
  });

  it("uma distância que já cabia não muda, mesmo rente ao texto", async () => {
    // As margens comuns de quem muda a da ABNT (2,5 cm) ou a da APA (1,75 cm), e a distância de 1,5 numa margem de 2.
    for (const [ajustes, arquivo, distancia, letra] of [
      [{ [MARGEM]: "2,5 cm" }, "abnt.txt", 2, 10],
      [{ [MARGEM]: "2 cm", [DISTANCIA]: "1,5 cm" }, "abnt.txt", 1.5, 10],
      [{ [MARGEM]: "1,75 cm" }, "apa.txt", 1.27, 12],
    ] as const) {
      const [numero] = doAlto((await pdfDe(ajustes, arquivo))[1]);
      expect(numero.y - 0.66 * letra).toBeCloseTo(distancia * CM, 0);
      for (const m of await margensDoWord(ajustes, arquivo)) expect(m.header).toBeCloseTo(distancia, 2);
      expect(avisoDaLinha(norma(ajustes, arquivo).modelo, "pagina.numero", "distância vertical")).toBeUndefined();
    }
  });

  it("no Word, a mesma distância do PDF, e o cabeçalho cabe na margem (senão, ele empurraria o texto)", async () => {
    const pdf = await pdfDe({ [MARGEM]: "2 cm" });
    const noPdf = (doAlto(pdf[1])[0].y - 0.66 * 10) / CM;
    for (const m of await margensDoWord({ [MARGEM]: "2 cm" })) {
      expect(m.top).toBeCloseTo(2, 2);
      expect(m.header).toBeCloseTo(noPdf, 1);
      // A linha do cabeçalho, com a letra de 12: 1,22 é a mais alta das letras do programa (a Calibri).
      expect(m.header + (1.22 * 12) / CM).toBeLessThan(m.top);
    }
    for (const m of await margensDoWord({ [POSICAO]: "centro inferior", [PE]: "2 cm" })) expect(m.footer + (1.22 * 12) / CM).toBeLessThan(m.bottom);
    // Cabendo, a do modelo.
    for (const m of await margensDoWord({})) expect(m.header).toBeCloseTo(2, 2);
  });

  it("a linha da distância, nas Configurações, diz de onde o número saiu e por quê", () => {
    const frase = (ajustes: Record<string, string>, arquivo?: string) => avisoDaLinha(norma(ajustes, arquivo).modelo, "pagina.numero", "distância vertical");
    expect(frase({})).toBeUndefined();
    expect(frase({ [MARGEM]: "2 cm" })).toBe("O número sai a 1,41 cm, para caber na margem superior de 2 cm.");
    expect(frase({ [POSICAO]: "centro inferior" })).toBe("O número sai a 1,41 cm, para caber na margem inferior de 2 cm.");
    expect(frase({}, "apa.txt")).toBeUndefined();
  });
});
