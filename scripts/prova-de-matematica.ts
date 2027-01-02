// O trabalho de prova de Matemática (R27c): o de testes/equacoes/prova-2-matematica.tex, montado à mão como um trabalho do Apud. O PDF
// ao lado dele é o do LaTeX, para comparar. Teoremas com nome e sem, o item (iii) citado, uma conta em que só duas linhas têm número,
// (2.3a) e (2.3b), tabela e figura no meio da seção. O diagrama comutativo entra como imagem (o programa não o escreve).
//
// Uso: npx tsx scripts/prova-de-matematica.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { comOsAtalhos, mapearFormulas } from "../src/documento/atalhos";
import { comOsEnunciadosCertos } from "../src/documento/enunciados";
import { documentoVazio, type Bloco, type Documento, type Imagem, type Referencia, type TrechoDoResumo } from "../src/documento/modelo";
import { lerDefinicoes } from "../src/equacoes/atalhos";
import { naListaDoTrabalho } from "../src/forma/abertura-na-lista";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import type { NormaDoTrabalho } from "../src/modelos/norma";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { carregarModelo, mapearImagens } from "./prova-lib";
import { enunciado, eq, h, lista, normaDosTeoremas, p, semNumero, t } from "./prova-de-teoremas";

const PASTA = join(import.meta.dirname, "..", "testes", "equacoes");
const obra = (id: string, [sobrenome, prenomes]: [string, string], titulo: string, editora: string, cidade: string, ano: number, edicao?: string) =>
  ({ id, tipo: "livro", autores: [{ sobrenome, prenomes }], titulo, ...(edicao ? { edicao } : {}), cidade, editora, data: { ano } }) as unknown as Referencia;
const REFERENCIAS: Referencia[] = [
  obra("kreyszig", ["Kreyszig", "Erwin"], "Introductory functional analysis with applications", "John Wiley & Sons", "New York", 1978),
  obra("lima", ["Lima", "Elon Lages"], "Espaços métricos", "IMPA", "Rio de Janeiro", 1977),
  obra("rudin", ["Rudin", "Walter"], "Principles of mathematical analysis", "McGraw-Hill", "New York", 1976, "3"),
];

const BLOCOS: Bloco[] = [
  h(1, "Definições"),
  ...enunciado("definicao", { nome: "Espaço métrico", id: "enu-metrica" }, p("Um *espaço métrico* é um par $(X,d)$, em que $X\\neq\\emptyset$ e $d\\colon X\\times X\\to\\mathbb{R}$ satisfaz, para todos $x,y,z\\in X$:"), lista("$d(x,y)\\geq0$, com $d(x,y)=0\\iff x=y$;", "$d(x,y)=d(y,x)$;", { id: "item-triangular", trechos: t("$d(x,z)\\leq d(x,y)+d(y,z)$.") })),
  ...enunciado("definicao", {}, p("Uma sequência $(x_n)_{n\\in\\mathbb{N}}$ é de *Cauchy* se"), eq("\\forall\\varepsilon>0\\ \\exists n_0\\in\\mathbb{N}:\\quad m,n\\geq n_0\\implies d(x_m,x_n)<\\varepsilon.", "eq-cauchy"), p("$(X,d)$ é *completo* se toda sequência de Cauchy converge em $X$.")),
  ...enunciado("definicao", { id: "enu-contracao" }, p("$T\\colon X\\to X$ é uma *contração* se existe $c\\in[0,1)$ tal que $d(T(x),T(y))\\leq c\\,d(x,y)$ para todos $x,y\\in X$.")),
  ...enunciado("exemplo", {}, p("$\\mathbb{R}$ com $d(x,y)=|x-y|$ é completo; $\\mathbb{Q}$, com a mesma métrica, não é. O intervalo $(0,1)$ também não: $x_n=1/n$, com $n\\geq2$, é de Cauchy, e $\\lim_{n\\to\\infty}x_n=0\\notin(0,1)$.")),
  h(1, "O teorema"),
  ...enunciado("lema", { id: "enu-passos" }, p("Seja $T$ uma contração de constante $c$, $x_0\\in X$ e $x_{n+1}=T(x_n)$. Então $d(x_{n+1},x_n)\\leq c^n\\,d(x_1,x_0)$ para todo $n\\in\\mathbb{N}\\cup\\{0\\}$.")),
  ...enunciado("demonstracao", {}, p("Por indução. O caso $n=0$ é imediato. Se vale para $n$, então $d(x_{n+2},x_{n+1})=d(T(x_{n+1}),T(x_n))\\leq c\\,d(x_{n+1},x_n)\\leq c^{n+1}d(x_1,x_0)$.")),
  ...enunciado("teorema", { nome: "Banach, 1922", id: "enu-banach" }, p("Seja $(X,d)$ um espaço métrico completo e $T\\colon X\\to X$ uma contração. Então existe um único $x^*\\in X$ com $T(x^*)=x^*$, e $x_n\\to x^*$ para qualquer $x_0\\in X$.")),
  ...enunciado(
    "demonstracao",
    { nome: "do @{enu-banach}" },
    p("Sejam $m>n$. Pela desigualdade triangular, @{item-triangular}, e pelo @{enu-passos},"),
    {
      tipo: "equacao",
      formula: "d(x_m,x_n)&\\leq\\sum_{k=n}^{m-1}d(x_{k+1},x_k) \\\\\n&\\leq\\sum_{k=n}^{m-1}c^k\\,d(x_1,x_0) \\\\\n&\\leq c^n\\,d(x_1,x_0)\\sum_{j=0}^{\\infty}c^j=\\frac{c^n}{1-c}\\,d(x_1,x_0).",
      numeracao: "linhas",
      linhas: [{}, { semNumero: true }, { id: "eq-cota" }],
    } as Bloco,
    p("Como $c^n\\to0$, a cota @{eq-cota#} mostra que $(x_n)$ satisfaz @{eq-cauchy#}. Seja $x^*=\\lim x_n$. A função $T$ é contínua, logo"),
    semNumero("T(x^*)=T\\Bigl(\\lim_{n\\to\\infty}x_n\\Bigr)=\\lim_{n\\to\\infty}T(x_n)=\\lim_{n\\to\\infty}x_{n+1}=x^*."),
    p("*Unicidade.* Se $T(y)=y$, então $d(x^*,y)=d(T(x^*),T(y))\\leq c\\,d(x^*,y)$, ou seja, $(1-c)\\,d(x^*,y)\\leq0$. Como $1-c>0$, temos $d(x^*,y)=0$ e $y=x^*$."),
  ),
  ...enunciado("corolario", { nome: "Estimativas do erro" }, p("Nas condições do @{enu-banach}, para todo $n\\geq1$,"), {
    tipo: "equacao",
    formula: "d(x_n,x^*)&\\leq\\frac{c^n}{1-c}\\,d(x_1,x_0), \\\\\nd(x_n,x^*)&\\leq\\frac{c}{1-c}\\,d(x_n,x_{n-1}).",
    numeracao: "letras",
    linhas: [{ id: "eq-priori" }, { id: "eq-posteriori" }],
  } as Bloco),
  ...enunciado("demonstracao", {}, p("Para @{eq-priori#}, faça $m\\to\\infty$ em @{eq-cota#}. Para @{eq-posteriori#}, use a @{enu-contracao}: $d(x_n,x^*)\\leq c\\,d(x_{n-1},x^*)\\leq c\\,d(x_{n-1},x_n)+c\\,d(x_n,x^*)$.")),
  ...enunciado("observacao", {}, p("A hipótese $c<1$ é necessária: em $X=[1,\\infty)$, $T(x)=x+\\frac1x$ satisfaz $|T(x)-T(y)|<|x-y|$ para $x\\neq y$ e não tem ponto fixo.")),
  h(1, "Aplicações"),
  ...enunciado("exemplo", { nome: "$x=\\cos x$" }, p("Em $X=[0,1]$, $T(x)=\\cos x$ leva $X$ em $[\\cos1,1]\\subset X$. Pelo teorema do valor médio, $|\\cos x-\\cos y|\\leq\\operatorname{sen}(1)\\,|x-y|$, e $\\operatorname{sen}1\\approx0{,}8415<1$. A @{iteracoes} mostra a convergência para $x^*\\approx0{,}739085$ a partir de $x_0=1$, e a @{teia}, o caminho a partir de $x_0=0{,}2$.")),
  {
    tipo: "tabela",
    id: "iteracoes",
    cabecalho: 1,
    titulo: t("Iterações de $x_{n+1}=\\cos x_n$ e a cota @{eq-priori#}"),
    fonte: [],
    fontePropria: true,
    linhas: [["$n$", "$x_n$", "$|x_n-x^*|$", "cota"], ["0", "1,000000", "$2{,}61\\times10^{-1}$", "2,90"], ["1", "0,540302", "$1{,}99\\times10^{-1}$", "2,44"], ["2", "0,857553", "$1{,}18\\times10^{-1}$", "2,05"], ["5", "0,701369", "$3{,}77\\times10^{-2}$", "1,22"], ["10", "0,744237", "$5{,}15\\times10^{-3}$", "$5{,}16\\times10^{-1}$"], ["20", "0,739184", "$9{,}93\\times10^{-5}$", "$9{,}19\\times10^{-2}$"]].map((l) => l.map(t)),
  } as Bloco,
  { tipo: "figura", id: "teia", imagem: "teia", largura: 42, titulo: t("A sequência $x_{n+1}=\\cos x_n$ entre $y=\\cos x$ e $y=x$"), fonte: [], fontePropria: true } as Bloco,
  ...enunciado("proposicao", {}, p("Seja $A\\in\\mathbb{R}^{n\\times n}$ com $\\lVert A\\rVert<1$ numa norma induzida. Então $(I-A)x=b$ tem solução única para todo $b\\in\\mathbb{R}^n$, e $(I-A)^{-1}=\\sum_{k=0}^{\\infty}A^k$.")),
  ...enunciado("demonstracao", {}, p("$T(x)=Ax+b$ é uma contração em $\\mathbb{R}^n$, pois $\\lVert T(x)-T(y)\\rVert=\\lVert A(x-y)\\rVert\\leq\\lVert A\\rVert\\,\\lVert x-y\\rVert$. O @{enu-banach} dá a solução única. A série converge porque $\\lVert A^k\\rVert\\leq\\lVert A\\rVert^k$, e $(I-A)\\sum_{k=0}^{N}A^k=I-A^{N+1}\\to I$.")),
  p("Por exemplo, com"),
  eq("A=\\begin{bmatrix}0&\\frac12\\\\[2pt]\\frac13&0\\end{bmatrix},\\qquad(I-A)^{-1}=\\frac{1}{\\det(I-A)}\\begin{bmatrix}1&\\frac12\\\\[2pt]\\frac13&1\\end{bmatrix}=\\frac65\\begin{bmatrix}1&\\frac12\\\\[2pt]\\frac13&1\\end{bmatrix},\\qquad\\begin{vmatrix}1&-\\frac12\\\\[2pt]-\\frac13&1\\end{vmatrix}=\\frac56."),
  p("Se $\\pi\\colon X\\to X/{\\sim}$ é o quociente e $T$ respeita $\\sim$, existe uma única $\\widetilde{T}$ com $\\widetilde{T}\\circ\\pi=\\pi\\circ T$:"),
  { tipo: "figura", imagem: "diagrama", largura: 22, titulo: t("O diagrama do quociente"), fonte: [], fontePropria: true } as Bloco,
  p("Para mais aplicações, ver [[kreyszig]], e para os espaços métricos, [[lima,rudin]]."),
  { tipo: "referencias" } as Bloco,
];

/** A ABNT com os números por capítulo e os parênteses na referência a uma equação, como o .tex. */
export const normaDaProvaDeMatematica = (fonte = "Latin Modern Roman"): NormaDoTrabalho => normaDosTeoremas(fonte, [["equacoes", "na referência", "equação (3)"]]);

async function imagens(paraOWord: boolean): Promise<Imagem[]> {
  const svg = readFileSync(join(PASTA, "prova-2-teia.svg"));
  const diagrama: Imagem = { id: "diagrama", formato: "png", dados: readFileSync(join(PASTA, "prova-2-diagrama.png")).toString("base64"), largura: 379, altura: 238, nome: "diagrama.png" };
  if (!paraOWord) return [{ id: "teia", formato: "svg", dados: svg.toString("base64"), largura: 307, altura: 307, nome: "teia.svg" }, diagrama];
  // O Word não aceita o SVG.
  const tela = createCanvas(921, 921);
  tela.getContext("2d").drawImage(await loadImage(svg), 0, 0, 921, 921);
  return [{ id: "teia", formato: "png", dados: tela.toBuffer("image/png").toString("base64"), largura: 307, altura: 307, nome: "teia.png" }, diagrama];
}

export async function trabalhoDeMatematica(norma: Pick<NormaDoTrabalho, "modelo">, paraOWord = false): Promise<Documento> {
  const resumo = t("Demonstramos que toda contração $T\\colon X\\to X$ de um espaço métrico completo tem um único ponto fixo, estimamos o erro depois de $n$ passos e aplicamos o resultado à equação $x=\\cos x$ e aos sistemas lineares $(I-A)x=b$ com $\\lVert A\\rVert<1$.");
  return naListaDoTrabalho(
    {
      ...documentoVazio(),
      dados: { ...documentoVazio().dados, tipo: "tcc", titulo: "O teorema do ponto fixo de Banach em espaços métricos completos", autores: ["Otávio Reis Lima"], cidade: "Florianópolis", ano: 2026, instituicao: "Universidade de Exemplo", curso: "Matemática" },
      abertura: { guardados: [], semIdentificacao: false, blocos: [{ tipo: "capa" }, { tipo: "resumo", idioma: "pt-BR", paragrafos: [resumo as TrechoDoResumo[]], palavrasChave: ["contração", "ponto fixo"] }, { tipo: "sumario" }] },
      blocos: comOsEnunciadosCertos(BLOCOS),
      referencias: REFERENCIAS,
      imagens: await imagens(paraOWord),
    },
    norma.modelo,
  );
}

/** O mesmo trabalho com os atalhos que o .tex define (R27e-1): `\R`, `\N` e `\norma{…}` no lugar do código por extenso. */
export function comOsAtalhosDoTex(doc: Documento): Documento {
  const { atalhos } = lerDefinicoes(readFileSync(join(PASTA, "prova-2-matematica.tex"), "utf8").split("\n").filter((l) => l.startsWith("\\newcommand")).join("\n"), []);
  const curto = (codigo: string) => {
    let novo = codigo.replaceAll("\\mathbb{R}", "\\R").replaceAll("\\mathbb{N}", "\\N");
    for (let antes = ""; antes !== novo; ) [antes, novo] = [novo, novo.replace(/\\lVert ?((?:(?!\\lVert|\\rVert)[^])*)\\rVert/g, (_, dentro: string) => `\\norma{${dentro.trim()}}`)];
    return novo;
  };
  return comOsAtalhos({ ...mapearFormulas(doc, (f) => ({ ...f, formula: curto(f.formula) })), atalhos });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? join(PASTA, "saida");
  mkdirSync(pasta, { recursive: true });
  for (const [nome, preparar] of [["Prova de Matemática", (d: Documento) => d], ["Prova de Matemática, com atalhos", comOsAtalhosDoTex]] as const) {
    const em = (fim: string) => join(pasta, `${nome}.${fim}`);
    const norma = normaDaProvaDeMatematica();
    const doc = preparar(await trabalhoDeMatematica(norma));
    const compilador = criarCompiladorDeTeste();
    mapearImagens(compilador, doc);
    const typst = documentoParaTypstComLista(doc, norma.modelo, { titulo: "Prova de Matemática", csl: norma.csl });
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      process.exit(1);
    }
    writeFileSync(em("pdf"), compilador.pdf(r.result));
    const doWord = normaDaProvaDeMatematica("Times New Roman");
    writeFileSync(em("docx"), await documentoParaWordComLista(preparar(await trabalhoDeMatematica(doWord, true)), doWord.modelo, { titulo: "Prova de Matemática", csl: doWord.csl }));
    writeFileSync(em("md"), documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl }).texto);
    const agora = "2026-12-30T12:00:00.000Z";
    writeFileSync(em("apud"), escreverArquivo({ nome, modelo: carregarModelo("abnt.txt"), ajustes: { ABNT: { "Equações › numeração": "por capítulo", "Teoremas e definições › numeração": "por capítulo" } }, criadoEm: agora, modificadoEm: agora, documento: doc }));
    console.log(em("pdf"));
  }
}
