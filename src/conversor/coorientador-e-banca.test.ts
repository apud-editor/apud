// R27o-4 (itens 36, 37 e 38): o coorientador na folha de rosto, na banca e nas idas e voltas; o destaque do nome de cada
// membro da banca; e o alinhamento da epígrafe, na Abertura e no começo de um capítulo, no PDF e no Word.

import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { CM, LARGURA_A4, lerPdf, linhaQueComeca, linhas } from "../../scripts/pdf-de-teste";
import { carregarNorma } from "../../scripts/prova-lib";
import { documentoVazio, nomeDoMembro, reordenarCoorientadores, type Bloco, type DadosDoTrabalho, type Documento } from "../documento/modelo";
import { documentoParaMarkdownComLista } from "../markdown/com-lista";
import { comCoorientadorNaBanca, membrosNaTela } from "../telas/banca";
import { limparDados } from "../telas/trabalho";
import { documentoParaWordComLista } from "../word/com-lista";
import { documentoParaTypstComLista } from "./com-lista";

const p = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
const FRASE = "A clínica começa pela escuta.";
const EPIGRAFE: Bloco = { tipo: "epigrafe", paragrafos: [[{ texto: FRASE }]], autoria: "Autora Fictícia" } as Bloco;

const doc = (blocos: Documento["blocos"], dados: Partial<DadosDoTrabalho> = {}): Documento => {
  const vazio = documentoVazio();
  return { ...vazio, dados: { ...vazio.dados, tipo: "tcc", titulo: "Um trabalho", autores: ["Ana Souza"], instituicao: "Universidade", curso: "Psicologia", cidade: "Itajaí", ano: 2026, orientador: "Marta Ribeiro", ...dados }, blocos };
};
const abnt = (regras: Record<string, string> = {}) => carregarNorma("abnt.txt", regras).modelo;
const typ = (d: Documento, modelo = abnt()) => documentoParaTypstComLista(d, modelo, { titulo: "T" });
const pdf = (d: Documento, modelo = abnt()) => lerPdf({ doc: d, modelo, typst: typ(d, modelo) });
const xml = async (d: Documento, modelo = abnt()) => strFromU8(unzipSync(await documentoParaWordComLista(d, modelo, { titulo: "T" }))["word/document.xml"]);
/** Cada parágrafo do Word: o texto, o alinhamento e se o texto inteiro dele, ou só o nome, sai em negrito. */
const paragrafos = (x: string) =>
  [...x.matchAll(/<w:p[ >].*?<\/w:p>/gs)].map(([w]) => ({
    texto: [...w.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""),
    jc: w.match(/<w:jc w:val="(\w+)"/)?.[1],
    negritos: [...w.matchAll(/<w:r>(.*?)<\/w:r>/gs)].filter(([, r]) => /<w:b\/>/.test(r)).map(([, r]) => r.match(/<w:t[^>]*>([^<]*)/)?.[1] ?? "").join(""),
  }));

const ROSTO: Documento["blocos"] = [{ tipo: "folhaDeRosto" } as unknown as Bloco, p("Texto.")];
const BANCA: Documento["blocos"] = [{ tipo: "folhaDeAprovacao" } as unknown as Bloco, p("Texto.")];

describe("o coorientador (item 36)", () => {
  it("sai na folha de rosto, logo abaixo do orientador, um por linha, com o rótulo dele", async () => {
    const d = doc(ROSTO, { coorientadores: ["Carla Mendes", "Rui Prado"] });
    const [folha] = await pdf(d);
    const textos = linhas(folha).map((l) => l.texto);
    const i = textos.findIndex((t) => t.startsWith("Orientador(a): Marta"));
    expect(textos.slice(i, i + 3)).toEqual(["Orientador(a): Marta Ribeiro", "Coorientador(a): Carla Mendes", "Coorientador(a): Rui Prado"]);
    const noWord = paragrafos(await xml(d)).map((x) => x.texto);
    // Um parágrafo por linha: numa quebra dentro do parágrafo justificado, o Word estica a linha de cima.
    const j = noWord.findIndex((t) => t.includes("Orientador(a): Marta"));
    expect(noWord.slice(j, j + 3)).toEqual(["Orientador(a): Marta Ribeiro", "Coorientador(a): Carla Mendes", "Coorientador(a): Rui Prado"]);
  });

  it("vazio, nada muda; e o rótulo se ajusta", async () => {
    expect(typ(doc(ROSTO, { coorientadores: [" ", ""] }))).toBe(typ(doc(ROSTO)));
    expect(typ(doc(ROSTO, { coorientadores: ["Carla Mendes"] }), abnt({ "Abertura › Folha de rosto › rótulo do coorientador": "Coorientação:" }))).toContain("Coorientação\\: Carla Mendes");
  });

  it("sem orientador, o coorientador sai assim mesmo", () => {
    expect(typ(doc(ROSTO, { orientador: undefined, coorientadores: ["Carla Mendes"] }))).toContain("Coorientador\\(a\\)\\: Carla Mendes");
  });

  it("entra na banca com o nome do campo dele, e a função do modelo", async () => {
    const d = comCoorientadorNaBanca({ ...doc([]).dados, coorientadores: ["Carla Mendes"], banca: [{ orientador: true }, { nome: "Ana Lima" }] });
    expect(membrosNaTela(d).map((m) => m.nome)).toEqual(["Marta Ribeiro", "Carla Mendes", "Ana Lima"]);
    const [folha] = await pdf({ ...doc(BANCA), dados: d });
    expect(linhas(folha).map((l) => l.texto)).toEqual(expect.arrayContaining([expect.stringMatching(/^Carla Mendes . Coorientador\(a\)$/)]));
  });

  it("tirar um coorientador do meio não troca o nome de quem está na banca", () => {
    const d = { ...doc([]).dados, coorientadores: ["A", "B", "C"], banca: [{ coorientador: 2 }, { coorientador: 3, titulacao: "Dr." }] };
    const sem = reordenarCoorientadores(d, [0, 2]);
    expect(sem.coorientadores).toEqual(["A", "C"]);
    expect(sem.banca!.map((m) => nomeDoMembro(sem, m))).toEqual(["B", "C"]);
    expect(limparDados({ ...d, coorientadores: ["", " B ", "C"] })).toMatchObject({ coorientadores: ["B", "C"], banca: [{ coorientador: 1 }, { coorientador: 2, titulacao: "Dr." }] });
  });

  it("vai para o Markdown, ao lado do orientador", () => {
    const md = documentoParaMarkdownComLista(doc(ROSTO, { coorientadores: ["Carla Mendes", "Rui Prado"] }), abnt(), {}).texto;
    expect(md).toMatch(/orientador: .*Marta Ribeiro"?\ncoorientador:\n {2}- "?Carla Mendes"?\n {2}- "?Rui Prado"?\n/);
    expect(documentoParaMarkdownComLista(doc(ROSTO), abnt(), {}).texto).not.toContain("coorientador");
  });
});

describe("o destaque do nome na banca (item 37)", () => {
  const d = doc(BANCA, { banca: [{ nome: "Ana Lima", titulacao: "Dra.", funcao: "Membro", instituicao: "UFSC" }] });
  const NEGRITO = { "Abertura › Peças › Banca › destaque do nome": "negrito" };

  it("no valor inicial, o nome sai como o resto; em negrito, só o nome muda, no PDF e no Word", async () => {
    expect(typ(d)).not.toContain('weight: "bold")[Dra. Ana Lima]');
    const antes = paragrafos(await xml(d)).find((x) => x.texto.includes("Ana Lima"))!;
    expect(antes.negritos).toBe("");
    const modelo = abnt(NEGRITO);
    expect(typ(d, modelo)).not.toBe(typ(d));
    const depois = paragrafos(await xml(d, modelo)).find((x) => x.texto.includes("Ana Lima"))!;
    expect(depois.negritos).toBe("Dra. Ana Lima");
    expect(depois.texto).toBe(antes.texto);
  });
});

describe("o alinhamento da epígrafe (item 38)", () => {
  const casos: [string, Documento["blocos"]][] = [
    ["na Abertura", [{ ...EPIGRAFE } as Bloco, { tipo: "sumario" } as unknown as Bloco, { tipo: "titulo", nivel: 1, trechos: [{ texto: "Um" }] }, p("Texto.")]],
    ["no começo de um capítulo", [{ tipo: "sumario" } as unknown as Bloco, { tipo: "titulo", nivel: 1, trechos: [{ texto: "Um" }] }, EPIGRAFE, p("Texto.")]],
  ];

  it.each(casos)("%s: vale na frase e na autoria, no PDF e no Word", async (_, blocos) => {
    const d = doc(blocos);
    const medir = async (regras: Record<string, string>) => {
      const modelo = abnt(regras);
      const pagina = (await pdf(d, modelo)).find((pg) => linhaQueComeca(pg, "A clínica"))!;
      const noWord = paragrafos(await xml(d, modelo));
      const jc = (t: string) => noWord.find((x) => x.texto.includes(t))!.jc;
      return { frase: linhaQueComeca(pagina, "A clínica")!, autoria: linhaQueComeca(pagina, "Autora")!, jc: [jc("A clínica"), jc("Autora")] };
    };
    const [meio, beira] = [LARGURA_A4 / 2, LARGURA_A4 - 2 * CM];
    const hoje = await medir({});
    expect(hoje.frase.x).toBeLessThan(meio + CM);
    expect(hoje.autoria.fim).toBeCloseTo(beira, 0);
    const direita = await medir({ "Abertura › Epígrafe › alinhamento": "à direita" });
    expect(direita.frase.fim).toBeCloseTo(beira, 0);
    expect(direita.jc).toEqual(["right", "right"]);
    const esquerda = await medir({ "Abertura › Epígrafe › alinhamento": "à esquerda", "Abertura › Epígrafe › alinhamento da autoria": "à esquerda" });
    expect(esquerda.autoria.x).toBeCloseTo(esquerda.frase.x, 0);
    expect(esquerda.autoria.fim).toBeLessThan(beira - CM);
    expect(esquerda.jc[1]).not.toBe("right");
    // Mudar a frase não muda a autoria, nem o contrário.
    expect(direita.autoria).toMatchObject({ x: hoje.autoria.x, fim: hoje.autoria.fim });
  });
});
