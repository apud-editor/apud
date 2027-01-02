// R27o-4 (item 35): duas logos na mesma linha da capa, na margem do texto ou mais perto da beira da folha, no PDF e no Word.

import { strFromU8, unzipSync } from "fflate";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { CM, lerPdf } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoVazio, type Documento, type Imagem, type PecaDaFolha } from "../documento/modelo";
import { ladoDaLogo, lugaresDasLogos } from "../forma/linha-de-logos";
import { documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista } from "./com-lista";

describe("o lugar de cada logo na linha", () => {
  const xs = (larguras: number[], total = 16, posicao = "centralizada") => lugaresDasLogos(larguras, total, posicao).map((l) => [Number(l.x.toFixed(2)), Number(l.largura.toFixed(2))]);
  it("duas: uma em cada lado; três: a do meio no centro", () => {
    expect(xs([3, 5])).toEqual([[0, 3], [11, 5]]);
    expect(xs([3, 2, 5])).toEqual([[0, 3], [7, 2], [11, 5]]);
  });
  it("com três, se a do centro encostaria numa das outras, o vão entre elas fica igual", () => {
    expect(xs([7, 4, 2])).toEqual([[0, 7], [8.5, 4], [14, 2]]);
  });
  it("as que não cabem encolhem juntas, e nenhuma fica por cima da outra", () => {
    const [[x1, l1], [x2, l2]] = xs([12, 12]);
    expect([x1, l1]).toEqual([0, l2]);
    expect(x2).toBeGreaterThan(l1);
    expect(x2 + l2).toBeCloseTo(16, 1);
  });
  it("uma só fica onde a posição dela diz", () => {
    expect([xs([4], 16, "à esquerda"), xs([4]), xs([4], 16, "à direita")]).toEqual([[[0, 4]], [[6, 4]], [[12, 4]]]);
  });
  it("o lado de cada uma, para a tela; as de antes, sem a marca, continuam uma embaixo da outra", () => {
    const logo = (aoLado?: true): PecaDaFolha => ({ tipo: "logo", imagem: "x", ...(aoLado ? { aoLado } : {}) });
    const duas = [logo(), logo(true), { tipo: "dado", campo: "titulo" } as PecaDaFolha];
    expect(duas.map((_, i) => ladoDaLogo(duas, i))).toEqual(["à esquerda", "à direita", undefined]);
    expect([0, 1].map((i) => ladoDaLogo([logo(true), logo()], i))).toEqual(["à esquerda", "à direita"]);
    expect([0, 1, 2].map((i) => ladoDaLogo([logo(), logo(true), logo(true)], i))).toEqual(["à esquerda", "no centro", "à direita"]);
    expect([0, 1].map((i) => ladoDaLogo([logo(), logo()], i))).toEqual([undefined, undefined]);
  });
});

/** Um PNG de uma cor só, com a proporção pedida. */
function png(id: string, largura: number, altura: number, cor: [number, number, number]): Imagem {
  const tabela = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => (b.reduce((c, x) => tabela[(c ^ x) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
  const parte = (tipo: string, dados: Buffer) => { const t = Buffer.concat([Buffer.from(tipo), dados]); const f = Buffer.alloc(4); f.writeUInt32BE(crc(t)); const n = Buffer.alloc(4); n.writeUInt32BE(dados.length); return Buffer.concat([n, t, f]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(largura, 0); ihdr.writeUInt32BE(altura, 4); ihdr.set([8, 2, 0, 0, 0], 8);
  const linha = Buffer.concat([Buffer.from([0]), Buffer.alloc(largura * 3, Buffer.from(cor))]);
  const dados = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parte("IHDR", ihdr), parte("IDAT", deflateSync(Buffer.concat(Array.from({ length: altura }, () => linha)))), parte("IEND", Buffer.alloc(0))]);
  return { id, formato: "png", dados: dados.toString("base64"), largura, altura } as Imagem;
}
// A da esquerda é quadrada; a da direita, deitada (o dobro da largura na altura).
const IMAGENS = [png("aaaa", 20, 20, [200, 30, 30]), png("bbbb", 40, 20, [30, 30, 200])];

const capa = (logos: PecaDaFolha[]): Documento => {
  const vazio = documentoVazio();
  const linhas = [...logos, { tipo: "dado", campo: "instituicao" }].map((p) => ({ ...p, faixa: "topo" }));
  return { ...vazio, imagens: IMAGENS, dados: { ...vazio.dados, tipo: "tcc", titulo: "Um trabalho", autores: ["Ana Souza"], instituicao: "Universidade" }, blocos: [{ tipo: "capa", linhas }, { tipo: "paragrafo", trechos: [{ texto: "Texto." }] }] as Documento["blocos"] };
};
const logo = (imagem: string, mais: object = {}): PecaDaFolha => ({ tipo: "logo", imagem, ...mais }) as PecaDaFolha;
const AS_DUAS = [logo("aaaa"), logo("bbbb", { aoLado: true })];
const abnt = (regras: Record<string, string> = {}, arquivo = "abnt.txt") => carregarNorma(arquivo, regras).modelo;
const typ = (d: Documento, modelo = abnt()) => documentoParaTypstComLista(d, modelo, { titulo: "T" });
const P = "Abertura › Peças › Logo › ";

/** As imagens da primeira página, em cm: a esquerda, o alto e o tamanho. */
async function imagens(d: Documento, modelo = abnt()) {
  const [folha] = await lerPdf({ doc: d, modelo, typst: typ(d, modelo) });
  return folha.lugaresDasImagens.map((i) => ({ x: i.x / CM, y: i.y / CM, l: i.largura / CM, a: i.altura / CM }));
}
const xmlDoWord = async (d: Documento, modelo = abnt()) => strFromU8(unzipSync(await documentoParaWordComLista(d, modelo, { titulo: "T" }))["word/document.xml"]);

describe("duas logos na capa", () => {
  it("no PDF, uma em cada lado, na margem do texto, com o meio na mesma altura e cada uma com a sua largura", async () => {
    const [a, b] = await imagens(capa([logo("aaaa", { excecoes: { largura: "4 cm" } }), AS_DUAS[1]]), abnt());
    expect(a.x).toBeCloseTo(3, 1);
    expect(a.y).toBeCloseTo(3, 1);
    expect(a.l).toBeCloseTo(4, 1);
    expect(b.x + b.l).toBeCloseTo(19, 1);
    expect(b.l).toBeCloseTo(3, 1);
    expect(a.y + a.a / 2).toBeCloseTo(b.y + b.a / 2, 1);
  });

  it("mais perto da beira: a distância vale para os lados e para o alto da folha", async () => {
    const [a, b] = await imagens(capa(AS_DUAS), abnt({ [`${P}lugar das logos`]: "mais perto da beira", [`${P}distância da beira`]: "1,5 cm", [`${P}largura da segunda logo`]: "5 cm" }));
    expect([a.x, a.y]).toEqual([expect.closeTo(1.5, 1), expect.closeTo(1.5, 1)]);
    expect(b.x + b.l).toBeCloseTo(21 - 1.5, 1);
    expect(b.l).toBeCloseTo(5, 1);
  });

  it("uma logo só também vai para perto da beira, do lado dela", async () => {
    const [a] = await imagens(capa([logo("aaaa", { excecoes: { posição: "à direita" } })]), abnt({ [`${P}lugar das logos`]: "mais perto da beira" }));
    expect(a.x + a.l).toBeCloseTo(20, 1);
    expect(a.y).toBeCloseTo(1, 1);
  });

  it("duas de antes, sem a marca, continuam uma embaixo da outra", async () => {
    const [a, b] = await imagens(capa([logo("aaaa"), logo("bbbb")]));
    expect(b.y).toBeGreaterThanOrEqual(a.y + a.a - 0.01);
    expect(typ(capa([logo("aaaa"), logo("bbbb")]))).not.toContain("let logos");
  });

  it("no Word, no mesmo lugar: na margem, contando do texto; perto da beira, contando do papel", async () => {
    const lugares = async (modelo = abnt()) =>
      [...(await xmlDoWord(capa(AS_DUAS), modelo)).matchAll(/<wp:anchor.*?<\/wp:anchor>/gs)].map(([x]) => {
        const [h, v] = [x.match(/<wp:positionH relativeFrom="(\w+)"><wp:posOffset>(-?\d+)/)!, x.match(/<wp:positionV relativeFrom="(\w+)"><wp:posOffset>(-?\d+)/)!];
        return [h[1], Number(h[2]) / 360000, v[1], Number(v[2]) / 360000];
      });
    expect(await lugares()).toEqual([
      ["column", 0, "paragraph", 0],
      ["column", 13, "paragraph", expect.closeTo(0.75, 2)],
    ]);
    expect(await lugares(abnt({ [`${P}lugar das logos`]: "mais perto da beira" }))).toEqual([
      ["page", 1, "page", 1],
      ["page", 17, "page", expect.closeTo(1.75, 2)],
    ]);
  });
});
