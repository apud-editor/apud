// O trabalho de prova das tabelas de números e das figuras em PDF (R27e-2): as tabelas das três provas em LaTeX (testes/equacoes/ e
// testes/codigo/), com as colunas "Pela vírgula", e as quatro figuras delas, em PDF. Textos próprios e dados fictícios. O .tex tem
// ponto nos números porque é a configuração dele que imprime a vírgula; no Apud, a vírgula se escreve. "Casos de beirada" tem o que
// ele não mostra: o que não é número, junções, colunas estreitas, a tabela que passa de página, a folha deitada.
//
// Uso: npx tsx scripts/prova-de-tabelas.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import type { Bloco, Documento, Imagem, Tabela, Trecho } from "../src/documento/modelo";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import type { NormaDoTrabalho } from "../src/modelos/norma";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { h, normaDaProvaDeCodigo, p, PASTA_DA_PROVA, t, trabalhoDeCodigo } from "./prova-de-codigo";
import { carregarModelo, mapearImagens } from "./prova-lib";

export const PASTA_DAS_FIGURAS = join(import.meta.dirname, "..", "testes", "figuras");

/** Uma tabela com as colunas `virgula` "Pela vírgula". Um "" cobre a célula que uma junção tem. */
export function tabelaDeNumeros(id: string, titulo: string, linhas: string[][], virgula: number[], mais: Partial<Tabela> = {}): Tabela {
  const cabecalho = mais.cabecalho ?? 1;
  const cobertas = new Set((mais.juncoes ?? []).flatMap((j) => Array.from({ length: j.linhas * j.colunas }, (_, k) => `${j.linha + Math.floor(k / j.colunas)},${j.coluna + (k % j.colunas)}`).slice(1)));
  return {
    tipo: "tabela",
    id,
    cabecalho,
    titulo: t(titulo),
    fonte: [],
    fontePropria: true,
    linhas: linhas.map((l) => l.map((c) => (c ? t(c) : []))),
    alinhamentos: linhas.flatMap((_, l) => (l < cabecalho ? [] : virgula.filter((c) => !cobertas.has(`${l},${c}`)).map((coluna) => ({ linha: l, coluna, alinhamento: "pela vírgula" as const })))),
    ...mais,
  };
}

const TODAS = [0, 1, 2, 3];
export const TABELAS_DO_LATEX: Record<"agua" | "cosseno" | "euler" | "energia", Tabela> = {
  agua: tabelaDeNumeros("agua", "Concentração de $\\ce{H2O2}$ a $\\qty{25}{\\celsius}$ e volume de $\\ce{O2}$ por mililitro de solução", [
    ["$t$ (min)", "$[\\ce{H2O2}]$ ($\\unit{\\mol\\per\\litre}$)", "$\\ln([\\ce{H2O2}]/c^\\circ)$", "$V_{\\ce{O2}}$ ($\\unit{\\micro\\litre}$)"],
    ["0", "1,000(5)", "0,0000", "0,0"],
    ["10", "0,741(5)", "−0,2998", "3.168,2"],
    ["20", "0,549(4)", "−0,5997", "5.516,9"],
    ["30", "0,407(4)", "−0,8989", "7.253,9"],
    ["40", "0,301(3)", "−1,2006", "8.550,5"],
  ], TODAS),
  cosseno: tabelaDeNumeros("cosseno", "Iterações de $x_{n+1}=\\cos x_n$ e a cota", [
    ["$n$", "$x_n$", "$|x_n-x^*|$", "cota"],
    ["0", "1,000000", "$2{,}61\\times10^{-1}$", "$2{,}90\\times10^{0}$"],
    ["1", "0,540302", "$1{,}99\\times10^{-1}$", "$2{,}44\\times10^{0}$"],
    ["2", "0,857553", "$1{,}18\\times10^{-1}$", "$2{,}05\\times10^{0}$"],
    ["5", "0,701369", "$3{,}77\\times10^{-2}$", "$1{,}22\\times10^{0}$"],
    ["10", "0,744237", "$5{,}15\\times10^{-3}$", "$5{,}16\\times10^{-1}$"],
    ["20", "0,739184", "$9{,}93\\times10^{-5}$", "$9{,}19\\times10^{-2}$"],
  ], TODAS),
  euler: tabelaDeNumeros("euler", "Erro do método de Euler em $t=\\qty{40}{\\minute}$", [["$h$ (min)", "aproximação", "erro"], ["10", "0,24010", "0,06109"], ["5", "0,27249", "0,02870"], ["1", "0,29571", "0,00548"], ["0,1", "0,30065", "0,00054"]], [0, 1, 2]),
  energia: tabelaDeNumeros("energia", "Energia média $U$ em unidades de $\\hbar\\omega$", [
    ["$k_BT/\\hbar\\omega$", "$U/\\hbar\\omega$", "", "Desvio (%)"],
    ["", "quântico", "clássico", ""],
    ["0,10", "0,5000", "0,10", "80,00"],
    ["0,25", "0,5187", "0,25", "51,80"],
    ["0,50", "0,6565", "0,50", "23,84"],
    ["1,00", "1,0820", "1,00", "7,58"],
    ["2,00", "2,0415", "2,00", "2,03"],
    ["5,00", "5,0167", "5,00", "0,33"],
  ], TODAS, { cabecalho: 2, juncoes: [{ linha: 0, coluna: 0, linhas: 2, colunas: 1 }, { linha: 0, coluna: 1, linhas: 1, colunas: 2 }, { linha: 0, coluna: 3, linhas: 2, colunas: 1 }], nota: t("Desvio $=(U_q-U_c)/U_q$.") }),
};

const legenda = (texto: string): Trecho[] => t(texto);
const figura = (id: string, imagem: string, titulo: string, largura?: number): Bloco => ({ tipo: "figura", id, imagem, ...(largura ? { largura } : {}), titulo: t(titulo), fonte: [], fontePropria: true });

const DO_LATEX: Bloco[] = [
  h(1, "As tabelas de números"),
  p("A @{agua} traz as medidas, a @{cosseno}, as iterações, a @{euler}, os erros do método, e a @{energia}, a comparação das duas descrições. Os dados são fictícios."),
  TABELAS_DO_LATEX.agua,
  TABELAS_DO_LATEX.cosseno,
  TABELAS_DO_LATEX.euler,
  TABELAS_DO_LATEX.energia,
  h(1, "Os gráficos em PDF"),
  p("A @{fig-estados} tem duas partes, cada uma num PDF; a @{fig-teia} e a @{fig-ajuste} são uma só."),
  { tipo: "figura", id: "fig-estados", partes: [{ id: "parte-a", imagem: "estados", legenda: legenda("$n=0$, 1 e 2") }, { id: "parte-b", imagem: "energia", legenda: legenda("$U/\\hbar\\omega$") }], porLinha: 2, titulo: t("Os estados do oscilador e a energia média"), fonte: [], fontePropria: true },
  figura("fig-teia", "teia", "A sequência $x_{n+1}=\\cos x_n$ entre $y=\\cos x$ e $y=x$"),
  figura("fig-ajuste", "ajuste", "O logaritmo da concentração em função de $t$; a inclinação é $-k$", 92),
  h(1, "Os mesmos em SVG"),
  figura("fig-svg-energia", "energia-svg", "A energia média, em SVG", 60),
  figura("fig-svg-teia", "teia-svg", "A teia, em SVG"),
];

/** O que não é um número, o que vem em volta dele e o que muda de lugar na coluna. */
const VARIADOS: string[][] = [
  ["Caso", "2024", "2025"],
  ["asterisco", "0,03*", "12,5*"],
  ["parênteses", "(0,03)", "(12,456)"],
  ["menor que", "< 0,001", "≤ 10"],
  ["por cento", "34,5%", "100%"],
  ["incerteza", "1,2 ± 0,1", "10,25 ± 0,05"],
  ["milhar", "3.168", "1.234.567"],
  ["traço", "–", "n.d."],
  ["intervalo", "10–20", "2,5–3,5"],
  ["data", "12/10/2024", "2 de maio"],
  ["negrito", "**0,5**", "12"],
];

const passaDePagina: Tabela = tabelaDeNumeros("longa", "Uma coluna que passa de página", [["Ensaio", "Medida", "Erro"], ...Array.from({ length: 70 }, (_, i) => [`${i + 1}`, `${(i * i * 37) % 9000},${(i * 7) % 10}${i % 3 ? (i * 3) % 10 : ""}`, i % 9 ? `0,${String((i * 113) % 1000).padStart(3, "0")}` : "–"])], [1, 2], { fontePropria: undefined, fonte: t("os autores."), nota: t("Os traços são medidas perdidas.") });

const BEIRADAS: Bloco[] = [
  h(1, "O que há em volta do número"),
  tabelaDeNumeros("variados", "O cabeçalho é um número e continua como estava", VARIADOS, [1, 2]),
  tabelaDeNumeros("espacos", "Com espaço de milhar e com unidade", [["Caso", "Valor"], ["espaço", "12 345,6"], ["comum", "0,75"], ["unidade", "3,5 kg"], ["inteiro", "12"]], [1]),
  h(1, "As junções e as larguras"),
  tabelaDeNumeros("juncoes", "Células juntadas na coluna", [["Grupo", "Antes", "Depois"], ["A", "0,5", "12,25"], ["", "1.234,5", "3"], ["B", "sem medida", ""], ["", "7,125", "0,1"]], [1, 2], { juncoes: [{ linha: 1, coluna: 0, linhas: 2, colunas: 1 }, { linha: 3, coluna: 0, linhas: 2, colunas: 1 }, { linha: 3, coluna: 1, linhas: 1, colunas: 2 }] }),
  tabelaDeNumeros("estreita", "Colunas estreitas: na segunda, o conjunto não cabe", [["Ensaio", "Medida", "Erro"], ["A", "1234567,5", "0,5"], ["B", "0,1234567", "12,25"]], [1, 2], { larguras: [30, 15, 20] }),
  tabelaDeNumeros("fixa", "Larguras escolhidas", [["Ensaio", "Medida", "Erro"], ["A", "1.234,5", "0,5"], ["B", "0,125", "12,25"]], [1, 2], { larguras: [40, 30, 30] }),
  { ...tabelaDeNumeros("quadro", "Um quadro com moldura", [["Ensaio", "Medida"], ["A", "1.234,5"], ["B", "0,125"]], [1]), especie: "quadro" },
  h(1, "As fórmulas altas"),
  tabelaDeNumeros("altas", "Uma linha com frações", [["Grandeza", "Fórmula", "Valor"], ["Energia, com um nome comprido que ocupa mais de uma linha da célula dela", "$E=\\frac{p^2}{2m}+\\frac{1}{2}kx^2$", "0,5"], ["Período", "$T=2\\pi\\sqrt{\\frac{m}{k}}$", "12,25"]], [2]),
  h(1, "A tabela que passa de página"),
  passaDePagina,
  { ...tabelaDeNumeros("deitada", "Na folha deitada", TABELAS_DO_LATEX.agua.linhas.map((_, l) => [["$t$ (min)", "Concentração", "Volume"], ["0", "1,000(5)", "0,0"], ["10", "0,741(5)", "3.168,2"], ["20", "0,549(4)", "5.516,9"], ["30", "0,407(4)", "7.253,9"], ["40", "0,301(3)", "8.550,5"]][l]), [0, 1, 2]), deitada: true },
];

/** Uma imagem de `testes/figuras/`, com o tamanho que o programa guardaria (num PDF, o da página, em pontos). */
export function figuraDeProva(id: string, arquivo: string, largura: number, altura: number, pagina?: number): Imagem {
  const formato = arquivo.endsWith(".svg") ? "svg" : "pdf";
  return { id, formato, dados: readFileSync(join(PASTA_DAS_FIGURAS, arquivo)).toString("base64"), largura, altura, ...(pagina ? { pagina } : {}), nome: arquivo };
}
export const FIGURAS_DE_PROVA = (): Imagem[] => [
  figuraDeProva("estados", "estados.pdf", 245, 173),
  figuraDeProva("energia", "energia.pdf", 245, 173),
  figuraDeProva("teia", "teia.pdf", 230, 230),
  figuraDeProva("ajuste", "ajuste.pdf", 245, 173),
  figuraDeProva("energia-svg", "energia.svg", 326, 230),
  figuraDeProva("teia-svg", "teia.svg", 307, 307),
];

export type ProvaDeTabelas = "do LaTeX" | "beiradas";
export function trabalhoDeTabelas(norma: Pick<NormaDoTrabalho, "modelo">, qual: ProvaDeTabelas = "do LaTeX", blocos: Bloco[] = qual === "do LaTeX" ? DO_LATEX : BEIRADAS): Documento {
  const doc = trabalhoDeCodigo(norma, "beiradas", blocos);
  return { ...doc, dados: { ...doc.dados, titulo: qual === "do LaTeX" ? "Tabelas de números e gráficos em PDF" : "Tabelas de números, casos de beirada" }, imagens: qual === "do LaTeX" ? FIGURAS_DE_PROVA() : [] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? join(PASTA_DA_PROVA, "saida");
  mkdirSync(pasta, { recursive: true });
  const { documentoParaWordNoNode } = await import("./word-lib");
  const compilador = criarCompiladorDeTeste();
  const agora = "2026-12-31T12:00:00.000Z";
  const provas: [string, ProvaDeTabelas, [string, string, string][]][] = [
    ["Tabelas de números e gráficos em PDF", "do LaTeX", []],
    ["Tabelas de números, casos de beirada", "beiradas", []],
    ["Tabelas de números, casos de beirada na largura do texto", "beiradas", [["ilustracoes.tabela", "largura", "largura do texto"]]],
  ];
  for (const [titulo, qual, ajustes] of provas) {
    const norma = normaDaProvaDeCodigo(qual === "do LaTeX" ? "Latin Modern Roman" : "Times New Roman", ajustes);
    const doc = trabalhoDeTabelas(norma, qual);
    mapearImagens(compilador, doc);
    const typst = documentoParaTypstComLista(doc, norma.modelo, { titulo, csl: norma.csl });
    writeFileSync(join(pasta, `${titulo}.typ`), typst);
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      process.exit(1);
    }
    writeFileSync(join(pasta, `${titulo}.pdf`), compilador.pdf(r.result));
    const doWord = normaDaProvaDeCodigo("Times New Roman", ajustes);
    writeFileSync(join(pasta, `${titulo}.docx`), await documentoParaWordNoNode(trabalhoDeTabelas(doWord, qual), doWord, titulo));
    writeFileSync(join(pasta, `${titulo}.md`), documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl }).texto);
    writeFileSync(join(pasta, `${titulo}.apud`), escreverArquivo({ nome: titulo, modelo: carregarModelo("abnt.txt"), ajustes: {}, criadoEm: agora, modificadoEm: agora, documento: doc }));
    console.log(join(pasta, titulo));
  }
}
