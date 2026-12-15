// Etapa 3d: "só este" em listas, figuras, tabelas e notas; o sumário com o
// destaque próprio de um título; e o "Todos os iguais" desses elementos (e do
// alinhamento da citação longa) chegando ao PDF.

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import { carregarModelo, carregarNorma, documentoDeProva, mapearImagens, normaDoModeloDaPessoa } from "../../scripts/prova-lib";
import { modeloAPartirDe } from "../modelos/arquivo-de-modelo";
import { propriedade } from "../modelos/elementos";
import type { ValorNoModelo } from "../modelos/tipos";
import { documentoParaTypstComLista as documentoParaTypst } from "./com-lista";
import type { Bloco, Excecoes } from "../documento/modelo";
import { naListaDoTrabalho, type DocumentoDeAntes } from "../forma/abertura-na-lista";

const compilador = NodeCompiler.create({ fontArgs: [{ fontPaths: [join(import.meta.dirname, "..", "..", "public", "fontes")] }] });

/** O documento de prova com exceções nos blocos dados (pela posição no texto). */
function prova(excecoes: Record<number, Excecoes> = {}, nota?: Excecoes): DocumentoDeAntes {
  const doc = structuredClone(documentoDeProva().documento);
  for (const [i, ex] of Object.entries(excecoes)) (doc.blocos[Number(i)] as Exclude<Bloco, { tipo: "quebra" | "paginaEmBranco" | "espaco" | "referencias" | "referenciaDaObra" }>).excecoes = ex;
  if (nota) {
    const b = doc.blocos[6];
    const t = b.tipo === "paragrafo" ? b.trechos.find((x) => "nota" in x) : undefined;
    if (!t || !("nota" in t)) throw new Error("o bloco 6 da prova não tem nota");
    t.nota.excecoes = nota;
  }
  return doc;
}

function codigo(doc: DocumentoDeAntes, arquivo = "abnt.txt", ajustes: Record<string, string> = {}): string {
  const n = carregarNorma(arquivo, ajustes);
  return documentoParaTypst(naListaDoTrabalho(doc, n.modelo), n.modelo, { csl: n.csl });
}

function compila(typst: string, doc: DocumentoDeAntes) {
  mapearImagens(compilador, naListaDoTrabalho(doc, carregarModelo("abnt.txt")));
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) {
    r.printDiagnostics();
    throw new Error("o Typst não compilou");
  }
}

/** O trecho do código de um bloco: da primeira linha que tem `inicio` até `ate` (a linha em branco seguinte). */
function trecho(typst: string, inicio: string, ate = "\n\n"): string {
  const i = typst.indexOf(inicio);
  if (i < 0) throw new Error(`não achei “${inicio}” no código`);
  const fim = typst.indexOf(ate, i);
  return typst.slice(typst.lastIndexOf("\n#", i) + 1, fim < 0 ? undefined : fim);
}

describe("“só esta lista”", () => {
  it("leva os marcadores, o recuo e o espaçamento dela; as outras listas seguem o modelo", () => {
    const doc = prova({ 3: { "marcador sem sequência": "•", "recuo à esquerda": "2 cm", entrelinha: "simples" } });
    const typst = codigo(doc);
    const lista = trecho(typst, "#[\n#set par(justify: true, leading: 0em");
    expect(lista).toContain("#let alinea(recuo, marcador, corpo) = block(above: 0em, below: 0em");
    expect(lista).toContain("#alinea(2cm, [•], [a descrição do serviço");
    expect(lista).toContain("#alinea(2cm + 1 * 1.25cm, [—], [escuta inicial");
    // Sem exceção, a lista é a de sempre: alíneas a), b), c) a 1,25 cm, sem regras próprias.
    const semExcecao = codigo(prova());
    expect(semExcecao).toContain("#alinea(1.25cm, [a\\)], [a descrição do serviço");
    expect(semExcecao).not.toContain("#[\n#set par(justify: true, leading: 0em");
    compila(typst, doc);
  });

  it("o marcador da sub-lista tem os três traços: travessão, meia-risca e hífen (3n-4a); na ABNT, sem escolha, é o travessão", () => {
    // A ABNT e a APA fixam essa regra; um modelo da pessoa (como o da UNIVALI) escolhe o traço.
    const sinais: Record<string, string> = { travessão: "—", "meia-risca": "–", hífen: "\\-" };
    for (const [valor, sinal] of Object.entries(sinais)) {
      const lido = propriedade("listas", "marcador da sub-lista")!.tipo.ler(valor, "marcador da sub-lista");
      if (!lido.ok) throw new Error(lido.erro);
      const escolha: ValorNoModelo = { valor: lido.valor, texto: lido.texto, origem: "Manual (teste)", situacao: { tipo: "confirmada" }, de: "Com traço" };
      const modelo = modeloAPartirDe(carregarModelo("abnt.txt"), "Com traço", { codigo: "m-10a010a010a0", data: "07/12/2026", diferencas: new Map([["listas", new Map([["marcador da sub-lista", escolha]])]]) });
      const norma = normaDoModeloDaPessoa(modelo);
      const typst = documentoParaTypst(prova(), norma.modelo, { csl: norma.csl });
      expect(typst, valor).toContain(`[${sinal}], [escuta inicial`);
      compila(typst, prova());
    }
    expect(codigo(prova())).toContain("#alinea(1.25cm + 1 * 1.25cm, [—], [escuta inicial");
  });

  it("o hífen vale também “só esta lista”, mesmo na ABNT, que pede travessão", () => {
    const doc = prova({ 3: { "marcador da sub-lista": "hífen" } });
    const typst = codigo(doc);
    expect(typst).toContain("#alinea(1.25cm + 1 * 1.25cm, [\\-], [escuta inicial");
    expect(typst).not.toContain("[—], [escuta inicial");
    compila(typst, doc);
  });

  it("o espaçamento das Listas para todas também vale (sai com as regras dela)", () => {
    const typst = codigo(prova(), "abnt.txt", { "Listas › entrelinha": "duplo" });
    expect(typst).toContain("#let alinea(recuo, marcador, corpo) = block(above: 1.15em, below: 1.15em");
  });
});

describe("“só esta figura” e “só esta tabela”", () => {
  it("a figura muda de posição e de espaço só nela", () => {
    const doc = prova({ 11: { posição: "à esquerda", "espaço depois": "nenhuma" } });
    const typst = codigo(doc);
    expect(typst).toContain("#block(above: 0.575em + 1 * 1.725em, below: 0.575em, breakable: false, width: 100%, align(left, block(width: 100%)[");
    compila(typst, doc);
  });

  it("a tabela leva a letra, os fios, o alinhamento das células e o espaçamento dela", () => {
    const doc = prova({ 14: { tamanho: "10 pt", fios: "todos os fios", "alinhamento das células": "à esquerda", entrelinha: "1,5" } });
    const typst = codigo(doc);
    const tabela = trecho(typst, "let grade(colunas, topo: true)", "})]");
    expect(tabela).toContain("  set text(size: 10pt)\n  set par(leading: 0.575em, spacing: 0.575em)");
    expect(tabela).toContain("table(columns: colunas, stroke: 0.5pt, inset:");
    expect(tabela).not.toContain("align: (x, y) =>");
    // O título que se repete em cada página fica com a letra do texto e sem moldura.
    expect(tabela).toContain("stroke: none)[#set text(size: 12pt); ");
    expect(codigo(prova())).not.toContain("set text(size: 10pt)\n  set par(leading: 0em");
    compila(typst, doc);
  });

  it("“todos os iguais” na Figura e na Tabela chega ao PDF, cada uma no seu elemento", () => {
    const typst = codigo(prova(), "abnt.txt", { "Ilustrações › Figura › posição": "à esquerda", "Ilustrações › Tabela › tamanho": "11 pt" });
    expect(typst).toContain("align(left, block(width: 100%)[");
    expect(typst).toContain("  set text(size: 11pt)");
  });
});

describe("“só esta nota”", () => {
  it("a nota leva uma etiqueta, e a regra do rodapé lê a forma dela pela etiqueta", () => {
    const doc = prova({}, { tamanho: "8 pt", entrelinha: "1,5" });
    const typst = codigo(doc);
    expect(typst).toContain(`#let apud-notas = ("apud-nota-1": (tamanho: 8pt, entre: 0.575em),)`);
    expect(typst).toContain("]<apud-nota-1>");
    expect(typst).toContain("  set text(size: if propria == none { 10pt } else { propria.tamanho })");
    compila(typst, doc);
    const notas = compilador.query({ mainFileContent: typst }, { selector: "footnote" }) as Array<{ label?: string }>;
    // Antes da nota do texto, a da afiliação (3k-1b): o documento de prova tem a página de título, e na ABNT a
    // afiliação vai numa nota; os dois autores têm a mesma, e o segundo repete a chamada (sem etiqueta).
    expect(notas.map((n) => n.label ?? "")).toEqual(["<apud-afiliacao-paginaDeTitulo-1>", "", "<apud-nota-1>"]);
  });

  it("sem nota com exceção, a regra do rodapé é a de sempre", () => {
    const typst = codigo(prova());
    expect(typst).not.toContain("apud-notas");
    expect(typst).toContain("  set text(size: 10pt)\n  set par(justify: true, leading: 0em, spacing: 0em, first-line-indent: 0pt)");
  });
});

describe("sumário com o destaque próprio do título", () => {
  it("o título com “só este” no destaque sai assim no sumário; os outros, com o destaque do nível", () => {
    const doc = prova({ 5: { destaque: "negrito", "maiúsculas sozinho": "não" } });
    const typst = codigo(doc);
    expect(typst).toContain(`#heading(level: 2, numbering: (..n) => "2.1")[O serviço de saúde mental] <apud-titulo-5>`);
    expect(typst).toContain(`  let proprios = ("apud-titulo-5": x => strong(x),)`);
    expect(typst).toContain("let d(x) = if chave in proprios { proprios.at(chave)(x) } else { destaque-do-titulo(it.level, x) }");
    // O número 2.1 entra na conta da largura com o destaque do título.
    expect(typst).toContain(String.raw`strong([2\.1])`);
    compila(typst, doc);
  });

  it("sem sumário, o título não leva etiqueta (o código fica como antes)", () => {
    const doc = prova({ 5: { destaque: "negrito" } });
    doc.abertura.blocos = doc.abertura.blocos.filter((b) => b.tipo !== "sumario");
    expect(codigo(doc)).not.toContain("<apud-titulo-");
  });
});

describe("alinhamento da citação longa", () => {
  it("“Todos os iguais” chega ao PDF (antes, só o “só esta” chegava)", () => {
    const citacao = (typst: string) => trecho(typst, "#block(above: 0.575em + 1 * 1.725em, below: 0.575em + 1 * 1.725em, pad(left: 4cm)[");
    expect(citacao(codigo(prova(), "abnt.txt", { "Citação longa › alinhamento": "à esquerda" }))).toContain("#set par(justify: false)\n#set align(left)");
    // Igual ao do texto: nada a mais (como antes).
    expect(citacao(codigo(prova()))).not.toContain("#set par(justify");
  });
});
