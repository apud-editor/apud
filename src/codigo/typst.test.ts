// O código de programação no PDF (R27d-1), montado de verdade: o que se copia dele, as páginas, os números das linhas.

import { describe, expect, it } from "vitest";
import "./gramaticas";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import type { Bloco } from "../documento/modelo";
import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { codigo, COMENTARIO_LONGO, ENGANOSO, EULER, h, normaDaProvaDeCodigo, p, t, trabalhoDeCodigo } from "../../scripts/prova-de-codigo";
import { comoSeCopia } from "../../scripts/copiar-do-pdf";
import { repartirLinha, semTabulacoes } from "./linhas-da-pagina";

const compilador = criarCompiladorDeTeste();
type Ajuste = [string, string, string];

function typstDe(blocos: Bloco[], ajustes: Ajuste[] = [], fonte = "Times New Roman"): string {
  const norma = normaDaProvaDeCodigo(fonte, ajustes);
  return documentoParaTypstComLista(trabalhoDeCodigo(norma, "beiradas", blocos), norma.modelo, { csl: norma.csl });
}
function pdfDe(typst: string): Uint8Array {
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) throw new Error(JSON.stringify(r.takeDiagnostics()?.shortDiagnostics));
  return compilador.pdf(r.result);
}
/** O que se copia do código, sem o título e a fonte. */
const copiado = async (blocos: Bloco[], ajustes: Ajuste[] = [], fonte?: string) => (await comoSeCopia(pdfDe(typstDe(blocos, ajustes, fonte)))).join("\n");

describe("o que se copia do PDF", () => {
  for (const fonte of ["Times New Roman", "Latin Modern Roman"]) {
    it(`o programa da prova sai inteiro, com os recuos e sem os números das linhas (${fonte})`, async () => {
      const texto = await copiado([codigo(EULER, "Euler", { linguagem: "python", numerarLinhas: true })], [], fonte);
      expect(texto.split("\n").map((l) => l.trimEnd()).join("\n")).toContain(EULER);
    });
  }

  it("sinais do Typst, aspas, traços, fi, espaços e linhas em branco não mudam, em qualquer destaque", async () => {
    for (const destaque of ["negrito e itálico", "colorido", "nenhum"]) {
      const curtas = ENGANOSO.split("\n").filter((l) => l.length < 60).map((l) => l.replace(/\t/g, "    ")).join("\n");
      const texto = await copiado([codigo(curtas, "Enganoso", { linguagem: "c" })], [["ilustracoes.codigo", "destaque do código", destaque]]);
      expect(texto.split("\n").map((l) => l.trimEnd()).join("\n")).toContain(curtas);
    }
  });

  it("no meio da frase e no título em maiúsculas, também não", async () => {
    const texto = await copiado([h(1, 'Com `printF("a--b")` no título'), p('Antes `#read("x") $y$ -- fi "z"` depois.')]);
    expect(texto).toContain('COM printF("a--b") NO TÍTULO');
    expect(texto).toContain('Antes #read("x") $y$ -- fi "z" depois.');
  });
});

describe("a linha que quebra num hífen", () => {
  // Em português, o Typst repete no começo da linha o hífen em que a anterior acabou: num comando, seria outro comando.
  const semEspacos = (s: string) => s.replace(/[\s\u00a0↪]/g, "");

  it("no meio da frase, o comando não ganha um hífen", async () => {
    const texto = semEspacos(await copiado(Array.from({ length: 24 }, (_, k) => p(`Para instalar as dependências, use o comando ${"m".repeat(k)} \`npm install --save-dev --no-audit\` (${k}).`))));
    for (let k = 0; k < 24; k++) expect(texto).toContain(`${"m".repeat(k)}npminstall--save-dev--no-audit(${k})`);
  });

  it("no código, os espaços do fim da linha não a partem de novo", async () => {
    const linhas = Array.from({ length: 24 }, (_, k) => `total = soma(${"x".repeat(k)}, primeira_parcela, segunda_parcela) - taxa-extra  # desconta a taxa do mes de janeiro`);
    const texto = semEspacos(await copiado([codigo(linhas.join("\n"), "T", { linguagem: "python" })]));
    for (const l of linhas) expect(texto).toContain(semEspacos(l));
  });
});

describe("as páginas", () => {
  it("o título nunca fica sozinho, e nenhuma página fica com uma linha só", () => {
    const programa = "a = 1\nb = 2\nc = 3\nd = 4\ne = 5\nf = 6";
    const casos = Array.from({ length: 26 }, (_, k) => k);
    const inteiro = typstDe([codigo(programa, "Programa", { numerarLinhas: true, fonte: t("os autores."), fontePropria: undefined })]);
    const inicio = inteiro.search(/#\[\n#set text\(hyphenate: false\)\n#block\(above: [^\n]*width: 100%\)\[\n#set par\(first-line-indent/);
    const [antes, bloco] = [inteiro.slice(0, inicio), inteiro.slice(inicio)];
    const marcado = (k: number) => bloco.replace("Programa", `#metadata("t${k}")<onde>Programa`).replace("os autores", `os autores#metadata("f${k}")<onde>`);
    const typst = `${antes}${casos.map((k) => `#pagebreak(weak: true)\n#v(${560 + k * 7}pt)\n${marcado(k)}`).join("\n")}
#context [#metadata((query(<onde>).map(m => (m.value, m.location().page())), query(<apud-numero-da-linha>).map(m => m.location().page())))<resposta>]`;
    const [marcas, linhas] = (compilador.query({ mainFileContent: typst }, { selector: "<resposta>" }) as { value: [[string, number][], number[]] }[])[0].value;
    let partidos = 0;
    casos.forEach((k) => {
      const onde = (m: string) => marcas.find(([x]) => x === `${m}${k}`)![1];
      const paginas = linhas.slice(k * 6, k * 6 + 6);
      expect(paginas).toHaveLength(6);
      expect(paginas[0], `caso ${k}: o título`).toBe(onde("t"));
      expect(paginas[5], `caso ${k}: a fonte`).toBe(onde("f"));
      for (const pagina of new Set(paginas)) expect(paginas.filter((x) => x === pagina).length, `caso ${k}`).toBeGreaterThan(1);
      if (new Set(paginas).size > 1) partidos++;
    });
    expect(partidos).toBeGreaterThan(3);
  });

  it("um comentário que passa de página continua comentário na página seguinte", () => {
    const typst = typstDe([codigo(COMENTARIO_LONGO, "Comentário", { linguagem: "c" })]);
    expect(typst).toContain(`#apud-ci(" * linha 70 do comentário")`);
    expect(pdfDe(typst).length).toBeGreaterThan(1000);
  });

  it("2 mil linhas, uma linha enorme e um código vazio saem, e depressa", () => {
    const grande = Array.from({ length: 2000 }, (_, i) => `    x_${i} = f(${i})  # comentário`).join("\n");
    const antes = Date.now();
    const typst = typstDe([codigo(grande, "Grande", { linguagem: "python", numerarLinhas: true }), codigo("a".repeat(9000), "Uma linha só"), codigo("", "Vazio", { numerarLinhas: true })]);
    const montado = Date.now() - antes;
    pdfDe(typst);
    expect(montado).toBeLessThan(3000);
    expect(Date.now() - antes).toBeLessThan(20000);
  });
});

describe("em duas colunas", () => {
  const linhas = (n: number) => Array.from({ length: n }, (_, k) => `linha_${k + 1} = ${k + 1}`);
  const emDuas = async (n: number) => comoSeCopia(pdfDe(typstDe([p("Antes."), codigo(linhas(n).join("\n"), "Largo", { duasColunas: true, linguagem: "python" }), p("Depois.")], [["pagina", "colunas", "duas"]])));

  it("o que ocupa as duas e não cabe numa página fica na coluna e continua nas seguintes, sem perder linha", async () => {
    for (const n of [20, 45, 60, 150]) {
      const paginas = (await emDuas(n)).map((f) => f.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("linha_")));
      expect(paginas.flat(), `${n} linhas`).toEqual(linhas(n));
      // Numa coluna cabem umas 57 linhas; o que passa do pé da página continua no arquivo, mas ninguém o vê.
      for (const daFolha of paginas) expect(daFolha.length, `${n} linhas`).toBeLessThanOrEqual(2 * 57);
      if (n === 60) expect(typstDe([codigo(linhas(n).join("\n"), "Largo", { duasColunas: true })], [["pagina", "colunas", "duas"]])).not.toContain(`scope: "parent"`);
      if (n === 20) expect(typstDe([codigo(linhas(n).join("\n"), "Largo", { duasColunas: true })], [["pagina", "colunas", "duas"]])).toContain(`scope: "parent"`);
    }
  });
});

describe("as referências a linhas e a camada dos números", () => {
  it("a linha citada tem a marca, a vazia também, e a apagada não impede o PDF", () => {
    const typst = typstDe([
      codigo("a\n\nc", "Três", { id: "cod", numerarLinhas: true, linhasCitadas: [{ id: "lin-a", linha: 1 }, { id: "lin-b", linha: 2 }] }),
      p("Ver @{lin-a}, @{lin-b#}, @{lin-sumiu} e @{cod}."),
    ]);
    expect(typst).toContain("[linha 2 do Código 1]");
    expect(typst).toContain("[3]");
    expect(typst).toContain("linha apagada");
    pdfDe(typst);
  });

  it("sem código, o trabalho não ganha nada; sem números, a camada da página é a de antes", () => {
    const sem = typstDe([p("Só texto.")]);
    expect(sem).not.toContain("apud-codigo");
    expect(sem).not.toContain("apud-letra-do-codigo");
    const semNumeros = typstDe([codigo("x", "X")]);
    const camada = (s: string) => s.split("\n").find((l) => l.startsWith("  foreground:"));
    expect(camada(semNumeros)).toBe(camada(sem));
    expect(camada(typstDe([codigo("x", "X", { numerarLinhas: true })]))).toContain("apud-numeros-das-linhas()");
  });
});

describe("a linha comprida", () => {
  const juntar = (l: { partes: { texto: string }[][] }) => l.partes.map((x) => x.map((y) => y.texto).join(""));
  it("quebra depois de um espaço, com o recuo dela, sem perder nada", () => {
    const linha = [{ texto: "    se (a) entao faca (b) e tambem (c) e mais (d)" }];
    const r = repartirLinha(linha, 20, false);
    expect(juntar(r).join("")).toBe(linha[0].texto);
    expect(juntar(r).slice(0, -1).every((x) => x.endsWith(" "))).toBe(true);
    expect(r.recuo).toBeCloseTo(4 * 0.6001);
  });
  it("sem espaço nenhum, corta onde couber; com recuo enorme, ainda anda", () => {
    expect(juntar(repartirLinha([{ texto: "x".repeat(100) }], 12, false)).join("")).toBe("x".repeat(100));
    const recuada = `${" ".repeat(80)}fim`;
    expect(juntar(repartirLinha([{ texto: recuada }], 12, false)).join("")).toBe(recuada);
  });
  it("a tabulação vai até a parada seguinte, também no meio e depois de espaços", () => {
    expect(semTabulacoes([{ texto: "\ta\tb" }, { texto: "  \tc" }]).map((x) => x.texto).join("")).toBe("    a   b   c");
  });
});
