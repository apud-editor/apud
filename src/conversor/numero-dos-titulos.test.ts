// R27o-4: no PDF, o número do título que corre no parágrafo e o do título centralizado, também nos títulos do texto
// (a R27o-3 acertou só os das seções de um apêndice).

import { describe, expect, it } from "vitest";
import { linhas, lerPdf } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoVazio, type Bloco, type Documento, type Excecoes, type NivelDeTitulo } from "../documento/modelo";
import { documentoParaTypstComLista } from "./com-lista";

const titulo = (nivel: NivelDeTitulo, texto: string, excecoes?: Excecoes): Bloco => ({ tipo: "titulo", nivel, trechos: [{ texto }], ...(excecoes ? { excecoes } : {}) });
const p = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
const doc = (blocos: Documento["blocos"]): Documento => {
  const vazio = documentoVazio();
  return { ...vazio, dados: { ...vazio.dados, tipo: "tcc", titulo: "Um trabalho" }, blocos };
};
const ler = async (blocos: Documento["blocos"], modelo: ReturnType<typeof carregarNorma>["modelo"]) =>
  (await lerPdf({ doc: doc(blocos), modelo, typst: documentoParaTypstComLista(doc(blocos), modelo, { titulo: "T" }) })).map((pg) => linhas(pg));
const apa = (regras: Record<string, string> = {}) => carregarNorma("apa.txt", regras).modelo;
const abnt = (regras: Record<string, string> = {}) => carregarNorma("abnt.txt", regras).modelo;

describe("o número dos títulos do texto no PDF", () => {
  const NIVEIS = ([1, 2, 3, 4, 5] as const).map((n) => titulo(n, `Nível ${"abcde"[n - 1]}`));
  const NUMERADA = { "Títulos › numerar sozinho": "sim" };

  it("o título que corre no parágrafo sai com o número do programa, no texto e no sumário", async () => {
    const regras = { ...NUMERADA, "Abertura › Sumário › níveis": "5 níveis" };
    const [sumario, ...resto] = await ler([{ tipo: "sumario" }, ...NIVEIS.slice(0, 4), p("Texto do quatro."), NIVEIS[4], p("Texto do cinco.")], apa(regras));
    const texto = resto.flat().map((l) => l.texto).join("\n");
    expect(texto).toMatch(/1\.1\.1\.1 ?Nível d\. ?Texto do quatro/);
    expect(texto).toMatch(/1\.1\.1\.1\.1 ?Nível e\. ?Texto do cinco/);
    expect(sumario.map((l) => l.texto).join("\n")).toMatch(/1\.1\.1\.1 ?Nível d/);
  });

  it("e com o número que a pessoa escreveu", async () => {
    const texto = (await ler([titulo(4, "2.3.1.1 À mão"), p("Texto dele.")], apa())).flat().map((l) => l.texto).join("\n");
    expect(texto).toMatch(/2\.3\.1\.1 ?À mão\. ?Texto dele/);
  });

  it("sem número, nada muda", async () => {
    const texto = (await ler([titulo(4, "Sem número"), p("Texto dele.")], apa())).flat().map((l) => l.texto);
    expect(texto.some((l) => /^Sem número\. ?Texto dele/.test(l.trim()))).toBe(true);
  });

  it("no título centralizado, o número fica ao lado do título, e os dois no meio; no que está à esquerda, na margem", async () => {
    const naPagina = (await ler([NIVEIS[0], titulo(2, "À esquerda"), titulo(2, "Só este", { posição: "centralizado" }), p("Um texto.")], abnt({ "Títulos › nível 1 › posição": "centralizado" }))).flat();
    const x = (t: RegExp) => naPagina.find((l) => t.test(l.texto))!.x;
    expect(x(/^1 ?NÍVEL A$/i)).toBeGreaterThan(230);
    expect(x(/^1\.2 ?SÓ ESTE$/i)).toBeGreaterThan(230);
    expect(x(/^1\.1 ?À ESQUERDA$/i)).toBeLessThan(100);
  });
});
