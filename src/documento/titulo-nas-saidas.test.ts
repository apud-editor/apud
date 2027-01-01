// O título com fórmula, itálico e índices (R27e-3) no PDF e no Word: na capa, nas outras folhas, no resumo, no cabeçalho e no começo
// do artigo. As maiúsculas e o negrito da norma não mudam a fórmula nem os índices, e um título só de texto sai como antes.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { CM, compilador, LARGURA_A4, lerPdf, linhas } from "../../scripts/pdf-de-teste";
import { carregarNorma, modeloDaPessoaCom, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { trabalhoDosTitulos } from "../../scripts/prova-dos-titulos";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import { avisosDasFormulas } from "../equacoes/avisos";
import { tituloCurtoDoTrabalho } from "../forma/abertura";
import { textoDaPeca } from "../forma/pecas";
import { comecandoPeloTitulo } from "../forma/titulo-do-comeco";
import type { NormaDoTrabalho } from "../modelos/norma";
import { documentoParaWordComLista } from "../word/com-lista";
import { textoDe } from "./lista";
import type { DadosDoTrabalho, Documento } from "./modelo";
import { comOTitulo, comUmEspaco, trechosDoTitulo } from "./titulo-com-forma";

const APA = carregarNorma("apa.txt");
const MAIUSCULAS = normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "Capa em maiúsculas", [["abertura.pecas.titulo", "destaque", "negrito, maiúsculas"], ["abertura.pecas.subtitulo", "destaque", "maiúsculas"]]));

const typst = (doc: Documento, n: NormaDoTrabalho) => documentoParaTypstComLista(doc, n.modelo, { titulo: "Prova", csl: n.csl });
const pdf = async (doc: Documento, n: NormaDoTrabalho) => (await lerPdf({ doc, modelo: n.modelo, typst: typst(doc, n) })).map((pg) => linhas(pg).map((l) => l.texto.normalize("NFKC")).join("\n"));
async function word(doc: Documento, n: NormaDoTrabalho) {
  const arquivos = unzipSync(await documentoParaWordComLista(doc, n.modelo, { titulo: "Prova", csl: n.csl }));
  const xml = Object.fromEntries(Object.entries(arquivos).filter(([nome]) => nome.endsWith(".xml")).map(([nome, dados]) => [nome, strFromU8(dados)]));
  for (const [nome, x] of Object.entries(xml)) expect(x, nome).not.toMatch(/apud-equacao|[\u{F0000}-\u{FFFFD}]/u);
  return xml;
}
const PARAGRAFO = /<w:p\b[^>]*>(?:(?!<\/w:p>)[\s\S])*<\/w:p>/g;
const paragrafoCom = (xml: string, texto: string) => [...xml.matchAll(PARAGRAFO)].map((m) => m[0]).filter((p) => p.includes(texto));
/** Os pedaços de texto de um parágrafo, com as marcas de cada um. */
const pedacos = (p: string) => [...p.matchAll(/<w:r>(?:<w:rPr>((?:(?!<\/w:rPr>)[\s\S])*)<\/w:rPr>)?<w:t[^>]*>([^<]*)<\/w:t><\/w:r>/g)].map((m) => ({ texto: m[2], marcas: m[1] ?? "" }));

describe("no PDF", () => {
  it("a capa em maiúsculas não muda a fórmula nem os índices; as letras do texto mudam", async () => {
    const [capa] = await pdf(trabalhoDosTitulos(MAIUSCULAS), MAIUSCULAS);
    // Os índices caem noutra linha da leitura, embaixo da do título: "NN" (da raiz), "i" e "T".
    const titulo = capa.replace(/\s/g, "");
    expect(titulo).toMatch(/CORRELAÇÕESA√s=5,02TEVEXEMHOMOSAPIENS:OCASODO.ωE/);
    expect(titulo).toContain("NNi");
    expect(titulo).toMatch(/DOPT/);
  });

  it("o cabeçalho da APA leva a fórmula em todas as páginas, e o começo do artigo diz o mesmo que a página de título", async () => {
    const paginas = await pdf(trabalhoDosTitulos(APA, true), APA);
    for (const p of paginas) expect(p.replace(/\s/g, "")).toContain("CORRELAÇÕESA√s=5,02TEV");
    const limpo = (p: string) => p.replace(/\s/g, "");
    const TITULO = /Correlaçõesa√s=5,02TeV:ocasodo.ωedop/;
    expect(limpo(paginas[0])).toMatch(TITULO);
    expect(limpo(paginas.find((p) => p.includes("Introdução"))!)).toMatch(TITULO);
  });

  it("monta com as letras de matemática mesmo quando a única fórmula é a do título", () => {
    const doc = trabalhoDosTitulos(APA, true);
    const so = { ...doc, blocos: doc.blocos.filter((b) => b.tipo === "paginaDeTitulo"), referencias: [] };
    const r = compilador.compile({ mainFileContent: typst(so, APA) });
    expect(r.result).toBeTruthy();
    expect(typst(so, APA)).toContain("STIX Two Math");
  });

  it("uma fórmula que não se entende sai como o código, em qualquer lugar do título, e o aviso diz onde ela está", () => {
    for (const [n, artigo] of [[MAIUSCULAS, false], [APA, true]] as const) {
      const doc = trabalhoDosTitulos(n, artigo);
      const dados = comOTitulo(doc.dados, "titulo", [{ texto: "Em " }, { formula: "\\naoexiste{x}" }]);
      expect(compilador.compile({ mainFileContent: typst({ ...doc, dados }, n) }).result).toBeTruthy();
      expect(avisosDasFormulas({ ...doc, dados })[0]).toContain("no título do trabalho");
    }
  });

  it("um título só de texto sai com o código de sempre", () => {
    const doc = trabalhoDosTitulos(APA, true);
    const semForma: Documento = { ...doc, atalhos: undefined, referencias: [], dados: { tipo: "artigo", idioma: "pt-BR", titulo: "Um título", autores: ["Ana"] }, blocos: doc.blocos.filter((b) => b.tipo === "paginaDeTitulo") };
    const codigo = typst(semForma, APA);
    expect(codigo).toContain("#upper[Um título]");
    expect(codigo).not.toMatch(/apud-formula|#lower/);
  });
});

describe("no Word", () => {
  it("a capa em maiúsculas: a fórmula é a equação do Word, e os índices ficam como foram escritos", async () => {
    const { "word/document.xml": xml } = await word(trabalhoDosTitulos(MAIUSCULAS), MAIUSCULAS);
    const [capa] = paragrafoCom(xml, "Correlações a ");
    expect(capa.split("<m:oMath>").length - 1).toBe(2);
    const partes = pedacos(capa);
    expect(partes.find((p) => p.texto === "Correlações a ")!.marcas).toContain("<w:caps/>");
    for (const indice of ["i", "T"]) {
      const p = partes.find((x) => x.texto === indice)!;
      expect(p.marcas).toContain('<w:vertAlign w:val="subscript"/>');
      expect(p.marcas).toContain('<w:caps w:val="false"/>');
    }
    expect(partes.find((p) => p.texto === "Homo sapiens")!.marcas).toMatch(/<w:i\/>/);
    // O negrito da norma não entra na equação.
    for (const m of capa.matchAll(/<m:oMath>[\s\S]*?<\/m:oMath>/g)) expect(m[0]).not.toMatch(/<w:b\/>/);
  });

  it("o cabeçalho, o resumo e o começo do artigo levam a fórmula; as propriedades, o texto legível", async () => {
    const arquivos = await word(trabalhoDosTitulos(APA, true), APA);
    const cabecalhos = Object.entries(arquivos).filter(([n]) => /^word\/header/.test(n));
    expect(cabecalhos.length).toBeGreaterThan(0);
    for (const [, x] of cabecalhos) expect(x).toMatch(/<m:oMath>[\s\S]*<m:rad>/);
    const titulos = paragrafoCom(arquivos["word/document.xml"], "Correlações a ");
    expect(titulos).toHaveLength(2);
    for (const p of titulos) expect(p).toContain("<m:rad>");
    expect(paragrafoCom(arquivos["word/document.xml"], "Correlations at ")[0]).toContain("<m:rad>");
  });
});

// R27o-1, item 10: "√s =" ficava numa linha e "2,76 TeV" na outra.
describe("a fórmula curta do título do trabalho não se parte", () => {
  const ABNT = carregarNorma("abnt.txt");
  const CURTA = "\\sqrt{s}=2{,}76\\,\\mathrm{TeV}";
  const LONGA = Array.from({ length: 30 }, (_, i) => `x_{${i}}`).join("+");
  const comTitulo = (n: NormaDoTrabalho, artigo: boolean, antes: number, formula: string) => {
    const doc = trabalhoDosTitulos(n, artigo);
    const dados = comOTitulo({ ...doc.dados, subtitulo: undefined } as DadosDoTrabalho, "titulo", [{ texto: `Produção de hádrons ${"m".repeat(antes)} em colisões a ` }, { formula }, { texto: " no detector" }]);
    const novo = { ...doc, dados, blocos: [...doc.blocos.filter((b) => ["capa", "folhaDeRosto", "paginaDeTitulo"].includes(b.tipo)), { tipo: "paragrafo", trechos: [{ texto: "Um parágrafo." }] }] } as Documento;
    return artigo ? comecandoPeloTitulo(novo, n.modelo) : novo;
  };

  it.each([["ABNT", ABNT, false], ["APA", APA, true]] as const)("no PDF, %s: com o título de todo tamanho, o igual e o número ficam na mesma linha", async (_, n, artigo) => {
    let partiria = 0;
    for (let antes = 1; antes <= 40; antes += 2) {
      const doc = comTitulo(n, artigo, antes, CURTA);
      const todas = (await pdf(doc, n)).flatMap((p) => p.split("\n")).map((l) => l.replace(/\s/g, ""));
      const comOIgual = todas.filter((l) => l.includes("=") && !l.includes("ω"));
      expect(comOIgual.length).toBeGreaterThan(0);
      for (const l of comOIgual) expect(l).toContain("=2,76TeV");
      partiria += comOIgual.filter((l) => /^√?s?=/.test(l.replace("√", ""))).length;
    }
    // Em algum tamanho a fórmula desceu inteira: a linha enchia no meio dela.
    expect(partiria).toBeGreaterThan(0);
  }, 120_000);

  it("no PDF, a que não cabe numa linha continua se partindo, dentro das margens", async () => {
    const doc = comTitulo(ABNT, false, 3, LONGA);
    const [capa] = await lerPdf({ doc, modelo: ABNT.modelo, typst: typst(doc, ABNT) });
    const comMais = linhas(capa).filter((l) => l.texto.includes("+"));
    expect(comMais.length).toBeGreaterThan(1);
    for (const l of comMais) expect(l.fim).toBeLessThan(LARGURA_A4 - 2 * CM + 1);
  });

  it("no Word, a curta vai presa, e a comprida não", async () => {
    const curta = (await word(comTitulo(ABNT, false, 3, CURTA), ABNT))["word/document.xml"];
    expect(paragrafoCom(curta, "em colisões")[0]).toMatch(/<m:oMath><m:box><m:boxPr><m:noBreak m:val="1"\/>/);
    const longa = (await word(comTitulo(ABNT, false, 3, LONGA), ABNT))["word/document.xml"];
    expect(paragrafoCom(longa, "em colisões")[0]).not.toContain("noBreak");
  });
});

describe("nas propriedades do arquivo", () => {
  const LEGIVEL = "Correlações a √(s_NN) = 5,02 TeV: o caso do ℏω e do pT";
  it("o PDF/A leva o título que se lê, e na versão sem identificação só o autor sai", () => {
    const doc = trabalhoDosTitulos(APA, true);
    const propriedades = (d: Documento) => documentoParaTypstComLista(d, APA.modelo, { titulo: "Prova", csl: APA.csl, paraPdfa: true }).split("\n").find((l) => l.startsWith("#set document("));
    expect(propriedades(doc)).toBe(`#set document(title: "${LEGIVEL}", author: ("Marina Alves Prado",))`);
    expect(propriedades({ ...doc, semIdentificacao: true as const })).toBe(`#set document(title: "${LEGIVEL}")`);
  });

  it("na versão sem identificação a fórmula continua no título, no PDF e no Word", async () => {
    const doc = trabalhoDosTitulos(APA, true);
    const cego = { ...doc, semIdentificacao: true as const };
    const [primeira] = await pdf(cego, APA);
    expect(primeira.replace(/\s/g, "")).toMatch(/Correlaçõesa√s=5,02TeV/);
    expect(primeira).not.toContain("Marina");
    const arquivos = await word(cego, APA);
    expect(paragrafoCom(arquivos["word/document.xml"], "Correlações a ")[0]).toContain("<m:rad>");
    expect(arquivos["docProps/core.xml"]).not.toMatch(/Marina|apud-|\\sqrt/);
  });
});

it("na capa, o título escrito diferente só ali vale sobre o dos Dados, sem a fórmula de lá", async () => {
  const dados = trabalhoDosTitulos(MAIUSCULAS).dados;
  const peca = (texto?: string) => textoDaPeca({ tipo: "dado", campo: "titulo", ...(texto === undefined ? {} : { texto }) }, dados, MAIUSCULAS.modelo, false);
  expect(peca().pedacos?.flat()).toContainEqual({ trecho: expect.objectContaining({ formula: "\\raiz=5{,}02" }) });
  expect(peca("Outro título\nem duas linhas")).toEqual({ linhas: ["Outro título", "em duas linhas"], escondida: false, soAqui: true });
});

describe("o título curto que vem do título", () => {
  const dados = (trechos: Parameters<typeof comOTitulo>[2]) => comOTitulo({ tipo: "artigo", idioma: "pt-BR", titulo: "", autores: [] } as DadosDoTrabalho, "titulo", trechos);
  it("leva a aparência, e as 50 letras se contam no texto que se lê", () => {
    const longo = "\\mathrm{" + "x".repeat(10) + "}\\,\\alpha\\beta\\gamma\\delta\\epsilon\\zeta\\eta\\theta";
    const d = dados([{ texto: "Sobre " }, { formula: longo }]);
    expect(d.titulo.length).toBeLessThan(50);
    expect(tituloCurtoDoTrabalho(d).trechos).toEqual(trechosDoTitulo(d));
    expect(tituloCurtoDoTrabalho({ ...d, tituloCurto: "Curto" })).toEqual({ texto: "Curto", doTitulo: false });
    expect(tituloCurtoDoTrabalho(dados([{ texto: "a".repeat(49) }, { formula: "x^2" }])).texto).toBe("");
  });
  it("com espaços a mais, a forma e o texto continuam iguais", () => {
    const d = dados([{ texto: " A  " }, { formula: "x" }, { texto: "  e " }, { texto: " b ", marcas: ["italico"] }]);
    expect(comUmEspaco(trechosDoTitulo(d))).toEqual([{ texto: "A " }, { formula: "x", legivel: "x" }, { texto: " e " }, { texto: "b", marcas: ["italico"] }]);
    expect(tituloCurtoDoTrabalho(d).texto).toBe("A x e b");
  });
});

it("o título do começo do artigo é o mesmo bloco dos Dados, sem o texto legível da fórmula", () => {
  const [bloco] = textoDe(trabalhoDosTitulos(APA, true));
  expect(bloco).toMatchObject({ tipo: "titulo", doTrabalho: true, trechos: [{ texto: "Correlações a " }, { formula: "\\raiz=5{,}02", vale: "\\sqrt{s_{NN}}=5{,}02" }, { texto: " TeV: o caso do " }, { formula: "\\hbar\\omega" }, { texto: " e do p" }, { texto: "T", marcas: ["subscrito"] }] });
});
