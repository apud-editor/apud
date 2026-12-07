// 3n-1a: a página por dentro. A numeração das linhas, o título da seção no
// cabeçalho, a imagem de fundo do modelo e o texto em duas colunas. Os testes
// leem o PDF que o Typst monta: o texto e o lugar de cada pedaço, e as
// imagens de cada página.

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { carregarNorma, comoNaNorma, documentoDeProva, mapearImagens, modeloComImagemDeFundo, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import { notasForaDoFlutuante } from "./typst";
import { explicacaoDaLinha } from "../editor/exemplos-do-painel";
import { readFileSync } from "node:fs";
import { lerArquivo } from "../arquivos/formato";
import { normaDoTrabalho } from "../modelos/norma";
import { estilosEmbutidos } from "../modelos/embutidos";
import type { Documento } from "../documento/modelo";
import type { ModeloResolvido } from "../modelos/tipos";
import type { Pdfjs } from "../pdf/leitor";

const raiz = join(import.meta.dirname, "..", "..");
const compilador = NodeCompiler.create({ workspace: raiz, fontArgs: [{ fontPaths: [join(raiz, "public", "fontes")] }] });
const carregarPdfjs = () => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>;

/** A largura da folha A4, em pontos. */
const LARGURA_A4 = 595.28;
/** 1 cm em pontos. */
const CM = 72 / 2.54;

interface Pedaco {
  texto: string;
  /** Da esquerda da folha, em pontos. */
  x: number;
  /** Do alto da folha, em pontos. */
  y: number;
  /** Onde o pedaço acaba, da esquerda da folha. */
  fim: number;
}
interface PaginaDoPdf {
  pedacos: Pedaco[];
  /** Quantas imagens a página desenha. */
  imagens: number;
}

/** As páginas do PDF, e onde o texto começa (a página da marca `<apud-texto>`, contando de 0). */
type Pdf = PaginaDoPdf[] & { inicio: number };

/** O código do documento de prova, como num trabalho começado na norma. */
function montar(arquivo: string, ajustes: Record<string, string> = {}, mudar: (d: Documento) => Documento = (d) => d, tudoDaAbertura = false) {
  const n = carregarNorma(arquivo, ajustes);
  const prova = mudar(documentoDeProva().documento);
  const doc = tudoDaAbertura ? prova : comoNaNorma(prova, n.modelo);
  return { doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Documento de prova", csl: n.csl }) };
}

/** O documento de prova num modelo da pessoa feito da ABNT, com a imagem de fundo (o papel timbrado). */
function comImagemDeFundo(ajustes: Record<string, string>) {
  const n = normaDoModeloDaPessoa(modeloComImagemDeFundo(), ajustes);
  const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
  return { doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Documento de prova", csl: n.csl }) };
}

/** O PDF, página por página: os pedaços de texto (com o lugar) e quantas imagens cada uma desenha. */
async function lerPdf({ doc, modelo, typst }: { doc: Documento; modelo: ModeloResolvido; typst: string }): Promise<Pdf> {
  mapearImagens(compilador, doc, process.cwd(), modelo);
  // Uma sonda invisível logo depois da marca do texto diz a folha em que o texto começa.
  const marca = `#metadata("texto") <apud-texto>`;
  const comSonda = typst.replace(marca, `${marca}\n#context [#metadata(here().page()) <inicio-do-texto>]`);
  const inicio = (compilador.query({ mainFileContent: comSonda }, { selector: "<inicio-do-texto>" })[0]?.value as number | undefined) ?? 0;
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) {
    r.printDiagnostics();
    throw new Error("o Typst não compilou");
  }
  const pdfjs = await carregarPdfjs();
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(compilador.pdf(r.result)) }).promise;
  const paginas: PaginaDoPdf[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const pagina = await pdf.getPage(i);
    const altura = pagina.view[3];
    const { items } = await pagina.getTextContent();
    const pedacos = items.flatMap((it) => ("str" in it && it.str.trim() ? [{ texto: it.str, x: it.transform[4], y: altura - it.transform[5], fim: it.transform[4] + it.width }] : []));
    const { fnArray } = await pagina.getOperatorList();
    paginas.push({ pedacos, imagens: fnArray.filter((f) => f === pdfjs.OPS.paintImageXObject).length });
  }
  return Object.assign(paginas, { inicio: inicio - 1 });
}

/**
 * As linhas da página: o pdfjs parte a linha em pedaços ("1", " ", "INTRODUÇÃO"),
 * e aqui eles se juntam pela altura, da esquerda para a direita.
 */
function linhas(p: PaginaDoPdf): Pedaco[] {
  const porAltura = new Map<number, Pedaco[]>();
  for (const x of p.pedacos) {
    const chave = [...porAltura.keys()].find((y) => Math.abs(y - x.y) < 1.5) ?? x.y;
    porAltura.set(chave, [...(porAltura.get(chave) ?? []), x]);
  }
  return [...porAltura.entries()]
    .sort(([a], [b]) => a - b)
    .map(([y, ps]) => {
      const ordem = ps.sort((a, b) => a.x - b.x);
      return { texto: ordem.map((x) => x.texto).join(" ").replace(/\s+/g, " ").trim(), x: ordem[0].x, y, fim: Math.max(...ordem.map((x) => x.fim)) };
    });
}
/** O texto de uma página, numa linha só. */
const textoDa = (p: PaginaDoPdf) => linhas(p).map((x) => x.texto).join(" ");
/** A linha que começa com o texto, na página. */
const linhaQueComeca = (p: PaginaDoPdf, comeco: string) => linhas(p).find((x) => x.texto.startsWith(comeco));
/** A primeira página do texto. */
const inicioDoTexto = (pdf: Pdf) => pdf.inicio;
/** A linha mais alta da página (o cabeçalho). */
const linhaDoAlto = (p: PaginaDoPdf) => linhas(p)[0].texto;

describe("a numeração das linhas (3n-1a, ideia 4)", () => {
  it("desligada (o valor de todos os modelos), o código não muda", () => {
    expect(montar("abnt.txt").typst).not.toContain("par.line");
  });

  it("recomeça a cada página, do lado direito, só do texto em diante; as notas e o filete delas ficam sem número", async () => {
    const paginas = await lerPdf(montar("abnt.txt", { "Página › numeração das linhas": "sim", "Página › numeração das linhas, contagem": "a cada página", "Página › numeração das linhas, lado": "direito" }));
    const inicio = inicioDoTexto(paginas);
    expect(inicio).toBeGreaterThan(0);
    // O número da linha: só algarismos, à direita da mancha (a margem direita da ABNT é de 2 cm).
    const numeros = (p: PaginaDoPdf) => p.pedacos.filter((x) => /^\d+$/.test(x.texto.trim()) && x.x > LARGURA_A4 - 2 * CM && x.y > 3 * CM);
    for (const p of paginas.slice(0, inicio)) expect(numeros(p)).toEqual([]);
    for (const p of paginas.slice(inicio)) {
      const n = numeros(p).sort((a, b) => a.y - b.y);
      expect(n.map((x) => Number(x.texto))).toEqual(n.map((_, i) => i + 1));
    }
    // A primeira página do texto tem a nota 1. O filete fica uns 8 pt acima do texto da
    // nota; sem a regra do filete, o Typst punha nele um número a mais.
    const comNota = paginas[inicio + 1];
    const nota = linhas(comNota).find((x) => x.texto.includes("As atividades descritas"))!;
    expect(nota).toBeDefined();
    expect(Math.max(...numeros(comNota).map((x) => x.y))).toBeLessThan(nota.y - 12);
  });

  it("contínua, do lado esquerdo: a contagem segue de uma página para a outra", async () => {
    const paginas = await lerPdf(montar("abnt.txt", { "Página › numeração das linhas": "sim" }));
    const inicio = inicioDoTexto(paginas);
    const numeros = (p: PaginaDoPdf) =>
      p.pedacos
        .filter((x) => /^\d+$/.test(x.texto.trim()) && x.x < 3 * CM - 5)
        .sort((a, b) => a.y - b.y)
        .map((x) => Number(x.texto));
    const primeira = numeros(paginas[inicio]);
    const segunda = numeros(paginas[inicio + 1]);
    expect(primeira[0]).toBe(1);
    expect(segunda[0]).toBe(primeira[primeira.length - 1] + 1);
  });
});

describe("o título da seção no cabeçalho (3n-1a, ideia 21)", () => {
  it("desligado (o valor de todos os modelos), o cabeçalho não procura os títulos", () => {
    expect(montar("apa.txt", { "Página › Cabeçalho › título curto": "sempre" }).typst).not.toContain("apud-secao");
  });

  it("depois do título curto: na Abertura, só ele; no texto, o capítulo em que a página está, ou o que começa nela", async () => {
    const paginas = await lerPdf(montar("apa.txt", { "Página › Cabeçalho › título curto": "sempre", "Página › Cabeçalho › título da seção": "sim" }));
    const inicio = inicioDoTexto(paginas);
    const curto = "O ACOLHIMENTO EM SAÚDE MENTAL";
    for (const p of paginas.slice(0, inicio)) expect(linhaDoAlto(p)).toMatch(new RegExp(`^${curto} \\d+$`));
    // Na página da Introdução começa também o Desenvolvimento: vale o último que começa na página.
    expect(linhaDoAlto(paginas[inicio])).toMatch(new RegExp(`^${curto} – DESENVOLVIMENTO \\d+$`));
    const referencias = paginas.findIndex((p) => linhas(p).some((x) => x.texto === "Referências"));
    expect(linhaDoAlto(paginas[referencias])).toMatch(/– REFERÊNCIAS \d+$/);
    expect(linhaDoAlto(paginas[paginas.length - 1])).toMatch(/– REFERÊNCIAS \d+$/);
  });
});

describe("a imagem de fundo do modelo (3n-1a, ideia 25)", () => {
  /** As imagens de cada página a mais que no mesmo trabalho sem a imagem de fundo (a figura do texto também é uma imagem). */
  async function fundos(ajustes: Record<string, string>) {
    const sem = await lerPdf(comImagemDeFundo({ ...ajustes, "Página › imagem de fundo": "em nenhuma página" }));
    const com = await lerPdf(comImagemDeFundo(ajustes));
    expect(com.length).toBe(sem.length);
    return { inicio: inicioDoTexto(com), por: com.map((p, i) => p.imagens - sem[i].imagens) };
  }

  it("em nenhuma página (o valor de todos os modelos), o fundo não sai, mesmo com a imagem no modelo", () => {
    expect(comImagemDeFundo({}).typst).not.toContain("background:");
  });

  it("sem a imagem no modelo, a regra não faz nada", () => {
    expect(montar("abnt.txt", { "Página › imagem de fundo": "todas as páginas" }).typst).not.toContain("background:");
  });

  it("em todas as páginas, só na capa ou só nas páginas do texto", async () => {
    const todas = await fundos({ "Página › imagem de fundo": "todas as páginas" });
    expect(todas.por.every((n) => n === 1)).toBe(true);
    const capa = await fundos({ "Página › imagem de fundo": "só a capa" });
    expect(capa.por).toEqual(capa.por.map((_, i) => (i === 0 ? 1 : 0)));
    const texto = await fundos({ "Página › imagem de fundo": "só as páginas do texto" });
    expect(texto.inicio).toBeGreaterThan(0);
    expect(texto.por).toEqual(texto.por.map((_, i) => (i >= texto.inicio ? 1 : 0)));
  });

  it("dentro das margens, em frente e verso: as margens trocam de lado no verso", () => {
    const { typst } = comImagemDeFundo({ "Página › imagem de fundo": "todas as páginas", "Página › imagem de fundo, tamanho": "dentro das margens", "Página › impressão": "frente e verso" });
    expect(typst).toMatch(/if calc\.odd\(here\(\)\.page\(\)\) \{ pad\(left: 3cm, right: 2cm, top: 3cm, bottom: 2cm, image\(/);
    expect(typst).toMatch(/\} else \{ pad\(left: 2cm, right: 3cm, top: 3cm, bottom: 2cm, image\(/);
  });
});

describe("a frase do Painel na imagem de fundo", () => {
  it("avisa só quando a regra pede a imagem e o modelo não tem nenhuma", () => {
    const abnt = carregarNorma("abnt.txt").modelo;
    const comFundo = normaDoModeloDaPessoa(modeloComImagemDeFundo()).modelo;
    const aviso = "Este modelo não tem imagem de fundo: ponha uma no Editor de modelo, em Instituição e logo.";
    expect(explicacaoDaLinha(abnt, "pagina", "imagem de fundo", "todas as páginas")).toBe(aviso);
    expect(explicacaoDaLinha(abnt, "pagina", "imagem de fundo", "em nenhuma página")).toBeUndefined();
    expect(explicacaoDaLinha(comFundo, "pagina", "imagem de fundo", "só a capa")).toBeUndefined();
  });
});

describe("o texto em duas colunas (3n-1a, ideia 36)", () => {
  /** O documento de prova como artigo, só com a página de título no alto do texto; a figura e a tabela com "duasColunas", se pedir. */
  const artigo = (duas: boolean) => (d: Documento): Documento => ({
    ...d,
    dados: { ...d.dados, tipo: "artigo" },
    abertura: { ...d.abertura, blocos: d.abertura.blocos.filter((b) => b.tipo === "paginaDeTitulo") },
    blocos: d.blocos.map((b) => (duas && (b.tipo === "figura" || b.tipo === "tabela") ? { ...b, duasColunas: true as const } : b)),
  });
  const noAlto = { "Abertura › Página de título › ocupa uma página própria": "não" };

  it("com uma coluna (o valor de todos os modelos), a figura e a tabela marcadas saem como as outras", () => {
    expect(montar("abnt.txt", noAlto, artigo(true), true).typst).toBe(montar("abnt.txt", noAlto, artigo(false), true).typst);
  });

  it("a página de título fica no alto, em largura cheia, com a nota da afiliação no pé; o texto corre em duas colunas logo abaixo", async () => {
    const montado = montar("abnt.txt", { ...noAlto, "Página › colunas": "duas" }, artigo(true), true);
    expect(montado.typst).toContain("#set columns(gutter: 0.8cm)");
    const [primeira] = await lerPdf(montado);
    const titulo = linhaQueComeca(primeira, "O acolhimento em saúde mental")!;
    // Os dois capítulos ficam na mesma altura, cada um numa coluna: um pedaço de cada.
    const introducao = primeira.pedacos.find((x) => x.texto.trim() === "INTRODUÇÃO")!;
    const desenvolvimento = primeira.pedacos.find((x) => x.texto.trim() === "DESENVOLVIMENTO")!;
    // O título por cima das duas colunas, e os dois capítulos lado a lado, na mesma página.
    expect(titulo.y).toBeLessThan(introducao.y);
    expect(introducao.x).toBeLessThan(LARGURA_A4 / 2);
    expect(desenvolvimento.x).toBeGreaterThan(LARGURA_A4 / 2);
    // O Typst perde a nota de dentro do bloco de largura cheia: ela sai escondida no fluxo, e aparece no pé.
    expect(textoDa(primeira)).toContain("Psicologia, Universidade do Vale do Itajaí");
  });

  it("a figura e a tabela marcadas ocupam as duas colunas; as outras ficam na coluna", async () => {
    const duas = await lerPdf(montar("abnt.txt", { ...noAlto, "Página › colunas": "duas" }, artigo(true), true));
    const numa = await lerPdf(montar("abnt.txt", { ...noAlto, "Página › colunas": "duas" }, artigo(false), true));
    // O título da tabela não é justificado e vem num pedaço só (a linha, em duas colunas, juntaria as duas colunas).
    const titulo = (paginas: PaginaDoPdf[], comeco: string) => paginas.flatMap((p) => p.pedacos).find((x) => x.texto.startsWith(comeco))!;
    // O título da tabela fica centralizado sobre ela: na largura cheia, no meio da mancha (entre as
    // margens de 3 e de 2 cm); na coluna, no meio da coluna da esquerda (0,8 cm entre as colunas).
    const centro = (x: Pedaco) => (x.x + x.fim) / 2;
    const esquerda = 3 * CM;
    const direita = LARGURA_A4 - 2 * CM;
    const coluna = (direita - esquerda - 0.8 * CM) / 2;
    expect(centro(titulo(duas, "Tabela 1"))).toBeCloseTo((esquerda + direita) / 2, 0);
    expect(centro(titulo(numa, "Tabela 1"))).toBeCloseTo(esquerda + coluna / 2, 0);
    // A figura e a tabela marcadas flutuam (no alto ou no pé da página), por cima das duas colunas.
    const codigo = montar("abnt.txt", { ...noAlto, "Página › colunas": "duas" }, artigo(true), true).typst;
    expect(codigo.match(/#place\(auto, scope: "parent", float: true, clearance: [^)]+\)\[/g)).toHaveLength(2);
  });

  it("depois de uma Abertura que fecha a folha (o TCC), as colunas começam na página seguinte, sem página vazia", async () => {
    const uma = await lerPdf(montar("abnt.txt"));
    const duas = await lerPdf(montar("abnt.txt", { "Página › colunas": "duas" }));
    expect(inicioDoTexto(duas)).toBe(inicioDoTexto(uma));
    const typst = montar("abnt.txt", { "Página › colunas": "duas" }).typst;
    expect(typst).toMatch(/#pagebreak\(\)\n\n?#set page\(columns: 2\)\n#set columns\(gutter: 0\.8cm\)\n/);
    expect(typst).not.toContain('place(top, scope: "parent"');
  });
});

describe("as notas que saem do bloco de largura cheia (notasForaDoFlutuante)", () => {
  it("a nota com rótulo, a sem rótulo e a marca de outra nota", () => {
    let n = 0;
    const { dentro, fora } = notasForaDoFlutuante(
      'Ana#footnote(numbering: (..n) => "*")[Psicologia\\, Univali \\[SC\\]]<af-1> e Bia#footnote(<af-1>, numbering: (..n) => "*"), "título"#footnote[Uma nota com #emph[ênfase].] fim',
      () => `novo-${++n}`,
    );
    expect(dentro).toBe('Ana#footnote(<af-1>, numbering: (..n) => "*") e Bia#footnote(<af-1>, numbering: (..n) => "*"), "título"#footnote(<novo-1>) fim');
    expect(fora).toEqual(['#footnote(numbering: (..n) => "*")[Psicologia\\, Univali \\[SC\\]]<af-1>', "#footnote[Uma nota com #emph[ênfase].]<novo-1>"]);
  });

  it("sem nota, a parte fica como está", () => {
    expect(notasForaDoFlutuante("#align(center)[Título]", () => "x")).toEqual({ dentro: "#align(center)[Título]", fora: [] });
  });
});

describe("o exemplo para conferir no Windows (testes/exemplos/artigo-em-duas-colunas.apud)", () => {
  it("abre, com as duas colunas escolhidas no trabalho e a figura e a tabela marcadas, e o PDF sai em duas colunas", () => {
    const lido = lerArquivo(readFileSync(join(raiz, "testes", "exemplos", "artigo-em-duas-colunas.apud"), "utf8"));
    if (!lido.ok) throw new Error(lido.erro);
    const t = lido.trabalho;
    expect(t.documento.blocos.filter((b) => (b.tipo === "figura" || b.tipo === "tabela") && b.duasColunas)).toHaveLength(2);
    const n = normaDoTrabalho(t.modelo, estilosEmbutidos(), t.ajustes[t.modelo.identificacao.nome] ?? {});
    const codigo = documentoParaTypst(t.documento, n.modelo, { titulo: t.nome, csl: n.csl });
    expect(codigo).toContain("#set page(columns: 2)");
    expect(codigo.match(/#place\(auto, scope: "parent", float: true/g)).toHaveLength(2);
  });
});
