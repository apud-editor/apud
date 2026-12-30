// O campo da fórmula num Chrome de verdade (R27a-2): o que se digita, os botões, o cursor, e se a MathLive devolve cada fórmula
// igual depois de uma mudança. É também o que avisa se uma versão nova dela mudar por dentro.

import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirOChrome, CHROME, type Pagina } from "./chrome";

const RAIZ = join(import.meta.dirname, "..", "..");
const ABAS = 4;
let paginas: Pagina[] = [];
let fechar: () => Promise<void> = async () => {};
const naPagina = (nome: string, ...a: unknown[]) => `${nome}(${a.map((x) => JSON.stringify(x) ?? "undefined").join(",")})`;

/** `[nome, a fórmula aberta, o que se faz, o que fica]`. */
type Caso = [string, string, (p: Pagina) => Promise<unknown>, string];
const digitando = (texto: string, fica: string): Caso => [texto, "", (p) => p.digitar(texto), fica];
const fazer = (p: Pagina, codigo: string) => p.rodar(`void (${codigo})`);
const LINHA = String.raw`\\`;

const DIGITADOS: Caso[] = (
  [
    ["1/2", "\\frac12"],
    ["x^2+1", "x^2+1"],
    ["x_1+y", "x_1+y"],
    ["(a/b)+1", "\\left(\\frac{a}{b}\\right)+1"],
    ["f(x)=2,5", "f\\left(x\\right)=2{,}5"],
    ["(1,2,3)", "\\left(1,2,3\\right)"],
    ["a=(b+c)/2 d", "a=\\frac{b+c}{2}d"],
    ["|x|+1", "\\left|x\\right|+1"],
    ["[a/b]", "\\left[\\frac{a}{b}\\right]"],
    ["[0,1)", "\\left[0{,}1\\right)"],
    ["x^2y", "x^2y"],
    ["x_i^2", "x_{i}^2"],
    ["x^10", "x^{10}"],
    ["pi r^2", "\\pi r^2"],
    ["sen x", "\\operatorname{sen}x"],
    ["senh x", "\\operatorname{senh}x"],
    ["a<=b", "a\\leq b"],
    ["f'(x)", "f'\\left(x\\right)"],
    ["f''", "f''"],
    ["e^-x+1", "e^{-x}+1"],
    ["x^(n+1) y", "x^{n+1}y"],
    ["1/(x+1) y", "\\frac{1}{x+1}y"],
    ["raiz2 +1", "\\sqrt{2}+1"],
    ["alfa+beta", "\\alpha+\\beta"],
    ["integral f", "\\int f"],
    ["soma_i^n x", "\\sum_{i}^{n}x"],
    ["P(A|B)", "P\\left(A|B\\right)"],
    ["x_ij+1", "x_{ij}+1"],
    ["x^{n+1}+2", "x^{n+1}+2"],
    ["1/x+1", "\\frac{1}{x}+1"],
    ["média", "\\bar{}"],
    ["infinito", "\\infty"],
    ["x->0", "x\\to0"],
    ["2*3", "2\\cdot3"],
    ["xâ+1", "x^a+1"],
    ["...", "\\ldots"],
    ["a!=b", "a\\neq b"],
    ["x=-b+-raizd", "x=-b\\pm\\sqrt{d}"],
    ["<=>", "\\Leftrightarrow"],
    ["50%", "50\\%"],
    ["13{,}6+x", "13{,}6+x"],
    ["x^{n+1}y_ij", "x^{n+1}y_ij"],
  ] as const
).map(([a, b]) => digitando(a, b));

const FEITOS: Caso[] = [
  ["o Enter faz a linha seguinte, alinhada no =", "a=b", async (p) => (await p.tecla("Enter"), p.digitar("c+1")), `\\begin{aligned}a&=b${LINHA}&=c+1\\end{aligned}`],
  ["o Enter duas vezes", "a=b", async (p) => (await p.tecla("Enter"), await p.digitar("c"), await p.tecla("Enter"), p.digitar("d")), `\\begin{aligned}a&=b${LINHA}&=c${LINHA}&=d\\end{aligned}`],
  ["o Enter no meio põe a linha logo abaixo da do cursor", `\\begin{aligned}a&=b${LINHA}&=c\\end{aligned}`, async (p) => (await p.tecla("Home", "ArrowUp", "Enter"), p.digitar("z")), `\\begin{aligned}a&=b${LINHA}&=z${LINHA}&=c\\end{aligned}`],
  ["o Enter sem =", "a+b", async (p) => (await p.tecla("Enter"), p.digitar("c")), `\\begin{aligned}&a+b${LINHA}&=c\\end{aligned}`],
  ["o Ctrl+D repete a fórmula", "a=b", async (p) => (await p.tecla("Control+d"), p.digitar("2")), `\\begin{aligned}a&=b${LINHA}a&=b2\\end{aligned}`],
  ["o Ctrl+D repete a linha", `\\begin{aligned}a&=b${LINHA}&=\\frac{x}{y}\\end{aligned}`, async (p) => (await p.tecla("Control+d"), p.digitar("2")), `\\begin{aligned}a&=b${LINHA}&=\\frac{x}{y}${LINHA}&=\\frac{x}{y}2\\end{aligned}`],
  ["apagar a linha vazia volta à fórmula de uma linha", "a=b", (p) => p.tecla("Enter", "Backspace", "Backspace"), "a=b"],
  ["tirar a linha", `\\begin{aligned}a&=b${LINHA}&=c${LINHA}&=d\\end{aligned}`, (p) => fazer(p, "K.tirarALinha()"), `\\begin{aligned}a&=b${LINHA}&=c\\end{aligned}`],
  [
    "a matriz, com o Tab entre as caixas",
    "A=",
    async (p) => (await fazer(p, String.raw`K.inserir("\\begin{bmatrix}#?&#?\\\\#?&#?\\end{bmatrix}")`), await p.digitar("1"), await p.tecla("Tab"), p.digitar("2")),
    `A=\\begin{bmatrix}1&2${LINHA}{}&{}\\end{bmatrix}`,
  ],
  ["a linha nova da matriz", `\\begin{pmatrix}1&2${LINHA}3&4\\end{pmatrix}`, async (p) => (await p.tecla("ArrowLeft", "Enter"), await p.digitar("5"), await p.tecla("Tab"), p.digitar("6")), `\\begin{pmatrix}1&2${LINHA}3&4${LINHA}5&6\\end{pmatrix}`],
  ["a coluna nova", `\\begin{pmatrix}1&2${LINHA}3&4\\end{pmatrix}`, async (p) => (await p.tecla("ArrowLeft"), await fazer(p, `K.coluna("nova")`), p.digitar("5")), `\\begin{pmatrix}1&2&{}${LINHA}3&4&5\\end{pmatrix}`],
  ["tirar a coluna", `\\begin{pmatrix}1&2${LINHA}3&4\\end{pmatrix}`, async (p) => (await p.tecla("ArrowLeft"), fazer(p, `K.coluna("tirar")`)), `\\begin{pmatrix}1${LINHA}3\\end{pmatrix}`],
  ["a borda muda só a matriz do cursor", `\\begin{pmatrix}1\\end{pmatrix}+\\begin{pmatrix}2\\end{pmatrix}`, async (p) => (await p.tecla("ArrowLeft"), fazer(p, `K.borda("vmatrix")`)), "\\begin{pmatrix}1\\end{pmatrix}+\\begin{vmatrix}2\\end{vmatrix}"],
  ["o negrito", "v+x", async (p) => (await p.tecla("Home", "Shift+ArrowRight"), fazer(p, String.raw`K.comAEfeito("\\mathbf")`)), "\\mathbf{v}+x"],
  ["o negrito duas vezes sai", "v+x", async (p) => (await p.tecla("Home", "Shift+ArrowRight"), fazer(p, String.raw`(K.comAEfeito("\\mathbf"), K.comAEfeito("\\mathbf"))`)), "v+x"],
  ["a letra depois do negrito é comum", "v", async (p) => (await p.tecla("Home", "Shift+ArrowRight", "Control+b", "End"), p.digitar("x+1")), "\\mathbf{v}x+1"],
  ["a letra depois do negrito inclinado também", "\\boldsymbol{v}", (p) => p.digitar("x+1"), "\\boldsymbol{v}x+1"],
  ["a letra no meio de um nome continua reta", "\\mathrm{SQ}", async (p) => (await p.tecla("ArrowLeft"), p.digitar("x")), "\\mathrm{SxQ}"],
  ["a fração do que está selecionado", "a+b", async (p) => (await p.tecla("Control+a"), p.digitar("/2")), "\\frac{a+b}{2}"],
  ["os parênteses em volta do selecionado", "a+b", async (p) => (await p.tecla("Control+a"), p.digitar("(")), "\\left(a+b\\right)"],
  ["a raiz do selecionado", "a+b", async (p) => (await p.tecla("Control+a"), fazer(p, String.raw`K.inserir("\\sqrt{#?}")`)), "\\sqrt{a+b}"],
  ["apagar o 0 de log₁₀ não apaga o log", "\\log_{10}x", (p) => p.tecla("ArrowLeft", "ArrowLeft", "Backspace"), "\\log_{1}x"],
  ["a seta não para dentro de um símbolo feito de outros", "a\\pmod{x}", async (p) => (await p.tecla("ArrowLeft"), p.digitar("q")), "aq\\pmod{x}"],
  ["nem embaixo do \\stackrel", "\\stackrel{x}{y}", async (p) => (await p.tecla("ArrowLeft"), p.digitar("q")), "\\stackrel{xq}{y}"],
  ["apagar tudo", "x", (p) => p.tecla("Backspace"), ""],
  ["a caixa que ficou vazia", "\\frac{a}{b}", (p) => p.tecla("ArrowLeft", "Backspace"), "\\frac{a}{}"],
  ["o texto dentro da fórmula", "x", async (p) => (await fazer(p, String.raw`K.inserir("\\text{#?}")`), await p.digitar("se não"), p.digitar("}+1")), "x\\text{se não}+1"],
  ["colar com cifrões", "", (p) => fazer(p, String.raw`K.colar("$\\frac{1}{2}$")`), "\\frac{1}{2}"],
  ["colar no meio", "x+", (p) => fazer(p, String.raw`K.colar("\\[\\boldsymbol{v}\\]")`), "x+\\boldsymbol{v}"],
  ["\\frac{1}{2}+3 em LaTeX", "", async (p) => (await fazer(p, String.raw`K.comando("\\frac", "\\frac{#?}{#?}", "{")`), p.digitar("1}{2}+3")), "\\frac{1}{2}+3"],
  ["\\sqrt[3]{x}+3 em LaTeX", "", async (p) => (await fazer(p, String.raw`K.comando("\\sqrt", "\\sqrt{#?}", "[")`), p.digitar("3]{x}+3")), "\\sqrt[3]{x}+3"],
  ["\\sum_{i=1}^{n}x_i em LaTeX", "", async (p) => (await fazer(p, String.raw`K.comando("\\sum", "\\sum", "_")`), p.digitar("{i=1}^{n}x_i")), "\\sum_{i=1}^{n}x_i"],
  ["a letra de um conjunto, escolhido na busca", "x", async (p) => (await fazer(p, String.raw`K.inserir("\\mathbb{#?}")`), p.digitar("R^3+a")), "x\\mathbb{R}^3+a"],
  ["as letras retas, escolhidas na busca", "", async (p) => (await fazer(p, String.raw`K.inserir("\\mathrm{#?}")`), p.digitar("pH=1/2")), "\\mathrm{pH}=\\frac{1}{2}"],
  ["o nome de uma função", "", async (p) => (await fazer(p, String.raw`K.inserir("\\operatorname{#?}")`), p.digitar("posto(A)")), "\\operatorname{posto}\\left(A\\right)"],
  ["a soma tem a caixa do que se soma", "a=", async (p) => (await fazer(p, String.raw`K.inserir("\\sum_{#?}^{#?}#@")`), await p.digitar("i=1"), await p.tecla("Tab"), await p.digitar("n"), await p.tecla("Tab"), p.digitar("x_i +1")), "a=\\sum_{i=1}^{n}x_i+1"],
  ["a soma, com as setas em vez do Tab", "a=", async (p) => (await fazer(p, String.raw`K.inserir("\\sum_{#?}^{#?}#@")`), await p.digitar("i=1"), await p.tecla("ArrowRight"), await p.digitar("n"), await p.tecla("ArrowRight"), p.digitar("x+1")), "a=\\sum_{i=1}^{n}x+1"],
  ["uma seta e um apagar no meio do LaTeX", "", async (p) => (await fazer(p, `emLatex("\\\\frac{1}{2")`), await p.tecla("Backspace"), await p.digitar("3"), await p.tecla("ArrowRight"), p.digitar("+x_ij")), "\\frac{1}{3}+x_ij"],
  ["o acento em cima de duas letras", "", async (p) => (await fazer(p, String.raw`K.comando("\\vec", "\\vec{#?}", "{")`), p.digitar("AB}+1")), "\\vec{AB}+1"],
  [
    "a chave de um acento dentro da de uma fração",
    "",
    async (p) => (await fazer(p, String.raw`(K.comando("\\frac", "\\frac{#?}{#?}", "{"), K.comando("\\bar", "\\bar{#?}", "{"))`), p.digitar("x}^2}{n}+1")),
    "\\frac{\\bar{x}^2}{n}+1",
  ],
  ["\\alpha^2+1 em LaTeX", "", async (p) => (await fazer(p, String.raw`K.comando("\\alpha", "\\alpha", "^")`), p.digitar("2+1")), "\\alpha^2+1"],
  // Os achados da revisão de fora.
  ["o Backspace depois de um \\text em LaTeX", "", async (p) => (await fazer(p, `emLatex("\\\\text{se }xy")`), p.tecla("Backspace", "Backspace")), "\\text{se }"],
  ["um botão depois de um \\text em LaTeX", "", async (p) => (await fazer(p, `emLatex("x>0 \\\\text{ se }")`), await fazer(p, String.raw`K.inserir("\\frac{#@}{#?}")`), p.digitar("2")), "x>0\\text{ se }\\frac{2}{}"],
  ["e^-x^2 +1", "", (p) => p.digitar("e^-x^2+1"), "e^{-x^2}+1"],
  ["2^2^n", "", (p) => p.digitar("2^2^n +1"), "2^{2^n}+1"],
  ["f'^2", "", (p) => p.digitar("f'^2+1"), "f'^{2}+1"],
  ["x_i_j", "", (p) => p.digitar("x_i_j+1"), "x_{i_j}+1"],
  ["a/b/c", "", (p) => p.digitar("a/b/c+1"), "\\frac{\\frac{a}{b}}{c}+1"],
  ["n!/k!", "", (p) => p.digitar("n!/k!+1"), "\\frac{n!}{k!}+1"],
  ["um comando pela metade se guarda ao fechar", "", async (p) => (await fazer(p, `emLatex("a=b\\\\hspace{2")`), fazer(p, "K.terminar()")), "a=b\\hspace{2}"],
  // A MathLive avisa da mudança um instante depois, e num computador lento isso chega com o código já guardado.
  ["e o aviso atrasado da peça não o apaga", "", async (p) => (await fazer(p, `emLatex("a=b\\\\hspace{2")`), fazer(p, `(K.terminar(), document.querySelector("math-field").dispatchEvent(new InputEvent("input", { bubbles: true })))`)), "a=b\\hspace{2}"],
  ["_k sem chaves, em LaTeX, e o Backspace", "", async (p) => (await fazer(p, `emLatex("\\\\frac{a}{b}+m_k")`), await p.tecla("Backspace"), p.digitar("2+c")), "\\frac{a}{b}+m_2+c"],
  ["o Backspace na segunda linha de uma matriz, em LaTeX", "", async (p) => (await fazer(p, `emLatex("\\\\begin{pmatrix}a&b\\\\\\\\k")`), await p.tecla("Backspace"), p.digitar("c&d")), "\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}"],
  ["uma lista entre chaves, em LaTeX", "", (p) => fazer(p, `emLatex("\\\\sqrt{x}+x_{1,2,3}")`), "\\sqrt{x}+x_{1,2,3}"],
  // Com o NumLock desligado, a tecla 6 do teclado numérico é a seta. (Achado pela prova no Windows.)
  ["as setas e o End do teclado numérico", "", async (p) => (await p.digitar("1/2"), await p.tecla("Numpad6"), await p.digitar("m+3"), await p.tecla("Numpad4"), await p.digitar("k"), await p.tecla("Control+Numpad1"), p.digitar("z")), "\\frac12m+k3z"],
  ["o expoente de um pedaço", "a+b", async (p) => (await p.tecla("Control+a"), await p.digitar("^2")), "\\left(a+b\\right)^2"],
  ["o expoente de uma letra selecionada", "ab", async (p) => (await p.tecla("Shift+ArrowLeft"), await p.digitar("^2")), "ab^2"],
  ["a coluna de uma tabela com fios só se muda pelo código", "\\begin{array}{c|c}a&b\\\\\\hline c&d\\end{array}", async (p) => (await p.tecla("Control+Home"), await fazer(p, `(K.coluna("tirar"), K.coluna("nova"))`)), "\\begin{array}{c|c}a&b\\\\\\hline c&d\\end{array}"],
];

/** Faz a lista nas abas ao mesmo tempo. */
async function emTodas<T>(lista: readonly T[], fazer: (p: Pagina, item: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    paginas.map(async (p) => {
      while (i < lista.length) await fazer(p, lista[i++]);
    }),
  );
}

async function passar(casos: Caso[]) {
  const ruins: string[] = [];
  await emTodas(casos, async (p, [nome, codigo, fazer, fica]) => {
    await p.rodar(naPagina("abrir", codigo));
    await fazer(p);
    const [ficou, igual] = await p.rodar<[string, boolean]>(`[K.codigo(), A.mesmaFormula(K.codigo(), ${JSON.stringify(fica)})]`);
    if (!igual) ruins.push(`${nome}: ficou ${ficou}, e devia ficar ${fica}`);
  });
  expect(ruins).toEqual([]);
}

// Sem Chrome no computador, não há o que testar. No GitHub, há sempre um: lá, a falta dele é erro.
describe.skipIf(!CHROME && !process.env.CI)("o campo da fórmula, num Chrome de verdade", () => {
  beforeAll(async () => {
    if (!CHROME) throw new Error("Não achei o Chrome. Diga onde ele está em CHROME_PATH.");
    const { outputFiles } = await build({ entryPoints: [join(RAIZ, "testes/navegador/equacoes.ts")], bundle: true, format: "esm", outdir: "/", write: false, loader: { ".woff2": "dataurl" }, conditions: ["browser"], logLevel: "error" });
    const saida = (fim: string) => outputFiles.find((f) => f.path.endsWith(fim))?.text ?? "";
    const chrome = await abrirOChrome({ "index.html": `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="p.css"><div id="a"></div><script type="module" src="p.js"></script>`, "p.js": saida(".js"), "p.css": saida(".css") }, ABAS);
    ({ paginas, fechar } = chrome);
    await Promise.all(paginas.map((p) => p.rodar(`new Promise((f) => { const v = () => (window.pronto ? f(1) : setTimeout(v, 20)); v(); })`)));
  }, 60_000);
  afterAll(() => fechar());

  it("o que se digita", () => passar(DIGITADOS));
  it("as teclas, os botões e o LaTeX digitado", () => passar(FEITOS));

  it("o cursor sai pela ponta, e o que é do texto volta para ele", async () => {
    const [p] = paginas;
    const saiu = async (codigo: string, naFrase: boolean, ...teclas: string[]) => {
      await p.rodar(naPagina("abrir", codigo, naFrase));
      await p.tecla(...teclas);
      return p.rodar<string[]>("saiu");
    };
    expect(await saiu("ab", false, "ArrowRight")).toEqual(["sair depois"]);
    expect(await saiu("ab", false, "Home", "ArrowLeft")).toEqual(["sair antes"]);
    expect(await saiu(`\\begin{aligned}a&=b${LINHA}&=c\\end{aligned}`, false, "ArrowRight")).toEqual(["sair depois"]);
    expect(await saiu(`\\begin{aligned}a&=b${LINHA}&=c\\end{aligned}`, false, "Control+Home", "Control+End")).toEqual([]);
    expect(await saiu("ab", true, "Enter")).toEqual(["sair depois"]);
    expect(await saiu("a", false, "Control+z", "Control+y", "Control+Shift+z", "Escape", "\\")).toEqual(["desfazer", "refazer", "refazer", "sair depois", "busca"]);
  });

  it("diz onde o cursor está", async () => {
    const [p] = paginas;
    const onde = async (codigo: string, ...teclas: string[]) => {
      await p.rodar(naPagina("abrir", codigo));
      await p.tecla(...teclas);
      return p.rodar<{ onde: string | null; letras: boolean; ambiente: string | null }>("onde");
    };
    expect(await onde("x+1")).toMatchObject({ onde: null, letras: false });
    expect(await onde("x+1", "Shift+ArrowLeft")).toMatchObject({ letras: false });
    expect(await onde("1+x", "Shift+ArrowLeft")).toMatchObject({ letras: true });
    expect(await onde("\\begin{pmatrix}1&2\\end{pmatrix}", "ArrowLeft")).toMatchObject({ onde: "matriz", ambiente: "pmatrix", linhas: 1, colunas: 2 });
    expect(await onde(`\\begin{cases}1${LINHA}2\\end{cases}`, "ArrowLeft")).toMatchObject({ onde: "sistema", linhas: 2 });
    expect(await onde(`\\begin{aligned}a&=b${LINHA}&=c\\end{aligned}`)).toMatchObject({ onde: "conta", linhas: 2 });
  });

  it("sem caixa vazia, o Tab anda pelas partes e sai", async () => {
    const p = paginas[0];
    const lugares = async (codigo: string, ...teclas: string[]) => {
      await p.rodar(naPagina("abrir", codigo));
      await p.tecla("Control+Home", ...teclas);
      return [await p.rodar<number>("K.campo.position"), await p.rodar<string[]>("saiu")];
    };
    // Do numerador para fora da fração, para a ponta e para fora da fórmula.
    expect(await lugares("\\frac{a}{b}+c", "ArrowRight", "Tab")).toEqual([5, []]);
    expect(await lugares("\\frac{a}{b}+c", "ArrowRight", "Tab", "Tab")).toEqual([7, []]);
    expect(await lugares("\\frac{a}{b}+c", "ArrowRight", "Tab", "Tab", "Tab")).toEqual([7, ["sair depois"]]);
    expect((await lugares(`\\begin{aligned}a&=b${LINHA}&=c\\end{aligned}`, "Tab", "Tab", "Tab", "Tab"))[1]).toEqual(["sair depois"]);
    expect((await lugares("a+b", "Shift+Tab"))[1]).toEqual(["sair antes"]);
  });

  it("na ponta da conta, o cursor entra nela, e as ferramentas sabem", async () => {
    const p = paginas[0];
    await p.rodar(naPagina("abrir", `\\begin{aligned}a&=b${LINHA}&=\\begin{pmatrix}1&2\\end{pmatrix}\\end{aligned}`));
    await p.tecla("Control+Home");
    expect(await p.rodar("onde.onde")).toBe("conta");
    await p.tecla("Control+End");
    expect(await p.rodar("onde.onde")).toBe("conta");
    await p.tecla("ArrowLeft");
    expect(await p.rodar("onde.onde")).toBe("matriz");
  });

  // As 43 fórmulas de prova e cada item do catálogo: abrir, escrever uma letra em cada lugar, apagá-la. Nada mais muda.
  it("mudar uma letra não muda o resto de nenhuma fórmula", async () => {
    const deProva = readFileSync(join(RAIZ, "src/equacoes/exemplos/formulas-de-prova.txt"), "utf8").trim().split("\n");
    const formulas = [...(await paginas[0].rodar<string[]>("doCatalogo")), ...deProva];
    expect(formulas.length).toBeGreaterThan(500);
    const ruins: string[] = [];
    await emTodas(formulas, async (p, f) => {
      const r = await p.rodar<string[]>(naPagina("idaEVolta", f));
      if (r.length) ruins.push(`${f}\n    ${r.join("\n    ")}`);
    });
    expect(ruins).toEqual([]);
  }, 120_000);

  // Com a busca que o `\\` abre no meio do caminho. As regras estão em src/equacoes/latex-digitado.test.ts; aqui, com a peça de verdade.
  it.each([
    ["quem digita em LaTeX, letra por letra, tem a fórmula igual", false],
    ["e também quem erra uma letra e a apaga, depois de cada sinal", true],
  ])("%s", async (_, errando) => {
    const deProva = readFileSync(join(RAIZ, "src/equacoes/exemplos/formulas-de-prova.txt"), "utf8").trim().split("\n");
    const outras = String.raw`\mathbb{R}+1
\mathbf{F}=m\vec{a}
\boldsymbol{v}+1
\operatorname{sen}x
\underbrace{a+b}_{n}+1
\sum\limits_{i=1}^{n}x
\alpha\beta\gamma
\nabla\cdot a
x^2\pi+y^\alpha z
\sqrt[3]{x}+1
\frac{\bar{x}^2}{n}`.split("\n");
    const ruins: string[] = [];
    await emTodas([...deProva, ...outras], async (p, f) => {
      const ficou = await p.rodar<string>(naPagina("emLatex", f, false, errando));
      // "(" pode ter virado o par que cresce, antes da primeira chave.
      const igual = (c: string) => c.replace(/\\(?:left|right)(?=[([|)\]])/g, "");
      if (!(await p.rodar<boolean>(naPagina("A.mesmaFormula", igual(ficou), igual(f))))) ruins.push(`${f}\n    ficou ${ficou}`);
      else if (!(await p.rodar<boolean>("K.fiel"))) ruins.push(`${f}\n    não é fiel`);
    });
    expect(ruins).toEqual([]);
  }, 60_000);

  it("toda fórmula que o leitor entende se desenha, também fechada", async () => {
    const deProva = readFileSync(join(RAIZ, "src/equacoes/exemplos/formulas-de-prova.txt"), "utf8").trim().split("\n");
    expect(await paginas[0].rodar<string[]>(`malDesenhadas([...doCatalogo, ...daBusca, ...${JSON.stringify(deProva)}])`)).toEqual([]);
  });

  // A peça desenhava a da frase como em linha própria: ela encolhia ao abrir.
  it("a fórmula fechada tem o tamanho da aberta, na frase e em linha própria", async () => {
    const p = paginas[0];
    for (const naFrase of [true, false])
      for (const f of ["\\bar{x}=\\frac{a}{b}", "\\sum_{i=1}^n x_i", "\\begin{pmatrix}1&2\\end{pmatrix}", "-b+c"]) {
        await p.rodar(naPagina("abrir", f, naFrase));
        expect(await p.rodar<number>(naPagina("maisAltaFechada", f, naFrase)), `${f}, na frase: ${naFrase}`).toBeCloseTo(0, 0);
      }
  });

  it("o texto dentro da fórmula nunca vira HTML", async () => {
    const mau = String.raw`\text{<img src=x onerror=alert(1)>}+\operatorname{<b>x</b>}`;
    expect(await paginas[0].rodar<string>(`(() => { const d = document.createElement("div"); d.innerHTML = desenho(${JSON.stringify(mau)}) ?? ""; return [...d.querySelectorAll("img, b, script")].length; })()`)).toBe(0);
  });

  it("nenhum erro na página", () => expect(paginas.flatMap((p) => p.erros)).toEqual([]));
});
