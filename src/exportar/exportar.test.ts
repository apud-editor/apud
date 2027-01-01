// A janela Exportar e o PDF/A (6e), por dentro: a lista de formatos, o aviso do
// que sai simplificado, a preferência do último formato, o PDF em branco no
// lugar de um PDF usado como imagem e o PDF/A de verdade (o compilador do
// navegador, o mesmo do programa).

import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { createTypstCompiler, initOptions, loadFonts } from "@myriaddreamin/typst.ts";
import { carregarNorma, documentoDeProva, comoNaNorma, modeloComImagemDeFundo, naLista, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { trabalhoDeTeste } from "../../scripts/trabalho-de-teste";
import { nomeDoDocx, nomeDoMarkdown, nomeDoPdf, nomeDoPdfa, nomeDoZipDoMarkdown } from "../arquivos/armazenamento";
import { arquivosDasImagens } from "../conversor/elementos";
import { documentoParaTypstComLista as documentoParaTypst } from "../conversor/com-lista";
import { PADRAO_DO_PDFA, pdfNoPadrao } from "../conversor/padrao-do-pdf";
import { propriedadesDoPdf } from "../conversor/typst";
import type { Documento, Imagem } from "../documento/modelo";
import { aberturaDe, pecasDe, textoDe } from "../documento/lista";
import { comOTitulo } from "../documento/titulo-com-forma";
import { pdfDeProva } from "../pdf/pdf-de-prova";
import { avisosDoFormato, descricaoDoFormato, FORMATO_PADRAO, FORMATOS_DE_EXPORTACAO, FRASE_DO_PDFA } from "./formatos";
import { imagensEmPdfUsadas, PNG_EM_BRANCO, trabalhoParaPdfa } from "./pdfa";
import { CHAVE_DAS_CITACOES_DO_MARKDOWN, CHAVE_DO_FORMATO, CHAVE_DOS_ARQUIVOS_DO_MARKDOWN, gravarFormatoDeExportacao, gravarOpcoesDoMarkdown, lerFormatoDeExportacao, lerOpcoesDoMarkdown } from "./preferencia";

const abnt = carregarNorma("abnt.txt");

const emBase64 = (b: Uint8Array) => Buffer.from(b).toString("base64");
/** Um PDF de uma página, guardado como imagem do trabalho (a ficha que vem em PDF). */
const imagemEmPdf = (nome = "Ficha.pdf"): Imagem => ({ id: "ficha-em-pdf", formato: "pdf", dados: emBase64(pdfDeProva({ paginas: [[{ texto: "FICHA EM PDF", tamanho: 30 }]] })), largura: 210, altura: 297, nome });

/** O trabalho de teste, com a ficha catalográfica em PDF (como a biblioteca da faculdade manda). */
function trabalhoComFichaEmPdf(): Documento {
  const doc = structuredClone(trabalhoDeTeste().documento);
  const ficha = pecasDe(doc).find((b) => b.tipo === "fichaCatalografica");
  if (ficha?.tipo !== "fichaCatalografica") throw new Error("falta a ficha");
  const pdf = imagemEmPdf();
  ficha.imagem = pdf.id;
  doc.imagens = [...doc.imagens.filter((i) => i.id !== pdf.id), pdf];
  return doc;
}

describe("a Latin Modern na janela Exportar (R22)", () => {
  const aviso = "A Latin Modern só aparece no Word de quem a tem instalada. Nos outros, sai a Times New Roman.";
  const doc = trabalhoDeTeste().documento;
  it("avisa só no Word, e só com ela", () => {
    const com = carregarNorma("abnt.txt", { "Texto › fonte": "Latin Modern" }).modelo;
    expect(avisosDoFormato("docx", doc, com)).toContain(aviso);
    for (const f of ["pdf", "pdfa", "md"] as const) expect(avisosDoFormato(f, doc, com)).not.toContain(aviso);
    for (const outra of ["Times New Roman", "Arial", "Calibri", "Georgia"]) expect(avisosDoFormato("docx", doc, carregarNorma("abnt.txt", { "Texto › fonte": outra }).modelo)).not.toContain(aviso);
  });
  it("avisa também quando só a lista de referências a usa", () => {
    expect(avisosDoFormato("docx", doc, carregarNorma("abnt.txt", { "Lista de referências › fonte": "Latin Modern" }).modelo)).toContain(aviso);
  });
});

describe("a lista de formatos da janela Exportar", () => {
  it("tem o PDF, o PDF/A, o Word (6a-2) e o Markdown (6d), nesta ordem, sem frase de explicação em cada um (R6g, M-57)", () => {
    expect(FORMATOS_DE_EXPORTACAO.map((f) => [f.id, f.rotulo])).toEqual([
      ["pdf", "PDF"],
      ["pdfa", "PDF/A"],
      ["docx", "Word (.docx)"],
      ["md", "Markdown (.md)"],
    ]);
    expect(FORMATOS_DE_EXPORTACAO.every((f) => !("para" in f))).toBe(true);
    // A frase do "?" é a que o Francisco aprovou (ficha, seção 6).
    expect(FRASE_DO_PDFA).toBe("Um PDF feito para ser guardado por muitos anos. É o formato que os repositórios das universidades costumam pedir.");
    expect(FORMATO_PADRAO).toBe("pdf");
  });

  it("cada formato diz o que a espera mostra enquanto monta", () => {
    expect(descricaoDoFormato("pdf").montando).toBe("Montando o PDF…");
    expect(descricaoDoFormato("pdfa").montando).toBe("Montando o PDF/A…");
    expect(descricaoDoFormato("docx").montando).toBe("Montando o documento do Word…");
    expect(descricaoDoFormato("md").montando).toBe("Montando o Markdown…");
  });

  it("o PDF/A tem nome sugerido próprio, para não passar por cima do PDF", () => {
    expect(nomeDoPdf("Onde fica o sujeito?")).toBe("Onde fica o sujeito.pdf");
    expect(nomeDoPdfa("Onde fica o sujeito?")).toBe("Onde fica o sujeito (PDF-A).pdf");
    expect(nomeDoPdfa("???")).toBe("Trabalho sem título (PDF-A).pdf");
    expect(nomeDoDocx("Onde fica o sujeito?")).toBe("Onde fica o sujeito.docx");
    expect(nomeDoMarkdown("Onde fica o sujeito?")).toBe("Onde fica o sujeito.md");
    expect(nomeDoZipDoMarkdown("Onde fica o sujeito?")).toBe("Onde fica o sujeito.zip");
    expect(nomeDoMarkdown("???")).toBe("Trabalho sem título.md");
  });
});

describe("o último formato, nas preferências do programa", () => {
  const armazem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
  };

  it("sem escolha nenhuma, o PDF", () => {
    expect(lerFormatoDeExportacao(armazem())).toBe("pdf");
    expect(lerFormatoDeExportacao(null)).toBe("pdf");
  });
  it("lembra o que a pessoa escolheu", () => {
    const a = armazem();
    gravarFormatoDeExportacao("pdfa", a);
    expect(a.m.get(CHAVE_DO_FORMATO)).toBe("pdfa");
    expect(lerFormatoDeExportacao(a)).toBe("pdfa");
  });
  it("um formato guardado que o Apud não conhece (de uma versão de outro dia) volta ao PDF", () => {
    const a = armazem();
    a.setItem(CHAVE_DO_FORMATO, "docx-do-futuro");
    expect(lerFormatoDeExportacao(a)).toBe("pdf");
  });
  it("um computador que recusa guardar não derruba nada", () => {
    const recusa = { getItem: () => { throw new Error("não"); }, setItem: () => { throw new Error("não"); } };
    expect(lerFormatoDeExportacao(recusa)).toBe("pdf");
    expect(() => gravarFormatoDeExportacao("pdfa", recusa)).not.toThrow();
  });
});

describe("o que sai simplificado", () => {
  it("o PDF não tem nada a avisar, nem com imagem em PDF", () => {
    expect(avisosDoFormato("pdf", trabalhoComFichaEmPdf(), abnt.modelo)).toEqual([]);
  });

  it("o PDF/A de um trabalho sem imagem em PDF também não avisa nada", () => {
    expect(avisosDoFormato("pdfa", trabalhoDeTeste().documento, abnt.modelo)).toEqual([]);
    expect(avisosDoFormato("pdfa", naLista(documentoDeProva().documento, abnt.modelo), abnt.modelo)).toEqual([]);
  });

  it("o PDF/A (6b-1c) não avisa da imagem em PDF: ela sai desenhada numa imagem", () => {
    expect(avisosDoFormato("pdfa", trabalhoComFichaEmPdf(), abnt.modelo)).toEqual([]);
  });

  it("o Word (6b-2a) escreve a figura e a tabela: do documento de prova, avisa só do “(continua)” da tabela, que ele não escreve", () => {
    const avisos = avisosDoFormato("docx", naLista(documentoDeProva().documento, abnt.modelo), abnt.modelo);
    expect(avisos).toEqual(["No Word, a tabela que passa de página repete o cabeçalho, mas não escreve “(continua)”."]);
    // A linha das folhas vazias saiu: a capa, a folha de rosto e os resumos já saem.
    expect(avisos.join(" ")).not.toContain("folhas vazias no Word");
    // 6b-1a: o número das páginas e o cabeçalho já saem; sem Abertura nem figuras, nada a avisar.
    const semAbertura = { ...comoNaNorma(documentoDeProva().documento, abnt.modelo), blocos: [] };
    expect(avisosDoFormato("docx", semAbertura, abnt.modelo)).toEqual([]);
  });

  it("o Word não avisa das folhas prontas em PDF (6b-1c: saem desenhadas) nem das listas de ilustrações e de tabelas (6b-2a: saem)", () => {
    const comFicha = trabalhoComFichaEmPdf();
    const capa = pecasDe(comFicha).find((b) => b.tipo === "capa");
    if (capa?.tipo !== "capa") throw new Error("falta a capa");
    capa.pdf = "ficha-em-pdf";
    const avisos = avisosDoFormato("docx", comFicha, abnt.modelo);
    expect(avisos.join(" ")).not.toContain("PDF");
    // O trabalho de teste tem as listas de ilustrações e de tabelas, que saem desde a 6b-2a.
    expect(pecasDe(comFicha).some((b) => b.tipo === "listaDeIlustracoes")).toBe(true);
    expect(avisos.join(" ")).not.toContain("lista");
  });

  it("o Word (6b-1b) não avisa da logo em formato nenhum: a que ele não aceita sai desenhada (o SVG, desde a R27e-2)", () => {
    const doc = structuredClone(trabalhoDeTeste().documento);
    const capa = pecasDe(doc).find((b) => b.tipo === "capa");
    if (capa?.tipo !== "capa" || !capa.linhas) throw new Error("falta a capa");
    const peca = capa.linhas.find((p) => p.tipo === "logo");
    if (peca?.tipo !== "logo") throw new Error("falta a logo");
    expect(avisosDoFormato("docx", doc, abnt.modelo).some((a) => a.includes("logo"))).toBe(false);
    const svg: Imagem = { ...imagemEmPdf("Logo.svg"), id: "logo-em-svg", formato: "svg" };
    doc.imagens.push(svg);
    peca.imagem = svg.id;
    // 6b-1c: a logo em PDF ou em WEBP sai (desenhada ou passada para PNG).
    for (const formato of ["svg", "pdf", "webp"] as const) {
      svg.formato = formato;
      expect(avisosDoFormato("docx", doc, abnt.modelo).some((a) => a.includes("logo"))).toBe(false);
    }
  });

  it("o Word (6b-2a) não avisa da figura em formato nenhum: em SVG (R27e-2), PDF ou WEBP, ela sai desenhada", () => {
    const doc = structuredClone(naLista(documentoDeProva().documento, abnt.modelo));
    const figura = doc.blocos.find((b) => b.tipo === "figura");
    if (figura?.tipo !== "figura") throw new Error("falta a figura");
    expect(avisosDoFormato("docx", doc, abnt.modelo).some((a) => a.includes("SVG"))).toBe(false);
    const svg: Imagem = { ...imagemEmPdf("Fluxo.svg"), id: "fluxo-em-svg", formato: "svg" };
    doc.imagens.push(svg);
    figura.imagem = svg.id;
    for (const formato of ["svg", "pdf", "webp"] as const) {
      svg.formato = formato;
      expect(avisosDoFormato("docx", doc, abnt.modelo).some((a) => a.includes("SVG"))).toBe(false);
    }
  });

  it("o PDF/A diz, numa linha, que a figura em PDF sai como imagem, e só quando há uma, também numa parte (R27e-2)", () => {
    const LINHA = "As figuras em PDF saem como imagem, em alta resolução.";
    const doc = structuredClone(naLista(documentoDeProva().documento, abnt.modelo));
    expect(avisosDoFormato("pdfa", doc, abnt.modelo)).not.toContain(LINHA);
    const pdf: Imagem = { ...imagemEmPdf("grafico.pdf"), id: "grafico-em-pdf" };
    doc.imagens.push(pdf);
    // Guardada no trabalho, mas em figura nenhuma: não há o que dizer.
    expect(avisosDoFormato("pdfa", doc, abnt.modelo)).not.toContain(LINHA);
    const figura = doc.blocos.find((b) => b.tipo === "figura");
    if (figura?.tipo !== "figura") throw new Error("falta a figura");
    const antes = figura.imagem;
    figura.imagem = pdf.id;
    expect(avisosDoFormato("pdfa", doc, abnt.modelo)).toContain(LINHA);
    expect(avisosDoFormato("pdf", doc, abnt.modelo)).not.toContain(LINHA);
    figura.imagem = "";
    figura.partes = [{ imagem: antes ?? "" }, { imagem: pdf.id }];
    expect(avisosDoFormato("pdfa", doc, abnt.modelo)).toContain(LINHA);
  });

  it("o Word (6b-2a) avisa do “(continua)” só quando o modelo repete o título da tabela em cada página (ABNT, IBGE) e a tabela tem corpo", () => {
    const doc = structuredClone(naLista(documentoDeProva().documento, abnt.modelo));
    const apa = carregarNorma("apa.txt").modelo;
    expect(avisosDoFormato("docx", doc, apa).some((a) => a.includes("continua"))).toBe(false);
    for (const b of doc.blocos) if (b.tipo === "tabela") b.linhas = b.linhas.slice(0, b.cabecalho);
    expect(avisosDoFormato("docx", doc, abnt.modelo).some((a) => a.includes("continua"))).toBe(false);
  });

  it("o Word (6b-1a) avisa dos números das linhas do lado direito, que saem à esquerda, só quando o modelo os pede ali", () => {
    const doc = { ...naLista(documentoDeProva().documento, abnt.modelo), blocos: [] };
    const direito = carregarNorma("abnt.txt", { "Página › numeração das linhas": "sim", "Página › numeração das linhas, lado": "direito" }).modelo;
    const esquerdo = carregarNorma("abnt.txt", { "Página › numeração das linhas": "sim" }).modelo;
    expect(avisosDoFormato("docx", doc, direito)).toEqual(["No Word, os números das linhas ficam à esquerda: o Word não numera do lado direito."]);
    expect(avisosDoFormato("docx", doc, esquerdo)).toEqual([]);
    expect(avisosDoFormato("pdf", doc, direito)).toEqual([]);
  });

  it("o Word não avisa da imagem de fundo: em PDF (6b-1c) e em SVG (R27e-2), ela sai desenhada", () => {
    const doc = { ...naLista(documentoDeProva().documento, abnt.modelo), blocos: [] };
    const png = normaDoModeloDaPessoa(modeloComImagemDeFundo(), { "Página › imagem de fundo": "todas as páginas" }).modelo;
    expect(avisosDoFormato("docx", doc, png)).toEqual([]);
    const imagem = png.dadosDaInstituicao!.imagemDeFundo!;
    const noFormato = (m: typeof png, formato: "pdf" | "svg") => ({ ...m, dadosDaInstituicao: { ...m.dadosDaInstituicao, imagemDeFundo: { ...imagem, formato } } });
    expect(avisosDoFormato("docx", doc, noFormato(png, "pdf"))).toEqual([]);
    expect(avisosDoFormato("docx", doc, noFormato(png, "svg"))).toEqual([]);
  });

  it("um bloco que o conversor não conhece (um tipo novo) é avisado no PDF e no PDF/A, e some nos dois", () => {
    const doc = structuredClone(trabalhoDeTeste().documento);
    doc.blocos.push({ tipo: "bloco-de-depois-da-v2" } as unknown as Documento["blocos"][number]);
    const n = textoDe(doc).length;
    for (const formato of ["pdf", "pdfa"] as const) {
      const [aviso, ...mais] = avisosDoFormato(formato, doc, abnt.modelo);
      expect(aviso).toContain("“bloco-de-depois-da-v2”");
      expect(aviso).toContain(`o ${n}º do texto`);
      expect(aviso).toContain(formato === "pdfa" ? "no PDF/A" : "no PDF");
      expect(mais).toEqual([]);
    }
  });

  it("uma imagem em PDF que o trabalho não usa não conta", () => {
    const doc = structuredClone(trabalhoDeTeste().documento);
    doc.imagens.push(imagemEmPdf());
    expect(imagensEmPdfUsadas(doc, abnt.modelo)).toEqual([]);
    expect(avisosDoFormato("pdfa", doc, abnt.modelo)).toEqual([]);
  });

  it("duas imagens em PDF (a ficha e a logo): nada a avisar no PDF/A nem no Word (6b-1c)", () => {
    const doc = trabalhoComFichaEmPdf();
    const logo = pecasDe(doc).find((b) => b.tipo === "capa");
    if (logo?.tipo !== "capa" || !logo.linhas) throw new Error("falta a capa");
    const segunda = { ...imagemEmPdf("Logo.pdf"), id: "logo-em-pdf" };
    doc.imagens.push(segunda);
    const peca = logo.linhas.find((p) => p.tipo === "logo");
    if (peca?.tipo !== "logo") throw new Error("falta a logo");
    peca.imagem = segunda.id;
    expect(imagensEmPdfUsadas(doc, abnt.modelo)).toEqual(["Ficha.pdf", "Logo.pdf"]);
    expect(avisosDoFormato("pdfa", doc, abnt.modelo)).toEqual([]);
    expect(avisosDoFormato("docx", doc, abnt.modelo).join(" ")).not.toContain("PDF");
  });
});

describe("o PDF em branco no lugar de um PDF usado como imagem", () => {
  it("troca só as imagens em PDF, mantém o código e o tamanho, e deixa o resto como está", () => {
    const doc = trabalhoComFichaEmPdf();
    const t = trabalhoParaPdfa(doc, abnt.modelo);
    const antes = doc.imagens.find((i) => i.id === "ficha-em-pdf")!;
    const depois = t.doc.imagens.find((i) => i.id === "ficha-em-pdf")!;
    expect(t.imagensEmPdf).toEqual(["Ficha.pdf"]);
    expect(depois).toMatchObject({ formato: "png", dados: PNG_EM_BRANCO, largura: antes.largura, altura: antes.altura, nome: "Ficha.pdf" });
    expect(t.doc.imagens.filter((i) => i.id !== "ficha-em-pdf")).toEqual(doc.imagens.filter((i) => i.id !== "ficha-em-pdf"));
    // O trabalho de quem exporta não é mexido.
    expect(antes.formato).toBe("pdf");
    // Nenhum arquivo em PDF segue para o motor.
    expect(arquivosDasImagens(t.doc, t.modelo).some((a) => a.caminho.endsWith(".pdf"))).toBe(false);
    expect(arquivosDasImagens(doc, abnt.modelo).some((a) => a.caminho.endsWith(".pdf"))).toBe(true);
  });

  it("sem imagem em PDF, devolve o mesmo trabalho", () => {
    const doc = trabalhoDeTeste().documento;
    const t = trabalhoParaPdfa(doc, abnt.modelo);
    expect(t.doc).toBe(doc);
    expect(t.modelo).toBe(abnt.modelo);
    expect(t.imagensEmPdf).toEqual([]);
  });
});

describe("as propriedades do PDF", () => {
  const doc = trabalhoDeTeste().documento;

  // R27o-1, item 8: o nome do trabalho é cortado, e ia assim para o título do PDF.
  it("o PDF comum leva o título inteiro dos Dados, com a fórmula em texto; sem ele, o nome do trabalho", () => {
    const comprido = { ...doc, dados: comOTitulo({ ...doc.dados, subtitulo: "um estudo" }, "titulo", [{ texto: "Produção de hádrons estranhos em colisões de íons pesados utilizando o detector Centauro a " }, { formula: "\\sqrt{s_{NN}}=2{,}76" }]) };
    const [cabeca] = propriedadesDoPdf(comprido, { titulo: "Produção de hádrons" }).split("\n");
    expect(cabeca).toBe('#set document(title: "Produção de hádrons estranhos em colisões de íons pesados utilizando o detector Centauro a √(s_NN) = 2,76")');
    const semTitulo = { ...doc, dados: { ...doc.dados, titulo: "", subtitulo: undefined } };
    expect(propriedadesDoPdf(semTitulo, { titulo: "Meu trabalho" })).toBe('#set document(title: "Meu trabalho")');
    expect(propriedadesDoPdf(semTitulo, {})).toBe("");
    expect(documentoParaTypst(doc, abnt.modelo, { titulo: "Meu trabalho", csl: abnt.csl })).not.toContain("author:");
  });

  it("o PDF/A leva o título do trabalho (com o subtítulo) e os autores", () => {
    const com = { ...doc, dados: { ...doc.dados, titulo: "Onde fica o sujeito", subtitulo: "um estudo", autores: ["Ana Souza", "Rui Prado"] } };
    expect(propriedadesDoPdf(com, { titulo: "arquivo", paraPdfa: true })).toBe('#set document(title: "Onde fica o sujeito: um estudo", author: ("Ana Souza", "Rui Prado"))');
  });

  it("com um autor só, a lista leva a vírgula que o Typst pede; sem título nos Dados, vale o nome do trabalho", () => {
    const com = { ...doc, dados: { ...doc.dados, titulo: "", subtitulo: undefined, autores: ["Ana Souza"] } };
    expect(propriedadesDoPdf(com, { titulo: "Meu trabalho", paraPdfa: true })).toBe('#set document(title: "Meu trabalho", author: ("Ana Souza",))');
  });

  it("sem autor nenhum, não sai o campo", () => {
    const com = { ...doc, dados: { ...doc.dados, titulo: "Um título", subtitulo: undefined, autores: [] } };
    expect(propriedadesDoPdf(com, { paraPdfa: true })).toBe('#set document(title: "Um título")');
  });
});

describe("o PDF/A pelo compilador do navegador, com os trabalhos do Apud", () => {
  const compilador = createTypstCompiler();
  beforeAll(async () => {
    const fontes = readFontes();
    await compilador.init({
      getModule: () => ({ module_or_path: readFileSync("node_modules/@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm") }) as unknown as WebAssembly.Module,
      beforeBuild: [initOptions.disableDefaultFontAssets(), loadFonts(fontes)],
    });
  }, 60_000);

  const montar = (doc: Documento, modelo = abnt.modelo, mais: { paraPdfa?: boolean } = {}) => {
    const t = mais.paraPdfa ? trabalhoParaPdfa(doc, modelo) : { doc, modelo };
    const typst = documentoParaTypst(t.doc, t.modelo, { titulo: "Trabalho", csl: abnt.csl, ...mais });
    for (const a of arquivosDasImagens(t.doc, t.modelo)) compilador.mapShadow(a.caminho, a.dados);
    compilador.addSource("/trabalho.typ", typst);
    return pdfNoPadrao(compilador, "/trabalho.typ", PADRAO_DO_PDFA);
  };
  const texto = (pdf: Uint8Array) => Buffer.from(pdf).toString("latin1");

  it("o trabalho de teste inteiro sai em PDF/A-2b, com o título e a autora", () => {
    const doc = trabalhoDeTeste().documento;
    const r = montar(doc, abnt.modelo, { paraPdfa: true });
    expect(r.diagnostics).toBeUndefined();
    const t = texto(r.result!);
    expect(t).toMatch(/pdfaid:part>2</);
    expect(t).toContain(doc.dados.autores[0]);
    expect(t).toContain(doc.dados.titulo.slice(0, 20));
  }, 120_000);

  it("o documento de prova sai em PDF/A nas duas normas", () => {
    for (const arquivo of ["abnt.txt", "apa.txt"]) {
      const norma = carregarNorma(arquivo);
      const doc = comoNaNorma(documentoDeProva().documento, norma.modelo);
      const r = montar(doc, norma.modelo, { paraPdfa: true });
      expect(r.result, arquivo).toBeInstanceOf(Uint8Array);
    }
  }, 120_000);

  it("a ficha em PDF não passa no PDF/A como está, e passa com o PDF em branco no lugar (o que o Apud faz)", () => {
    const doc = trabalhoComFichaEmPdf();
    const sem = montar(doc, abnt.modelo);
    expect(sem.result).toBeFalsy();
    expect(JSON.stringify(sem.diagnostics)).toContain("embedding PDFs is currently not supported");
    const com = montar(doc, abnt.modelo, { paraPdfa: true });
    expect(com.diagnostics).toBeUndefined();
    expect(com.result).toBeInstanceOf(Uint8Array);
  }, 120_000);
});

function readFontes(): Uint8Array[] {
  return ["LiberationSerif-Regular.ttf", "LiberationSerif-Bold.ttf", "LiberationSerif-Italic.ttf", "LiberationSerif-BoldItalic.ttf", "LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf", "Carlito-Regular.ttf", "Carlito-Bold.ttf", "Gelasio-Regular.ttf"].map((n) => new Uint8Array(readFileSync(`public/fontes/${n}`)));
}

describe("as escolhas do Markdown, nas preferências do programa (6d)", () => {
  const guardado = () => {
    const dados = new Map<string, string>();
    return { dados, getItem: (k: string) => dados.get(k) ?? null, setItem: (k: string, v: string) => void dados.set(k, v) };
  };

  it("sem escolha nenhuma, o texto pronto e o .zip", () => {
    expect(lerOpcoesDoMarkdown(guardado())).toEqual({ citacoes: "pronto", arquivos: "zip" });
  });

  it("lembra o que a pessoa escolheu, fora do .apud", () => {
    const armazem = guardado();
    gravarOpcoesDoMarkdown({ citacoes: "pandoc", arquivos: "pasta" }, armazem);
    expect(armazem.dados.get(CHAVE_DAS_CITACOES_DO_MARKDOWN)).toBe("pandoc");
    expect(armazem.dados.get(CHAVE_DOS_ARQUIVOS_DO_MARKDOWN)).toBe("pasta");
    expect(lerOpcoesDoMarkdown(armazem)).toEqual({ citacoes: "pandoc", arquivos: "pasta" });
  });

  it("um valor que o Apud não conhece volta ao padrão, e um computador que recusa não derruba nada", () => {
    const armazem = guardado();
    armazem.dados.set(CHAVE_DAS_CITACOES_DO_MARKDOWN, "latex");
    armazem.dados.set(CHAVE_DOS_ARQUIVOS_DO_MARKDOWN, "nuvem");
    expect(lerOpcoesDoMarkdown(armazem)).toEqual({ citacoes: "pronto", arquivos: "zip" });
    const recusa = {
      getItem: () => {
        throw new Error("sem acesso");
      },
      setItem: () => {
        throw new Error("sem acesso");
      },
    };
    expect(lerOpcoesDoMarkdown(recusa)).toEqual({ citacoes: "pronto", arquivos: "zip" });
    expect(() => gravarOpcoesDoMarkdown({ citacoes: "pandoc", arquivos: "pasta" }, recusa)).not.toThrow();
  });
});

describe("o que sai simplificado no Markdown (6d)", () => {
  const SO_A_APARENCIA = "A aparência (margens, fonte, tamanho, entrelinha, recuos) e as páginas (número, cabeçalho, quebra de página, Espaço) não saem: o Markdown guarda a estrutura e o texto.";

  it("um trabalho sem Abertura, índice nem tabela avisa só da aparência e das páginas", () => {
    const sem = { ...naLista(documentoDeProva().documento, abnt.modelo), blocos: [] };
    expect(avisosDoFormato("md", sem, abnt.modelo)).toEqual([SO_A_APARENCIA]);
    // R26a: a página deitada é da folha, e o Markdown não tem folhas; no PDF e no Word, ela sai.
    const deitado: Documento = { ...sem, blocos: [...sem.blocos, { tipo: "paragrafo", trechos: [{ texto: "Dentro." }], deitada: true }] };
    expect(avisosDoFormato("md", deitado, abnt.modelo)).toEqual([SO_A_APARENCIA, "A página deitada não vai: o que está nela sai junto com o resto do texto."]);
    for (const f of ["pdf", "docx"] as const) expect(avisosDoFormato(f, deitado, abnt.modelo)).toEqual(avisosDoFormato(f, sem, abnt.modelo));
  });

  it("avisa das folhas da Abertura só quando o trabalho as tem, e diz que os dados ficam no alto", () => {
    const avisos = avisosDoFormato("md", trabalhoDeTeste().documento, abnt.modelo);
    expect(avisos[0]).toBe(SO_A_APARENCIA);
    expect(avisos.some((a) => a.includes("A capa, a folha de rosto, o sumário") && a.includes("ficam no alto do arquivo"))).toBe(true);
  });

  it("avisa do índice, das células juntadas, do cabeçalho de mais de uma linha e das latinas só quando o trabalho usa o recurso", () => {
    const doc = structuredClone(trabalhoDeTeste().documento);
    doc.blocos = [
      ...aberturaDe(doc),
      { tipo: "indice", lista: "todos" },
      { tipo: "tabela", titulo: [], fonte: [], linhas: [[[{ texto: "a" }], []], [[{ texto: "b" }], [{ texto: "c" }]]], cabecalho: 2, juncoes: [{ linha: 0, coluna: 0, linhas: 1, colunas: 2 }] },
    ];
    const avisos = avisosDoFormato("md", doc, abnt.modelo);
    expect(avisos).toContain("O índice remissivo não sai: ele depende das páginas.");
    expect(avisos).toContain("As células juntadas de uma tabela saem separadas: o Markdown não junta células.");
    expect(avisos.some((a) => a.startsWith("O cabeçalho de uma tabela com mais de uma linha"))).toBe(true);
    // As latinas só existem no sistema de notas com elas ligadas.
    expect(avisos.some((a) => a.includes("expressões latinas"))).toBe(false);
    const comLatinas = carregarNorma("abnt.txt", { "sistema de chamada": "notas", "expressões latinas": "só em notas de referência" });
    expect(avisosDoFormato("md", doc, comLatinas.modelo).some((a) => a.startsWith("As expressões latinas das notas (Ibid., Id.) saem por extenso"))).toBe(true);
  });

  it("um bloco que o conversor não conhece é avisado no Markdown, como no PDF e no Word", () => {
    const doc = structuredClone(trabalhoDeTeste().documento);
    doc.blocos = [...aberturaDe(doc), { tipo: "bloco-de-amanha" } as never];
    expect(avisosDoFormato("md", doc, abnt.modelo)).toContain("Um bloco do tipo “bloco-de-amanha” (o 1º do texto) não sai no Markdown: esta versão do programa ainda não sabe escrevê-lo.");
  });
});
