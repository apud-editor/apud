// O trabalho de prova das equações (R27a-1): o de testes/equacoes/prova-1-fisica.tex, montado à mão como um trabalho do Apud.
// O PDF ao lado dele é o do LaTeX, para comparar. Fórmula em título, resumo, legenda, nota e tabela; número por capítulo e no
// apêndice; conta que passa de página; letras; o número que desce; a tabela na folha deitada.
//
// Uso: npx tsx scripts/prova-de-fisica.ts [pasta]   grava o .apud (para abrir no programa), o PDF nas duas letras, o Word e o Markdown

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { documentoVazio, type Bloco, type Documento, type Imagem, type Referencia, type Trecho } from "../src/documento/modelo";
import { comOTitulo } from "../src/documento/titulo-com-forma";
import { naListaDoTrabalho } from "../src/forma/abertura-na-lista";
import type { NormaDoTrabalho } from "../src/modelos/norma";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { carregarModelo, mapearImagens, modeloDaPessoaCom, normaDoModeloDaPessoa } from "./prova-lib";

/** "texto com $x^2$, @{alvo} (referência), @{alvo#} (só o número) e [obra]" em trechos. */
function t(escrito: string): Trecho[] {
  return escrito.split(/(\$[^$]*\$|@\{[^}]*\}|\[\[[^\]]*\]\])/).flatMap((p): Trecho[] => {
    if (!p) return [];
    if (p.startsWith("$")) return [{ formula: p.slice(1, -1) }];
    if (p.startsWith("@{")) return [{ referenciaCruzada: p.endsWith("#}") ? { alvo: p.slice(2, -2), soNumero: true } : { alvo: p.slice(2, -1) } }];
    if (p.startsWith("[[")) return [{ citacao: { tipo: "parenteses", obras: p.slice(2, -2).split(",").map((referencia) => ({ referencia })) } }];
    return [{ texto: p }];
  });
}
const p = (escrito: string): Bloco => ({ tipo: "paragrafo", trechos: t(escrito) });
const h = (nivel: 1 | 2, escrito: string): Bloco => ({ tipo: "titulo", nivel, trechos: t(escrito) });
const eq = (formula: string, id?: string): Bloco => ({ tipo: "equacao", ...(id ? { id } : {}), formula });
const aligned = (...linhas: string[]) => `\\begin{aligned}\n${linhas.join(" \\\\\n")}\n\\end{aligned}`;

/** Um gráfico de linhas simples, em SVG: os eixos e as curvas (o .tex usa dois PDF, que são da R27e). */
function grafico(id: string, curvas: ((x: number) => number)[], [x0, x1]: [number, number], [y0, y1]: [number, number]): Imagem {
  const [L, A] = [480, 340];
  const px = (x: number) => 30 + ((x - x0) / (x1 - x0)) * (L - 45);
  const py = (y: number) => A - 25 - ((y - y0) / (y1 - y0)) * (A - 40);
  const caminhos = curvas.map((c, k) => `<path fill="none" stroke="${["#1f4e79", "#b04a2f", "#3d7a3d"][k]}" stroke-width="2.5" d="${Array.from({ length: 121 }, (_, i) => x0 + ((x1 - x0) * i) / 120).map((x, i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(c(x)).toFixed(1)}`).join("")}"/>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${A}" viewBox="0 0 ${L} ${A}"><path fill="none" stroke="#333" stroke-width="1.5" d="M30 15V${A - 25}H${L - 15}"/>${caminhos.join("")}</svg>`;
  return { id, formato: "svg", dados: Buffer.from(svg).toString("base64"), largura: L, altura: A, nome: `${id}.svg` };
}
const psi = [() => 1, (x: number) => Math.SQRT2 * x, (x: number) => (2 * x * x - 1) / Math.SQRT2].map((f) => (x: number) => f(x) * Math.PI ** -0.25 * Math.exp((-x * x) / 2));

const REFERENCIAS: Referencia[] = [
  { id: "griffiths", tipo: "livro", autores: [{ sobrenome: "Griffiths", prenomes: "David J." }], titulo: "Mecânica quântica", edicao: "2", cidade: "São Paulo", editora: "Pearson", data: { ano: 2011 } } as Referencia,
  { id: "reif", tipo: "livro", autores: [{ sobrenome: "Reif", prenomes: "Frederick" }], titulo: "Fundamentals of statistical and thermal physics", cidade: "New York", editora: "McGraw-Hill", data: { ano: 1965 } } as Referencia,
];

const BLOCOS: Bloco[] = [
  h(1, "O oscilador clássico"),
  p("Um bloco de massa $m$ está preso a uma mola de constante $k$ e sofre um atrito proporcional à velocidade, de coeficiente $b$. A segunda lei de Newton dá"),
  eq("m\\frac{d^2x}{dt^2}+b\\frac{dx}{dt}+kx=0.", "newton"),
  p("Com $\\gamma=b/(2m)$ e $\\omega_0^2=k/m$, a solução da @{newton} para $\\gamma<\\omega_0$ é"),
  eq("x(t)=Ae^{-\\gamma t}\\cos(\\omega t+\\varphi),\\qquad\\omega=\\sqrt{\\omega_0^2-\\gamma^2}.", "solucao"),
  h(2, "A energia e a taxa $dE/dt$"),
  p("Derivando a energia mecânica e usando a @{newton}, a perda vem só do atrito:"),
  eq(aligned("\\frac{dE}{dt}&=\\frac{d}{dt}\\left(\\frac12m\\dot{x}^2+\\frac12kx^2\\right)", "&=m\\dot{x}\\ddot{x}+kx\\dot{x}", "&=\\dot{x}\\,(m\\ddot{x}+kx)", "&=-b\\dot{x}^2\\leq0."), "perda"),
  p("No espaço de estados, o mesmo sistema se escreve com uma matriz, sem número:"),
  { ...eq("\\frac{d}{dt}\\begin{pmatrix}x\\\\v\\end{pmatrix}=\\begin{pmatrix}0&1\\\\-\\omega_0^2&-2\\gamma\\end{pmatrix}\\begin{pmatrix}x\\\\v\\end{pmatrix}."), numeracao: "nenhuma" } as Bloco,
  {
    tipo: "paragrafo",
    trechos: [
      ...t("Em três dimensões, a força é $\\mathbf{F}=-k\\mathbf{r}-b\\dot{\\mathbf{r}}$, com $\\mathbf{r}=(x,y,z)$ e $|\\mathbf{r}|^2=x^2+y^2+z^2$."),
      { nota: { trechos: t("A parte $-k\\mathbf{r}$ vem do potencial $V(r)=\\frac12kr^2$, pois $\\mathbf{F}=-\\nabla V$.") as never } },
    ],
  },
  h(1, "O oscilador quântico"),
  h(2, "Os operadores $\\hat{a}$ e $\\hat{a}^\\dagger$"),
  p("O hamiltoniano é [[griffiths]]"),
  eq("\\hat{H}=\\frac{\\hat{p}^2}{2m}+\\frac12m\\omega^2\\hat{x}^2,\\qquad[\\hat{x},\\hat{p}]=i\\hbar.", "hamiltoniano"),
  p("Definimos"),
  {
    tipo: "equacao",
    formula: "\\hat{a}&=\\sqrt{\\frac{m\\omega}{2\\hbar}}\\left(\\hat{x}+\\frac{i\\hat{p}}{m\\omega}\\right), \\\\\n\\hat{a}^\\dagger&=\\sqrt{\\frac{m\\omega}{2\\hbar}}\\left(\\hat{x}-\\frac{i\\hat{p}}{m\\omega}\\right).",
    numeracao: "letras",
    linhas: [{ id: "desce" }, { id: "sobe" }],
  },
  p("Da @{desce} e da @{sobe}, e do comutador na @{hamiltoniano},"),
  eq(
    aligned(
      "[\\hat{a},\\hat{a}^\\dagger]&=\\frac{m\\omega}{2\\hbar}\\left[\\hat{x}+\\frac{i\\hat{p}}{m\\omega},\\,\\hat{x}-\\frac{i\\hat{p}}{m\\omega}\\right]",
      "&=\\frac{m\\omega}{2\\hbar}\\left(\\cancel{[\\hat{x},\\hat{x}]}-\\frac{i}{m\\omega}[\\hat{x},\\hat{p}]+\\frac{i}{m\\omega}[\\hat{p},\\hat{x}]+\\cancel{\\frac{1}{m^2\\omega^2}[\\hat{p},\\hat{p}]}\\right)",
      "&=\\frac{m\\omega}{2\\hbar}\\cdot\\frac{2\\hbar}{m\\omega}=1.",
    ),
    "comutador",
  ),
  p("Portanto $\\hat{H}=\\hbar\\omega\\left(\\hat{a}^\\dagger\\hat{a}+\\tfrac12\\right)$ e $E_n=\\hbar\\omega\\left(n+\\tfrac12\\right)$, com $n\\in\\{0,1,2,\\dots\\}$. A @{estados}, à esquerda, mostra os três primeiros estados, com $x_0=\\sqrt{\\hbar/(m\\omega)}$."),
  {
    tipo: "figura",
    id: "estados",
    titulo: t("Os estados $\\psi_n(x)$ e a energia média $U(T)$"),
    fonte: t("elaborada pela autora."),
    partes: [
      { imagem: "estados", legenda: t("$n=0$, 1 e 2") },
      { id: "estadosb", imagem: "energia", legenda: t("$U/\\hbar\\omega$") },
    ],
    porLinha: 2,
  } as Bloco,
  h(2, "O valor de $\\langle x^2\\rangle$"),
  p("Como $\\hat{a}\\left|n\\right\\rangle=\\sqrt{n}\\,\\left|n-1\\right\\rangle$ e $\\hat{a}^\\dagger\\left|n\\right\\rangle=\\sqrt{n+1}\\,\\left|n+1\\right\\rangle$, a conta abaixo é larga de propósito, e o número não cabe ao lado dela:"),
  eq(
    aligned(
      "\\left\\langle x^2\\right\\rangle_n&=\\frac{\\hbar}{2m\\omega}\\left\\langle n\\right|(\\hat{a}+\\hat{a}^\\dagger)^2\\left|n\\right\\rangle=\\frac{\\hbar}{2m\\omega}\\Big[\\left\\langle n\\right|\\hat{a}\\hat{a}\\left|n\\right\\rangle+\\left\\langle n\\right|\\hat{a}\\hat{a}^\\dagger\\left|n\\right\\rangle+\\left\\langle n\\right|\\hat{a}^\\dagger\\hat{a}\\left|n\\right\\rangle+\\left\\langle n\\right|\\hat{a}^\\dagger\\hat{a}^\\dagger\\left|n\\right\\rangle\\Big]",
      "&=\\frac{\\hbar}{2m\\omega}\\big[0+(n+1)+n+0\\big]=\\frac{\\hbar}{2m\\omega}(2n+1).",
    ),
    "larga",
  ),
  p("Do mesmo modo, $\\left\\langle p^2\\right\\rangle_n=\\frac{m\\hbar\\omega}{2}(2n+1)$, e o produto das incertezas é"),
  eq("\\Delta x\\,\\Delta p=\\hbar\\left(n+\\frac12\\right)\\geq\\frac{\\hbar}{2},\\qquad\\Delta x\\,\\Delta p\\Big|_{n=0}=\\frac{\\hbar}{2}.", "incerteza"),
  h(1, "A energia média"),
  p("Com $\\beta=1/(k_BT)$, a função de partição é uma série geométrica [[reif]]:"),
  eq("Z=\\sum_{n=0}^{\\infty}e^{-\\beta\\hbar\\omega\\left(n+\\frac12\\right)}=\\frac{e^{-\\beta\\hbar\\omega/2}}{1-e^{-\\beta\\hbar\\omega}}=\\frac{1}{2\\operatorname{senh}\\left(\\frac{\\beta\\hbar\\omega}{2}\\right)}.", "particao"),
  p("Então"),
  eq("U=-\\frac{\\partial\\ln Z}{\\partial\\beta}=\\frac{\\hbar\\omega}{2}\\coth\\left(\\frac{\\hbar\\omega}{2k_BT}\\right)\\xrightarrow{k_BT\\gg\\hbar\\omega}k_BT,", "energia"),
  p("e os dois limites são"),
  eq("U\\simeq\\begin{cases}\\dfrac{\\hbar\\omega}{2},&\\text{se }k_BT\\ll\\hbar\\omega,\\\\[1ex]k_BT,&\\text{se }k_BT\\gg\\hbar\\omega.\\end{cases}", "limites"),
  p("Para $\\hbar\\omega=0{,}50\\ \\mathrm{eV}$, com $\\hbar=6{,}582119569\\times10^{-16}\\ \\mathrm{eV\\,s}$, a frequência é $\\omega=7{,}60\\times10^{14}\\ \\mathrm{rad/s}$. A @{comparacao} compara os dois modelos, e a @{estadosb} mostra a curva da @{energia}."),
  {
    tipo: "tabela",
    id: "comparacao",
    titulo: t("Energia média $U$ em unidades de $\\hbar\\omega$"),
    fonte: t("elaborada pela autora."),
    nota: t("Nota: desvio $=(U_{\\text{q}}-U_{\\text{c}})/U_{\\text{q}}$."),
    cabecalho: 2,
    linhas: [["$k_BT/\\hbar\\omega$", "$U/\\hbar\\omega$", "", "Desvio (%)"], ["", "quântico", "clássico", ""], ["0,10", "0,5000", "0,10", "80,00"], ["0,25", "0,5187", "0,25", "51,80"], ["0,50", "0,6565", "0,50", "23,84"], ["1,00", "1,0820", "1,00", "7,58"], ["2,00", "2,0415", "2,00", "2,03"], ["5,00", "5,0167", "5,00", "0,33"]].map((l) => l.map(t)),
    juncoes: [{ linha: 0, coluna: 0, linhas: 2, colunas: 1 }, { linha: 0, coluna: 1, linhas: 1, colunas: 2 }, { linha: 0, coluna: 3, linhas: 2, colunas: 1 }],
  },
  {
    tipo: "tabela",
    deitada: true,
    titulo: t("As grandezas do oscilador nas duas descrições, em página deitada"),
    fonte: t("elaborada pela autora."),
    cabecalho: 1,
    linhas: [
      ["Grandeza", "Clássico", "Quântico", "Limite"],
      ["Energia", "$E=\\frac12kA^2$", "$E_n=\\hbar\\omega\\left(n+\\frac12\\right)$", "$n\\to\\infty$"],
      ["Posição média ao quadrado", "$\\overline{x^2}=\\frac12A^2$", "$\\left\\langle x^2\\right\\rangle_n=\\frac{\\hbar}{2m\\omega}(2n+1)$", "$\\frac{E_n}{m\\omega^2}$"],
      ["Energia térmica", "$U=k_BT$", "$U=\\frac{\\hbar\\omega}{2}\\coth\\frac{\\hbar\\omega}{2k_BT}$", "$k_BT\\gg\\hbar\\omega$"],
      ["Calor específico", "$C=k_B$", "$C=k_B\\left(\\frac{\\hbar\\omega}{2k_BT}\\right)^2\\operatorname{csch}^2\\frac{\\hbar\\omega}{2k_BT}$", "$C\\to k_B$"],
    ].map((l) => l.map(t)),
  } as Bloco,
  h(1, "Conclusão"),
  p("A energia quântica nunca fica abaixo de $\\hbar\\omega/2=0{,}25\\ \\mathrm{eV}$, como mostram a @{energia} e a @{limites}. A normalização usada em $\\psi_0$ está na @{gaussiana} [[griffiths,reif]]."),
  { tipo: "referencias" } as Bloco,
  { tipo: "apendice", trechos: t("A integral $\\int e^{-ax^2}dx$") },
  p("Seja $I=\\int_{-\\infty}^{\\infty}e^{-ax^2}dx$, com $a>0$. Em coordenadas polares,"),
  eq(aligned("I^2&=\\int_{-\\infty}^{\\infty}\\int_{-\\infty}^{\\infty}e^{-a(x^2+y^2)}\\,dx\\,dy=\\int_0^{2\\pi}\\!\\!\\int_0^{\\infty}e^{-ar^2}r\\,dr\\,d\\theta", "&=2\\pi\\left[-\\frac{e^{-ar^2}}{2a}\\right]_0^{\\infty}=\\frac{\\pi}{a}.")),
  p("Logo $I=\\sqrt{\\pi/a}$ e, com $a=m\\omega/\\hbar$,"),
  eq("\\psi_0(x)=\\left(\\frac{m\\omega}{\\pi\\hbar}\\right)^{1/4}e^{-\\frac{m\\omega x^2}{2\\hbar}},\\qquad\\int_{-\\infty}^{\\infty}|\\psi_0(x)|^2dx=1.", "gaussiana"),
  p("Como a função $x\\,|\\psi_0(x)|^2$ é ímpar, $\\left\\langle x\\right\\rangle_0=0$. Para as potências pares, derivamos a integral $I(a)$ em relação a $a$: cada derivada traz para baixo um fator $-x^2$. Com uma derivada, obtemos"),
  eq("\\left\\langle x^2\\right\\rangle_0=\\sqrt{\\frac{a}{\\pi}}\\left(-\\frac{d}{da}\\right)\\sqrt{\\frac{\\pi}{a}}=\\frac{1}{2a}=\\frac{\\hbar}{2m\\omega},", "segundo"),
  p("que é o valor da @{larga} com $n=0$. Com duas derivadas, chegamos a $\\left\\langle x^4\\right\\rangle_0$. A conta abaixo é longa de propósito: passa de página e só a última linha tem número."),
  eq(
    aligned(
      "\\left\\langle x^4\\right\\rangle_0&=\\int_{-\\infty}^{\\infty}x^4\\,|\\psi_0(x)|^2\\,dx",
      "&=\\sqrt{\\frac{a}{\\pi}}\\int_{-\\infty}^{\\infty}x^4e^{-ax^2}dx",
      "&=\\sqrt{\\frac{a}{\\pi}}\\int_{-\\infty}^{\\infty}\\left(-\\frac{\\partial}{\\partial a}\\right)x^2e^{-ax^2}dx",
      "&=-\\sqrt{\\frac{a}{\\pi}}\\,\\frac{d}{da}\\int_{-\\infty}^{\\infty}x^2e^{-ax^2}dx",
      "&=-\\sqrt{\\frac{a}{\\pi}}\\,\\frac{d}{da}\\int_{-\\infty}^{\\infty}\\left(-\\frac{\\partial}{\\partial a}\\right)e^{-ax^2}dx",
      "&=\\sqrt{\\frac{a}{\\pi}}\\,\\frac{d^2}{da^2}\\int_{-\\infty}^{\\infty}e^{-ax^2}dx",
      "&=\\sqrt{\\frac{a}{\\pi}}\\,\\frac{d^2}{da^2}\\sqrt{\\frac{\\pi}{a}}",
      "&=\\sqrt{a}\\,\\frac{d^2}{da^2}\\,a^{-1/2}",
      "&=\\sqrt{a}\\,\\frac{d}{da}\\left(-\\frac12a^{-3/2}\\right)",
      "&=\\sqrt{a}\\cdot\\frac34\\,a^{-5/2}",
      "&=\\frac{3}{4a^2}",
      "&=\\frac34\\left(\\frac{\\hbar}{m\\omega}\\right)^2",
      "&=3\\left(\\frac{\\hbar}{2m\\omega}\\right)^2",
      "&=3\\left\\langle x^2\\right\\rangle_0^2.",
    ),
    "quarto",
  ),
];

/** O modelo do trabalho de prova: a ABNT, com o número por capítulo. */
export function normaDaProvaDeFisica(fonte = "Latin Modern Roman", mais: [string, string, string][] = []): NormaDoTrabalho {
  return normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "ABNT com equações por capítulo", [["equacoes", "numeração", "por capítulo"], ["texto", "fonte", fonte], ...mais]));
}

/** As opções da R27o-3 que deixam o PDF como o do LaTeX (o abntex2, com a classe memoir). */
export const COMO_NO_LATEX: [string, string, string][] = [
  ["titulos", "fonte", "Latin Modern Sans"],
  ["titulos.semNumero", "fonte", "Latin Modern Sans"],
  ["abertura.pecas.titulo", "fonte", "Latin Modern Sans"],
  ["titulos", "na referência", "Sec. 2.1"],
  ["equacoes", "na referência", "Eq. (3)"],
  ["equacoes", "espaço em volta", "como no LaTeX"],
  ["ilustracoes.figura", "na referência", "Fig. 2"],
  ["ilustracoes.tabela", "na referência", "Tab. 1"],
  ["ilustracoes.identificacao", "linhas seguintes", "sob o título"],
  ["abertura.sumario", "espaço antes do nível 1", "12 pt"],
  // O que o Apud já tinha: o corpo do texto e o tamanho dos títulos da classe.
  ["texto", "entrelinha", "1,3"],
  ["texto", "recuo da primeira linha", "nenhum"],
  ["titulos.nivel1", "tamanho", "24,8 pt"],
  ["titulos.nivel1", "destaque", "maiúsculas"],
  ["titulos.nivel2", "tamanho", "17,2 pt"],
  ["titulos.nivel2", "destaque", "normal"],
  ["titulos", "espaço antes", "22 pt"],
];

export function trabalhoDeFisica(norma: Pick<NormaDoTrabalho, "modelo">): Documento {
  return naListaDoTrabalho(
    {
      ...documentoVazio(),
      dados: comOTitulo(
       {
        ...documentoVazio().dados,
        tipo: "tcc",
        titulo: "",
        subtitulo: "do clássico ao quântico",
        autores: ["Marina Alves Prado"],
        orientador: "Rui Teles Moura",
        cidade: "Florianópolis",
        ano: 2026,
        instituicao: "Universidade de Exemplo",
        curso: "Física",
       },
       "titulo",
       t("O oscilador harmônico a $\\hbar\\omega=0{,}50\\ \\mathrm{eV}$"),
      ),
      abertura: {
        guardados: [],
        semIdentificacao: false,
        blocos: [
          { tipo: "capa" },
          { tipo: "folhaDeRosto" },
          {
            tipo: "resumo",
            idioma: "pt-BR",
            paragrafos: [t("Comparamos a energia média de um oscilador com $\\hbar\\omega=0{,}50\\ \\mathrm{eV}$ nas descrições clássica e quântica. Para $k_BT\\ll\\hbar\\omega$, a energia tende a $\\hbar\\omega/2$, e não a zero; para $k_BT\\gg\\hbar\\omega$, recupera-se $U\\simeq k_BT$, com desvio menor que 0,4 % em $k_BT=5\\hbar\\omega$.") as never],
            palavrasChave: ["oscilador harmônico", "função de partição", "limite clássico"],
          },
          { tipo: "listaDeIlustracoes" },
          { tipo: "sumario" },
        ],
      },
      blocos: BLOCOS,
      referencias: REFERENCIAS,
      imagens: [grafico("estados", psi, [-4, 4], [-0.8, 0.85]), grafico("energia", [(x) => (x < 0.02 ? 0.5 : 0.5 / Math.tanh(0.5 / x)), (x) => x], [0, 3], [0, 3.1])],
    },
    norma.modelo,
  );
}

/** O trabalho como um arquivo do Apud, com o modelo ABNT que vem no programa. */
export function provaDeFisicaNoApud(): string {
  const norma = normaDaProvaDeFisica();
  const agora = "2026-12-30T12:00:00.000Z";
  return escreverArquivo({ nome: "Prova de Física", modelo: carregarModelo("abnt.txt"), ajustes: { ABNT: { "Equações › numeração": "por capítulo" } }, criadoEm: agora, modificadoEm: agora, documento: trabalhoDeFisica(norma) });
}

/** O .docx do trabalho (R27b), com os gráficos em PNG: o Word não aceita o SVG. */
export async function provaDeFisicaNoWord(fonte = "Times New Roman"): Promise<Uint8Array> {
  const norma = normaDaProvaDeFisica(fonte);
  const doc = trabalhoDeFisica(norma);
  const imagens = await Promise.all(
    doc.imagens.map(async (im): Promise<Imagem> => {
      const desenho = await loadImage(Buffer.from(im.dados, "base64"));
      const tela = createCanvas((im.largura ?? desenho.width) * 2, (im.altura ?? desenho.height) * 2);
      tela.getContext("2d").drawImage(desenho, 0, 0, tela.width, tela.height);
      return { ...im, formato: "png", dados: tela.toBuffer("image/png").toString("base64"), nome: `${im.id}.png` };
    }),
  );
  return documentoParaWordComLista({ ...doc, imagens }, norma.modelo, { titulo: "Prova de Física", csl: norma.csl });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? "testes/equacoes/saida";
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, "Prova de Física.apud"), provaDeFisicaNoApud());
  writeFileSync(join(pasta, "Prova de Física.docx"), await provaDeFisicaNoWord());
  const compilador = criarCompiladorDeTeste();
  for (const [fonte, comoNoLatex] of [["Latin Modern Roman", false], ["Times New Roman", false], ["Latin Modern Roman", true]] as const) {
    const norma = normaDaProvaDeFisica(fonte, comoNoLatex ? COMO_NO_LATEX : []);
    const doc = trabalhoDeFisica(norma);
    mapearImagens(compilador, doc);
    const r = compilador.compile({ mainFileContent: documentoParaTypstComLista(doc, norma.modelo, { titulo: "Prova de Física", csl: norma.csl }) });
    if (!r.result) {
      r.printDiagnostics();
      process.exit(1);
    }
    const nome = join(pasta, `prova-1-fisica-${fonte.split(" ")[0].toLowerCase()}${comoNoLatex ? "-como-no-latex" : ""}.pdf`);
    writeFileSync(nome, compilador.pdf(r.result));
    console.log(nome);
  }
}
