// Os sobrescritos do PDF são todos do mesmo tamanho e da mesma altura (R27o-2): as notas 1 a 10, no texto e no pé, e as citações
// de um estilo numérico, em cada letra. A Times e a Arial só têm o desenho pronto do 4 ao 9, e o Typst o usava: as notas 4 a 9
// saíam menores e mais baixas.
import { describe, expect, it } from "vitest";
import { compilador, lerPdf, linhas, type Pedaco } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoVazio, type Bloco, type Documento, type Trecho } from "../documento/modelo";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";

const LETRAS = ["Times New Roman", "Arial", "Calibri", "Georgia", "Aptos", "Latin Modern"];

const comMarca = (texto: string): Trecho => ({ texto, marcas: ["sobrescrito"] });
const dezNotas: Bloco = { tipo: "paragrafo", trechos: Array.from({ length: 10 }, (_, i) => [{ texto: ` palavra` }, { nota: { trechos: [{ texto: `Nota de número ${i + 1}.` }] } }] as Trecho[]).flat() };
const escritos: Bloco = { tipo: "paragrafo", trechos: ["1", "2", "3", "4", "9", "1,2", "4–7", "a"].flatMap((x) => [{ texto: " x" }, comMarca(x)]) };
const titulo: Bloco = { tipo: "titulo", nivel: 1, trechos: [{ texto: "Medidas em m" }, comMarca("2"), { texto: " e em m" }, comMarca("4")] };

const trabalho = (blocos: Bloco[]): Documento => ({ ...documentoVazio(), blocos });

function pdfDe(doc: Documento, fonte: string) {
  const n = carregarNorma("abnt.txt", { "Texto › fonte": fonte });
  return lerPdf({ doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { csl: n.csl }) });
}

/** O tamanho e a altura de cada sobrescrito: quem está mais alto que a linha de baixo dele, à esquerda. */
function sobrescritos(pedacos: Pedaco[], quais: RegExp) {
  return pedacos
    // O número da página, no alto, não conta.
    .filter((p) => quais.test(p.texto.trim()) && p.y > 80)
    .map((p) => {
      const daLinha = pedacos.filter((q) => q.y - p.y > -0.5 && q.y - p.y < 9 && q.x < p.x && !quais.test(q.texto.trim())).sort((a, b) => b.x - a.x)[0];
      return `${p.tamanho.toFixed(1)} a ${(daLinha.y - p.y).toFixed(1)}`;
    });
}

describe("os sobrescritos do PDF (R27o-2)", () => {
  for (const fonte of LETRAS) {
    it(`${fonte}: as dez notas, no texto e no pé, e o que a pessoa escreve`, async () => {
      const [pagina] = await pdfDe(trabalho([dezNotas, escritos]), fonte);
      const noPe = pagina.pedacos.filter((p) => /^Nota de/.test(p.texto.trim()) || p.y > 600);
      const doTexto = pagina.pedacos.filter((p) => !noPe.includes(p));
      const notas = sobrescritos(doTexto, /^[\d,–]+$/);
      expect(notas.length, "as dez notas e os números soltos").toBeGreaterThanOrEqual(10);
      expect(new Set(notas).size, notas.join(" | ")).toBe(1);
      const chamadas = noPe.filter((p) => /^\d+$/.test(p.texto.trim()));
      expect(chamadas).toHaveLength(10);
      const alturas = chamadas.map((p) => {
        const nota = noPe.find((q) => /^Nota/.test(q.texto.trim()) && Math.abs(q.y - p.y) < 8 && q.y > p.y - 1)!;
        return `${p.tamanho.toFixed(1)} a ${(nota.y - p.y).toFixed(1)}`;
      });
      expect(new Set(alturas).size, alturas.join(" | ")).toBe(1);
      // A linha com sobrescrito não fica mais alta: a distância entre as linhas é a de sempre (1,5).
      const ys = linhas({ ...pagina, pedacos: doTexto.filter((p) => p.tamanho > 11) }).map((l) => l.y);
      for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeCloseTo(12 * 1.15 * 1.5, 0);
    });
  }

  it("num título, o 2 e o 4 saem iguais", async () => {
    const [pagina] = await pdfDe(trabalho([titulo]), "Times New Roman");
    const s = sobrescritos(pagina.pedacos, /^[24]$/);
    expect(s).toHaveLength(2);
    expect(new Set(s).size, s.join(" | ")).toBe(1);
  });

  it("o tamanho e a altura são os do 1 de antes, em cada letra", () => {
    const caixa = (codigo: string) => {
      const r = compilador.query({ mainFileContent: codigo }, { selector: "<m>" })[0]?.value as string;
      return Number.parseFloat(r);
    };
    // As três em que o 1 não tinha desenho pronto. A Calibri e a Georgia tinham, e as medidas delas vêm dos arquivos das letras.
    for (const [letra, subida, tamanho] of [["Liberation Serif", 0.453, 0.65], ["Liberation Sans", 0.477, 0.65], ["Latin Modern Roman", 0.35, 0.6]] as const) {
      const largura = (regra: string) => caixa(`#set text(font: "${letra}", size: 100pt)\n${regra}\n#context [#metadata(repr(measure(super[1]).width)) <m>]`);
      expect(largura(`#set super(typographic: false, baseline: -${subida}em, size: ${tamanho}em)`), letra).toBeCloseTo(largura(""), 1);
    }
  });
});
