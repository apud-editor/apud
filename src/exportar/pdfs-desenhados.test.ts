// As imagens em PDF desenhadas antes do Word e do PDF/A (6b-1c), com o desenho
// do Node (o mesmo pdf.js do programa, pelo caminho do Node).

import { describe, expect, it } from "vitest";
import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { carregarNorma, comoNaNorma, documentoDeProva, mapearImagens } from "../../scripts/prova-lib";
import { figuraDeProva, trabalhoDeTabelas } from "../../scripts/prova-de-tabelas";
import { documentoParaWordNoNode, pedidoDoCaso } from "../../scripts/word-lib";
import { strFromU8, unzipSync } from "fflate";
import { deBase64, paraBase64 } from "../conversor/elementos";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { aberturaDe, comAbertura } from "../documento/lista";
import type { Bloco, Documento, Figura, Imagem } from "../documento/modelo";
import type { Desenhista } from "../pdf/desenho";
import { desenharNoNode, desenhistaDoNode } from "../pdf/desenho-no-node";
import { pdfDeProva } from "../pdf/pdf-de-prova";
import { trabalhoDesenhadoParaPdfa } from "./pdfa";
import { comOsPdfsDesenhados, montarComOsPdfsNovos } from "./pdfs-desenhados";

const PDF = paraBase64(pdfDeProva({ paginas: [[{ texto: "Ficha catalografica", tamanho: 20 }]] }));
const QUEBRADO = "JVBERi0xLjcK";

const abnt = carregarNorma("abnt.txt", {});

/** O documento de prova com a ficha catalográfica (do caso ficha-pagina-inteira-abnt) numa imagem dada. */
function comAFicha(imagem: Imagem): Documento {
  const { doc } = pedidoDoCaso("ficha-pagina-inteira-abnt");
  const abertura = aberturaDe(doc).map((b) => (b.tipo === "fichaCatalografica" ? { ...b, imagem: imagem.id } : b));
  expect(abertura.some((b) => b.tipo === "fichaCatalografica")).toBe(true);
  return { ...comAbertura(doc, abertura), imagens: [...doc.imagens, imagem] };
}

const ficha = (dados = PDF): Imagem => ({ id: "ficha", formato: "pdf", dados, largura: 595, altura: 842, nome: "Ficha.pdf" });

describe("as imagens em PDF desenhadas (6b-1c)", () => {
  it("a ficha em PDF vira o PNG da primeira página, com o mesmo código e o tamanho do desenho (na proporção da A4)", async () => {
    const { doc, naoDesenhadas } = await comOsPdfsDesenhados(comAFicha(ficha()), abnt.modelo, desenhistaDoNode);
    expect(naoDesenhadas).toEqual([]);
    const im = doc.imagens.find((i) => i.id === "ficha")!;
    expect(im.formato).toBe("png");
    expect([...deBase64(im.dados).slice(1, 4)].map((c) => String.fromCharCode(c)).join("")).toBe("PNG");
    expect(im.largura! / im.altura!).toBeCloseTo(595 / 842, 3);
  });

  it("um PDF que não se desenha fica como estava e entra na lista, pelo nome", async () => {
    const entrada = comAFicha(ficha(QUEBRADO));
    const { doc, naoDesenhadas } = await comOsPdfsDesenhados(entrada, abnt.modelo, desenhistaDoNode);
    expect(naoDesenhadas).toEqual(["Ficha.pdf"]);
    expect(doc).toBe(entrada);
  });

  it("só as imagens que o trabalho usa: um PDF guardado e não usado não se desenha", async () => {
    const doc = comoNaNorma(documentoDeProva().documento, abnt.modelo);
    const pedidos: number[] = [];
    const contar: Desenhista = { pdf: async (b) => (pedidos.push(b.length), undefined) };
    await comOsPdfsDesenhados({ ...doc, imagens: [...doc.imagens, ficha()] }, abnt.modelo, contar);
    expect(pedidos).toEqual([]);
  });

  it("a logo e a imagem de fundo do modelo também; o WEBP só quando o desenhista sabe passá-lo para PNG (o Word)", async () => {
    const p = pedidoDoCaso("imagem-de-fundo-abnt");
    const inst = p.modelo.dadosDaInstituicao!;
    const modelo = { ...p.modelo, dadosDaInstituicao: { ...inst, imagemDeFundo: { ...inst.imagemDeFundo!, formato: "pdf" as const, dados: PDF } } };
    const d = await comOsPdfsDesenhados(p.doc, modelo, desenhistaDoNode);
    expect(d.modelo.dadosDaInstituicao!.imagemDeFundo!.formato).toBe("png");
    const webp: Imagem = { ...inst.imagemDeFundo!, formato: "webp" };
    const comWebp = { ...p.modelo, dadosDaInstituicao: { ...inst, imagemDeFundo: webp } };
    // Sem o WEBP no desenhista (o PDF/A: o Typst aceita o WEBP), nada muda.
    expect((await comOsPdfsDesenhados(p.doc, comWebp, { pdf: desenharNoNode })).modelo).toBe(comWebp);
  });

  it("o PDF/A: o PDF desenhado no lugar do branco; o que não se desenha continua em branco, com o nome na lista", async () => {
    const desenhado = await trabalhoDesenhadoParaPdfa(comAFicha(ficha()), abnt.modelo, desenharNoNode);
    expect(desenhado.imagensEmPdf).toEqual([]);
    expect(desenhado.doc.imagens.find((i) => i.id === "ficha")!.formato).toBe("png");
    const branco = await trabalhoDesenhadoParaPdfa(comAFicha(ficha(QUEBRADO)), abnt.modelo, desenharNoNode);
    expect(branco.imagensEmPdf).toEqual(["Ficha.pdf"]);
    expect(branco.doc.imagens.find((i) => i.id === "ficha")!.dados).not.toBe(QUEBRADO);
  });
});

describe("a figura em PDF e em SVG (R27e-2)", () => {
  const figura = (mais: Partial<Figura>): Bloco => ({ tipo: "figura", imagem: "", titulo: [{ texto: "Gráfico" }], fonte: [], fontePropria: true, ...mais }) as Bloco;
  const trabalho = (blocos: Bloco[], imagens: Imagem[]): Documento => ({ ...trabalhoDeTabelas(abnt, "beiradas", blocos), imagens });
  const energia = () => figuraDeProva("energia", "energia.pdf", 245, 173);
  /** O que o desenhista recebeu, e o desenho de verdade. */
  const anotando = (pedidos: unknown[]): Desenhista => ({ pdf: async (b, o) => (pedidos.push(o), desenharNoNode(b, o)), svg: async (b, largura) => (pedidos.push(largura), desenhistaDoNode.svg(b, largura)) });

  it("se desenha na largura em que sai no papel, a 300 pontos por polegada; em dois tamanhos, vale o maior; a pequena tem um mínimo", async () => {
    const pedidos: unknown[] = [];
    // 16 cm de texto: a figura na largura toda pede 1890 pixels, e não os 1020 da página dela.
    await comOsPdfsDesenhados(trabalho([figura({ imagem: "energia", largura: 50 }), figura({ imagem: "energia", largura: 100 })], [energia()]), abnt.modelo, anotando(pedidos));
    expect(pedidos).toEqual([{ largura: 1890 }]);
    pedidos.length = 0;
    await comOsPdfsDesenhados(trabalho([figura({ imagem: "energia", largura: 20 })], [energia()]), abnt.modelo, anotando(pedidos));
    expect(pedidos).toEqual([{ largura: 1200 }]);
  });

  it("a página escolhida é a que se desenha, virada e recortada como ela se mostra", async () => {
    const quatro = (pagina: number, largura: number, altura: number) => figuraDeProva(`p${pagina}`, "quatro-paginas.pdf", largura, altura, pagina);
    const { doc } = await comOsPdfsDesenhados(trabalho([figura({ partes: [{ imagem: "p2" }, { imagem: "p3" }] })], [quatro(2, 173, 245), quatro(3, 161, 115)]), abnt.modelo, desenhistaDoNode);
    for (const [im, proporcao] of [[doc.imagens[0], 172.8 / 244.8], [doc.imagens[1], 161.28 / 115.2]] as const) {
      expect(im.formato).toBe("png");
      expect(im).not.toHaveProperty("pagina");
      const png = Buffer.from(im.dados, "base64");
      expect(png.readUInt32BE(16) / png.readUInt32BE(20)).toBeCloseTo(proporcao, 2);
    }
  });

  it("no PDF, no PDF/A e no Word, a figura sem largura escolhida tem o mesmo tamanho: o da página, 8,6 cm", async () => {
    const doc = trabalho([figura({ imagem: "energia" })], [energia()]);
    const larguraNoTypst = (d: Documento) => /image\([^)]*width: ([\d.]+)(%|cm)/.exec(documentoParaTypstComLista(d, abnt.modelo, { titulo: "t", csl: abnt.csl }))?.slice(1).join("");
    const desenhado = await trabalhoDesenhadoParaPdfa(doc, abnt.modelo, desenharNoNode);
    expect(desenhado.doc.imagens[0].formato).toBe("png");
    expect(larguraNoTypst(doc)).toBeTruthy();
    expect(larguraNoTypst(desenhado.doc)).toBe(larguraNoTypst(doc));
    const xml = strFromU8(unzipSync(await documentoParaWordNoNode(doc, abnt, "t"))["word/document.xml"]);
    const cm = Number(/<wp:extent cx="(\d+)"/.exec(xml)![1]) / 360_000;
    expect(cm).toBeGreaterThan(8.5);
    expect(cm).toBeLessThan(8.8);
  });

  it("o SVG sai no Word desenhado, e no PDF/A continua em desenho; o trabalho da pessoa não muda", async () => {
    const svg = figuraDeProva("teia", "teia.svg", 307, 307);
    const doc = trabalho([figura({ imagem: "teia" })], [svg]);
    const antes = structuredClone(doc);
    const arquivos = unzipSync(await documentoParaWordNoNode(doc, abnt, "t"));
    expect(Object.keys(arquivos).filter((n) => n.startsWith("word/media/")).map((n) => n.split(".").pop())).toEqual(["png"]);
    expect((await trabalhoDesenhadoParaPdfa(doc, abnt.modelo, desenharNoNode)).doc.imagens[0].formato).toBe("svg");
    expect(doc).toEqual(antes);
  });

  it("a que não se desenha deixa uma frase no lugar, no Word e no PDF/A", async () => {
    const doc = trabalho([figura({ imagem: "x" })], [{ id: "x", formato: "pdf", dados: QUEBRADO, largura: 245, altura: 173, nome: "grafico.pdf" }]);
    const xml = strFromU8(unzipSync(await documentoParaWordNoNode(doc, abnt, "t"))["word/document.xml"]);
    expect(xml).toContain("Não foi possível desenhar este PDF");
    const { doc: noPdfa } = await trabalhoDesenhadoParaPdfa(doc, abnt.modelo, desenharNoNode);
    expect(documentoParaTypstComLista(noPdfa, abnt.modelo, { titulo: "t", csl: abnt.csl })).toContain("Não foi possível desenhar este PDF");
  });
});

describe("um gráfico num PDF 2.0 (o motor só põe dentro do PDF do trabalho os de até a 1.7)", () => {
  /** O mesmo gráfico, com a versão trocada no começo do arquivo: os bytes têm o mesmo tamanho. */
  const novo = (im: Imagem): Imagem => {
    const bytes = deBase64(im.dados);
    bytes.set(new TextEncoder().encode("%PDF-2.0"));
    return { ...im, dados: paraBase64(bytes) };
  };
  const compilador = criarCompiladorDeTeste();
  const montar = async ({ doc, modelo }: { doc: Documento; modelo: typeof abnt.modelo }) => {
    mapearImagens(compilador, doc, process.cwd(), modelo);
    const r = compilador.pdf({ mainFileContent: documentoParaTypstComLista(doc, modelo, { titulo: "Prova" }) });
    return Buffer.from(r).toString("latin1");
  };
  const imagens = (pdf: string) => (pdf.match(/\/Subtype\s*\/Image\b/g) ?? []).length;
  const prova = trabalhoDeTabelas(abnt);

  it("vai desenhado, e os outros continuam inteiros", async () => {
    const doc = { ...prova, imagens: prova.imagens.map((im) => (im.id === "teia" ? novo(im) : im)) };
    await expect(montar({ doc, modelo: abnt.modelo })).rejects.toThrow(/version of the PDF is too high/);
    const pdf = await montarComOsPdfsNovos(doc, abnt.modelo, desenharNoNode, montar);
    // Um desenho, com a transparência dele.
    expect(imagens(pdf)).toBe(2);
  });

  it("sem nenhum, o PDF se monta uma vez só, com o trabalho como está", async () => {
    const vistos: Documento[] = [];
    await montarComOsPdfsNovos(prova, abnt.modelo, desenharNoNode, async (t) => void vistos.push(t.doc));
    expect(vistos).toEqual([prova]);
    expect(vistos[0]).toBe(prova);
  });

  it("os outros erros do motor passam adiante, sem uma segunda volta", async () => {
    let vezes = 0;
    await expect(montarComOsPdfsNovos(prova, abnt.modelo, desenharNoNode, async () => (vezes++, Promise.reject(new Error("outra coisa"))))).rejects.toThrow("outra coisa");
    expect(vezes).toBe(1);
  });
});

it("o mesmo PDF numa folha inteira e numa figura se desenha na largura da folha", async () => {
  const doc = comAFicha(ficha());
  const pedidas: (number | undefined)[] = [];
  const espiao: Desenhista = { pdf: async (_b, o) => (pedidas.push(o?.largura), undefined) };
  await comOsPdfsDesenhados({ ...doc, blocos: [...doc.blocos, { tipo: "figura", imagem: "ficha", largura: 20, titulo: [{ texto: "A ficha" }], fonte: [] } as Bloco] }, abnt.modelo, espiao);
  expect(pedidas).toEqual([2480]);
});

it("o link, o comando e o anexo que vêm dentro do PDF de uma figura não passam para o PDF do trabalho, e o texto dela, sim", async () => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const abrir = (dados: Uint8Array) => pdfjs.getDocument({ data: dados, verbosity: 0 }).promise;
  const imagem = figuraDeProva("com-link", "quatro-paginas.pdf", 245, 173, 4);
  const deFora = await abrir(deBase64(imagem.dados));
  // O arquivo os tem mesmo: sem isto, o teste não provaria nada.
  expect((await (await deFora.getPage(4)).getAnnotations()).length).toBeGreaterThan(0);
  expect(await deFora.getAttachments()).not.toBeNull();
  const prova = trabalhoDeTabelas(abnt, "do LaTeX", [{ tipo: "figura", imagem: "com-link", titulo: [{ texto: "O ajuste" }], fonte: [], fontePropria: true } as Figura]);
  const doc = { ...prova, imagens: [imagem] };
  const compilador = criarCompiladorDeTeste();
  mapearImagens(compilador, doc, process.cwd(), abnt.modelo);
  const pdf = await abrir(new Uint8Array(compilador.pdf({ mainFileContent: documentoParaTypstComLista(doc, abnt.modelo, { titulo: "Prova" }) })));
  expect(await pdf.getAttachments()).toBeNull();
  expect(await pdf.getJSActions()).toBeNull();
  const textos: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n);
    expect((await pagina.getAnnotations()).filter((a: { url?: string }) => a.url)).toEqual([]);
    textos.push(...(await pagina.getTextContent()).items.map((i) => ("str" in i ? i.str : "")));
  }
  expect(textos.join(" ")).toContain("min");
});
