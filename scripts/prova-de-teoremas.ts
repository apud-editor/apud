// O trabalho de prova dos teoremas (R27c): o de testes/equacoes/prova-dos-teoremas.tex, montado à mão como um trabalho do Apud. O PDF
// ao lado dele é o do LaTeX, para comparar: os números, o itálico, o □ na última linha (de texto, de lista e de conta com número).
// "Casos de beirada" é um segundo trabalho, com o que o LaTeX não mostra: o rótulo sozinho na linha, a última linha cheia, a
// demonstração que acaba em figura, em tabela e em quebra, o nome que é uma citação, a conta com o número no meio.
//
// Uso: npx tsx scripts/prova-de-teoremas.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown dos dois

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import { documentoVazio, type Bloco, type Documento, type EspecieDeEnunciado, type ItemDeLista, type Referencia, type Trecho } from "../src/documento/modelo";
import { comOsEnunciadosCertos } from "../src/documento/enunciados";
import { naListaDoTrabalho } from "../src/forma/abertura-na-lista";
import type { NormaDoTrabalho } from "../src/modelos/norma";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { carregarModelo, mapearImagens, modeloDaPessoaCom, normaDoModeloDaPessoa } from "./prova-lib";

/** "texto com $x^2$, *itálico*, @{alvo} (referência), @{alvo#} (só o número) e [[obra]]" em trechos. */
export function t(escrito: string): Trecho[] {
  return escrito.split(/(\$[^$]*\$|\*[^*]*\*|@\{[^}]*\}|\[\[[^\]]*\]\])/).flatMap((p): Trecho[] => {
    if (!p) return [];
    if (p.startsWith("$")) return [{ formula: p.slice(1, -1) }];
    if (p.startsWith("*")) return [{ texto: p.slice(1, -1), marcas: ["italico"] }];
    if (p.startsWith("@{")) return [{ referenciaCruzada: p.endsWith("#}") ? { alvo: p.slice(2, -2), soNumero: true } : { alvo: p.slice(2, -1) } }];
    if (p.startsWith("[[")) return [{ citacao: { tipo: "parenteses", obras: p.slice(2, -2).split(",").map((referencia) => ({ referencia })) } }];
    return [{ texto: p }];
  });
}
export const p = (escrito: string): Bloco => ({ tipo: "paragrafo", trechos: t(escrito) });
export const h = (nivel: 1 | 2, escrito: string): Bloco => ({ tipo: "titulo", nivel, trechos: t(escrito) });
export const eq = (formula: string, id?: string): Bloco => ({ tipo: "equacao", ...(id ? { id } : {}), formula });
export const semNumero = (formula: string): Bloco => ({ tipo: "equacao", formula, numeracao: "nenhuma" });
export const lista = (...itens: (string | ItemDeLista)[]): Bloco => ({ tipo: "lista", sequencia: true, itens: itens.map((i) => (typeof i === "string" ? { trechos: t(i) } : i)) });
export const aligned = (...linhas: string[]) => `\\begin{aligned}\n${linhas.join(" \\\\\n")}\n\\end{aligned}`;

/** Um enunciado: o rótulo e os blocos dele com a marca. `nome` e `id` só quando há. */
export function enunciado(especie: EspecieDeEnunciado | { outro: string }, { nome = "", id, comNumero }: { nome?: string; id?: string; comNumero?: boolean }, ...blocos: Bloco[]): Bloco[] {
  const tipo = typeof especie === "string" ? { especie } : { especie: "outro" as const, outro: especie.outro };
  return [{ tipo: "enunciado", ...tipo, ...(id ? { id } : {}), ...(comNumero === undefined ? {} : { comNumero }), trechos: t(nome) }, ...blocos.map((b) => ({ ...b, noEnunciado: true as const }))];
}

const REFERENCIAS: Referencia[] = [
  { id: "banach", tipo: "artigo", autores: [{ sobrenome: "Banach", prenomes: "Stefan" }], titulo: "Sur les opérations dans les ensembles abstraits", periodico: "Fundamenta Mathematicae", volume: "3", paginas: "133-181", data: { ano: 1922 } } as unknown as Referencia,
];

/** O texto do .tex, na mesma ordem. */
const DO_LATEX: Bloco[] = [
  h(1, "Espaços métricos"),
  ...enunciado("definicao", {}, p("Um *espaço métrico* é um par $(X,d)$ em que $d(x,y)\\geq 0$ mede a distância entre $x$ e $y$.")),
  ...enunciado("definicao", { nome: "contração", id: "enu-contracao" }, p("A função $f\\colon X\\to X$ é uma contração se existe $0\\le c<1$ com"), eq("d(f(x),f(y))\\leq c\\,d(x,y).", "eq-contracao")),
  ...enunciado("observacao", {}, p("Pela desigualdade @{eq-contracao#}, toda contração é contínua.")),
  ...enunciado("definicao", {}, p("O espaço é *completo* se toda sequência de Cauchy converge.")),
  ...enunciado("exemplo", {}, p("A reta $\\mathbb{R}$ é completa; o intervalo $(0,1)$, não.")),
  h(1, "O ponto fixo"),
  ...enunciado("lema", { id: "enu-lema" }, p("Se $x_{n+1}=f(x_n)$ e $f$ é uma contração, então $d(x_{n+1},x_n)\\le c^n d(x_1,x_0)$ (para todo $n>1$).")),
  ...enunciado("demonstracao", {}, p("Por indução, com a @{enu-contracao}:"), semNumero(aligned("d(x_{n+1},x_n)&=d(f(x_n),f(x_{n-1}))", "&\\le c\\,d(x_n,x_{n-1})", "&\\le c^n d(x_1,x_0)."))),
  ...enunciado(
    "teorema",
    { nome: "Banach, 1922", id: "enu-banach" },
    p("Seja $X$ um espaço métrico completo (não vazio) e $f$ uma *contração*. Então, com 1 só hipótese:"),
    lista("$f$ tem um único ponto fixo;", { id: "item-converge", trechos: t("toda sequência $x_{n+1}=f(x_n)$ converge para ele.") }),
  ),
  ...enunciado("demonstracao", {}, p("Pelo @{enu-lema}, a sequência é de Cauchy, e o limite é um ponto fixo. Se houvesse dois, $p$ e $q$, valeria"), eq("d(p,q)\\le c\\,d(p,q).")),
  ...enunciado("corolario", {}, p("Se $f^k$ é uma contração, $f$ tem um único ponto fixo.")),
  ...enunciado("demonstracao", { nome: "do @{enu-banach} sem o @{enu-lema}" }, p("Fica como exercício. Temos:"), lista("a unicidade;", "a existência.")),
  h(1, "Aplicações"),
  ...enunciado("exemplo", { nome: "$x=\\cos x$" }, p("A iteração $x_{n+1}=\\cos x_n$ converge, pelo @{item-converge}.")),
  ...enunciado("proposicao", {}, lista("Começa por uma lista.", "Segundo item.")),
];

const IMAGEM = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="90" viewBox="0 0 240 90"><rect width="240" height="90" fill="#e8e6df"/><path d="M20 75L120 15L220 75Z" fill="none" stroke="#444" stroke-width="3"/></svg>`;
/** O mesmo desenho em PNG (o Word não aceita o SVG). */
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAPAAAABaCAAAAACjuYTGAAABbUlEQVR42u3U0W0DMQyD4X+423+MzNEBmiA+n2SJCu+tQGHxA4nw+rEPgw022GCDDTbYYIMNNtjgzuDrun4KfF1VYsq4RWSquK8iMoVrLhFTU++bP0aC/wnPk6lZc93vNYX1lpRMMfc4mcI1l+ya6npPl0wH7kky1Ws+vWta1HuwZNpwD5FpseaDu6ZPvWdKphc3n0yfNZ/ZNc3qTS+ZhtxUMs3WnL5rOtabWTJduVlkOq45c9e0rTfpSVpzE56l8fpSXqZ3vfGP058be4Dea46/gUC9oWcQ4YadQmDNoddQqTfqIErciKOorDnqLlL1BpxGjvvwPFJrDkiAXr3PQqDJ3Q+C3pqfZUG03u04CHO3IiG65u1UKNe7Ewx17t1wKK95Jx/y9d6MyAjujZjIr/lmUmbUux6WOdy1wMxY83pmBtW7FJth3K/RGbTmpfRMq/cbgI//PeIz2ODxn8EGG2ywwQYbbLDBBhu89/0BI86tidPUCngAAAAASUVORK5CYII=";
const figura = (): Bloco => ({ tipo: "figura", imagem: "desenho", largura: 40, titulo: t("O triângulo"), fonte: [], fontePropria: true });
const tabela = (): Bloco => ({ tipo: "tabela", cabecalho: 1, linhas: [[t("caso"), t("valor")], [t("base"), t("1")]], titulo: t("Os casos"), fonte: [], fontePropria: true });

/** Uma frase que vai até perto da margem direita, para o □ da última linha descer ou não. */
const quaseCheia = (n: number) => `A linha desta demonstração anda pela página até onde der, com letras de medida ${"variada ".repeat(n)}no fim.`;

const BEIRADAS: Bloco[] = [
  h(1, "O rótulo sozinho"),
  ...enunciado("teorema", {}, eq("a^2+b^2=c^2."), p("em que $c$ é o lado maior.")),
  ...enunciado("proposicao", { nome: "de Pitágoras" }, figura(), p("O desenho acima o mostra.")),
  ...enunciado("definicao", { nome: "[[banach]]" }, p("O nome é só uma citação, que já tem os parênteses dela.")),
  ...enunciado({ outro: "Conjectura" }, { nome: "ver [[banach]]" }, lista("O texto da lista sai em itálico;", "os números, como 25 (vinte e cinco) e [3], não.")),
  h(1, "O fim da demonstração"),
  ...[0, 1, 2, 3, 4, 5].flatMap((n) => enunciado("demonstracao", {}, p(quaseCheia(n)))),
  ...enunciado("demonstracao", {}, p("Acaba numa conta com um número só:"), eq(aligned("S&=1+2+3", "&=6"))),
  ...enunciado("demonstracao", {}, p("Acaba numa conta com um número em cada linha:"), { tipo: "equacao", formula: "x&=1 \\\\\ny&=2", numeracao: "linhas" }),
  ...enunciado("demonstracao", {}, p("Acaba numa equação larga, em que o número desce:"), eq("a_1+a_2+a_3+a_4+a_5+a_6+a_7+a_8+a_9+a_{10}+a_{11}+a_{12}+a_{13}+a_{14}=b_1+b_2")),
  ...enunciado("demonstracao", {}, p("Acaba numa equação sem número:"), semNumero("E=mc^2.")),
  ...enunciado("demonstracao", {}, p("Acaba numa figura:"), figura()),
  ...enunciado("demonstracao", {}, p("Acaba numa tabela:"), tabela()),
  ...enunciado("demonstracao", { nome: "do caso 2." }, p("O nome já acaba em ponto. Segue uma citação longa:"), { tipo: "citacaoLonga", paragrafos: [t("A citação longa também pode ser a última coisa de uma demonstração, e o sinal vai na última linha dela.")] }),
  ...enunciado("demonstracao", {}, p("Acaba em Espaço e quebra de página, e o sinal fica aqui."), { tipo: "espaco", linhas: 2 }, { tipo: "quebra" }),
  p("Um parágrafo comum depois da quebra."),
];

/** A ABNT com os números por capítulo, os das equações e os dos enunciados, como o .tex; `ajustes` muda o resto. */
export function normaDosTeoremas(fonte = "Latin Modern Roman", ajustes: [string, string, string][] = []): NormaDoTrabalho {
  return normaDoModeloDaPessoa(modeloDaPessoaCom("abnt.txt", "ABNT com teoremas por capítulo", [["equacoes", "numeração", "por capítulo"], ["enunciados", "numeração", "por capítulo"], ["listas", "marcador em sequência", "(i)"], ["texto", "fonte", fonte], ...ajustes]));
}

export type ProvaDosTeoremas = "do LaTeX" | "beiradas";

export function trabalhoDosTeoremas(norma: Pick<NormaDoTrabalho, "modelo">, qual: ProvaDosTeoremas = "do LaTeX", formato: "svg" | "png" = "svg"): Documento {
  const dados = { ...documentoVazio().dados, titulo: "Espaços métricos", autores: ["Marina Alves Prado"], ano: 2026 };
  const imagens = [formato === "svg" ? { id: "desenho", formato, dados: Buffer.from(IMAGEM).toString("base64"), largura: 240, altura: 90, nome: "desenho.svg" } : { id: "desenho", formato, dados: PNG, largura: 240, altura: 90, nome: "desenho.png" }];
  return naListaDoTrabalho(
    { ...documentoVazio(), dados, abertura: { guardados: [], semIdentificacao: true, blocos: [] }, blocos: comOsEnunciadosCertos(qual === "do LaTeX" ? DO_LATEX : BEIRADAS), referencias: REFERENCIAS, imagens: qual === "do LaTeX" ? [] : imagens },
    norma.modelo,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? "testes/equacoes/saida";
  mkdirSync(pasta, { recursive: true });
  const compilador = criarCompiladorDeTeste();
  const agora = "2026-12-30T12:00:00.000Z";
  const provas: [string, ProvaDosTeoremas, [string, string, string][]][] = [
    ["Prova dos teoremas", "do LaTeX", []],
    ["Prova dos teoremas, casos de beirada", "beiradas", []],
    ["Prova dos teoremas, número à esquerda", "beiradas", [["equacoes", "lado do número", "esquerdo"], ["enunciados", "fim da demonstração", "■"]]],
    ["Prova dos teoremas, duas colunas", "do LaTeX", [["pagina", "colunas", "duas"]]],
  ];
  for (const [titulo, qual, ajustes] of provas) {
    const norma = normaDosTeoremas("Latin Modern Roman", ajustes);
    const doc = trabalhoDosTeoremas(norma, qual);
    mapearImagens(compilador, doc);
    const typst = documentoParaTypstComLista(doc, norma.modelo, { titulo, csl: norma.csl });
    writeFileSync(join(pasta, `${titulo}.typ`), typst);
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      process.exit(1);
    }
    writeFileSync(join(pasta, `${titulo}.pdf`), compilador.pdf(r.result));
    const doWord = normaDosTeoremas("Times New Roman", ajustes);
    writeFileSync(join(pasta, `${titulo}.docx`), await documentoParaWordComLista(trabalhoDosTeoremas(doWord, qual, "png"), doWord.modelo, { titulo, csl: doWord.csl }));
    writeFileSync(join(pasta, `${titulo}.md`), documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl }).texto);
    writeFileSync(join(pasta, `${titulo}.apud`), escreverArquivo({ nome: titulo, modelo: carregarModelo("abnt.txt"), ajustes: { ABNT: { "Equações › numeração": "por capítulo", "Teoremas e definições › numeração": "por capítulo" } }, criadoEm: agora, modificadoEm: agora, documento: doc }));
    console.log(join(pasta, titulo));
  }
}
