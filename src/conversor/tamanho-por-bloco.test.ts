// R6k-3: o tamanho do Parágrafo e o das Listas chegam ao PDF e ao Word, no elemento ("Iguais": todos os parágrafos,
// todas as listas) e no bloco ("só este"). E o caso da APA em que o parágrafo continua o título de nível 4 ou 5 na
// mesma linha: o "só este" dele (e o Parágrafo mudado em "Iguais") passa a chegar ao PDF, como já chegava ao Word.
//
// A medida do Word é a do paginador da `docx` (`docx/layout`, o mesmo da R0d-1 e da R0d-5): o alto de cada linha na
// página. A do PDF é o Typst, lido pelo pdfjs: o alto da linha é a linha de base menos 0,8 da letra (o `top-edge` do
// texto). Os dois têm de pôr cada parágrafo no mesmo lugar da página.

import { layoutDocument } from "docx/layout";
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { lerPdf, linhas, type Pdf } from "../../scripts/pdf-de-teste";
import { carregarNorma, comoNaNorma, documentoDeProva, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { documentoParaTypstComLista } from "./com-lista";
import type { Bloco, Documento, Excecoes, Trecho } from "../documento/modelo";
import type { NormaDoTrabalho } from "../modelos/norma";
import { documentoDoWordComLista, documentoParaWordComLista } from "../word/com-lista";

const CM = 72 / 2.54;

/** Uma frase de umas três linhas, que começa por "Parágrafo X". */
const frase = (x: string) =>
  `Parágrafo ${x} do texto inventado, com frases de tamanho comum para encher a linha e mostrar onde cada linha começa no PDF e no Word, sem nada de especial no meio, e mais um pouco de texto.`;
const p = (x: string, excecoes?: Excecoes, trechos?: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos: trechos ?? [{ texto: frase(x) }], ...(excecoes ? { excecoes } : {}) });
const lista = (x: string, excecoes?: Excecoes): Bloco => ({
  tipo: "lista",
  sequencia: false,
  itens: [
    { trechos: [{ texto: `Item ${x}1 da lista, ${frase(x).slice(13)}` }], maisParagrafos: [[{ texto: `Item ${x}2 seguinte do mesmo item, também comprido para ir até a segunda linha do texto da lista inventada.` }]] },
    { trechos: [{ texto: `Item ${x}3` }], subitens: [{ trechos: [{ texto: `Item ${x}4 da sub-lista` }] }] },
  ],
  ...(excecoes ? { excecoes } : {}),
});

/** O documento de prova com o texto trocado pelos blocos dados (a Abertura fica). */
function comOTexto(norma: NormaDoTrabalho, blocos: Bloco[]): Documento {
  const prova = comoNaNorma(documentoDeProva().documento, norma.modelo);
  const inicio = prova.blocos.findIndex((b) => b.tipo === "titulo" && !("repetido" in b && b.repetido));
  return { ...prova, blocos: [...prova.blocos.slice(0, inicio), ...blocos], referencias: prova.referencias };
}

/** O começo de uma linha, sem espaços nem tabulações (o Word separa o marcador com uma tabulação). */
const comeco = (s: string) => s.replace(/[\s\u00ad-]+/g, "").slice(0, 16);

/** O alto de cada linha que começa um parágrafo ou um item ("Parágrafo X", "Item X1"), página por página, no PDF e no Word. */
async function altosDasLinhas(doc: Documento, norma: NormaDoTrabalho) {
  const opcoes = { csl: norma.csl };
  const pdf: Pdf = await lerPdf({ doc, modelo: norma.modelo, typst: documentoParaTypstComLista(doc, norma.modelo, opcoes) });
  const { pages } = layoutDocument(documentoDoWordComLista(doc, norma.modelo, opcoes), { guess: true });
  const marca = /^(\S\)|•|\d+\.)?(Parágrafo|Item)\S/;
  const doPdf = pdf.flatMap((pg, k) =>
    linhas(pg)
      .map((l) => ({ texto: comeco(l.texto), alto: l.y - 0.8 * l.tamanho, tamanho: l.tamanho, x: l.x }))
      .filter((l) => marca.test(l.texto))
      .map((l) => ({ ...l, pagina: k })),
  );
  const paginaDoTexto = (k: number) => k;
  const doWord = pages.flatMap((pg, k) =>
    pg.body.flatMap((b) => (b.type === "paragraph" ? b.lines : [])).flatMap((l) => (marca.test(comeco(l.text)) ? [{ texto: comeco(l.text), alto: l.y * 0.75, pagina: paginaDoTexto(k) }] : [])),
  );
  return { doPdf, doWord, pdf };
}

/** Confere que cada parágrafo e cada item começam na mesma página e no mesmo alto (até 0,2 pt) no PDF e no Word. */
async function mesmasLinhas(doc: Documento, norma: NormaDoTrabalho) {
  const { doPdf, doWord, pdf } = await altosDasLinhas(doc, norma);
  expect(doWord.map((l) => l.texto)).toEqual(doPdf.map((l) => l.texto));
  // As páginas do Word contam desde a primeira; as do PDF também (a Abertura é a mesma nos dois).
  expect(doWord.map((l) => l.pagina)).toEqual(doPdf.map((l) => l.pagina));
  doPdf.forEach((l, i) => expect(Math.abs(doWord[i].alto - l.alto), `${l.texto} (página ${l.pagina + 1})`).toBeLessThan(0.2));
  return { doPdf, pdf };
}

/** O XML do corpo do Word e o das notas. */
async function xmlDoWord(doc: Documento, norma: NormaDoTrabalho) {
  const arquivos = unzipSync(await documentoParaWordComLista(doc, norma.modelo, { csl: norma.csl }));
  return { corpo: strFromU8(arquivos["word/document.xml"]), notas: arquivos["word/footnotes.xml"] ? strFromU8(arquivos["word/footnotes.xml"]) : "", estilos: strFromU8(arquivos["word/styles.xml"]) };
}

/** O parágrafo do Word (o `<w:p>` inteiro) que tem o texto. */
const paragrafoDoWord = (xml: string, texto: string) => xml.split("<w:p>").concat(xml.split("<w:p ")).find((x) => x.includes(texto) && x.includes("</w:p>"))!.split("</w:p>")[0];

// ---------------------------------------------------------------------------

const VARIOS: Bloco[] = [
  { tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] },
  p("A"),
  p("B", { tamanho: "10 pt" }),
  p("C"),
  p("D", { tamanho: "16 pt" }),
  p("E"),
  lista("F", { tamanho: "10 pt" }),
  p("G", { tamanho: "10 pt", entrelinha: "simples", alinhamento: "centralizado", "espaço antes": "6 pt", "recuo da primeira linha": "2 cm" }),
  p("H", { tamanho: "14 pt", "espaço depois": "1 linha" }),
  p("I"),
  lista("J"),
  p("K", { tamanho: "11 pt" }),
  p("L", { tamanho: "16 pt" }),
  { tipo: "titulo", nivel: 2, trechos: [{ texto: "Meio" }] },
  p("M", { tamanho: "10 pt" }),
  { tipo: "titulo", nivel: 2, trechos: [{ texto: "Fim" }] },
  lista("N", { tamanho: "14 pt" }),
  p("O"),
];

describe("o tamanho de um parágrafo e de uma lista no PDF e no Word (R6k-3)", () => {
  const casos: Array<[string, () => NormaDoTrabalho]> = [
    ["ABNT", () => carregarNorma("abnt.txt")],
    ["APA", () => carregarNorma("apa.txt")],
    ["ABNT, com todos os parágrafos em 11 pt e as listas em 13 pt (Iguais)", () => carregarNorma("abnt.txt", { "Parágrafo › tamanho": "11 pt", "Listas › tamanho": "13 pt" })],
    ["um modelo da pessoa (sobre a APA) com o Parágrafo em 11 pt e as Listas em 10 pt", () => normaDoModeloDaPessoa(modeloDaPessoaCom("apa.txt", "Modelo da revista", [["paragrafo", "tamanho", "11 pt"], ["listas", "tamanho", "10 pt"]]))],
  ];

  it.each(casos)("%s: cada parágrafo e cada item começam no mesmo lugar da página no PDF e no Word", async (_nome, norma) => {
    const n = norma();
    // Cada bloco é um objeto à parte (num trabalho de verdade, nenhum bloco aparece duas vezes).
    await mesmasLinhas(comOTexto(n, [...VARIOS, ...VARIOS.slice(1), ...VARIOS.slice(1)].map((b) => structuredClone(b))), n);
  }, 60_000);

  it("a entrelinha acompanha a letra do bloco; o recuo da primeira linha, em cm, não muda", async () => {
    const n = carregarNorma("abnt.txt");
    const pdf = await lerPdf({ doc: comOTexto(n, VARIOS), modelo: n.modelo, typst: documentoParaTypstComLista(comOTexto(n, VARIOS), n.modelo, { csl: n.csl }) });
    const todas = pdf.flatMap((pg) => linhas(pg));
    const doParagrafo = (x: string) => {
      const i = todas.findIndex((l) => l.texto.startsWith(`Parágrafo ${x} `));
      return [todas[i], todas[i + 1], todas[i + 2]];
    };
    // 1,5 linha da letra: 10 pt × 1,15 × 1,5 = 17,25 pt; 16 pt: 27,6 pt; 12 pt: 20,7 pt.
    for (const [x, entre, tamanho] of [["A", 20.7, 12], ["B", 17.25, 10], ["D", 27.6, 16]] as const) {
      const [a, b] = doParagrafo(x);
      expect(a.tamanho).toBeCloseTo(tamanho, 1);
      expect(b.y - a.y, x).toBeCloseTo(entre, 1);
      // A primeira linha entra 1,25 cm a mais que a segunda, em qualquer letra.
      expect(a.x - b.x, x).toBeCloseTo(1.25 * CM, 0);
    }
  }, 60_000);

  it("a lista: o marcador, as sub-listas e os parágrafos seguintes de um item ficam no tamanho dela", async () => {
    const n = carregarNorma("abnt.txt");
    const doc = comOTexto(n, VARIOS);
    const pdf = await lerPdf({ doc, modelo: n.modelo, typst: documentoParaTypstComLista(doc, n.modelo, { csl: n.csl }) });
    const pedacos = pdf.flatMap((pg) => pg.pedacos);
    const pedacoQueComeca = (s: string) => pedacos.find((x) => x.texto.startsWith(s))!;
    for (const [x, tamanho] of [["F", 10], ["N", 14], ["J", 12]] as const) {
      for (const item of ["1", "2", "3", "4"]) expect(pedacoQueComeca(`Item ${x}${item}`).tamanho, `${x}${item}`).toBeCloseTo(tamanho, 1);
      // O marcador da alínea ("a)") e o da sub-alínea ("—") na linha do item.
      const a = pedacoQueComeca(`Item ${x}1`);
      const marcador = pedacos.find((m) => Math.abs(m.y - a.y) < 1 && m.x < a.x)!;
      expect(marcador.tamanho, `marcador de ${x}`).toBeCloseTo(tamanho, 1);
      const sub = pedacoQueComeca(`Item ${x}4`);
      expect(pedacos.find((m) => Math.abs(m.y - sub.y) < 1 && m.x < sub.x)!.tamanho, `sub-alínea de ${x}`).toBeCloseTo(tamanho, 1);
    }
    // No Word: "só esta lista" leva o tamanho nas letras e na marca do parágrafo (o número da alínea segue a marca).
    const { corpo } = await xmlDoWord(doc, n);
    for (const item of ["F1", "F2", "F3", "F4"]) {
      const par = paragrafoDoWord(corpo, `Item ${item}`);
      expect(par, item).toMatch(/<w:pPr>.*<w:rPr><w:sz w:val="20"\/>.*<\/w:rPr>.*<\/w:pPr>/s);
      expect(par.split("</w:pPr>")[1], item).toContain('<w:sz w:val="20"/>');
    }
    expect(paragrafoDoWord(corpo, "Item J1")).not.toContain("<w:sz ");
  }, 60_000);

  it("as Listas em “Iguais”: o estilo “Alínea” leva o tamanho; o Parágrafo em “Iguais” vai em cada parágrafo", async () => {
    const n = carregarNorma("abnt.txt", { "Parágrafo › tamanho": "11 pt", "Listas › tamanho": "13 pt" });
    const { corpo, estilos } = await xmlDoWord(comOTexto(n, VARIOS), n);
    const alinea = estilos.split('<w:style w:type="paragraph" w:styleId="Alinea">')[1].split("</w:style>")[0];
    expect(alinea).toContain('<w:sz w:val="26"/>');
    expect(paragrafoDoWord(corpo, "Parágrafo A ")).toContain('<w:sz w:val="22"/>');
    // O "só este" vale por cima do "Iguais".
    expect(paragrafoDoWord(corpo, "Parágrafo B ")).toContain('<w:sz w:val="20"/>');
  }, 60_000);

  it("a citação, o itálico, o sobrescrito, o trecho em outro idioma e a referência cruzada seguem o bloco; a nota fica com o tamanho das notas", async () => {
    for (const lugar of ["no pé da página", "no fim do trabalho"]) {
      const n = carregarNorma("abnt.txt", { "Nota de rodapé › lugar das notas": lugar });
      const prova = comoNaNorma(documentoDeProva().documento, n.modelo);
      const figura = { ...(prova.blocos.find((b) => b.tipo === "figura") as Extract<Bloco, { tipo: "figura" }>), id: "figura-de-teste" };
      const trechos: Trecho[] = [
        { texto: "Começo do parágrafo especial, " },
        { texto: "em itálico", marcas: ["italico"] },
        { texto: ", com x" },
        { texto: "2", marcas: ["sobrescrito"] },
        { texto: ", com " },
        { texto: "a phrase in English", idioma: "en" },
        { texto: ", com a " },
        { referenciaCruzada: { alvo: figura.id } },
        { texto: " e a citação " },
        { citacao: { tipo: "parenteses", obras: [{ referencia: prova.referencias[0].id }] } },
        { texto: " e uma nota" },
        { nota: { trechos: [{ texto: "Nota chamada de dentro do parágrafo de letra maior." }] } },
        { texto: "." },
      ];
      const inicio = prova.blocos.findIndex((b) => b.tipo === "titulo" && !("repetido" in b && b.repetido));
      const doc: Documento = { ...prova, blocos: [...prova.blocos.slice(0, inicio), { tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] }, p("X", { tamanho: "14 pt" }, trechos), figura, p("Y")] };
      const pdf = await lerPdf({ doc, modelo: n.modelo, typst: documentoParaTypstComLista(doc, n.modelo, { csl: n.csl }) });
      const pedacos = pdf.flatMap((pg) => pg.pedacos);
      const pg = pdf.find((x) => x.pedacos.some((y) => y.texto.includes("Começo do parágrafo")))!;
      const linha = pg.pedacos.find((y) => y.texto.includes("Começo do parágrafo"))!;
      // Os pedaços do parágrafo: da primeira linha até a que tem "e uma nota" (a figura vem logo depois).
      const ultima = pg.pedacos.find((y) => y.texto.includes("uma nota"))!;
      const doBloco = pg.pedacos.filter((y) => y.y > linha.y - 20 && y.y < ultima.y + 2 && y.x > 50);
      const texto = doBloco.map((y) => y.texto).join(" ");
      for (const s of ["itálico", "phrase in English", "Figura 1", "citação"]) expect(texto, s).toContain(s);
      for (const y of doBloco) if (y.texto.trim().length > 2) expect(y.tamanho, `${y.texto} (${lugar})`).toBeCloseTo(14, 1);
      // O sobrescrito (e o número da chamada da nota) é menor, mas é medido na letra do bloco: 0,65 de 14 pt.
      for (const y of doBloco.filter((x) => x.texto === "2" || x.texto === "1")) expect(y.tamanho, `${y.texto} sobrescrito (${lugar})`).toBeCloseTo(14 * 0.65, 1);
      const notaNoPe = pedacos.find((y) => y.texto.includes("Nota chamada de dentro"))!;
      expect(notaNoPe.tamanho, lugar).toBeCloseTo(10, 1);
    }
  }, 120_000);

  it("também num apêndice e num anexo", async () => {
    const n = carregarNorma("abnt.txt");
    const blocos: Bloco[] = [
      { tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] },
      p("A"),
      { tipo: "referencias" },
      { tipo: "apendice", trechos: [{ texto: "Roteiro" }] },
      p("B", { tamanho: "10 pt" }),
      lista("C", { tamanho: "10 pt" }),
      p("D"),
      { tipo: "anexo", trechos: [{ texto: "Termo" }] },
      p("E", { tamanho: "14 pt" }),
      p("F"),
    ];
    const { doPdf } = await mesmasLinhas(comOTexto(n, blocos), n);
    const tamanho = (s: string) => doPdf.find((l) => l.texto.startsWith(comeco(s)))!.tamanho;
    expect(tamanho("Parágrafo B")).toBeCloseTo(10, 1);
    expect(tamanho("a)Item C1")).toBeCloseTo(10, 1);
    expect(tamanho("Parágrafo D")).toBeCloseTo(12, 1);
    expect(tamanho("Parágrafo E")).toBeCloseTo(14, 1);
  }, 60_000);

  it("sem tamanho próprio, o código do parágrafo e da lista é o de antes (sem bloco em volta, sem letra)", () => {
    const n = carregarNorma("abnt.txt");
    const typst = documentoParaTypstComLista(comOTexto(n, [{ tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] }, p("A"), lista("B"), p("C", { entrelinha: "simples" })]), n.modelo, { csl: n.csl });
    expect(typst).not.toMatch(/#block\(above: [\d.]+pt, below: [\d.]+pt\)/);
    expect(typst).not.toContain("#set text(size: 12pt)");
  });
});

// ---------------------------------------------------------------------------
// Item 4: o parágrafo que continua o título de nível 4 ou 5 (APA)

describe("APA: o parágrafo que continua o título de nível 4 ou 5 leva a forma dele ao PDF (R6k-3, item 4)", () => {
  const junto = (excecoes?: Excecoes): Bloco[] => [
    { tipo: "titulo", nivel: 1, trechos: [{ texto: "Começo" }] },
    p("A"),
    { tipo: "titulo", nivel: 4, trechos: [{ texto: "Título quatro" }] },
    p("B", excecoes),
    p("C"),
    { tipo: "titulo", nivel: 5, trechos: [{ texto: "Título cinco" }] },
    p("D", excecoes),
    p("E"),
  ];

  it.each<[string, Excecoes | undefined, Record<string, string>]>([
    ["sem ajuste: como antes", undefined, {}],
    // A entrelinha sozinha não entra aqui: com "só este" de entrelinha, o espaço até o parágrafo seguinte já era
    // outro no PDF e no Word, em qualquer parágrafo (pendência; a R6k-3 não mexe nisso). Ela vai com o tamanho, logo abaixo.
    ["“só este”: centralizado, sem recuo e com espaço antes e depois", { alinhamento: "centralizado", "recuo da primeira linha": "0 cm", "espaço antes": "12 pt", "espaço depois": "6 pt" }, {}],
    ["“só este”: 10 pt", { tamanho: "10 pt" }, {}],
    ["“só este”: 14 pt e entrelinha 1,5", { tamanho: "14 pt", entrelinha: "1,5" }, {}],
    ["o Parágrafo em “Iguais”: justificado, 1,5 e 11 pt", undefined, { "Parágrafo › alinhamento": "justificado", "Parágrafo › entrelinha": "1,5", "Parágrafo › tamanho": "11 pt" }],
  ])("%s: o PDF e o Word põem as linhas no mesmo lugar", async (_nome, excecoes, ajustes) => {
    const n = carregarNorma("apa.txt", ajustes);
    await mesmasLinhas(comOTexto(n, [...junto(excecoes), ...junto(excecoes).slice(1), ...junto(excecoes).slice(1)]), n);
  }, 60_000);

  it("o título guarda o tamanho e o destaque dele; o texto do parágrafo fica no tamanho do parágrafo", async () => {
    const n = carregarNorma("apa.txt");
    const doc = comOTexto(n, junto({ tamanho: "10 pt", alinhamento: "centralizado" }));
    const pdf = await lerPdf({ doc, modelo: n.modelo, typst: documentoParaTypstComLista(doc, n.modelo, { csl: n.csl }) });
    const pg = pdf.find((x) => x.pedacos.some((y) => y.texto.startsWith("Título quatro")))!;
    const titulo = pg.pedacos.find((y) => y.texto.startsWith("Título quatro"))!;
    expect(titulo.tamanho).toBeCloseTo(12, 1);
    const resto = pg.pedacos.filter((y) => Math.abs(y.y - titulo.y) < 3 && y !== titulo && y.texto.trim().length > 1);
    expect(resto.map((y) => y.texto).join(" ")).toContain("Parágrafo B");
    for (const y of resto) expect(y.tamanho, y.texto).toBeCloseTo(10, 1);
    // Centralizado: a segunda (e última) linha do parágrafo fica no meio da folha, como o título "Começo", que a APA
    // centraliza (até uns 3 pt: o espaço do fim da linha).
    const ls = linhas(pg);
    const meio = (l: { x: number; fim: number }) => (l.x + l.fim) / 2;
    const segunda = ls[ls.findIndex((l) => l.texto.startsWith("Título quatro")) + 1];
    const margem = ls.find((l) => l.texto.startsWith("Parágrafo A"))!.x - 1.27 * CM;
    expect(segunda.x).toBeGreaterThan(margem + 10);
    expect(Math.abs(meio(segunda) - meio(ls.find((l) => l.texto === "Começo")!))).toBeLessThan(3);
    // O código: o parágrafo vai com a letra e a forma dele, e o título num #text com o tamanho dele.
    const typst = documentoParaTypstComLista(doc, n.modelo, { csl: n.csl });
    expect(typst).toMatch(/#set text\(size: 10pt\)\n#set par\(justify: false, leading: 1\.15em, spacing: 1\.15em, first-line-indent: \(amount: 1\.27cm, all: true\)\)\n#set align\(center\)\n#text\(size: 12pt, bottom-edge: -6\.5pt\)\[#destaque-do-titulo\(4, \[Título quatro\\\.\]\)\] Parágrafo B/);
  }, 60_000);
});
