// As linguagens, o destaque e as linhas citadas do código de programação (R27d-1).

import { describe, expect, it } from "vitest";
import { codigoDeFora, linhasCitadasDepois, linhasCitadasQueValem } from "../documento/codigo";
import { documentoVazio, type Documento } from "../documento/modelo";
import { aspectoDoPedaco, linhasDestacadas, temLetraDeCodigo } from "./destaque";
import { linguagensDaPeca } from "./gramaticas";
import { LINGUAGENS, LINGUAGENS_MAIS_USADAS, linguagemDeFora, nomeQueSeLe } from "./linguagens";

const tipos = (codigo: string, linguagem: string) => linhasDestacadas(codigo, linguagem).map((l) => l.map((p) => `${p.tipo ?? "-"}:${p.texto}`));
const doTipo = (codigo: string, linguagem: string, tipo: string) => linhasDestacadas(codigo, linguagem).flatMap((l) => l.filter((p) => p.tipo === tipo).map((p) => p.texto.trim()));

/** Um código feito para enganar: aspas, crases, barras, tabulação, espaços seguidos, linhas em branco, letras de fora do latim e emoji. */
const ENGANOSO = '#read("x") $x$ \\ ] [ `a` ``b`` -- fi ff\n\t"abre\n    \n\n/* a\n b */ \'c  d\' <tag attr="1"> ção 变量 🙂 {% x %}\n"""doc\nfim"""  \n';

describe("as linguagens", () => {
  it("a lista é a da peça, com o Portugol, e nenhuma se repete", () => {
    expect(LINGUAGENS.map((l) => l.id).sort()).toEqual(linguagensDaPeca().sort());
    expect(new Set(LINGUAGENS.map((l) => l.nome.toLowerCase())).size).toBe(LINGUAGENS.length);
    expect(LINGUAGENS_MAIS_USADAS.map(nomeQueSeLe)).toEqual(["Python", "R", "C", "C++", "Java", "JavaScript", "MATLAB", "SQL", "Julia", "Fortran", "Bash", "LaTeX", "Portugol"]);
  });

  it("o nome que vem de fora vira o que se guarda", () => {
    const casos: [string | null, string | undefined][] = [["py", "python"], ["Python", "python"], ["C++", "cpp"], ["language-r", "r"], ["c#", "csharp"], ["m", "matlab"], ["h", "c"], ["sh", "bash"], ["{.python .numberLines}", "python"], ["python title=x", "python"], ["mermaid", "mermaid"], ["text", undefined], ["", undefined], [null, undefined], ["<x>", undefined], ["VisuAlg", "portugol"]];
    for (const [veio, fica] of casos) expect(linguagemDeFora(veio), String(veio)).toBe(fica);
  });
});

describe("o destaque", () => {
  it("em toda linguagem, os pedaços juntos dão o código exato, uma lista por linha", () => {
    for (const { id } of LINGUAGENS) {
      const linhas = linhasDestacadas(ENGANOSO, id);
      expect(linhas.map((l) => l.map((p) => p.texto).join("")).join("\n"), id).toBe(ENGANOSO);
      expect(linhas.flat().some((p) => p.texto.includes("\n") || !p.texto), id).toBe(false);
    }
  });

  it("palavras, comentários e textos; o de várias linhas se reparte", () => {
    expect(tipos('def f(x):  # raiz\n    return "a"', "python")).toEqual([["palavra:def", "-: ", "nome:f", "-:(x):  ", "comentario:# raiz"], ["-:    ", "palavra:return", "-: ", 'texto:"a"']]);
    expect(tipos("int x; /* um\n\n @see dois */", "c")).toEqual([["palavra:int", "-: x; ", "comentario:/* um"], [], ["comentario: @see dois */"]]);
    expect(doTipo("SELECT nome FROM t -- fim", "sql", "palavra")).toEqual(["SELECT", "FROM"]);
  });

  it("MATLAB, Julia, Fortran e LaTeX, que não estão no conjunto comum da peça", () => {
    expect(doTipo("for i = 1:3 % conta\nend", "matlab", "comentario")).toEqual(["% conta"]);
    expect(doTipo("function f(x)\nend", "julia", "palavra")).toEqual(["function", "end"]);
    expect(doTipo("program a\nend program a", "fortran", "palavra")).toContain("program");
    expect(doTipo("\\section{Um} % nota", "latex", "comentario")).toEqual(["% nota"]);
  });

  it("o Portugol, com acento e sem, em maiúsculas ou não", () => {
    const codigo = 'algoritmo "media"\nvar n: inteiro\ninicio\n  SE n >= 7 então\n    escreval("até") // aviso\n  senão\n    leia(n)\n  fimse\nfimalgoritmo';
    expect(doTipo(codigo, "portugol", "palavra")).toEqual(["algoritmo", "var", "inteiro", "inicio", "SE", "então", "escreval", "senão", "leia", "fimse", "fimalgoritmo"]);
    expect(doTipo(codigo, "portugol", "comentario")).toEqual(["// aviso"]);
    expect(doTipo(codigo, "portugol", "texto")).toEqual(['"media"', '"até"']);
    // Um nome que só começa como uma palavra não é ela.
    expect(doTipo("separador <- parada + média", "portugol", "palavra")).toEqual([]);
  });

  it("sem linguagem, ou com uma que a peça não conhece, o código inteiro sem destaque", () => {
    expect(tipos("a\n\nif b", "mermaid")).toEqual([["-:a"], [], ["-:if b"]]);
    expect(linhasDestacadas("", undefined)).toEqual([[]]);
  });

  it("o que cada destaque do modelo dá", () => {
    expect(aspectoDoPedaco({ texto: "def", tipo: "palavra" }, "negrito e itálico")).toEqual({ negrito: true });
    expect(aspectoDoPedaco({ texto: "# a", tipo: "comentario" }, "negrito e itálico")).toEqual({ italico: true });
    expect(aspectoDoPedaco({ texto: "1", tipo: "numero" }, "negrito e itálico")).toEqual({});
    expect(aspectoDoPedaco({ texto: "def", tipo: "palavra" }, "colorido")).toEqual({ cor: expect.stringMatching(/^#/) });
    expect(aspectoDoPedaco({ texto: "def", tipo: "palavra" }, "nenhum")).toEqual({});
  });

  it("duas mil linhas não demoram", () => {
    const codigo = Array.from({ length: 2000 }, (_, i) => `    x${i} = f("a", ${i})  # ${i}`).join("\n");
    const antes = performance.now();
    linhasDestacadas(codigo, "python");
    expect(performance.now() - antes).toBeLessThan(500);
  });
});

describe("as linhas citadas", () => {
  const CODIGO = "um\ndois\n\nquatro\ncinco";
  const depois = (de: number, ate: number, texto: string, linha = 3) => linhasCitadasDepois([{ id: "lin-a", linha }], CODIGO, { de, ate, texto }).map((l) => l.linha)[0];
  const em = (t: string) => CODIGO.indexOf(t);

  it("a linha nova antes a empurra; depois, não", () => {
    expect(depois(em("dois"), em("dois"), "novo\n")).toBe(4);
    expect(depois(em("dois") + 4, em("dois") + 4, "\n\n")).toBe(5);
    expect(depois(em("cinco"), em("cinco"), "x\n")).toBe(3);
    expect(depois(em("quatro") + 6, em("quatro") + 6, "\n    ")).toBe(3);
  });

  it("Enter no começo dela a leva para baixo; escrever nela não muda nada", () => {
    expect(depois(em("quatro"), em("quatro"), "\n")).toBe(4);
    expect(depois(em("quatro"), em("quatro"), "x")).toBe(3);
    expect(depois(em("quatro"), em("quatro") + 3, "")).toBe(3);
    // Apagar o que está escrito nela, sem a quebra: a linha vazia continua sendo ela.
    expect(depois(em("dois"), em("dois") + 2, "", 1)).toBe(1);
  });

  it("a linha apagada inteira perde o código; a de cima apagada a puxa", () => {
    expect(depois(em("quatro"), em("cinco"), "")).toBeUndefined();
    expect(depois(em("quatro") - 1, em("quatro") + 6, "")).toBeUndefined();
    expect(depois(em("dois"), em("quatro"), "")).toBe(1);
    // Juntar com a de cima (Backspace no começo): o que ela diz está na de cima.
    expect(depois(em("quatro") - 1, em("quatro"), "")).toBe(2);
  });

  it("o código inteiro trocado por outro, arrumado: acha a linha igual, a mais perto", () => {
    const novo = "zero\num\ndois\n\n  quatro\ncinco";
    expect(depois(0, CODIGO.length, novo)).toBe(4);
    expect(depois(0, CODIGO.length, "a\nb")).toBeUndefined();
    // Recuar várias linhas de uma vez: a mesma quantidade de linhas.
    expect(depois(0, CODIGO.length, CODIGO.replace(/^/gm, "  "))).toBe(3);
  });

  it("do arquivo, só as que existem, na ordem, sem um código repetido", () => {
    expect(linhasCitadasQueValem([{ id: "lin-b", linha: 4 }, { id: "lin-a", linha: 1 }, { id: "lin-a", linha: 2 }, { id: "lin-c", linha: 5 }, { id: "", linha: 0 }, { id: "lin-d", linha: 1.5 }, null], CODIGO)).toEqual([{ id: "lin-a", linha: 1 }, { id: "lin-b", linha: 4 }]);
    expect(linhasCitadasQueValem("x", CODIGO)).toEqual([]);
  });

  it("o que vem de fora: uma quebra só, sem caracteres de controle, com a tabulação", () => {
    expect(codigoDeFora("a\r\n\tb\r\u0000c")).toBe("a\n\tb\nc");
  });
});

describe("só o trabalho que tem código leva a letra e os estilos dele", () => {
  it("uma obra da biblioteca, que também guarda um “codigo”, e a palavra escrita no texto não contam", () => {
    const doc = documentoVazio();
    const com = (bloco: unknown) => temLetraDeCodigo({ ...doc, referencias: [{ id: "a", tipo: "livro", biblioteca: { codigo: "b1", revisao: 1 } }], blocos: [bloco] } as unknown as Documento);
    expect(com({ tipo: "paragrafo", trechos: [{ texto: "codigo" }] })).toBe(false);
    expect(com({ tipo: "paragrafo", trechos: [{ texto: "x", marcas: ["negrito", "codigo"] }] })).toBe(true);
    expect(com({ tipo: "codigo", codigo: "", titulo: [], fonte: [] })).toBe(true);
  });
});
