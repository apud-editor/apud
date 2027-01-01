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
    ["f(x)=2,5", "f(x)=2{,}5"],
    ["(1,2,3)", "(1,2,3)"],
    ["a=(b+c)/2 d", "a=\\frac{b+c}{2}d"],
    ["|x|+1", "\\lvert x\\rvert+1"],
    ["[a/b]", "\\left[\\frac{a}{b}\\right]"],
    ["[0,1)", "[0, 1)"],
    ["x^2y", "x^2y"],
    ["x_i^2", "x_{i}^2"],
    ["x^10", "x^{10}"],
    ["pi r^2", "\\pi r^2"],
    ["sen x", "\\operatorname{sen}x"],
    ["senh x", "\\operatorname{senh}x"],
    ["a<=b", "a\\leq b"],
    ["f'(x)", "f'(x)"],
    ["f''", "f''"],
    ["e^-x+1", "e^{-x}+1"],
    ["x^(n+1) y", "x^{n+1}y"],
    ["1/(x+1) y", "\\frac{1}{x+1}y"],
    ["raiz2 +1", "\\sqrt{2}+1"],
    ["alfa+beta", "\\alpha+\\beta"],
    ["integral f", "\\int f"],
    ["soma_i^n x", "\\sum_{i}^{n}x"],
    ["P(A|B)", "P(A|B)"],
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
  ["os parênteses em volta do selecionado", "a+b", async (p) => (await p.tecla("Control+a"), p.digitar("(")), "(a+b)"],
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
  ["o nome de uma função", "", async (p) => (await fazer(p, String.raw`K.inserir("\\operatorname{#?}")`), p.digitar("posto(A)")), "\\operatorname{posto}(A)"],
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
  ["o expoente de um pedaço", "a+b", async (p) => (await p.tecla("Control+a"), await p.digitar("^2")), "(a+b)^2"],
  ["o expoente de uma letra selecionada", "ab", async (p) => (await p.tecla("Shift+ArrowLeft"), await p.digitar("^2")), "ab^2"],
  ["a coluna de uma tabela com fios só se muda pelo código", "\\begin{array}{c|c}a&b\\\\\\hline c&d\\end{array}", async (p) => (await p.tecla("Control+Home"), await fazer(p, `(K.coluna("tirar"), K.coluna("nova"))`)), "\\begin{array}{c|c}a&b\\\\\\hline c&d\\end{array}"],
];

const ATALHOS = [
  { nome: "R", valor: "\\mathbb{R}" },
  { nome: "norma", valor: "\\left\\lVert #1\\right\\rVert", caixas: 1 },
  { nome: "vetor", valor: "\\mathbf{#1}", caixas: 1 },
  { nome: "interno", valor: "\\left\\langle #1,#2\\right\\rangle", caixas: 2 },
  { nome: "dobro", valor: "#1+#1", caixas: 1 },
  { nome: "reag", valor: "\\ce{H2O}" },
  { nome: "k", valor: "\\hat{k}" },
  { nome: "media", valor: "\\bar{#1}", caixas: 1 },
  { nome: "soma", valor: "\\sum_{#1}^{n}", caixas: 1 },
  { nome: "conjunto", valor: "\\left\\{x\\in\\R\\mid #1\\right\\}", caixas: 1 },
];
const inserir = (p: Pagina, modelo: string) => fazer(p, `K.inserir(${JSON.stringify(modelo)})`);
const COM_ATALHOS: Caso[] = [
  ["escrever na caixa da norma", "\\norma{a}+1", async (p) => (await p.tecla("ArrowLeft", "ArrowLeft", "ArrowLeft"), p.digitar("b")), "\\norma{ab}+1"],
  ["a seta entra na caixa e sai dela", "\\norma{a}", async (p) => (await p.tecla("Home", "ArrowRight"), await p.digitar("x"), await p.tecla("ArrowRight", "ArrowRight"), p.digitar("+1")), "\\norma{xa}+1"],
  ["pôr a norma pela busca", "", async (p) => (await inserir(p, "\\norma{#?}"), await p.digitar("x"), await p.tecla("Tab"), p.digitar("=1")), "\\norma{x}=1"],
  ["a norma do que está escolhido", "a+b", async (p) => (await p.tecla("Control+a"), inserir(p, "\\norma{#?}")), "\\norma{a+b}"],
  ["uma fração dentro da caixa", "", async (p) => (await inserir(p, "\\norma{#?}"), p.digitar("1/2")), "\\norma{\\frac{1}{2}}"],
  ["o vetor: a letra digitada também sai em negrito, e o código não o repete", "\\vetor{x}+y", async (p) => (await p.tecla("Home", "ArrowRight", "ArrowRight"), p.digitar("yz")), "\\vetor{xyz}+y"],
  ["duas caixas, com o Tab", "", async (p) => (await inserir(p, "\\interno{#?}{#?}"), await p.digitar("u"), await p.tecla("Tab"), await p.digitar("v"), await p.tecla("Tab"), p.digitar("=0")), "\\interno{u}{v}=0"],
  ["um atalho dentro do outro", "\\norma{\\vetor{x}}", async (p) => (await p.tecla("Home", "ArrowRight", "ArrowRight", "End", "ArrowRight"), p.digitar("+y")), "\\norma{\\vetor{x}+y}"],
  ["o expoente é do atalho", "\\norma{x}", (p) => p.digitar("^2+1"), "\\norma{x}^2+1"],
  ["no índice", "x_{\\vetor{a}}+1", (p) => p.digitar("2"), "x_{\\vetor{a}}+12"],
  ["o atalho sem caixa", "f:\\R\\to\\R", (p) => p.digitar("^2"), "f:\\R\\to\\R^2"],
  ["o Backspace apaga o \\R inteiro", "x\\R", (p) => p.tecla("Backspace"), "x"],
  ["o Backspace depois da norma entra nela", "\\norma{ab}", (p) => p.tecla("Backspace", "Backspace"), "\\norma{a}"],
  ["a caixa que ficou vazia", "\\norma{a}+1", async (p) => (await p.tecla("Home", "ArrowRight", "ArrowRight", "Backspace"), p.digitar("c")), "\\norma{c}+1"],
  ["vazia, o Backspace apaga o atalho", "1+\\norma{a}", (p) => p.tecla("Backspace", "Backspace", "Backspace"), "1+"],
  ["sem a barra da esquerda, fica por extenso", "\\norma{a}^2", async (p) => (await p.tecla("Home", "ArrowRight", "Backspace"), p.digitar("b")), "{\\left.ba\\right\\rVert}^2"],
  ["o que usa a mesma caixa duas vezes é uma peça só", "\\dobro{x}y", async (p) => (await p.tecla("Home", "ArrowRight"), p.digitar("+1")), "\\dobro{x}+1y"],
  ["um atalho com outro dentro", "\\conjunto{x>0}", async (p) => (await p.tecla("Backspace"), p.digitar("1")), "\\conjunto{x>01}"],
  ["um limite que é caixa", "\\soma{i}x", async (p) => (await p.tecla("Home", "ArrowRight", "ArrowRight"), p.digitar("=1")), "\\soma{i=1}x"],
  ["num texto, o atalho fecha a peça", "\\text{em $\\R$}+x", (p) => p.digitar("1"), "\\text{em $\\R$}+x1"],
  ["em LaTeX, letra por letra", "", async (p) => (await fazer(p, String.raw`K.comando("\\norma", "\\norma{#?}", "{")`), p.digitar("x+1}^2+y")), "\\norma{x+1}^2+y"],
  ["em LaTeX, com duas caixas", "", async (p) => (await fazer(p, String.raw`K.comando("\\interno", "\\interno{#?}{#?}", "{")`), p.digitar("u}{v}+y")), "\\interno{u}{v}+y"],
  ["o Enter com um atalho na linha", "\\norma{a}=b", async (p) => (await p.tecla("Enter"), p.digitar("c")), `\\begin{aligned}\\norma{a}&=b${LINHA}&=c\\end{aligned}`],
  ["o Ctrl+D repete o atalho", "\\norma{a}=b", (p) => p.tecla("Control+d"), `\\begin{aligned}\\norma{a}&=b${LINHA}\\norma{a}&=b\\end{aligned}`],
];
const MEDIDAS: Caso[] = [
  ["9,81 m/s²", "", async (p) => (await inserir(p, "\\qty{#?}{#?}"), p.digitar("9,81 m/s^2 +1")), "\\qty{9,81}{m/s^2}+1"],
  ["com o Tab", "", async (p) => (await inserir(p, "\\qty{#?}{#?}"), await p.digitar("9,81"), await p.tecla("Tab"), await p.digitar("m/s^2"), await p.tecla("Tab"), p.digitar("+1")), "\\qty{9,81}{m/s^2}+1"],
  ["a potência de dez e a incerteza", "", async (p) => (await inserir(p, "\\qty{#?}{#?}"), p.digitar("1,2+-0,1e-3 kg")), "\\qty{1,2+-0,1e-3}{kg}"],
  ["kJ.mol^-1", "", async (p) => (await inserir(p, "\\unit{#?}"), p.digitar("kJ.mol^-1.K")), "\\unit{kJ.mol^{-1}.K}"],
  ["m²", "", async (p) => (await inserir(p, "\\unit{#?}"), p.digitar("m².s")), "\\unit{m^2.s}"],
  ["º é °", "", async (p) => (await inserir(p, "\\qty{#?}{#?}"), p.digitar("25 ºC")), "\\qty{25}{°C}"],
  ["uma unidade que ninguém conhece", "", async (p) => (await inserir(p, "\\qty{#?}{#?}"), p.digitar("5 maçãs")), "\\qty{5}{maçãs}"],
  ["o que não é número fica escrito", "", async (p) => (await inserir(p, "\\num{#?}"), p.digitar("2x3")), "\\num{2x3}"],
  ["as unidades em nomes ficam como estavam", "x+\\qty{54,8}{\\kilo\\joule\\per\\mol}", async (p) => (await p.tecla("Home"), p.digitar("y")), "yx+\\qty{54,8}{\\kilo\\joule\\per\\mol}"],
  ["e mudar o número não muda a unidade", "\\qty{54,8}{\\kilo\\joule\\per\\mol}", async (p) => (await p.tecla("Home", "End", "Home", "ArrowRight"), p.digitar("1")), "\\qty{154,8}{\\kilo\\joule\\per\\mol}"],
  ["mudar a unidade", "\\qty{5}{\\kilo\\metre}", async (p) => (await p.tecla("Backspace", "Backspace"), p.digitar("g")), "\\qty{5}{kg}"],
  ["o ângulo", "", async (p) => (await inserir(p, "\\ang{#?}"), await p.digitar("30"), await p.tecla("Tab"), p.digitar("+x")), "\\ang{30}+x"],
  ["graus, minutos e segundos são uma peça só", "\\ang{12;34;56}", (p) => p.digitar("+x"), "\\ang{12;34;56}+x"],
  ["em LaTeX, letra por letra", "", async (p) => (await fazer(p, String.raw`K.comando("\\qty", "\\qty{#?}{#?}", "{")`), p.digitar("9,81}{m/s^2}+1")), "\\qty{9,81}{m/s^2}+1"],
  ["os nomes, em LaTeX", "", (p) => fazer(p, `emLatex("\\\\qty{5}{\\\\kilo\\\\metre}+x")`), "\\qty{5}{\\kilo\\metre}+x"],
  ["a reação, em LaTeX", "", (p) => fazer(p, `emLatex("\\\\ce{2H2 + O2 ->[\\\\Delta] 2H2O}+x")`), "\\ce{2H2 + O2 ->[\\Delta] 2H2O}+x"],
  ["o Backspace depois da medida entra na unidade", "\\qty{5}{kg}", (p) => p.tecla("Backspace", "Backspace"), "\\qty{5}{k}"],
  ["apagar tudo apaga a medida", "x+\\qty{5}{m}", (p) => p.tecla("Backspace", "Backspace", "Backspace", "Backspace", "Backspace"), "x+"],
  ["a letra depois da medida é itálica", "\\qty{5}{m}", (p) => p.digitar("m"), "\\qty{5}{m}m"],
  ["a reação não se perde", "\\ce{SO4^2-}+x", async (p) => (await p.tecla("Home", "ArrowRight"), p.digitar("y")), "\\ce{SO4^2-}y+x"],
];

// O que o segundo Claude achou (R27e-1).
const REVISAO: Caso[] = [
  ["um atalho pedido na caixa da unidade vem depois da medida", "\\qty{5}{m}", async (p) => (await p.tecla("ArrowLeft"), await inserir(p, "\\R"), p.digitar("s")), "\\qty{5}{m}\\R s"],
  ["e na do número também", "\\qty{5}{m}", async (p) => (await p.tecla("Home", "ArrowRight"), inserir(p, "\\R")), "\\qty{5}{m}\\R"],
  ["a fração pedida na unidade vem depois da medida", "\\qty{5}{m}", async (p) => (await p.tecla("ArrowLeft"), await inserir(p, "\\frac{#?}{#?}"), p.digitar("1")), "\\qty{5}{m}\\frac{1}{}"],
  ["um código colado na unidade vem depois da medida", "\\qty{5}{m}", async (p) => (await p.tecla("ArrowLeft"), fazer(p, String.raw`K.colar("\\dobro{x}+\\ce{H2O}")`)), "\\qty{5}{m}\\dobro{x}+\\ce{H2O}"],
  ["o ômega é da unidade", "\\qty{5}{k}", async (p) => (await p.tecla("ArrowLeft"), inserir(p, "\\Omega")), "\\qty{5}{kΩ}"],
  ["a barra depois de um atalho", "\\R", (p) => p.digitar("/2"), "\\frac{\\R}{2}"],
  ["e depois do que está junto dele", "x\\R", (p) => p.digitar("/2"), "\\frac{x\\R}{2}"],
  ["e do expoente dele", "1+x\\R^2", (p) => p.digitar("/2"), "1+\\frac{x\\R^2}{2}"],
  ["a barra depois de uma reação", "\\ce{H2O}", (p) => p.digitar("/2"), "\\frac{\\ce{H2O}}{2}"],
  ["a barra depois de uma medida", "x+\\qty{5}{m}", async (p) => (await p.tecla("End"), p.digitar("/2")), "x+\\frac{\\qty{5}{m}}{2}"],
  ["a medida escolhida continua medida", "\\qty{5}{m}", async (p) => (await p.tecla("Control+a"), p.digitar("/2")), "\\frac{\\qty{5}{m}}{2}"],
  ["a norma escolhida continua atalho", "\\norma{x}", async (p) => (await p.tecla("Control+a"), p.digitar("/2")), "\\frac{\\norma{x}}{2}"],
  ["um atalho de nome curto não fecha a medida", "\\qty{5}{\\kilo\\metre}", async (p) => (await p.tecla("Backspace", "Backspace"), p.digitar("g")), "\\qty{5}{kg}"],
];

// Os pares que a tecla abre (R27o-1): o sinal que fecha entra uma vez só, também depois que a fórmula virou código; e o par só é
// `\left…\right` quando o que está dentro passa de uma linha.
const emLatex = (codigo: string, fica: string): Caso => [codigo, "", (p) => fazer(p, naPagina("emLatex", codigo)), fica];
const PARES: Caso[] = [
  emLatex("S(\\mathbf{r})", "S(\\mathbf{r})"),
  emLatex("S(\\mathbf{r})=\\frac{1}{2}", "S(\\mathbf{r})=\\frac{1}{2}"),
  emLatex("|z_{PV}|+1", "\\lvert z_{PV}\\rvert+1"),
  emLatex("|\\mathbf{r}|^2", "\\lvert\\mathbf{r}\\rvert^2"),
  emLatex("[\\mathbf{a},b]c", "[\\mathbf{a},b]c"),
  emLatex("f(\\frac{a}{b})+1", "f\\left(\\frac{a}{b}\\right)+1"),
  // Depois da primeira chave, o que se escreve é código, e se guarda como está (latex-digitado.ts).
  emLatex("S(\\mathbf{r})=f(\\frac{a}{b})+1", "S(\\mathbf{r})=f(\\frac{a}{b})+1"),
  emLatex("|f(\\mathbf{r})|=1", "\\lvert f(\\mathbf{r})\\rvert=1"),
  emLatex("((\\mathbf{a}+b)c)d", "((\\mathbf{a}+b)c)d"),
  emLatex("[(\\frac{a}{b})c]d", "\\left[\\left(\\frac{a}{b}\\right)c\\right]d"),
  emLatex("g(\\sqrt{x}+(a))b", "g(\\sqrt{x}+(a))b"),
  emLatex("P(A|\\mathbf{B})", "P(A|\\mathbf{B})"),
  emLatex("P(A|B)", "P(A|B)"),
  emLatex("x\\in]0,1[+\\mathbf{a}", "x\\in]0, 1[+\\mathbf{a}"),
  emLatex("[0,\\mathbf{a})b", "[0,\\mathbf{a})b"),
  emLatex("\\{1,2\\}", "\\{1, 2\\}"),
  emLatex("\\{1,2,3\\}+2,5", "\\{1,2,3\\}+2{,}5"),
  emLatex("f(x)=\\{\\mathbf{a},1,2\\}", "f(x)=\\{\\mathbf{a},1, 2\\}"),
  emLatex("\\left(a+\\mathbf{b}\\right)c", "\\left(a+\\mathbf{b}\\right)c"),
  ["a chave pela tecla e a que fecha em LaTeX", "", async (p) => (await p.digitar("{1,2"), fazer(p, String.raw`K.comando("\\}", "\\}", "+")`)), "\\{1, 2\\}+"],
  ["A (p,x)", "", (p) => p.digitar("A(p,x)+1"), "A(p,x)+1"],
  ["(1,2)", "", (p) => p.digitar("f(1,2)+2,5"), "f(1, 2)+2{,}5"],
  ["]0,1[", "", (p) => p.digitar("]0,1[+2,5"), "]0, 1[+2{,}5"],
  ["(2,5±0,1)", "", (p) => p.digitar("(2,5+-0,1)+(1,6*10^3 )"), "(2{,}5\\pm0{,}1)+(1{,}6\\cdot10^3)"],
  ["(2,5;3,1)", "", (p) => p.digitar("(2,5;3,1)+f(1,2+x)"), "(2{,}5;3{,}1)+f(1, 2+x)"],
  ["(2,5±0,1), com o botão do ±", "", async (p) => (await p.digitar("(2,5"), await inserir(p, "\\pm"), p.digitar("0,1)")), "(2{,}5\\pm0{,}1)"],
  ["[0,1[", "", (p) => p.digitar("[0,1[+[a,b["), "[0, 1[+[a,b["],
  emLatex("[0,1[+\\mathbf{a}", "[0, 1[+\\mathbf{a}"),
  emLatex("\\mathbf{a}+[\\mathbf{b},1[+c", "\\mathbf{a}+[\\mathbf{b},1[+c"),
  emLatex("[\\mathbf{b},1[+c", "[\\mathbf{b},1[+c"),
  ["[A,[B,C]]", "", (p) => p.digitar("[A,[B,C]]+[x[1]]"), "[A,[B,C]]+[x[1]]"],
  ["C(]0,1[)", "", (p) => p.digitar("C(]0,1[)+2,5"), "C(]0, 1[)+2{,}5"],
  ["a vírgula de uma fórmula que já estava no trabalho não muda", "f(1,2)+2,5+g(1, 2)+\\{1,2,3\\}", (p) => p.digitar("x"), "f(1,2)+2,5+g(1, 2)+\\{1,2,3\\}x"],
  ["a vírgula de um número que só estava entre parênteses", "", (p) => p.digitar("1/(2,5+x) y"), "\\frac{1}{2{,}5+x}y"],
  ["a fração que entra depois faz o par crescer", "", async (p) => (await p.digitar("f(q"), p.digitar("/2)+1")), "f\\left(\\frac{q}{2}\\right)+1"],
  ["também numa fórmula que já estava no trabalho", "f(q)", async (p) => (await p.tecla("ArrowLeft"), p.digitar("/2")), "f\\left(\\frac{q}{2}\\right)"],
  ["e a que sai o faz encolher", "", async (p) => (await p.digitar("f(1/2"), await p.tecla("Backspace", "Backspace"), p.digitar("x)")), "f(1x)"],
  ["a raiz e o somatório crescem", "", async (p) => (await p.digitar("(raizx^2"), await p.tecla("ArrowRight", "ArrowRight"), p.digitar(")")), "\\left(\\sqrt{x^2}\\right)"],
  ["o \\left que a pessoa escreveu fica, mesmo ao mudar o resto", "f\\left(q\\right)+1", (p) => p.digitar("x"), "f\\left(q\\right)+1x"],
  ["e o parêntese pequeno em volta de uma fração também", "(\\frac12)+1", (p) => p.digitar("x"), "(\\frac{1}{2})+1x"],
  [
    "depois de um Ctrl+Z, o sinal que fecha continua um só",
    "",
    async (p) => {
      await fazer(p, naPagina("emLatex", "f(\\frac{a}{b}"));
      const antes = await p.rodar<string>("K.codigo()");
      await p.digitar("+c");
      await fazer(p, `K.por(${JSON.stringify(antes)})`);
      await p.digitar("})+1");
    },
    "f\\left(\\frac{a}{b}\\right)+1",
  ],
  [
    "e o par continua a encolher",
    "",
    async (p) => {
      await p.digitar("f(1/2");
      const antes = await p.rodar<string>("K.codigo()");
      await p.digitar("3");
      await fazer(p, `K.por(${JSON.stringify(antes)})`);
      await p.tecla("Backspace", "Backspace");
    },
    "f(1)",
  ],
  ["o Backspace apaga o parêntese aberto e o par dele", "", async (p) => (await p.digitar("f("), await p.tecla("Backspace"), p.digitar("x")), "fx"],
  ["e no LaTeX digitado também", "", async (p) => (await fazer(p, naPagina("emLatex", "f(\\mathbf{r})")), await p.tecla("Backspace"), p.digitar("+1)")), "f(\\mathbf{r}+1)"],
  ["a segunda linha de uma matriz que começa por um colchete", "", (p) => fazer(p, naPagina("emLatex", "\\begin{pmatrix}a\\\\[0,1]\\end{pmatrix}")), "\\begin{pmatrix}a\\\\[0, 1]\\end{pmatrix}"],
];

/** Como o `passar`, mas o código tem de ser o mesmo, letra por letra: é ele que fica no trabalho. */
async function passarIgual(casos: Caso[]) {
  await Promise.all(paginas.map((p) => p.rodar(`(window.atalhos = ${JSON.stringify(ATALHOS)}, 1)`)));
  const ruins: string[] = [];
  await emTodas(casos, async (p, [nome, codigo, fazer, fica]) => {
    await p.rodar(naPagina("abrir", codigo));
    if (!(await p.rodar<boolean>("K.fiel"))) ruins.push(`${nome}: não é fiel`);
    await fazer(p);
    const ficou = await p.rodar<string>("K.codigo()");
    if (ficou !== fica) ruins.push(`${nome}: ficou ${ficou}, e devia ficar ${fica}`);
    // Aberta de novo, ela é a mesma.
    if (ficou && !ficou.includes("2x3")) {
      await p.rodar(naPagina("abrir", ficou));
      if (!(await p.rodar<boolean>("K.fiel"))) ruins.push(`${nome}: de novo, ${ficou} não é fiel`);
    }
  });
  await Promise.all(paginas.map((p) => p.rodar("(window.atalhos = [], 1)")));
  expect(ruins).toEqual([]);
}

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
    const [ficou, igual] = await p.rodar<[string, boolean]>(`[K.codigo(), mesma(K.codigo(), ${JSON.stringify(fica)})]`);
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
  it("os pares que a tecla abre", () => passarIgual(PARES));

  // ---- Os atalhos da pessoa, as medidas e a química (R27e-1) ----

  it("a caixa de um atalho se escreve por dentro, e a moldura é dele", () => passarIgual(COM_ATALHOS));
  it("as duas caixas da medida", () => passarIgual(MEDIDAS));
  it("os achados da revisão", () => passarIgual(REVISAO));
  it("copiar uma medida ou um atalho sozinho leva o código dele", async () => {
    const [p] = paginas;
    await p.rodar(`(window.atalhos = ${JSON.stringify(ATALHOS)}, 1)`);
    for (const f of ["\\qty{5}{m}", "\\norma{x}", "\\R", "\\ce{H2O}", "\\norma{x}+\\qty{5}{m}"]) {
      await p.rodar(naPagina("abrir", f));
      await p.tecla("Control+a");
      expect(await p.rodar("K.escolhido()?.codigo"), f).toBe(f);
    }
    await p.rodar("(window.atalhos = [], 1)");
  });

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
      // "(" e "|" podem ter virado o par que cresce, antes da primeira chave. E a vírgula de "(1,2)", digitada, é a de uma lista.
      const igual = (c: string) => c.replace(/\\(?:left|right)(?=[([|)\]])/g, "").replace(/\\[lr]vert(?![a-zA-Z])/g, "|").replace(/\((\d),(\d)\)/g, "($1, $2)");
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
