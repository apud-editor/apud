// O trabalho de prova do algoritmo (R27d-2): o "Método de Euler" de testes/codigo/prova-3-quimica-e-computacao.tex (texto próprio), que
// no LaTeX sai com 10 linhas, com "só o traço", e com 12, com o "fim" escrito. "Casos de beirada" tem o que ele não mostra: fórmulas
// altas, linhas compridas, muitos níveis, um algoritmo que passa de página, duas colunas, folha deitada, dentro de um teorema.
//
// Uso: npx tsx scripts/prova-de-algoritmo.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { palavrasDaLinha } from "../src/algoritmo/palavras";
import { pecasDaLinha } from "../src/algoritmo/trechos";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { ehTexto, type Algoritmo, type Bloco, type Documento, type LinhaDoAlgoritmo, type Marca, type Referencia, type Trecho } from "../src/documento/modelo";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import type { NormaDoTrabalho } from "../src/modelos/norma";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { h, normaDaProvaDeCodigo, p, PASTA_DA_PROVA, t, trabalhoDeCodigo } from "./prova-de-codigo";
import { carregarModelo } from "./prova-lib";
import { enunciado } from "./prova-de-teoremas";

/** A linha com as palavras-chave em negrito, como o editor as deixa. */
export function comAsPalavras(trechos: Trecho[], idioma = "pt-BR"): Trecho[] {
  const palavras = palavrasDaLinha(pecasDaLinha(trechos), idioma);
  let pos = 0;
  return trechos.flatMap((x): Trecho[] => {
    const de = pos;
    pos += ehTexto(x) ? x.texto.length : 1;
    if (!ehTexto(x)) return [x];
    const cortes = [...new Set([de, pos, ...palavras.flatMap((w) => [w.de, w.ate]).filter((c) => c > de && c < pos)])].sort((a, b) => a - b);
    return cortes.slice(1).map((ate, i) => {
      const negrito = palavras.some((w) => w.de <= cortes[i] && w.ate >= ate);
      return { ...x, texto: x.texto.slice(cortes[i] - de, ate - de), ...(negrito ? { marcas: ["negrito" as Marca, ...(x.marcas ?? [])] } : {}) };
    });
  });
}

/** As linhas de um algoritmo, com dois espaços por nível. "{lin-x}" no fim dá o código da linha. */
export const linhasDe = (escrito: string, idioma = "pt-BR"): LinhaDoAlgoritmo[] =>
  escrito.replace(/^\n|\n\s*$/g, "").split("\n").map((l) => {
    const [, recuo, texto, id] = /^( *)(.*?)(?:\{(lin-[\w-]+)\})?$/.exec(l)!;
    return { ...(id ? { id } : {}), nivel: recuo.length / 2, trechos: comAsPalavras(t(texto), idioma) };
  });
export const algoritmo = (escrito: string, titulo: string, mais: Partial<Algoritmo> = {}, idioma?: string): Algoritmo => ({ tipo: "algoritmo", linhas: linhasDe(escrito, idioma), titulo: t(titulo), fonte: [], fontePropria: true, ...mais });

/** O da prova. No LaTeX, "retorne y" é a linha 10; com o "fim" escrito, a 12. */
export const METODO_DE_EULER = `
Entrada: $f$, $y_0$, $t_f$ e o passo $h>0$
Saída: a aproximação de $y(t_f)$
$t\\leftarrow0$; $y\\leftarrow y_0$
$N\\leftarrow\\lceil t_f/h\\rceil$
para $i\\leftarrow1$ até $N$ faça
  $y\\leftarrow y+h\\,f(t,y)$
  $t\\leftarrow t+h$
  se $|y|<10^{-12}$ então{lin-se}
    retorne $0$
  senão
    continua // ainda há reagente
retorne $y$\{lin-fim}`;

export const DO_LATEX: Bloco[] = [
  h(1, "O método numérico"),
  p("O @{euler} aplica o método de Euler, $y_{i+1}=y_i+h\\,f(t_i,y_i)$. A @{lin-se} para a conta quando não há mais reagente, e a @{lin-fim} devolve o resultado."),
  algoritmo(METODO_DE_EULER, "Método de Euler", { id: "euler" }),
  p("O erro cai com $h$."),
];

const FUNDO = Array.from({ length: 9 }, (_, i) => `${"  ".repeat(i)}enquanto $x_{${i + 1}}>0$ faça`).join("\n") + `\n${"  ".repeat(9)}$x\\leftarrow x-1$, com uma explicação que ocupa mais de uma linha mesmo quando há bastante espaço`;
const COMPRIDO = Array.from({ length: 24 }, (_, i) => `para cada item $i_{${i + 1}}$ da lista faça\n  some o valor ${i + 1}\n  se o valor é negativo então\n    pare`).join("\n") + "\nretorne a soma";
const LONGA = "calcule a média dos valores que a pessoa escreveu, sem contar os que faltam, e guarde o resultado com quatro casas depois da vírgula para usar no passo seguinte";

const BEIRADAS: Bloco[] = [
  h(1, "Fórmulas altas e linhas compridas"),
  algoritmo(`
repita
  $s\\leftarrow\\displaystyle\\sum_{i=1}^{n}\\frac{x_i^2}{\\sqrt{1+y_i}}$ // a soma
  ${LONGA}{lin-longa}
  se $\\frac{a}{b}>1$ então *pare* o \`processo()\` [[burden]]
  senão
    veja https://exemplo.org/a//b
    {lin-vazia}
    continue
até $|s|<\\varepsilon$
Repita o passo 2 para todos os outros{lin-repita}`, "Um pouco de tudo", { id: "tudo", nota: t("Uma nota embaixo do algoritmo.") }),
  p("A @{lin-longa} é comprida, e a @{lin-repita} vem depois do “até”. Só o número: @{lin-longa#}. Uma linha que não existe mais: @{lin-apagada}. A Entrada: @{lin-entrada}."),
  algoritmo("Entrada: um vetor{lin-entrada}\nSaída: a soma\nsome tudo", "Sem os números", { semNumeros: true }),
  algoritmo("", "Ainda vazio"),
  algoritmo(FUNDO, "Muitos níveis"),
  h(1, "Dentro de um enunciado"),
  ...enunciado("teorema", {}, p("Este algoritmo para:"), algoritmo("enquanto $n>0$ faça\n  $n\\leftarrow n-1$", "A contagem")),
  h(1, "O que passa de página"),
  algoritmo(COMPRIDO, "Um algoritmo comprido", { fontePropria: undefined, fonte: t("os autores.") }),
  algoritmo(METODO_DE_EULER.replace(/\{lin-\w+\}/g, ""), "Nas duas colunas", { duasColunas: true }),
  { ...algoritmo(METODO_DE_EULER.replace(/\{lin-\w+\}/g, ""), "Numa página deitada"), deitada: true },
  { tipo: "referencias" },
];

const REFERENCIAS = [
  { id: "burden", tipo: "livro", autores: [{ sobrenome: "Burden", prenomes: "Richard L." }, { sobrenome: "Faires", prenomes: "J. Douglas" }], titulo: "Numerical Analysis", edicao: "9", editora: "Brooks/Cole", local: "Boston", data: { ano: 2011 } },
] as unknown as Referencia[];

export type ProvaDeAlgoritmo = "do LaTeX" | "beiradas";
export const trabalhoDeAlgoritmo = (norma: Pick<NormaDoTrabalho, "modelo">, qual: ProvaDeAlgoritmo = "do LaTeX", blocos: Bloco[] = qual === "do LaTeX" ? DO_LATEX : BEIRADAS): Documento => ({
  ...trabalhoDeCodigo(norma, "beiradas", blocos),
  referencias: JSON.stringify(blocos).includes('"burden"') ? REFERENCIAS : [],
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? join(PASTA_DA_PROVA, "saida");
  mkdirSync(pasta, { recursive: true });
  const compilador = criarCompiladorDeTeste();
  const agora = "2026-12-31T12:00:00.000Z";
  const DUAS: [string, string, string] = ["pagina", "colunas", "duas"];
  const ESCRITO: [string, string, string] = ["ilustracoes.algoritmo", "fim dos blocos", "escrito"];
  const provas: [string, ProvaDeAlgoritmo, [string, string, string][]][] = [
    ["Prova de algoritmo", "do LaTeX", []],
    ["Prova de algoritmo, com o fim escrito", "do LaTeX", [ESCRITO]],
    ["Algoritmo, casos de beirada", "beiradas", []],
    ["Algoritmo, casos de beirada em duas colunas", "beiradas", [DUAS, ESCRITO]],
  ];
  for (const [titulo, qual, ajustes] of provas) {
    const norma = normaDaProvaDeCodigo(qual === "do LaTeX" ? "Latin Modern Roman" : "Times New Roman", ajustes);
    const doc = trabalhoDeAlgoritmo(norma, qual);
    const typst = documentoParaTypstComLista(doc, norma.modelo, { titulo, csl: norma.csl });
    writeFileSync(join(pasta, `${titulo}.typ`), typst);
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      process.exit(1);
    }
    writeFileSync(join(pasta, `${titulo}.pdf`), compilador.pdf(r.result));
    if (!process.argv.includes("--so-pdf")) {
      const doWord = normaDaProvaDeCodigo("Times New Roman", ajustes);
      writeFileSync(join(pasta, `${titulo}.docx`), await documentoParaWordComLista(trabalhoDeAlgoritmo(doWord, qual), doWord.modelo, { titulo, csl: doWord.csl }));
      writeFileSync(join(pasta, `${titulo}.md`), documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl }).texto);
      writeFileSync(join(pasta, `${titulo}.apud`), escreverArquivo({ nome: titulo, modelo: carregarModelo("abnt.txt"), ajustes: {}, criadoEm: agora, modificadoEm: agora, documento: doc }));
    }
    console.log(join(pasta, titulo));
  }
}
