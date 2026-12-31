// O algoritmo no PDF (R27d-2), montado de verdade: os números iguais aos do LaTeX, o que se copia, as páginas e as referências.

import { describe, expect, it } from "vitest";
import { documentoParaTypstComLista } from "../conversor/com-lista";
import type { Bloco } from "../documento/modelo";
import { criarCompiladorDeTeste } from "../../scripts/compilador-de-teste";
import { comoSeCopia } from "../../scripts/copiar-do-pdf";
import { algoritmo, DO_LATEX, METODO_DE_EULER, trabalhoDeAlgoritmo } from "../../scripts/prova-de-algoritmo";
import { codigo, normaDaProvaDeCodigo, p, t } from "../../scripts/prova-de-codigo";
import { enunciado } from "../../scripts/prova-de-teoremas";

const compilador = criarCompiladorDeTeste();
type Ajuste = [string, string, string];
const ESCRITO: Ajuste = ["ilustracoes.algoritmo", "fim dos blocos", "escrito"];
const DUAS: Ajuste = ["pagina", "colunas", "duas"];

function typstDe(blocos: Bloco[], ajustes: Ajuste[] = []): string {
  const norma = normaDaProvaDeCodigo("Times New Roman", ajustes);
  return documentoParaTypstComLista(trabalhoDeAlgoritmo(norma, "do LaTeX", blocos), norma.modelo, { csl: norma.csl });
}
function pdfDe(typst: string): Uint8Array {
  const r = compilador.compile({ mainFileContent: typst });
  if (!r.result) throw new Error(JSON.stringify(r.takeDiagnostics()?.shortDiagnostics));
  return compilador.pdf(r.result);
}
const copiado = async (blocos: Bloco[], ajustes: Ajuste[] = []) => (await comoSeCopia(pdfDe(typstDe(blocos, ajustes)))).join("\n");
/** Pergunta alguma coisa ao documento montado. */
const perguntar = <T>(typst: string, conta: string): T => (compilador.query({ mainFileContent: `${typst}\n#context [#metadata(${conta})<resposta>]` }, { selector: "<resposta>" }) as { value: T }[])[0].value;
const NUMEROS = "query(<apud-numero-do-passo>).map(m => m.value.at(0))";
/** Onde começa o bloco do algoritmo, no texto do Typst. */
const partido = (typst: string, titulo: string): [string, string] => {
  const doTitulo = typst.lastIndexOf(titulo);
  const inicio = typst.lastIndexOf("\n#[\n#set text(hyphenate: false)", doTitulo);
  return [typst.slice(0, inicio), typst.slice(inicio)];
};

describe("os números", () => {
  const ate = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));
  it("o Método de Euler tem 10 linhas com só o traço e 12 com o 'fim' escrito, como no LaTeX, e a referência acompanha", async () => {
    expect(perguntar(typstDe(DO_LATEX), NUMEROS)).toEqual(ate(10));
    expect(perguntar(typstDe(DO_LATEX, [ESCRITO]), NUMEROS)).toEqual(ate(12));
    expect((await copiado(DO_LATEX)).replace(/\s+/g, " ")).toMatch(/A linha 6 do Algoritmo 1 para a conta .* e a linha 10 do Algoritmo 1 devolve/);
    expect((await copiado(DO_LATEX, [ESCRITO])).replace(/\s+/g, " ")).toMatch(/A linha 6 do Algoritmo 1 para a conta .* e a linha 12 do Algoritmo 1 devolve/);
  });

  it("não vão na cópia", async () => {
    const texto = await copiado([algoritmo("leia os dados\nse vazio então\n  pare\nsome tudo", "Curto")]);
    expect(texto.split("\n").map((l) => l.trim()).join("\n")).toContain("leia os dados\nse vazio então\npare\nsome tudo\n");
  });

  it("ficam na base do texto da linha, também ao lado de um somatório", () => {
    const typst = typstDe([algoritmo("some $\\displaystyle\\sum_{i=1}^{n}\\frac{x_i^2}{y_i}$#\nsome#", "Alto")]).replace(/\\?#\]/g, "#box[#metadata(none)<base>]]");
    const [doNumero, doTexto] = perguntar<[number[], number[]]>(typst, "(query(<apud-numero-do-passo>).map(m => m.location().position().y.pt()), query(<base>).map(m => m.location().position().y.pt()))");
    expect(doTexto).toHaveLength(2);
    doNumero.forEach((y, i) => expect(Math.abs(y - doTexto[i]), `linha ${i + 1}`).toBeLessThan(0.5));
  });
});

describe("as páginas", () => {
  it("o título, as duas primeiras linhas, as duas últimas e a fonte nunca se separam, e o que cabe numa página não se parte", () => {
    const typst = typstDe([algoritmo("a\nb\nenquanto c faça\n  d\n  e\nf", "TITULO", { fontePropria: undefined, fonte: t("AUTORES.") })]);
    const [antes, bloco] = partido(typst, "TITULO");
    const casos = Array.from({ length: 24 }, (_, k) => k);
    const marcado = (k: number) => bloco.replace("TITULO", `#metadata("t${k}")<onde>T`).replace("AUTORES", `#metadata("f${k}")<onde>A`);
    const inteiro = `${antes}\n${casos.map((k) => `#pagebreak(weak: true)\n#v(${560 + k * 7}pt)\n${marcado(k)}`).join("\n")}`;
    const [marcas, linhas] = perguntar<[[string, number][], number[]]>(inteiro, "(query(<onde>).map(m => (m.value, m.location().page())), query(<apud-numero-do-passo>).map(m => m.location().page()))");
    expect(linhas).toHaveLength(6 * casos.length);
    casos.forEach((k) => {
      const paginas = new Set([...linhas.slice(k * 6, k * 6 + 6), ...marcas.filter(([m]) => m === `t${k}` || m === `f${k}`).map(([, x]) => x)]);
      expect(paginas.size, `caso ${k}`).toBe(1);
    });
  });

  it("o que não cabe numa página continua na seguinte, sem perder linha, numa coluna e em duas", async () => {
    const passos = Array.from({ length: 130 }, (_, i) => (i % 3 ? `  passo${i} aqui` : `enquanto x${i} faça`));
    for (const [ajustes, mais] of [[[], {}], [[DUAS], {}], [[DUAS], { duasColunas: true as const }]] as [Ajuste[], object][]) {
      const typst = typstDe([p("Antes."), algoritmo(passos.join("\n"), "Comprido", { ...mais, fontePropria: undefined, fonte: t("os autores.") }), p("Depois.")], ajustes);
      const texto = await comoSeCopia(pdfDe(typst));
      const achados = texto.flatMap((f) => f.split("\n").map((l) => l.trim())).filter((l) => /^(passo\d|enquanto)/.test(l));
      expect(achados).toEqual(passos.map((l) => l.trim()));
      expect(texto.length).toBeGreaterThan(1);
      // Nada passa do pé da página.
      const alturas = perguntar<number[]>(typst, "query(<apud-numero-do-passo>).map(m => m.location().position().y.pt())");
      expect(Math.max(...alturas)).toBeLessThan(842 - 56);
    }
  });

  it("mil linhas saem depressa", () => {
    const antes = Date.now();
    pdfDe(typstDe([algoritmo(Array.from({ length: 1000 }, (_, i) => `${"  ".repeat(i % 4)}${i % 4 < 3 ? `enquanto $x_${i}>0$ faça` : "some"}`).join("\n"), "Grande")]));
    expect(Date.now() - antes).toBeLessThan(20000);
  });
});

describe("os casos que podiam impedir o PDF de sair", () => {
  it("a referência a uma linha apagada, vazia ou sem número", async () => {
    const texto = (await copiado([
      algoritmo("Entrada: os dados{lin-e}\nsome\n{lin-v}\npare{lin-p}", "Três", { id: "alg" }),
      p("Apagada: @{lin-sumiu}. Vazia: @{lin-v}. Entrada: @{lin-e}. Certa: @{lin-p}. Só: @{lin-p#}."),
    ])).replace(/\s+/g, " ");
    expect(texto).toContain("Apagada: [linha apagada].");
    expect(texto).toContain("Certa: linha 2 do Algoritmo 1. Só: 2.");
  });

  it("sem linha escrita, dentro de um teorema, no meio de um nível que pula e com sinais do Typst", async () => {
    const pulado = { ...algoritmo("a\nb", "Pulado") };
    pulado.linhas = [{ nivel: 3, trechos: t("a") }, { nivel: 7, trechos: t("b") }];
    const texto = await copiado([algoritmo("", "Vazio"), ...enunciado("teorema", {}, p("Para:"), algoritmo("se a então\n  pare", "Dentro")), pulado, algoritmo('#read(x) _b_ <c> @d = - + [1] \\ // #fim', "Sinais")]);
    expect(texto).toContain("#read(x) _b_ <c> @d = - + [1] \\ // #fim");
  });
});

describe("o que não muda", () => {
  it("sem algoritmo, o trabalho não ganha nada", () => {
    expect(typstDe([p("Só texto."), codigo("x", "X", { numerarLinhas: true })])).not.toMatch(/apud-passo|dos-passos/);
  });
  it("sem os números, a camada da página não os procura", () => {
    const camada = (b: Bloco[]) => typstDe(b).split("\n").find((l) => l.startsWith("  foreground:"));
    expect(camada([algoritmo("a", "A", { semNumeros: true })])).toBe(camada([p("a")]));
    expect(camada([algoritmo("a", "A")])).toContain("apud-numeros-dos-passos()");
  });
  it("num teorema, o algoritmo não fica em itálico, e o comentário fica", () => {
    const typst = typstDe(enunciado("teorema", {}, p("Para:"), algoritmo(METODO_DE_EULER.replace(/\{lin-\w+\}/g, ""), "Dentro")));
    const [, bloco] = partido(typst, "Dentro");
    expect(typst).toMatch(/style: "normal"/);
    expect(bloco).toMatch(/(emph\[|_)\/\/ ainda há reagente|emph\[\\\/\\\/ ainda/);
  });
});
