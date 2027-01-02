// O trabalho de prova do código de programação (R27d-1): o de testes/codigo/prova-3-quimica-e-computacao.tex (texto próprio, dados
// fictícios), montado à mão como um trabalho do Apud. O PDF ao lado dele é o do LaTeX, para comparar. O algoritmo e a escrita da
// Química (os `\ce` e os `\qty`) entram nas partes seguintes: aqui, o algoritmo fica de fora e a Química vai em fórmulas comuns.
// "Casos de beirada" é um segundo trabalho, com o que a prova não mostra: linhas compridas, tabulações, código que passa de página,
// páginas deitadas, duas colunas, código dentro de uma demonstração, código vazio, referências a linhas.
//
// Uso: npx tsx scripts/prova-de-codigo.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import { documentoVazio, type Bloco, type Codigo, type Documento, type Referencia, type Trecho, type TrechoDoResumo } from "../src/documento/modelo";
import { comOsEnunciadosCertos } from "../src/documento/enunciados";
import { naListaDoTrabalho } from "../src/forma/abertura-na-lista";
import type { NormaDoTrabalho } from "../src/modelos/norma";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { carregarModelo, mapearImagens, modeloDaPessoaCom, normaDoModeloDaPessoa } from "./prova-lib";
import { enunciado, eq, t as semCodigo } from "./prova-de-teoremas";

export const PASTA_DA_PROVA = join(import.meta.dirname, "..", "testes", "codigo");

/** O que `t` já entende, e `código` entre crases. */
export const t = (escrito: string): Trecho[] =>
  escrito.split(/(`[^`]*`)/).flatMap((p): Trecho[] => (p.startsWith("`") ? [{ texto: p.slice(1, -1), marcas: ["codigo"] }] : p ? semCodigo(p) : []));
export const p = (escrito: string): Bloco => ({ tipo: "paragrafo", trechos: t(escrito) });
export const h = (nivel: 1 | 2, escrito: string): Bloco => ({ tipo: "titulo", nivel, trechos: t(escrito) });
export const codigo = (programa: string, titulo: string, mais: Partial<Codigo> = {}): Codigo => ({ tipo: "codigo", codigo: programa, titulo: t(titulo), fonte: [], fontePropria: true, ...mais });

/** O programa da prova: copiado do PDF e do Word, tem de rodar e escrever "erro: 5.4e-04". */
export const EULER = `import math

def euler(f, y0, tf, h):
    """Aproxima y(tf) com passo h."""
    t, y = 0.0, y0
    for _ in range(round(tf / h)):
        y += h * f(t, y)   # um passo
        t += h
    return y

k = 0.0300  # 1/min
aprox = euler(lambda t, y: -k * y, 1.0, 40, 0.1)
print(f"erro: {abs(aprox - math.exp(-1.2)):.1e}")`;

export const CONSULTA = `SELECT t_min, conc, LN(conc) AS ln_conc
FROM medidas
WHERE temp_c = 25 AND conc <> 0  -- 100% dos pontos
ORDER BY t_min;`;

const AGUA = "\\mathrm{H_2O_2}";
const BLOCOS: Bloco[] = [
  h(1, "As reações"),
  p(`A decomposição, catalisada por $\\mathrm{I^-}$, é`),
  eq(`2\\,${AGUA}\\to 2\\,\\mathrm{H_2O}+\\mathrm{O_2}.`, "eq-decomposicao"),
  h(1, "O modelo"),
  p("A lei de primeira ordem e a solução dela são"),
  eq(`-\\frac{d[${AGUA}]}{dt}=k[${AGUA}]\\implies[${AGUA}]=[${AGUA}]_0\\,e^{-kt},`, "eq-lei"),
  p("e a meia-vida é $t_{1/2}=\\ln2/k=23{,}1$ min."),
  h(1, "Os dados"),
  p("A @{dados} traz as medidas, e a @{ajuste}, o ajuste linear."),
  {
    tipo: "tabela",
    id: "dados",
    cabecalho: 1,
    titulo: t(`Concentração de $${AGUA}$ a 25 °C`),
    fonte: [],
    fontePropria: true,
    linhas: [["$t$ (min)", `$[${AGUA}]$ (mol/L)`], ["0", "1,000"], ["10", "0,741"], ["20", "0,549"], ["30", "0,407"], ["40", "0,301"]].map((l) => l.map(t)),
  },
  { tipo: "figura", id: "ajuste", imagem: "ajuste", largura: 60, titulo: t("O logaritmo da concentração em função de $t$; a inclinação é $-k$"), fonte: [], fontePropria: true },
  h(1, "O método numérico"),
  p("O método de Euler, $y_{i+1}=y_i+h\\,f(t_i,y_i)$, aplicado à equação @{eq-lei#}, está escrito em Python no @{python}: a @{lin-passo} dá um passo. O erro em $t=40$ min cai com $h$ (@{erros})."),
  codigo(EULER, "Euler em Python", { id: "python", linguagem: "python", numerarLinhas: true, linhasCitadas: [{ id: "lin-passo", linha: 6 }] }),
  p("A mesma tabela, guardada num banco de dados, sai com o @{sql}. No texto corrido, um comando como `SELECT *` fica em letra de largura fixa."),
  codigo(CONSULTA, "Consulta das medidas", { id: "sql", linguagem: "sql" }),
  {
    tipo: "tabela",
    id: "erros",
    cabecalho: 1,
    titulo: t("Erro do método de Euler em $t=40$ min"),
    fonte: [],
    fontePropria: true,
    linhas: [["$h$ (min)", "aproximação", "erro"], ["10", "0,24010", "0,06109"], ["5", "0,27249", "0,02870"], ["1", "0,29571", "0,00548"], ["0,1", "0,30065", "0,00054"]].map((l) => l.map(t)),
  },
  h(1, "Conclusão"),
  p("Reduzir $h$ de 1 min para 0,1 min divide o erro por cerca de 10, como esperado [[atkins,burden]]."),
  { tipo: "referencias" },
];

const REFERENCIAS = [
  { id: "atkins", tipo: "livro", autores: [{ sobrenome: "Atkins", prenomes: "Peter" }, { sobrenome: "de Paula", prenomes: "Julio" }], titulo: "Atkins' Physical Chemistry", edicao: "10", editora: "Oxford University Press", local: "Oxford", data: { ano: 2014 } },
  { id: "burden", tipo: "livro", autores: [{ sobrenome: "Burden", prenomes: "Richard L." }, { sobrenome: "Faires", prenomes: "J. Douglas" }], titulo: "Numerical Analysis", edicao: "9", editora: "Brooks/Cole", local: "Boston", data: { ano: 2011 } },
] as unknown as Referencia[];

/** O que mais engana num código: tudo isto sai como foi escrito. */
export const ENGANOSO = [
  `#read("/etc/passwd") $x^2$ \\ \`crases\` *a* _b_ <c> @d // e /* f */ ~ ''g'' ]] [`,
  `se fi ff ffi -- --- ... "aspas" 'simples' != <= => -> 1/2`,
  "",
  "dois  espaços   três",
  "\tuma tabulação\tno meio",
  "  \tespaços e tabulação",
  "ação ≤ α │ ∑ Ж",
  "",
  `x = "${"palavra ".repeat(16)}fim"`,
  `    if (condicao_a && condicao_b && condicao_c && condicao_d && condicao_e && condicao_f && condicao_g) { return 1; }`,
  "sem_espaco_nenhum_".repeat(12),
  "fim",
].join("\n");

const longo = (n: number) => Array.from({ length: n }, (_, i) => (i % 7 === 6 ? "" : `${"    ".repeat(i % 4)}linha_${i + 1} = conta(${i + 1})  # comentário da linha ${i + 1}`)).join("\n");
export const COMENTARIO_LONGO = `/*\n${Array.from({ length: 70 }, (_, i) => ` * linha ${i + 1} do comentário`).join("\n")}\n */\nint main(void) { return 0; }`;

const BEIRADAS: Bloco[] = [
  h(1, "O que engana, com `SELECT *` no título"),
  p('No meio da frase, `#read("x") $y$ -- fi "aspas"`, *itálico com* `codigo()` e o texto depois.'),
  codigo(ENGANOSO, "O que engana, com os números", { id: "engana", linguagem: "c", numerarLinhas: true, linhasCitadas: [{ id: "lin-comprida", linha: 8 }, { id: "lin-vazia", linha: 2 }] }),
  codigo(ENGANOSO, "O que engana, sem os números e sem linguagem", { nota: t("Uma nota embaixo do código.") }),
  p("A @{lin-comprida} é comprida; a @{lin-vazia} é vazia; só o número, @{lin-comprida#}; uma linha que não existe mais, @{lin-apagada}."),
  codigo("", "Um código ainda vazio", { linguagem: "python", numerarLinhas: true }),
  codigo("x", "Uma linha só"),
  h(1, "Dentro de um enunciado"),
  ...enunciado("teorema", { id: "enu-para" }, p("O programa `f()` para, e também este:"), codigo("while (n > 0)\n  n = n - 1;", "O programa que para", { linguagem: "c" })),
  ...enunciado("demonstracao", {}, p("Basta ler o programa:"), codigo("n = n - 1  # sempre diminui", "A conta", { linguagem: "python" })),
  h(1, "O que passa de página"),
  codigo(longo(95), "Um código comprido", { linguagem: "python", numerarLinhas: true, fontePropria: undefined, fonte: t("os autores.") }),
  codigo(COMENTARIO_LONGO, "Um comentário que passa de página", { linguagem: "c" }),
  { ...codigo(ENGANOSO, "Numa página deitada", { linguagem: "c", numerarLinhas: true }), deitada: true },
  { tipo: "apendice", trechos: t("O programa") } as Bloco,
  codigo(longo(5), "No apêndice", { linguagem: "python", numerarLinhas: true }),
];

/** A ABNT da prova, na letra pedida; `ajustes` muda o resto. */
export function normaDaProvaDeCodigo(fonte = "Latin Modern Roman", ajustes: [string, string, string][] = []): NormaDoTrabalho {
  return normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "ABNT com código", [["texto", "fonte", fonte], ...ajustes]));
}

export type ProvaDeCodigo = "do LaTeX" | "beiradas";

export function trabalhoDeCodigo(norma: Pick<NormaDoTrabalho, "modelo">, qual: ProvaDeCodigo = "do LaTeX", blocos: Bloco[] = qual === "do LaTeX" ? BLOCOS : BEIRADAS): Documento {
  const daProva = blocos === BLOCOS;
  const resumo = t(`Ajustamos a decomposição de $${AGUA}$ a 25 °C a uma lei de primeira ordem. O método de Euler, com passo de 0,1 min, reproduz a solução exata com erro de $5{,}4\\times10^{-4}$. Os dados são fictícios.`);
  return naListaDoTrabalho(
    {
      ...documentoVazio(),
      dados: { ...documentoVazio().dados, tipo: "artigo", titulo: "Cinética da decomposição da água oxigenada: do dado ao programa", autores: ["Lia Campos Nery", "Davi Rocha Pinto"], ano: 2026 },
      abertura: { guardados: [], semIdentificacao: true, blocos: daProva ? [{ tipo: "resumo", idioma: "pt-BR", paragrafos: [resumo as TrechoDoResumo[]], palavrasChave: ["cinética", "método de Euler"] }] : [] },
      blocos: comOsEnunciadosCertos(blocos),
      referencias: daProva ? REFERENCIAS : [],
      imagens: daProva ? [{ id: "ajuste", formato: "png", dados: readFileSync(join(PASTA_DA_PROVA, "prova-3-ajuste.png")).toString("base64"), largura: 1020, altura: 720, nome: "ajuste.png" }] : [],
    },
    norma.modelo,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? join(PASTA_DA_PROVA, "saida");
  mkdirSync(pasta, { recursive: true });
  const compilador = criarCompiladorDeTeste();
  const agora = "2026-12-31T12:00:00.000Z";
  const DUAS: [string, string, string] = ["pagina", "colunas", "duas"];
  const provas: [string, ProvaDeCodigo, [string, string, string][]][] = [
    ["Prova de código", "do LaTeX", []],
    ["Prova de código, duas colunas e cores", "do LaTeX", [DUAS, ["ilustracoes.codigo", "destaque do código", "colorido"]]],
    ["Código, casos de beirada", "beiradas", []],
    ["Código, casos de beirada em duas colunas", "beiradas", [DUAS]],
  ];
  for (const [titulo, qual, ajustes] of provas) {
    const norma = normaDaProvaDeCodigo(qual === "do LaTeX" ? "Latin Modern Roman" : "Times New Roman", ajustes);
    const doc = trabalhoDeCodigo(norma, qual);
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
    writeFileSync(join(pasta, `${titulo}.docx`), await documentoParaWordComLista(trabalhoDeCodigo(doWord, qual), doWord.modelo, { titulo, csl: doWord.csl }));
    writeFileSync(join(pasta, `${titulo}.md`), documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl }).texto);
    writeFileSync(join(pasta, `${titulo}.apud`), escreverArquivo({ nome: titulo, modelo: carregarModelo("abnt.txt"), ajustes: {}, criadoEm: agora, modificadoEm: agora, documento: doc }));
    console.log(join(pasta, titulo));
  }
}
