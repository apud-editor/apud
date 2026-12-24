// Etapa 3l-1: a largura das colunas e o Quadro feito como tabela, na contagem
// das ilustrações, no código Typst, no PDF e nos valores prontos para o Word.

import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { describe, expect, it } from "vitest";
import { carregarModelo, carregarNorma, documentoDeProva } from "../../scripts/prova-lib";
import type { Bloco, Documento, Figura, Tabela } from "../documento/modelo";
import { notaDoQuadro, numerarIlustracoes, textoDaReferencia } from "../modelos/ilustracoes";
import { fiosDaTabela, larguraDasColunas, larguraDoTextoNaPagina } from "../forma/tabelas";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";

const compilador = criarCompiladorDeTeste();
const abnt = carregarNorma("abnt.txt").modelo;
const apa = carregarNorma("apa.txt").modelo;
const t = (texto: string) => [{ texto }];

const tabela = (extra: Partial<Tabela> = {}): Tabela => ({
  tipo: "tabela",
  titulo: t("Atividades da equipe"),
  fonte: t("Registro do serviço"),
  cabecalho: 1,
  linhas: [
    [t("Atividade"), t("Como acontece")],
    [t("Escuta"), t("Conversa inicial com a pessoa")],
    [t("Retorno"), t("Volta em até sete dias")],
  ],
  ...extra,
});
const figura = (especie?: "quadro" | "grafico"): Figura => ({ tipo: "figura", imagem: "x", titulo: t("Figura"), fonte: [], ...(especie ? { especie } : {}) });

function documento(...blocos: Bloco[]): Documento {
  const doc = structuredClone(documentoDeProva().documento);
  doc.blocos = [{ tipo: "paragrafo", trechos: t("Antes.") }, ...blocos];
  doc.referencias = [];
  doc.imagens = [];
  doc.abertura = { blocos: [], guardados: [], semIdentificacao: false };
  return doc;
}

function codigo(doc: Documento, arquivo = "abnt.txt", ajustes: Record<string, string> = {}): string {
  const n = carregarNorma(arquivo, ajustes);
  return documentoParaTypst(doc, n.modelo, { csl: n.csl });
}

/** Monta o PDF (o Typst tem de conseguir) e devolve o código, para conferir com sondas. */
function compila(typst: string): string {
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) {
    r.printDiagnostics();
    throw new Error("o Typst não montou o PDF");
  }
  return typst;
}

/** As páginas em que a tabela começa e termina (as marcas da continuidade do IBGE), por uma sonda no Typst. */
function paginasDaTabela(typst: string, prefixo: string): [number, number] {
  const sonda = `\n#context [#metadata((locate(<${prefixo}-inicio>).page(), locate(<${prefixo}-fim>).page())) <sonda>]\n`;
  const [r] = compilador.query({ mainFileContent: typst + sonda }, { selector: "<sonda>", field: "value" }) as [number, number][];
  return r;
}

describe("o Quadro feito como tabela na contagem (3l-1)", () => {
  it("na ABNT, conta como Quadro junto com o quadro feito como imagem e entra na lista de ilustrações", () => {
    const blocos: Bloco[] = [figura("quadro"), tabela(), tabela({ especie: "quadro" }), figura(), tabela()];
    const n = numerarIlustracoes(blocos, abnt);
    expect(n.map((x) => [textoDaReferencia(x), x.lista])).toEqual([
      ["Quadro 1", "ilustracoes"],
      ["Tabela 1", "tabelas"],
      ["Quadro 2", "ilustracoes"],
      ["Figura 1", "ilustracoes"],
      ["Tabela 2", "tabelas"],
    ]);
    expect(notaDoQuadro(tabela({ especie: "quadro" }), abnt, "ABNT")).toBeUndefined();
  });

  it("na APA, que não tem quadro, sai como Tabela, contado com as tabelas, com a nota discreta", () => {
    const blocos: Bloco[] = [figura("quadro"), tabela(), tabela({ especie: "quadro" }), tabela()];
    expect(numerarIlustracoes(blocos, apa).map((x) => [textoDaReferencia(x), x.lista])).toEqual([
      ["Figura 1", "ilustracoes"],
      ["Tabela 1", "tabelas"],
      ["Tabela 2", "tabelas"],
      ["Tabela 3", "tabelas"],
    ]);
    expect(notaDoQuadro(tabela({ especie: "quadro" }), apa, "APA")).toBe("A APA não tem quadro: sai como Tabela, contado com as tabelas, com os fios do quadro.");
    expect(notaDoQuadro(tabela(), apa, "APA")).toBeUndefined();
    expect(notaDoQuadro(tabela({ especie: "quadro" }), apa, "Revista X")).toMatch(/^O modelo Revista X não tem quadro/);
  });

  it("na numeração por capítulo, o quadro tem a contagem dele", () => {
    const n = carregarNorma("abnt.txt", { "Ilustrações › numeração": "por capítulo" }).modelo;
    const blocos: Bloco[] = [{ tipo: "titulo", nivel: 1, trechos: t("Método") }, tabela(), tabela({ especie: "quadro" })];
    expect(numerarIlustracoes(blocos, n).map(textoDaReferencia)).toEqual(["Tabela 1.1", "Quadro 1.1"]);
  });
});

describe("figuras e tabelas por capítulo (R17c)", () => {
  const PORCAPITULO = { "Ilustrações › numeração": "por capítulo" };
  const capitulo = (texto: string): Bloco => ({ tipo: "titulo", nivel: 1, trechos: t(texto) });

  it("a tabela do apêndice A e a do anexo A têm o mesmo número, e o PDF sai com uma marca para cada uma", () => {
    const typst = codigo(documento(capitulo("Um"), tabela(), { tipo: "apendice", trechos: t("Roteiro") } as Bloco, tabela(), { tipo: "anexo", trechos: t("Parecer") } as Bloco, tabela()), "abnt.txt", PORCAPITULO);
    expect(typst).toContain("<apud-tabela-1.1-inicio>");
    expect(typst).toContain("<apud-tabela-A.1-inicio>");
    expect(typst).toContain("<apud-tabela-A.1-2-inicio>");
    compila(typst);
  });

  it("a lista de referências ao fim de um capítulo não recomeça a contagem dos capítulos", () => {
    const blocos: Bloco[] = [capitulo("Um"), tabela(), { tipo: "referencias" }, capitulo("Dois"), tabela(), { tipo: "referencias" }, capitulo("Três"), tabela()];
    expect(numerarIlustracoes(blocos, carregarNorma("abnt.txt", PORCAPITULO).modelo).map(textoDaReferencia)).toEqual(["Tabela 1.1", "Tabela 2.1", "Tabela 3.1"]);
  });

  it("um capítulo depois do apêndice e da lista, do glossário ou do índice segue a contagem dos capítulos", () => {
    const n = carregarNorma("abnt.txt", PORCAPITULO).modelo;
    const apendice: Bloco = { tipo: "apendice", trechos: t("Roteiro") };
    const textos = (...blocos: Bloco[]) => numerarIlustracoes(blocos, n).map(textoDaReferencia);
    expect(textos(capitulo("Um"), tabela(), apendice, tabela(), { tipo: "referencias" }, tabela(), capitulo("Dois"), tabela())).toEqual(["Tabela 1.1", "Tabela A.1", "Tabela 1.2", "Tabela 2.1"]);
    expect(textos(capitulo("Um"), tabela(), { tipo: "indice" } as Bloco, capitulo("Dois"), tabela())).toEqual(["Tabela 1.1", "Tabela 2.1"]);
  });
});

describe("o Quadro feito como tabela no PDF (3l-1)", () => {
  it("na ABNT, sai como “Quadro 1”, fechado (todos os fios), com as células à esquerda e na largura do texto", () => {
    const typst = codigo(documento(tabela({ especie: "quadro" })));
    const daTabela = typst.slice(typst.indexOf("let grade("));
    expect(daTabela).toContain("stroke: 0.5pt,");
    expect(daTabela).not.toContain("align: (x, y) =>");
    expect(daTabela).toContain("grade((auto, ..((1fr,) * 1)))");
    expect(typst).toContain("Quadro 1 – Atividades da equipe");
    compila(typst);
  });

  it("na ABNT, sem larguras, o título sai uma vez só, no cabeçalho que se repete (3l-2: saía duas vezes)", () => {
    const typst = codigo(documento(tabela({ especie: "quadro" })));
    expect(typst.split("Quadro 1 – Atividades da equipe").length - 1).toBe(1);
    expect(typst).toContain("table.header(repeat: true, ..if topo");
    compila(typst);
  });

  it("o quadro longo sem larguras continua com o título e o “(continua)” em cada página", () => {
    const linhas = [[t("Semana"), t("Atendimentos")], ...Array.from({ length: 60 }, (_, k) => [t(String(k + 1)), t(String(k * 3))])];
    const typst = codigo(documento(tabela({ especie: "quadro", linhas })));
    expect(typst.split("Quadro 1 – Atividades da equipe").length - 1).toBe(1);
    expect(typst).toContain("[\\(continua\\)]");
    const [inicio, fim] = paginasDaTabela(compila(typst), "apud-quadro-1");
    expect(fim).toBeGreaterThan(inicio);
  });

  it("a tabela comum da ABNT continua com o desenho do IBGE", () => {
    const daTabela = codigo(documento(tabela())).split("let grade(")[1];
    expect(daTabela).toContain("align: (x, y) =>");
    expect(daTabela).not.toContain("stroke: 0.5pt,");
  });

  it("na APA, sai como “Tabela 1”, com todos os fios do quadro", () => {
    const typst = codigo(documento(tabela({ especie: "quadro" })), "apa.txt");
    expect(typst.split("let grade(")[1]).toContain("stroke: 0.5pt,");
    expect(typst).toContain("Tabela 1");
    expect(typst).not.toContain("Quadro 1");
    compila(typst);
  });

  it("o quadro segue o “só este” e o “Todos os iguais” do elemento dele, sem mexer nas tabelas", () => {
    const so = codigo(documento(tabela({ especie: "quadro", excecoes: { fios: "acima e abaixo do cabeçalho e no fim, sem fios nas laterais" } })));
    expect(so.split("let grade(")[1]).not.toContain("stroke: 0.5pt,");
    const todos = codigo(documento(tabela({ especie: "quadro" }), tabela()), "abnt.txt", { "Ilustrações › Tabela › Quadro › alinhamento das células": "cabeçalho ao centro, primeira coluna à esquerda, demais ao centro" });
    const [, doQuadro, daTabela] = todos.split("let grade(");
    expect(doQuadro).toContain("align: (x, y) =>");
    expect(doQuadro).toContain("stroke: 0.5pt,");
    expect(daTabela).not.toContain("stroke: 0.5pt,");
  });
});

describe("a largura das colunas no PDF (3l-1)", () => {
  it("sem larguras, o código é o de sempre (na largura do conteúdo, na ABNT)", () => {
    expect(codigo(documento(tabela()))).toContain("let natural = measure(");
  });

  it("com larguras, cada coluna sai com a parte dela e a tabela com a soma, no meio, sem medir nada", () => {
    const typst = codigo(documento(tabela({ larguras: [20, 40] })));
    expect(typst).not.toContain("let natural = measure(");
    expect(typst).toContain("grade((20fr, 40fr,))");
    expect(typst).toContain("pad(left: 20%, right: 20%)[");
    compila(typst);
  });

  it("à esquerda, a sobra fica toda à direita; na largura do texto, não há sobra", () => {
    const esquerda = codigo(documento(tabela({ larguras: [20, 40], excecoes: { posição: "à esquerda" } })));
    expect(esquerda).toContain("pad(right: 40%)[");
    const cheia = codigo(documento(tabela({ larguras: [30, 70] }))).split("let grade(")[1];
    expect(cheia).not.toContain("pad(");
    expect(cheia).toContain("grade((30fr, 70fr,))");
  });

  it("na APA, o título fica na largura do texto e só a grade fica estreita", () => {
    const typst = codigo(documento(tabela({ larguras: [25, 25] })), "apa.txt");
    expect(typst).toContain("#block(above: 0pt, below: 0pt, pad(left: 25%, right: 25%)[#grade((25fr, 25fr,))])");
    compila(typst);
  });

  it("a tabela longa do IBGE com larguras continua com o título, o cabeçalho e o “(continua)” em cada página", () => {
    const linhas = [[t("Semana"), t("Atendimentos")], ...Array.from({ length: 60 }, (_, k) => [t(String(k + 1)), t(String(k * 3))])];
    const typst = codigo(documento(tabela({ linhas, larguras: [30, 40] })));
    expect(typst).toContain("pad(left: 15%, right: 15%)[");
    expect(typst).toContain("table.header(repeat: true, ..if topo");
    expect(typst).toContain("[\\(continua\\)]");
    // A tabela começa numa página e termina em outra: o "(continua)" e o "(conclusão)" saem.
    const [inicio, fim] = paginasDaTabela(compila(typst), "apud-tabela-1");
    expect(fim).toBeGreaterThan(inicio);
  });
});

describe("a tabela como valores prontos para o Word (3l-1)", () => {
  it("com larguras, cada coluna em cm (pela largura do texto do papel e das margens) e a tabela com a soma", () => {
    expect(larguraDoTextoNaPagina(abnt)).toBe(16);
    expect(larguraDasColunas(tabela({ larguras: [25, 50] }), abnt)).toEqual({ forma: "fixa", colunas: [4, 8], total: 12, porcentagens: [25, 50] });
    // No papel Carta, a largura do texto é maior (21,59 cm menos as margens).
    const carta = carregarNorma("apa.txt", { "Página › papel": "Carta" }).modelo;
    expect(larguraDoTextoNaPagina(carta)).toBeCloseTo(21.59 - 2 * 2.54, 5);
    expect(larguraDasColunas(tabela({ larguras: [50, 50] }), carta)).toMatchObject({ forma: "fixa", colunas: [8.26, 8.26], total: 16.51 });
  });

  it("sem larguras, o Word ajusta sozinho: na largura do conteúdo (IBGE) ou na do texto", () => {
    expect(larguraDasColunas(tabela(), abnt)).toEqual({ forma: "automática", ajuste: "largura do conteúdo" });
    expect(larguraDasColunas(tabela(), apa)).toEqual({ forma: "automática", ajuste: "largura do texto" });
    // O quadro da ABNT fica na largura do texto (do Em branco); o "só esta" vale.
    expect(larguraDasColunas(tabela({ especie: "quadro" }), abnt)).toEqual({ forma: "automática", ajuste: "largura do texto" });
    expect(larguraDasColunas(tabela({ excecoes: { largura: "largura do texto" } }), abnt)).toEqual({ forma: "automática", ajuste: "largura do texto" });
  });

  it("os fios: o quadro com todos; a tabela da ABNT e da APA, os do IBGE, com os fios embaixo das linhas", () => {
    expect(fiosDaTabela(tabela({ especie: "quadro" }), abnt)).toEqual({ todos: true, embaixoDasLinhas: [] });
    expect(fiosDaTabela(tabela({ especie: "quadro" }), apa).todos).toBe(true);
    expect(fiosDaTabela(tabela({ fios: [1] }), abnt)).toEqual({ todos: false, embaixoDasLinhas: [1] });
    expect(fiosDaTabela(tabela(), apa).todos).toBe(false);
    expect(fiosDaTabela(tabela(), carregarModelo("em-branco.txt")).todos).toBe(true);
  });
});
