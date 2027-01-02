// Ler o PDF que o Typst monta, nos testes do conversor (3n-1a e 3n-1b): o texto
// e o lugar de cada pedaço, e as imagens de cada página. Só para os testes.

import type { DocumentoDeAntes } from "../src/forma/abertura-na-lista";
import type { Documento } from "../src/documento/modelo";
import { join } from "node:path";
import { criarCompiladorDeTeste, lugaresNoCompilador } from "./compilador-de-teste";
import { carregarNorma, comoNaNorma, documentoDeProva, mapearImagens, naLista, modeloComImagemDeFundo, modeloDaPessoaCom, normaDoModeloDaPessoa } from "./prova-lib";
import { documentoParaTypstComLista as documentoParaTypst } from "../src/conversor/com-lista";
import { comOsLugares } from "../src/conversor/lugar-das-figuras";
import type { ModeloResolvido } from "../src/modelos/tipos";
import type { Pdfjs } from "../src/pdf/leitor";

export const raiz = join(import.meta.dirname, "..");
export const compilador = criarCompiladorDeTeste(raiz);
const carregarPdfjs = () => import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Pdfjs>;

/** A largura da folha A4, em pontos. */
export const LARGURA_A4 = 595.28;
/** 1 cm em pontos. */
export const CM = 72 / 2.54;

export interface Pedaco {
  texto: string;
  /** Da esquerda da folha, em pontos. */
  x: number;
  /** Do alto da folha, em pontos. */
  y: number;
  /** Onde o pedaço acaba, da esquerda da folha. */
  fim: number;
  /** O tamanho da letra, em pontos (3n-2c); na linha, o maior dos pedaços. */
  tamanho: number;
}
export interface PaginaDoPdf {
  pedacos: Pedaco[];
  /** Quantas imagens a página desenha. */
  imagens: number;
  /** Onde cada imagem está, da esquerda e do alto da folha, em pontos (R27o-4). */
  lugaresDasImagens: { x: number; y: number; largura: number; altura: number }[];
  /** O tamanho da folha, em pontos. */
  largura: number;
  altura: number;
}

/** As páginas do PDF, e onde o texto começa (a página da marca `<apud-texto>`, contando de 0). */
export type Pdf = PaginaDoPdf[] & { inicio: number };

/** O código do documento de prova, como num trabalho começado na norma. */
export function montar(arquivo: string, ajustes: Record<string, string> = {}, mudar: (d: DocumentoDeAntes) => DocumentoDeAntes = (d) => d, tudoDaAbertura = false) {
  const prova = mudar(documentoDeProva().documento);
  // 3n-3a: a norma no idioma do trabalho (em português, a de sempre).
  const n = carregarNorma(arquivo, ajustes, prova.dados.idioma);
  const doc = tudoDaAbertura ? naLista(prova, n.modelo) : comoNaNorma(prova, n.modelo);
  return { doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Documento de prova", csl: n.csl }) };
}

/** 3n-2a: o documento de prova num modelo da pessoa feito de uma norma, com regras próprias. */
export function montarNoModeloDaPessoa(
  base: string,
  regras: [elemento: string, propriedade: string, valor: string][],
  mudar: (d: DocumentoDeAntes) => DocumentoDeAntes = (d) => d,
  ajustes: Record<string, string> = {},
) {
  const n = normaDoModeloDaPessoa(modeloDaPessoaCom(base, "Modelo da faculdade", regras), ajustes);
  const doc = comoNaNorma(mudar(documentoDeProva().documento), n.modelo);
  return { doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Documento de prova", csl: n.csl }) };
}

/** O documento de prova num modelo da pessoa feito da ABNT, com a imagem de fundo (o papel timbrado). */
export function comImagemDeFundo(ajustes: Record<string, string>) {
  const n = normaDoModeloDaPessoa(modeloComImagemDeFundo(), ajustes);
  const doc = comoNaNorma(documentoDeProva().documento, n.modelo);
  return { doc, modelo: n.modelo, typst: documentoParaTypst(doc, n.modelo, { titulo: "Documento de prova", csl: n.csl }) };
}

/** O PDF, página por página: os pedaços de texto (com o lugar) e quantas imagens cada uma desenha. */
export async function lerPdf({ doc, modelo, typst: semOsLugares }: { doc: Documento; modelo: ModeloResolvido; typst: string }): Promise<Pdf> {
  mapearImagens(compilador, doc, process.cwd(), modelo);
  const typst = comOsLugares(semOsLugares, (t) => lugaresNoCompilador(compilador, t));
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
    const pedacos = items.flatMap((it) => ("str" in it && it.str.trim() ? [{ texto: it.str, x: it.transform[4], y: altura - it.transform[5], fim: it.transform[4] + it.width, tamanho: Math.hypot(it.transform[2], it.transform[3]) }] : []));
    const { fnArray, argsArray } = await pagina.getOperatorList();
    // A imagem é um quadrado de 1 por 1, levado ao lugar dela pelas transformações que valem na hora.
    let m = [1, 0, 0, 1, 0, 0];
    const guardadas: number[][] = [];
    const lugaresDasImagens: PaginaDoPdf["lugaresDasImagens"] = [];
    fnArray.forEach((f, k) => {
      if (f === pdfjs.OPS.save) guardadas.push(m);
      else if (f === pdfjs.OPS.restore) m = guardadas.pop() ?? m;
      else if (f === pdfjs.OPS.transform) {
        const [a, b, c, d, e, g] = argsArray[k] as number[];
        m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * g + m[4], m[1] * e + m[3] * g + m[5]];
      } else if (f === pdfjs.OPS.paintImageXObject) lugaresDasImagens.push({ x: m[4], y: altura - Math.max(m[5], m[5] + m[3]), largura: Math.abs(m[0]), altura: Math.abs(m[3]) });
    });
    paginas.push({ pedacos, imagens: fnArray.filter((f) => f === pdfjs.OPS.paintImageXObject).length, lugaresDasImagens, largura: pagina.view[2], altura });
  }
  return Object.assign(paginas, { inicio: inicio - 1 });
}

/**
 * As linhas da página: o pdfjs parte a linha em pedaços ("1", " ", "INTRODUÇÃO"),
 * e aqui eles se juntam pela altura, da esquerda para a direita.
 */
export function linhas(p: PaginaDoPdf): Pedaco[] {
  const porAltura = new Map<number, Pedaco[]>();
  for (const x of p.pedacos) {
    const chave = [...porAltura.keys()].find((y) => Math.abs(y - x.y) < 1.5) ?? x.y;
    porAltura.set(chave, [...(porAltura.get(chave) ?? []), x]);
  }
  return [...porAltura.entries()]
    .sort(([a], [b]) => a - b)
    .map(([y, ps]) => {
      const ordem = ps.sort((a, b) => a.x - b.x);
      return { texto: ordem.map((x) => x.texto).join(" ").replace(/\s+/g, " ").trim(), x: ordem[0].x, y, fim: Math.max(...ordem.map((x) => x.fim)), tamanho: Math.max(...ordem.map((x) => x.tamanho)) };
    });
}
/** O texto de uma página, numa linha só. */
export const textoDa = (p: PaginaDoPdf) => linhas(p).map((x) => x.texto).join(" ");
/** A linha que começa com o texto, na página. */
export const linhaQueComeca = (p: PaginaDoPdf, comeco: string) => linhas(p).find((x) => x.texto.startsWith(comeco));
/** A primeira página do texto. */
export const inicioDoTexto = (pdf: Pdf) => pdf.inicio;
/** A linha mais alta da página (o cabeçalho). */
export const linhaDoAlto = (p: PaginaDoPdf) => linhas(p)[0].texto;

