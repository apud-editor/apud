// Os atalhos da pessoa (R27e-1): o que cada um vale, sem se juntar com o vizinho, e o que não tem fim.

import { describe, expect, it } from "vitest";
import { amostraDoAtalho, atalhosDoArquivo, atalhosUsados, comMaisCaixas, comOutroNome, comVale, lerDefinicoes, NOME_TOMADO, porExtenso, problemaDoAtalho, semOAtalho, temDefinicoes, valeDe, type Atalho } from "./atalhos";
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

describe("o que o segundo Claude achou (R27e-1)", () => {
  const de = (codigo: string, nome: string, lista = LISTA) => semOAtalho(codigo, lista.find((a) => a.nome === nome) as Atalho, lista);
  const COM_N: Atalho[] = [...LISTA, { nome: "N", valor: "\\mathbb{N}" }, { nome: "un", valor: "\\qty{5}{#1}", caixas: 1 }];

  it("um texto com uma fórmula de chaves dentro não confunde o que vem depois", () => {
    expect(extenso("f(x)=0 \\text{ se $x_{1}>0$ } \\R")).toBe("f(x)=0 \\text{ se $x_{1}>0$ } \\mathbb{R}");
    expect(extenso("\\text{se $x_{1}$ e \\R} \\in \\R")).toBe("\\text{se $x_{1}$ e $\\mathbb{R}$} \\in \\mathbb{R}");
    expect(de("\\text{a \\R }\\dobro^2", "R")).toBe("\\text{a $\\mathbb{R}$ }\\dobro^2");
  });

  it("o newton de uma medida não é o \\N da pessoa: apagar e mudar o nome não tocam nele, nem se conta", () => {
    for (const codigo of ["\\qty{5}{\\N}", "\\qty{5}{\\kilo\\N}", "\\un{\\N}", "\\un\\N"]) {
      expect(de(codigo, "N", COM_N), codigo).toBe(codigo);
      expect(comOutroNome(codigo, "N", "zz", COM_N), codigo).toBe(codigo);
      expect(atalhosUsados(codigo, COM_N).has("N"), codigo).toBe(false);
    }
    expect(de("\\N+\\qty{5}{\\N}", "N", COM_N)).toBe("\\mathbb{N}+\\qty{5}{\\N}");
    expect(comOutroNome("\\N+\\qty{5}{\\N}", "N", "zz", COM_N)).toBe("\\zz+\\qty{5}{\\N}");
  });

  it("apagar um atalho que estava, sem chaves, na caixa de outro não solta o que ele valia", () => {
    const doze = [...LISTA, { nome: "dn", valor: "12" }];
    expect(de("\\norma\\dn", "dn", doze)).toBe("\\norma{12}");
    expect(de("\\norma\\vetor\\dobro", "dobro")).toBe("\\norma\\vetor{a+b}");
    expect(de("\\frac\\vetor y\\dobro", "dobro")).toBe("\\frac\\vetor y{a+b}");
    expect(de("\\par\\vetor x\\dobro", "dobro")).toBe("\\par\\vetor x{a+b}");
  });

  it("a caixa pode ser o número de uma medida, ou a unidade dela", () => {
    for (const valor of ["\\qty{#1}{kg}", "\\num{#1}", "\\ang{#1}", "\\qty{5}{#1}"]) expect(problemaDoAtalho({ nome: "massa", valor, caixas: 1 }, []), valor).toBeNull();
    expect(amostraDoAtalho({ nome: "massa", valor: "\\qty{#1}{kg}", caixas: 1 }, [{ nome: "massa", valor: "\\qty{#1}{kg}", caixas: 1 }])).not.toBe("");
  });

  it("um código enorme não derruba quem apaga ou muda um atalho", () => {
    const enorme = "\\norma".repeat(30_000);
    expect(() => [de(enorme, "norma"), comOutroNome(enorme, "norma", "zz", LISTA), comMaisCaixas(enorme, LISTA[3], LISTA, 2)]).not.toThrow();
    const grande: Atalho[] = [{ nome: "g", valor: "x".repeat(5000) }];
    expect(de("\\g".repeat(1000), "g", grande).length).toBeLessThan(100_000);
  });

  it("em fórmulas ao acaso, apagar, mudar o nome e ganhar caixas não mudam o que se lê", () => {
    const A: Atalho[] = [{ nome: "R", valor: "\\mathbb{R}" }, { nome: "N", valor: "\\mathbb{N}" }, { nome: "dobro", valor: "a+b" }, { nome: "dn", valor: "12" }, { nome: "norma", valor: "\\left\\lVert #1\\right\\rVert", caixas: 1 }, { nome: "vetor", valor: "\\mathbf{#1}", caixas: 1 }, { nome: "duas", valor: "\\frac{#1}{#2}", caixas: 2 }, { nome: "un", valor: "\\qty{5}{#1}", caixas: 1 }, { nome: "txt", valor: "\\text{se #1}", caixas: 1 }, { nome: "forca", valor: "\\qty{#1}{\\N}", caixas: 1 }];
    let s = 7; const rnd = (n: number) => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n); };
    const T = ["\\R", "\\N ", "\\dobro ", "\\dn ", "\\norma", "\\vetor", "\\duas", "\\un", "\\txt", "\\forca", "x", "2", "+", "^", "_", "{", "}", "{x}", "{\\N}", "\\frac", "\\sqrt", "\\text{a $x_{1}$ \\R}", "\\qty{5}{\\N}", "\\qty", "\\ce{H2O}", "\\kilo", " ", "\\sqrt[3]", "\\mathbf", "'", "\\left(", "\\right)", "&", "\\text", "$"];
    const lida = (codigo: string | undefined) =>
      JSON.stringify(codigo === undefined ? null : lerCodigo(codigo).formula?.linhas.map((l) => l.celulas), (_, v) => (v?.base?.tipo === "grupo" && v.base.nos.length === 1 ? { ...v, base: v.base.nos[0] } : Array.isArray(v) ? v.flatMap((x) => (x?.tipo === "grupo" ? x.nos : [x])) : v));
    const vale = (codigo: string, lista: readonly Atalho[]) => {
      const r = porExtenso(codigo, lista);
      return "codigo" in r ? r.codigo : undefined;
    };
    let boas = 0;
    for (let n = 0; n < 6000; n++) {
      let codigo = "";
      for (let k = 2 + rnd(7); k; k--) codigo += T[rnd(T.length)];
      const antes = lida(vale(codigo, A));
      if (!antes || antes === "null") continue;
      boas++;
      for (const a of A) {
        const mais = (a.caixas ?? 0) + 1;
        expect(lida(vale(semOAtalho(codigo, a, A), A.filter((x) => x !== a).map((x) => ({ ...x, valor: semOAtalho(x.valor, a, A) })))), `${codigo} sem ${a.nome}`).toBe(antes);
        expect(lida(vale(comOutroNome(codigo, a.nome, "zz", A), A.map((x) => ({ ...x, nome: x === a ? "zz" : x.nome, valor: comOutroNome(x.valor, a.nome, "zz", A) })))), `${codigo} com ${a.nome} de outro nome`).toBe(antes);
        expect(lida(vale(comMaisCaixas(codigo, a, A, mais), A.map((x) => (x === a ? { ...x, caixas: mais } : { ...x, valor: comMaisCaixas(x.valor, a, A, mais) })))), `${codigo} com mais caixas em ${a.nome}`).toBe(antes);
      }
    }
    expect(boas).toBeGreaterThan(500);
  }, 30_000);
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
