// Os atalhos da pessoa (R27e-1): o que cada um vale, sem se juntar com o vizinho, e o que não tem fim.

import { describe, expect, it } from "vitest";
import { atalhosDoArquivo, comMaisCaixas, comOutroNome, comVale, lerDefinicoes, NOME_TOMADO, porExtenso, problemaDoAtalho, semOAtalho, temDefinicoes, valeDe, type Atalho } from "./atalhos";
import { mesmaFormula } from "./ida-e-volta";
import { codigoInteiro, lerCodigo, lerFormula } from "./ler";
import { formulaEmTexto } from "./texto";

const LISTA: Atalho[] = [
  { nome: "R", valor: "\\mathbb{R}" },
  { nome: "dobro", valor: "a+b" },
  { nome: "vetor", valor: "\\mathbf{#1}", caixas: 1 },
  { nome: "norma", valor: "\\left\\lVert #1\\right\\rVert", caixas: 1 },
  { nome: "par", valor: "(#1, #2)", caixas: 2 },
  { nome: "soma", valor: "\\sum" },
  { nome: "recebe", valor: "\\leftarrow" },
  { nome: "agua", valor: "H2O" },
  { nome: "de", valor: "\\ce{H#1O}", caixas: 1 },
  { nome: "gelo", valor: "\\text{gelo #1}", caixas: 1 },
  { nome: "tres", valor: "3" },
  { nome: "RR", valor: "\\R\\times\\R" },
];
const extenso = (x: string, lista = LISTA) => {
  const r = porExtenso(x, lista);
  return "motivo" in r ? `ERRO: ${r.motivo}` : r.codigo;
};

describe("o que um atalho vale", () => {
  it.each([
    ["x\\in\\R", "x\\in\\mathbb{R}"],
    ["2\\R", "2\\mathbb{R}"],
    ["\\R^2", "\\mathbb{R}^2"],
    ["\\dobro^2", "{a+b}^2"],
    ["\\dobro'", "{a+b}'"],
    ["\\dobro c", "a+b c"],
    ["\\recebe x", "\\leftarrow x"],
    ["\\soma_{i}^n", "\\sum_{i}^n"],
    ["x_\\vetor{a}", "x_{\\mathbf{a}}"],
    ["x^\\R", "x^{\\mathbb{R}}"],
    ["\\frac\\R2", "\\frac{\\mathbb{R}}2"],
    ["\\frac{1}\\R", "\\frac{1}{\\mathbb{R}}"],
    ["\\sqrt[3]\\R", "\\sqrt[3]{\\mathbb{R}}"],
    ["\\vetor{x}+\\vetor y", "\\mathbf{x}+\\mathbf{y}"],
    ["\\vetor", "\\mathbf{}"],
    ["\\vetor+1", "\\mathbf{+}1"],
    ["\\vetor{\\vetor{a}}", "\\mathbf{\\mathbf{a}}"],
    ["\\norma\\vetor{x}", "\\left\\lVert \\mathbf{x}\\right\\rVert"],
    ["\\norma*{x}", "\\left\\lVert x\\right\\rVert"],
    ["\\norma[\\big]{x}", "\\left\\lVert x\\right\\rVert"],
    ["\\norma{x}^2", "\\left\\lVert x\\right\\rVert^2"],
    ["\\par{x}{y}^2", "{(x, y)}^2"],
    ["\\par{x}", "(x, {})"],
    ["1\\tres", "1{3}"],
    ["\\tres,5", "{3},5"],
    ["\\RR", "\\mathbb{R}\\times\\mathbb{R}"],
    ["\\ce{\\agua}", "\\ce{H2O}"],
    ["\\de{2}", "\\ce{H2O}"],
    ["\\ce{HC#CH}", "\\ce{HC#CH}"],
    ["\\text{em \\R}", "\\text{em $\\mathbb{R}$}"],
    ["\\text{em $\\R$ e }\\R", "\\text{em $\\mathbb{R}$ e }\\mathbb{R}"],
    ["\\gelo{a b}", "\\text{gelo a b}"],
    ["\\\\R", "\\\\R"],
    ["\\Real", "\\Real"],
    ["a & \\vetor \\\\ b", "a & \\mathbf{} \\\\ b"],
  ])("%s", (codigo, vale) => {
    expect(extenso(codigo)).toBe(vale);
  });

  it("sem atalho nenhum, a fórmula é ela mesma, e não ganha nada", () => {
    const f = { formula: "\\frac{1}{2}" };
    expect(comVale(f, LISTA)).toBe(f);
    expect(valeDe("x^2", LISTA)).toBeUndefined();
    expect(comVale({ formula: "\\R", vale: "\\mathbb{R}" }, [])).toEqual({ formula: "\\R" });
  });

  it("no caminho todo se lê a fórmula por extenso, e o erro aponta para o que a pessoa escreveu", () => {
    const f = comVale({ formula: "\\R + \\foo" }, LISTA);
    expect(lerFormula(f).erro).toMatchObject({ motivo: expect.stringContaining("\\foo"), onde: "\\R + ".length });
    expect(formulaEmTexto(comVale({ formula: "x \\in \\R" }, LISTA))).toBe("x ∈ R");
    expect(codigoInteiro(comVale({ formula: "\\R" }, LISTA))).toBe("\\mathbb{R}");
    expect(lerFormula({ formula: "\\R" }).erro?.motivo).toContain("\\R");
  });

  it("duas listas com o mesmo nome não se confundem: a memória do leitor guarda o que ele vale", () => {
    const outra: Atalho[] = [{ nome: "R", valor: "\\rho" }];
    expect(formulaEmTexto(comVale({ formula: "\\R" }, LISTA))).toBe("R");
    expect(formulaEmTexto(comVale({ formula: "\\R" }, outra))).toBe("ρ");
    expect(formulaEmTexto(comVale({ formula: "\\R" }, LISTA))).toBe("R");
  });
});

describe("o que não tem fim", () => {
  it("o que chama a si mesmo, sozinho ou por outro, para com o motivo", () => {
    expect(extenso("\\a", [{ nome: "a", valor: "x\\a" }])).toContain("\\a chama a si mesmo");
    expect(extenso("\\a", [{ nome: "a", valor: "\\b" }, { nome: "b", valor: "\\a" }])).toContain("chama a si mesmo");
    const f = comVale({ formula: "\\a" }, [{ nome: "a", valor: "x\\a" }]);
    expect(lerFormula(f).erro?.motivo).toBe("o atalho \\a chama a si mesmo");
    expect(codigoInteiro(f)).toBe("\\a");
    expect(formulaEmTexto(f)).toBe("\\a");
  });

  it("os que se dobram a cada passo param no tamanho, depressa, também os que não escrevem nada", () => {
    const letras = "abcdefghijklmnopqrstuvwxyz".split("");
    const dobra = (fim: string): Atalho[] => letras.map((l, i) => ({ nome: `z${l}`, valor: i < 25 ? `\\z${letras[i + 1]}\\z${letras[i + 1]}` : fim }));
    const antes = Date.now();
    expect(extenso("\\za", dobra("x"))).toMatch(/^ERRO/);
    expect(extenso("\\za", dobra("{}"))).toMatch(/^ERRO/);
    let dentro = "x";
    for (let i = 0; i < 18; i++) dentro = `\\d{${dentro}}`;
    expect(extenso(dentro, [{ nome: "d", valor: "#1#1", caixas: 1 }])).toMatch(/^ERRO/);
    expect(extenso("\\d{".repeat(500) + "}".repeat(500), [{ nome: "d", valor: "#1\\text{#1}\\ce{#1}", caixas: 1 }])).toMatch(/^ERRO/);
    expect(Date.now() - antes).toBeLessThan(1500);
  });

  it("um código torto não derruba nada", () => {
    for (const x of ["\\vetor{", "\\vetor}", "\\par{a}{", "\\vetor\\", "\\text{\\R", "$\\R", "\\text{$\\R}", "\\begin{\\R}", "\\left\\R", "\\ce{\\R", "\\sqrt[\\R]{x}"]) expect(typeof extenso(x), x).toBe("string");
  });
});

describe("mudar um atalho em uso", () => {
  it("o nome novo entra em todo lugar, e só nele", () => {
    expect(comOutroNome("\\R+\\RR+\\\\R \\norma{\\R}", "R", "Reais")).toBe("\\Reais+\\RR+\\\\R \\norma{\\Reais}");
  });

  it("apagado, fica por extenso, e os outros continuam atalhos", () => {
    const tira = (x: string, nome: string) => semOAtalho(x, LISTA.find((a) => a.nome === nome)!, LISTA);
    expect(tira("\\norma{\\R}+\\R^2", "R")).toBe("\\norma{\\mathbb{R}}+\\mathbb{R}^2");
    expect(tira("\\norma{\\R}+\\norma{\\norma{x}}", "norma")).toBe("\\left\\lVert \\R\\right\\rVert+\\left\\lVert \\left\\lVert x\\right\\rVert\\right\\rVert");
    expect(tira("\\R\\times\\R", "R")).toBe("\\mathbb{R}\\times\\mathbb{R}");
    expect(tira("\\dobro^2", "dobro")).toBe("{a+b}^2");
    expect(tira("x^2", "R")).toBe("x^2");
  });

  it("apagado, a fórmula continua valendo o mesmo", () => {
    for (const x of ["\\norma{\\vetor{x}}^2+\\par{\\R}{\\dobro}", "\\frac\\R2", "x_\\vetor{a}", "\\text{em \\R}", "\\ce{\\agua}", "\\par{1}", "2\\tres"])
      for (const a of LISTA) {
        const resto = LISTA.filter((b) => b !== a).map((b) => ({ ...b, valor: semOAtalho(b.valor, a, LISTA) }));
        expect(mesmaFormula(extenso(semOAtalho(x, a, LISTA), resto), extenso(x)), `${x} sem \\${a.nome}: ${semOAtalho(x, a, LISTA)}`).toBe(true);
      }
  });

  it("com mais caixas, as que faltam entram vazias, sem engolir o vizinho", () => {
    const vetor = LISTA.find((a) => a.nome === "vetor")!;
    expect(comMaisCaixas("\\vetor{a}b+\\vetor{\\vetor c}", vetor, LISTA, 2)).toBe("\\vetor{a}{}b+\\vetor{\\vetor{c}{}}{}");
    expect(comMaisCaixas("\\R x", LISTA[0], LISTA, 1)).toBe("\\R{} x");
  });
});

describe("criar um atalho", () => {
  it("o nome: letras sem acento, que não sejam de outro sinal nem de outro atalho", () => {
    const nome = (n: string) => problemaDoAtalho({ nome: n, valor: "x" }, LISTA);
    for (const n of ["alpha", "qty", "ce", "bar", "kilo", "left", "begin", "frac"]) expect(nome(n), n).toBe(NOME_TOMADO);
    for (const n of ["média", "x1", "a b", ""]) expect(nome(n), n).not.toBeNull();
    expect(nome("R")).toContain("Já existe");
    for (const n of ["r", "N", "sen", "ket", "media", "Norma"]) expect(nome(n), n).toBeNull();
  });

  it("o valor: precisa se ler, com até quatro caixas seguidas", () => {
    const valor = (v: string) => problemaDoAtalho({ nome: "novo", valor: v }, LISTA);
    for (const v of ["", "\\frac{", "\\naoexiste", "#1#2#3#4#5", "#2", "x\\novo"]) expect(valor(v), v).not.toBeNull();
    for (const v of ["\\R^2", "#1+#2+#3+#4", "\\ce{HC#CH}", "\\ce{H#1O}", "$x$"]) expect(valor(v), v).toBeNull();
  });

  it("as definições do LaTeX coladas viram atalhos, e as que não dá dizem por quê", () => {
    const colado = [
      "\\newcommand{\\R}{\\mathbb{R}} % os reais",
      "\\renewcommand{\\N}{\\mathbb{N}}\\newcommand\\Z{\\mathbb Z}",
      "\\newcommand{\\media}[1]{\\overline{#1}}",
      "\\DeclarePairedDelimiter{\\norma}{\\lVert}{\\rVert}",
      "\\DeclareMathOperator{\\sen}{sen}\\DeclareMathOperator*{\\argmax}{arg\\,max}",
      "\\newcommand{\\espaco}{L^2(\\R)}",
      "\\def\\eps{\\varepsilon}\\def\\prod#1#2{#1}",
      "\\newcommand{\\alpha}{a}",
      "\\newcommand{\\opcional}[2][x]{#1}",
      "\\newcommand{\\muitas}[5]{#1#5}",
    ].join("\n");
    expect(temDefinicoes(colado)).toBe(true);
    expect(temDefinicoes("\\R+\\define")).toBe(false);
    const { atalhos, recusados } = lerDefinicoes(colado);
    expect(atalhos).toEqual([
      { nome: "R", valor: "\\mathbb{R}" },
      { nome: "N", valor: "\\mathbb{N}" },
      { nome: "Z", valor: "\\mathbb Z" },
      { nome: "media", valor: "\\overline{#1}", caixas: 1 },
      { nome: "norma", valor: "\\left\\lVert #1\\right\\rVert", caixas: 1 },
      { nome: "sen", valor: "\\operatorname{sen}" },
      { nome: "argmax", valor: "\\operatorname*{arg\\,max}" },
      { nome: "espaco", valor: "L^2(\\R)" },
      { nome: "eps", valor: "\\varepsilon" },
    ]);
    expect(recusados.map((r) => r.nome).sort()).toEqual(["alpha", "muitas", "opcional", "prod"]);
    for (const a of atalhos) expect(problemaDoAtalho(a, atalhos.filter((b) => b !== a)), a.nome).toBeNull();
  });

  it("a lista do arquivo estragada é recusada", () => {
    expect(atalhosDoArquivo(LISTA)).toEqual(LISTA);
    for (const v of [{}, [{ nome: "a b", valor: "x" }], [{ nome: "a" }], [{ nome: "a", valor: "x", caixas: 9 }], [LISTA[0], LISTA[0]], [null]]) expect(atalhosDoArquivo(v)).toBeNull();
  });
});

it("nenhum exemplo daqui sai com um atalho à vista", () => {
  for (const x of ["\\norma{\\vetor{x}}", "\\RR"]) expect(lerCodigo(extenso(x)).erro).toBeUndefined();
});
