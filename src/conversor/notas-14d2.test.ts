// As expressões latinas, a numeração e o lugar das notas no PDF de verdade
// (14d-2): o Typst compila o trabalho e diz, de cada nota de rodapé, a página,
// o número e o texto. A latina só vale na mesma página da nota de que depende;
// numa nota que cai no limite da página, o PDF tem de sair sem "layout did not
// converge" e com a forma certa de cada lado da quebra. No fim, um estilo de
// notas importado (14d-3), o Chicago, com as notas da pessoa no meio.

import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { describe, expect, it, vi } from "vitest";
import { carregarNorma, normaComEstiloDoZotero } from "../../scripts/prova-lib";
import { documentoVazio, type Bloco, type Citacao, type Documento, type Referencia, type Trecho } from "../documento/modelo";
import { documentoParaTypstComLista } from "./com-lista";

vi.setConfig({ testTimeout: 120_000 });

const compilador = NodeCompiler.create({ fontArgs: [{ fontPaths: [join(import.meta.dirname, "..", "..", "public", "fontes")] }] });

const REFS: Referencia[] = [
  { id: "silva", tipo: "livro", autores: [{ sobrenome: "Silva", prenomes: "Ana" }], titulo: "Obra da Silva", data: { ano: 2019 }, editora: "Vozes", cidade: "Petrópolis" },
  { id: "souza", tipo: "livro", autores: [{ sobrenome: "Souza", prenomes: "Bruno" }], titulo: "Obra do Souza", data: { ano: 2020 }, editora: "Vozes", cidade: "Petrópolis" },
];
const cita = (referencia: string, pagina: string): Trecho => ({ citacao: { tipo: "parenteses", obras: [{ referencia, localizador: { tipo: "pagina", valor: pagina } }] } as Citacao });
const paragrafo = (...trechos: Trecho[]): Bloco => ({ tipo: "paragrafo", trechos });
const titulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: [{ texto }] });
const ENCHIMENTO = "Este parágrafo só ocupa lugar na página, para empurrar a nota seguinte para perto da quebra. ".repeat(4);
const enchimento = (n: number): Bloco[] => Array.from({ length: n }, () => paragrafo({ texto: ENCHIMENTO }));
const documento = (blocos: Bloco[]): Documento => ({ ...documentoVazio(), referencias: REFS, blocos: [...blocos, { tipo: "referencias" }] });

const LATINAS = { "sistema de chamada": "notas", "expressões latinas": "só em notas de referência" };

/** O texto de um conteúdo do Typst, para a sonda. */
const TEXTO = `#let apud-txt(c) = if type(c) == str { c } else if c.has("text") { c.text } else if c.has("children") { c.children.map(apud-txt).sum(default: "") } else if c.has("body") { apud-txt(c.body) } else if c.func() == [ ].func() { " " } else { "" }`;

interface Nota {
  pagina: number;
  numero: string;
  texto: string;
}

/** Compila e devolve as notas de rodapé (página, número, texto), com os avisos do Typst. */
function notasDoPdf(typst: string): { notas: Nota[]; avisos: string[] } {
  const sonda = `\n${TEXTO}\n#context [#metadata(query(footnote).filter(n => type(n.body) != label).map(n => (n.location().page(), numbering(n.numbering, ..counter(footnote).at(n.location())), apud-txt(n.body)))) <sonda>]\n`;
  const r = compilador.compile({ mainFileContent: typst + sonda });
  if (!r.result) {
    r.printDiagnostics();
    throw new Error("o Typst não compilou");
  }
  const avisos = (r.takeDiagnostics()?.shortDiagnostics ?? []).map((d: { message?: string }) => String(d.message ?? d));
  const [lidas] = compilador.query(r.result, { selector: "<sonda>", field: "value" }) as Array<Array<[number, string, string]>>;
  return { notas: lidas.map(([pagina, numero, texto]) => ({ pagina, numero, texto })), avisos };
}

const typstDe = (doc: Documento, ajustes: Record<string, string>, norma = "abnt.txt") => {
  const n = carregarNorma(norma, ajustes);
  return documentoParaTypstComLista(doc, n.modelo, { csl: n.csl });
};

describe("as expressões latinas no PDF", () => {
  it("Ibid. na mesma página; depois da quebra, a forma curta; e nunca “layout did not converge”", () => {
    let viuOsDois = 0;
    // A terceira nota anda pela página, até passar para a seguinte: em cada posição, a forma tem de bater com a página.
    for (let n = 0; n <= 9; n++) {
      const doc = documento([
        titulo("Introdução"),
        paragrafo({ texto: "Primeira citação " }, cita("silva", "15"), { texto: "." }),
        paragrafo({ texto: "Segunda, logo depois " }, cita("silva", "20"), { texto: "." }),
        ...enchimento(n),
        paragrafo({ texto: ENCHIMENTO }, cita("silva", "30"), { texto: ENCHIMENTO }),
        paragrafo({ texto: "Outra obra " }, cita("souza", "4"), { texto: ", e a primeira de novo " }, cita("silva", "15"), { texto: "." }),
      ]);
      const { notas, avisos } = notasDoPdf(typstDe(doc, LATINAS));
      expect(avisos.filter((a) => /converge/i.test(a))).toEqual([]);
      expect(notas).toHaveLength(5);
      expect(notas[0].texto).toMatch(/^SILVA, Ana\. Obra da Silva/);
      expect(notas[1].texto).toBe("Ibid., p. 20.");
      // A terceira depende da segunda: Ibid. na mesma página, a forma curta noutra.
      if (notas[2].pagina === notas[1].pagina) expect(notas[2].texto).toBe("Ibid., p. 30.");
      else expect(notas[2].texto).toBe("SILVA, 2019, p. 30.");
      viuOsDois |= notas[2].pagina === notas[1].pagina ? 1 : 2;
      // A quinta: op. cit. (a última nota da obra é a terceira, noutro lugar), só na página dela.
      if (notas[4].pagina === notas[2].pagina) expect(notas[4].texto).toBe("SILVA, op. cit., p. 15.");
      else expect(notas[4].texto).toBe("SILVA, 2019, p. 15.");
    }
    expect(viuOsDois).toBe(3);
  });

  it("a latina sai em itálico, e sem a regra o código não muda", () => {
    const doc = documento([paragrafo(cita("silva", "15"), { texto: " e " }, cita("silva", "20"))]);
    const comLatinas = typstDe(doc, LATINAS);
    expect(comLatinas).toContain(`#apud-latina-nota(<apud-nota-1>, (), [#emph[#"Ibid."]#", p. 20"#"."], [#"SILVA, 2019, p. 20"#"."])#metadata(none)<apud-nota-2>`);
    const semLatinas = typstDe(doc, { "sistema de chamada": "notas" });
    expect(semLatinas).not.toContain("apud-nota-");
    expect(semLatinas).not.toContain("apud-latina");
  });
});

describe("a numeração das notas", () => {
  const doisCapitulos = documento([
    titulo("Introdução"),
    paragrafo({ texto: "Um " }, cita("silva", "1"), { texto: " e uma nota sua" }, { nota: { trechos: [{ texto: "Explicação." }] } }, { texto: "." }),
    titulo("Desenvolvimento"),
    paragrafo({ texto: "Dois " }, cita("silva", "2"), { texto: " e " }, cita("souza", "3"), { texto: " e " }, cita("silva", "5"), { texto: "." }),
  ]);

  it("contínua no trabalho todo (o padrão)", () => {
    const { notas } = notasDoPdf(typstDe(doisCapitulos, { "sistema de chamada": "notas" }));
    expect(notas.map((n) => n.numero)).toEqual(["1", "2", "3", "4", "5"]);
    expect(notas[2].texto).toBe("SILVA, 2019, p. 2.");
  });

  it("recomeça a cada capítulo: a primeira nota da obra no capítulo volta a ser completa, e o “ref.” traz o número que a nota tem no PDF", () => {
    const ajustes = { "sistema de chamada": "notas", "Nota de rodapé › numeração das notas": "recomeça a cada capítulo", "notas, forma das seguintes": "ref. e o número da nota" };
    const typst = typstDe(doisCapitulos, ajustes);
    const { notas } = notasDoPdf(typst);
    expect(notas.map((n) => n.numero)).toEqual(["1", "2", "1", "2", "3"]);
    expect(notas[2].texto).toMatch(/^SILVA, Ana\. Obra da Silva\. .* p\. 2\.$/);
    // O número vem do Typst, pela etiqueta da nota 3 do motor, a primeira do capítulo (a sonda não lê o que o context escreve).
    expect(typst).toContain(`#"SILVA, ref. "#context counter(footnote).at(<apud-nota-3>).first()#", p. 5"`);
    const r = compilador.compile({ mainFileContent: `${typst}\n#context [#metadata(counter(footnote).at(<apud-nota-3>).first()) <sonda>]\n` });
    expect(compilador.query(r.result!, { selector: "<sonda>", field: "value" })).toEqual([1]);
  });

  it("recomeça a cada página (fora da ABNT, mas ajustável)", () => {
    const doc = documento([paragrafo(cita("silva", "1")), ...enchimento(14), paragrafo(cita("souza", "2")), paragrafo(cita("silva", "3"))]);
    const { notas } = notasDoPdf(typstDe(doc, { "sistema de chamada": "notas", "Nota de rodapé › numeração das notas": "recomeça a cada página" }));
    expect(notas[0].pagina).toBeLessThan(notas[1].pagina);
    expect(notas.map((n) => n.numero)).toEqual(["1", "1", "2"]);
  });
});

describe("as notas de fim", () => {
  const doc = documento([
    titulo("Introdução"),
    paragrafo({ texto: "Um " }, cita("silva", "1"), { texto: " e uma nota sua" }, { nota: { trechos: [{ texto: "Explicação." }] } }, { texto: "." }),
    titulo("Desenvolvimento"),
    paragrafo({ texto: "Dois " }, cita("silva", "2"), { texto: "." }),
  ]);
  /** Os títulos do PDF: (texto, no sumário, página). */
  function titulos(typst: string): Array<[string, boolean, number]> {
    const sonda = `\n${TEXTO}\n#context [#metadata(query(heading).map(h => (apud-txt(h.body), h.outlined, h.location().page()))) <sonda>]\n`;
    const r = compilador.compile({ mainFileContent: typst + sonda });
    if (!r.result) {
      r.printDiagnostics();
      throw new Error("o Typst não compilou");
    }
    return (compilador.query(r.result, { selector: "<sonda>", field: "value" }) as Array<Array<[string, boolean, number]>>)[0];
  }

  it("no fim de cada capítulo: antes do título seguinte, sem número, fora do sumário, sem página nova; nenhuma nota no pé", () => {
    const typst = typstDe(doc, { "sistema de chamada": "notas", "Nota de rodapé › lugar das notas": "no fim de cada capítulo", "Nota de rodapé › numeração das notas": "recomeça a cada capítulo" });
    expect(notasDoPdf(typst).notas).toEqual([]);
    const t = titulos(typst);
    expect(t.map(([texto, noSumario]) => [texto, noSumario])).toEqual([
      ["Introdução", true],
      ["Notas", false],
      ["Desenvolvimento", true],
      ["Notas", false],
      ["REFERÊNCIAS", true],
    ]);
    expect(t[1][2]).toBe(t[0][2]);
    // As marcas no texto e as notas, numeradas por capítulo.
    expect(typst).toContain(`Um #metadata("apud-obra")#h(0pt, weak: true)#super[1] e uma nota sua#super[2]\\.`);
    expect(typst).toContain(`#apud-nota-de-fim("1", none, [`);
    expect(typst).toContain(`#apud-nota-de-fim("2", none, [Explicação\\.])`);
    // No capítulo seguinte, a numeração e a primeira vez da obra recomeçam.
    expect(typst.lastIndexOf(`#apud-nota-de-fim("1", none, [#"SILVA, Ana. "`)).toBeGreaterThan(typst.indexOf("Desenvolvimento"));
  });

  it("no fim do trabalho: antes das referências, no sumário, com a página nova das referências", () => {
    const typst = typstDe(doc, { "sistema de chamada": "notas", "Nota de rodapé › lugar das notas": "no fim do trabalho" });
    const t = titulos(typst);
    expect(t.map(([texto, noSumario]) => [texto, noSumario])).toEqual([
      ["Introdução", true],
      ["Desenvolvimento", true],
      ["Notas", true],
      ["REFERÊNCIAS", true],
    ]);
    expect(t[2][2]).toBeGreaterThan(t[1][2]);
    expect(t[3][2]).toBeGreaterThan(t[2][2]);
    expect(typst).toContain(`#apud-nota-de-fim("3", none, [`);
  });

  it("as latinas nas notas de fim valem pela página da nota de fim", () => {
    const d = documento([paragrafo(cita("silva", "1"), { texto: " e " }, cita("silva", "2"))]);
    const typst = typstDe(d, { ...LATINAS, "Nota de rodapé › lugar das notas": "no fim do trabalho" });
    expect(typst).toContain(`#apud-nota-de-fim("2", none, [#apud-latina(<apud-nota-1>, (), [#emph[#"Ibid."]#", p. 2"#"."], [#"SILVA, 2019, p. 2"#"."])#metadata(none)<apud-nota-2>])`);
    notasDoPdf(typst);
  });
});

describe("um estilo de notas importado no PDF (14d-3)", () => {
  it("o Chicago de notas: as notas do estilo e as da pessoa numa numeração só, no pé da página", () => {
    const d = documento([paragrafo(cita("silva", "1"), { texto: " e uma nota sua" }, { nota: { trechos: [{ texto: "Explicação." }] } }, { texto: " e " }, cita("silva", "2"), { texto: " e " }, cita("souza", "3"))]);
    const n = normaComEstiloDoZotero("abnt.txt", "chicago-notes-bibliography.csl");
    const { notas, avisos } = notasDoPdf(documentoParaTypstComLista(d, n.modelo, { csl: n.csl }));
    expect(avisos).toEqual([]);
    expect(notas.map((x) => [x.numero, x.texto.replace(/\u00a0/g, " ")])).toEqual([
      ["1", "Ana Silva, Obra da Silva (Vozes, 2019), 1."],
      ["2", "Explicação."],
      ["3", "Silva, Obra da Silva, 2."],
      ["4", "Bruno Souza, Obra do Souza (Vozes, 2020), 3."],
    ]);
  });
});

describe("a nota que começa com o caractere U+E000 (R0c-11, A-S8)", () => {
  // O "ref." com o número de outra nota (quando a numeração recomeça) usava um U+E000 no começo do pedaço como
  // marca. Um texto da pessoa que começasse com esse caractere (um símbolo de uma fonte, colado de outro programa)
  // virava a marca: a etiqueta saía <apud-nota-NaN>, e o PDF parava.
  const SIMBOLO = "";
  const semAutor: Referencia = { id: "manual", tipo: "livro", autores: [], titulo: `${SIMBOLO}Manual de boas práticas`, data: { ano: 2018 }, editora: "Vozes", cidade: "Petrópolis" };
  const doc: Documento = {
    ...documentoVazio(),
    referencias: [...REFS, semAutor],
    blocos: [titulo("Introdução"), paragrafo({ texto: "Uma obra sem autor " }, cita("manual", "7"), { texto: "." }), { tipo: "referencias" }],
  };

  for (const [nome, ajustes] of [
    ["numeração contínua", { "sistema de chamada": "notas" }],
    ["recomeça a cada capítulo, com o ref.", { "sistema de chamada": "notas", "Nota de rodapé › numeração das notas": "recomeça a cada capítulo", "notas, forma das seguintes": "ref. e o número da nota" }],
  ] as const)
    it(`${nome}: o PDF sai, com o caractere na nota`, () => {
      const { notas } = notasDoPdf(typstDe(doc, ajustes));
      expect(notas).toHaveLength(1);
      expect(notas[0].texto).toContain(`${SIMBOLO}MANUAL`);
    });
});
