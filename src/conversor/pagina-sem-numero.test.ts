// A página sem número e as linhas numeradas desde o título (R27o-8, itens 59 e 60), no PDF e no Word.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { CM, inicioDoTexto, lerPdf, linhaDoAlto, linhas, montar, type PaginaDoPdf } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { comAbertura, comTexto } from "../documento/lista";
import { documentoVazio, type Bloco, type BlocoDaAbertura, type BlocoNaAbertura, type Documento } from "../documento/modelo";
import { avisoDaLinha, explicacaoDaLinha, explicacaoDaSecao } from "../editor/exemplos-do-painel";
import { documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista } from "./com-lista";

const SEM = { "Página › Número da página › posição": "nenhum" };
const DESDE_O_TITULO = { "Página › numeração das linhas": "sim", "Página › numeração das linhas, começa": "na primeira página" };
const frase = "Uma frase do texto que se repete para encher a linha e passar para a outra. ".repeat(5);
const TEXTO: Bloco[] = [{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Introdução" }] }, { tipo: "paragrafo", trechos: [{ texto: frase }] }];
const ABERTURA = [{ tipo: "paginaDeTitulo" }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [[{ texto: `Objetivo. ${frase}` }], [{ texto: "Métodos." }]], palavrasChave: ["cuidado"] }] as BlocoDaAbertura[];

function trabalho(tipo: "artigo" | "tcc", abertura: BlocoDaAbertura[], texto = TEXTO, comQuebras = tipo === "tcc"): Documento {
  const base = documentoVazio();
  return comAbertura(comTexto({ ...base, dados: { ...base.dados, tipo, titulo: "O cuidado na escola", tituloCurto: "O cuidado", autores: ["Maria da Silva"] } }, texto), comQuebras ? abertura.flatMap((b): BlocoNaAbertura[] => [b, { tipo: "quebra" }]) : abertura);
}
type Norma = ReturnType<typeof carregarNorma>;
const pdf = (doc: Documento, n: Norma) => lerPdf({ doc, modelo: n.modelo, typst: documentoParaTypstComLista(doc, n.modelo, { titulo: "O cuidado", csl: n.csl }) });
async function word(doc: Documento, n: Norma) {
  const arquivos = unzipSync(await documentoParaWordComLista(doc, n.modelo, { csl: n.csl }));
  const documento = strFromU8(arquivos["word/document.xml"]);
  return {
    documento,
    secoes: (documento.match(/<w:sectPr[ >][\s\S]*?<\/w:sectPr>/g) ?? []).map((s) => /<w:lnNumType[^>]*>/.exec(s)?.[0]),
    daPagina: Object.entries(arquivos).filter(([nome]) => /^word\/(header|footer)\d+\.xml$/.test(nome)).map(([, b]) => strFromU8(b)),
  };
}
/** Os números que ficam na margem de cima ou na de baixo. */
const naMargem = (p: PaginaDoPdf) => p.pedacos.filter((x) => /^([0-9]+|[ivxlc]+)$/i.test(x.texto.trim()) && (x.y < 2.4 * CM || x.y > p.altura - 2 * CM)).map((x) => x.texto);
/** Os números das linhas, à esquerda do texto. */
const dasLinhas = (p: PaginaDoPdf, margem = 3 * CM) => p.pedacos.filter((x) => /^\d+$/.test(x.texto.trim()) && x.x < margem - 5).sort((a, b) => a.y - b.y);

describe("a página sem número", () => {
  const casos: [string, string, Record<string, string>][] = [
    ["na ABNT", "abnt.txt", {}],
    ["na APA", "apa.txt", {}],
    ["em frente e verso", "abnt.txt", { "Página › impressão": "frente e verso" }],
    ["com o número desde a folha de rosto, em romanos", "abnt.txt", { "Página › Número da página › mostrar desde": "primeira página contada", "Página › Número da página › Antes do texto › algarismos": "romanos minúsculos" }],
  ];
  it.each(casos)("%s, nenhuma página leva número, e o texto fica no mesmo lugar", async (_, arquivo, ajustes) => {
    const [com, sem] = [await lerPdf(montar(arquivo, ajustes)), await lerPdf(montar(arquivo, { ...ajustes, ...SEM }))];
    expect(com.flatMap(naMargem).length).toBeGreaterThan(0);
    expect(sem.flatMap(naMargem)).toEqual([]);
    expect(sem.length).toBe(com.length);
    const miolo = (ps: PaginaDoPdf[]) => ps.map((p) => p.pedacos.filter((x) => x.y > 2.5 * CM && x.y < p.altura - 2 * CM).map((x) => `${x.texto} ${Math.round(x.x)} ${Math.round(x.y)}`));
    expect(miolo(sem)).toEqual(miolo(com));
  });

  it("o sumário e as listas mostram a página mesmo assim", async () => {
    const texto = [...TEXTO, { tipo: "titulo", nivel: 1, trechos: [{ texto: "Método" }] }, { tipo: "titulo", nivel: 1, trechos: [{ texto: "Conclusão" }] }] as Bloco[];
    const sumario = async (ajustes: Record<string, string>) => {
      const ps = await pdf(trabalho("tcc", [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "sumario" }] as BlocoDaAbertura[], texto), carregarNorma("abnt.txt", ajustes));
      return linhas(ps[2]).map((l) => l.texto.replace(/[.\s\u2060]{4,}/g, " ")).filter((t) => /\d+$/.test(t));
    };
    const sem = await sumario(SEM);
    expect(sem.join("|")).toMatch(/INTRODUÇÃO 3\|.*MÉTODO 4\|.*CONCLUSÃO 5/);
    expect(sem).toEqual(await sumario({}));
  });

  it("o título curto continua no cabeçalho, no mesmo lugar", async () => {
    const curto = { "Página › Cabeçalho › título curto": "sempre" };
    const [com, sem] = [await lerPdf(montar("apa.txt", curto)), await lerPdf(montar("apa.txt", { ...curto, ...SEM }))];
    const lugar = (p: PaginaDoPdf) => p.pedacos.filter((x) => x.texto.startsWith("O ACOLHIMENTO")).map((x) => [x.texto.trim(), Math.round(x.x), Math.round(x.y)])[0];
    expect(linhaDoAlto(sem[1])).toBe("O ACOLHIMENTO EM SAÚDE MENTAL");
    expect(lugar(sem[1])).toEqual(lugar(com[1]));
  });

  it("no Word, igual: sem o número na frente, no verso e na folha deitada, com o título curto", async () => {
    const deitado = [...TEXTO, { tipo: "paragrafo", trechos: [{ texto: "Na folha deitada." }], deitada: true }] as Bloco[];
    for (const ajustes of [{}, { "Página › impressão": "frente e verso" }, { "Página › Número da página › mostrar desde": "primeira página contada" }] as Record<string, string>[]) {
      const n = (extra: Record<string, string>) => carregarNorma("abnt.txt", { "Página › Cabeçalho › título curto": "sempre", ...ajustes, ...extra });
      const doc = trabalho("tcc", [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, ABERTURA[1]] as BlocoDaAbertura[], deitado);
      const [com, sem] = [await word(doc, n({})), await word(doc, n(SEM))];
      const numero = /w:instrText[^>]*>\s*PAGE|<w:pgNum\/>/;
      expect(com.daPagina.some((x) => numero.test(x))).toBe(true);
      expect(sem.daPagina.some((x) => numero.test(x))).toBe(false);
      expect(sem.daPagina.some((x) => x.includes("O cuidado"))).toBe(true);
      expect(sem.documento).toContain('w:orient="landscape"');
    }
  });

  it("as frases das Configurações: o que acontece com a contagem e com o verso, sem avisar de um número que não sai", () => {
    const m = carregarNorma("abnt.txt", { ...SEM, "Página › impressão": "frente e verso", "Página › margem superior": "1 cm", "Página › margem inferior": "1 cm" }).modelo;
    expect(explicacaoDaSecao(m, "pagina.numero.texto")).toMatch(/o número não aparece nelas/);
    expect(explicacaoDaLinha(m, "pagina.numero", "página no verso, posição do número", "canto superior esquerdo")).toMatch(/sem número/);
    expect(avisoDaLinha(m, "pagina.numero", "distância vertical") ?? "").not.toMatch(/número/);
  });
});

describe("as linhas numeradas desde a primeira página", () => {
  it("no artigo, a conta começa no título e segue pelos autores, pelo resumo e pelo texto", async () => {
    const [pagina] = await pdf(trabalho("artigo", ABERTURA), carregarNorma("abnt.txt", { ...DESDE_O_TITULO, ...SEM }));
    const numeros = dasLinhas(pagina);
    expect(numeros.map((x) => Number(x.texto))).toEqual(numeros.map((_, i) => i + 1));
    const linhaDe = (t: string) => linhas(pagina).find((l) => l.texto.includes(t))!;
    expect(Math.abs(numeros[0].y - linhaDe("O cuidado na escola").y)).toBeLessThan(3);
    expect(linhaDe("Maria da Silva").texto).toMatch(/^2\s/);
    expect(linhaDe("Métodos.").texto).toMatch(/^\d+\s/);
  });

  it("na APA, a página de título entra; num trabalho com capa, só os resumos e o texto, sem contar as outras folhas", async () => {
    const apa = await pdf(trabalho("artigo", ABERTURA), carregarNorma("apa.txt", { ...DESDE_O_TITULO, ...SEM }));
    const todos = apa.flatMap((p) => dasLinhas(p, 2.54 * CM)).map((x) => Number(x.texto));
    expect(dasLinhas(apa[0], 2.54 * CM).length).toBeGreaterThan(1);
    expect(todos).toEqual(todos.map((_, i) => i + 1));
    const abertura = [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, { tipo: "agradecimentos", paragrafos: [[{ texto: "Obrigada." }]] }, ABERTURA[1], { tipo: "sumario" }] as BlocoDaAbertura[];
    const tcc = await pdf(trabalho("tcc", abertura), carregarNorma("abnt.txt", { ...DESDE_O_TITULO, ...SEM }));
    const porPagina = tcc.map((p) => dasLinhas(p).map((x) => Number(x.texto)));
    expect(porPagina.map((n) => n.length > 0)).toEqual([false, false, false, true, false, true]);
    expect(porPagina.flat()).toEqual(porPagina.flat().map((_, i) => i + 1));
  });

  it("“no texto”, o valor de hoje: o código não muda", () => {
    const codigo = (a: Record<string, string>) => montar("abnt.txt", { "Página › numeração das linhas": "sim", ...a }).typst;
    expect(codigo({ "Página › numeração das linhas, começa": "no texto" })).toBe(codigo({}));
    const ligada = codigo({ "Página › numeração das linhas, começa": "na primeira página" });
    expect(ligada.indexOf("#set par.line")).toBeLessThan(ligada.indexOf("<apud-texto>\n"));
  });

  it("no Word, as seções do título e do resumo levam a numeração, seguida; a capa, a folha de rosto e o sumário, não", async () => {
    const continua = '<w:lnNumType w:countBy="1" w:restart="continuous"/>';
    const artigo = await word(trabalho("artigo", ABERTURA), carregarNorma("abnt.txt", DESDE_O_TITULO));
    expect(artigo.secoes.every((x) => x === continua)).toBe(true);
    const abertura = [{ tipo: "capa" }, { tipo: "folhaDeRosto" }, ABERTURA[1], { tipo: "sumario" }] as BlocoDaAbertura[];
    const n = (a: Record<string, string>) => carregarNorma("abnt.txt", a);
    expect((await word(trabalho("tcc", abertura), n(DESDE_O_TITULO))).secoes).toEqual([undefined, undefined, continua, undefined, continua]);
    expect((await word(trabalho("tcc", abertura), n({ "Página › numeração das linhas": "sim" }))).secoes).toEqual([undefined, undefined, undefined, undefined, continua]);
  });

  it("o que divide a página com o resumo e não é dele fica sem número, no PDF e no Word", async () => {
    const abertura = [ABERTURA[1], { tipo: "listaDeSiglas", itens: [{ termo: [{ texto: "OMS" }], significado: [{ texto: "Organização Mundial da Saúde" }] }], excecoes: { "página nova": "não" } }] as BlocoDaAbertura[];
    const n = carregarNorma("abnt.txt", { ...DESDE_O_TITULO, ...SEM });
    const doc = trabalho("artigo", abertura);
    const ps = await pdf(doc, n);
    const numeros = ps.flatMap((p) => dasLinhas(p)).map((x) => Number(x.texto));
    expect(numeros).toEqual(numeros.map((_, i) => i + 1));
    const w = await word(doc, n);
    if (ps.length === 1 || linhas(ps[0]).some((l) => l.texto.includes("Organização Mundial"))) expect(w.documento).toContain("<w:suppressLineNumbers/>");
  });

  it("em duas colunas, o que fica por cima delas sai sem número nos dois, e as Configurações dizem", async () => {
    const ajustes = { ...DESDE_O_TITULO, ...SEM, "Página › colunas": "duas" };
    const n = carregarNorma("abnt.txt", ajustes);
    const [pagina] = await pdf(trabalho("artigo", ABERTURA), n);
    expect(linhas(pagina).find((l) => l.texto.includes("INTRODUÇÃO"))!.texto).toMatch(/^1\s/);
    const w = await word(trabalho("artigo", ABERTURA), n);
    expect([w.secoes[0], !!w.secoes.at(-1)]).toEqual([undefined, true]);
    expect(explicacaoDaLinha(n.modelo, "pagina", "numeração das linhas, começa", "na primeira página")).toMatch(/duas colunas/);
    expect(explicacaoDaLinha(carregarNorma("abnt.txt", DESDE_O_TITULO).modelo, "pagina", "numeração das linhas, começa", "na primeira página")).toBeUndefined();
  });
});
