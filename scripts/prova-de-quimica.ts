// O trabalho de prova da química e das unidades (R27e-1): todas as reações e medidas de testes/codigo/prova-3-quimica-e-computacao.tex
// (texto próprio, dados fictícios), para comparar com o PDF do LaTeX que está ao lado dele. O .tex tem ponto nos números porque é a
// configuração dele que imprime vírgula; no Apud, a vírgula se escreve. "Casos de beirada" tem o que ele não mostra.
//
// Uso: npx tsx scripts/prova-de-quimica.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import type { Bloco, Documento, Tabela } from "../src/documento/modelo";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import type { NormaDoTrabalho } from "../src/modelos/norma";
import { documentoParaWordComLista } from "../src/word/com-lista";
import { criarCompiladorDeTeste } from "./compilador-de-teste";
import { h, normaDaProvaDeCodigo, p, PASTA_DA_PROVA, t, trabalhoDeCodigo } from "./prova-de-codigo";
import { carregarModelo } from "./prova-lib";
import { eq } from "./prova-de-teoremas";

const tabela = (id: string, titulo: string, linhas: string[][]): Tabela => ({ tipo: "tabela", id, cabecalho: 1, titulo: t(titulo), fonte: [], fontePropria: true, linhas: linhas.map((l) => l.map(t)) });
/** Todas as colunas "Pela vírgula" (R27e-2): numa coluna de `\num`, a vírgula está dentro da fórmula. */
const naVirgula = (tabela: Tabela): Tabela => ({ ...tabela, alinhamentos: tabela.linhas.slice(1).flatMap((l, i) => l.map((_, coluna) => ({ linha: i + 1, coluna, alinhamento: "pela vírgula" as const }))) });

const DO_LATEX: Bloco[] = [
  p("Ajustamos a decomposição de $\\ce{H2O2}$ a $\\qty{25}{\\celsius}$ a uma lei de primeira ordem, com $k=\\qty{0,0300}{\\per\\minute}$, e estimamos $E_a=\\qty{54,8}{\\kilo\\joule\\per\\mol}$. O método de Euler, com passo de $\\qty{0,1}{\\minute}$, reproduz a solução exata com erro de $\\num{5,4e-4}$. Os dados são fictícios."),
  h(1, "As reações"),
  p("A decomposição, catalisada por $\\ce{I-}$, é"),
  eq("\\ce{2 H2O2(aq) ->[\\ce{I-}] 2 H2O(l) + O2(g) ^}.", "eq-decomposicao"),
  p("Em duas etapas, a primeira lenta:"),
  { tipo: "equacao", id: "eq-etapas", formula: "\\ce{H2O2 + I- &-> H2O + IO-} \\\\\n\\ce{H2O2 + IO- &-> H2O + O2 + I-}", numeracao: "linhas" },
  p("Outros casos de escrita: o equilíbrio $\\ce{N2 + 3 H2 <=> 2 NH3}$, o íon $\\ce{SO4^2-}$, o complexo $\\ce{[Cu(NH3)4]^2+}$, o sal $\\ce{CuSO4*5H2O}$, a precipitação $\\ce{Ag+ + Cl- -> AgCl v}$ e o decaimento $\\ce{^{238}_{92}U -> ^{234}_{90}Th + ^{4}_{2}He}$."),
  h(1, "O modelo"),
  p("A lei de primeira ordem e a solução dela são"),
  eq("-\\frac{d[\\ce{H2O2}]}{dt}=k[\\ce{H2O2}]\\implies[\\ce{H2O2}]=[\\ce{H2O2}]_0\\,e^{-kt},", "eq-lei"),
  p("e a meia-vida é $t_{1/2}=\\ln2/k=\\qty{23,1}{\\minute}$. Pela equação de Arrhenius, com $k_1=\\qty{0,0300}{\\per\\minute}$ a $T_1=\\qty{298,15}{\\kelvin}$ e $k_2=\\qty{0,0615}{\\per\\minute}$ a $T_2=\\qty{308,15}{\\kelvin}$,"),
  eq("E_a=\\frac{R\\ln(k_2/k_1)}{\\frac{1}{T_1}-\\frac{1}{T_2}}=\\qty{54,8}{\\kilo\\joule\\per\\mol}.", "eq-arrhenius"),
  h(1, "Os dados"),
  p("A @{dados} traz as medidas, em que $c^\\circ=\\qty{1}{\\mol\\per\\litre}$."),
  naVirgula(tabela("dados", "Concentração de $\\ce{H2O2}$ a $\\qty{25}{\\celsius}$ e volume de $\\ce{O2}$ por mililitro de solução", [
    ["$t$ (min)", "$[\\ce{H2O2}]$ ($\\unit{\\mol\\per\\litre}$)", "$\\ln([\\ce{H2O2}]/c^\\circ)$", "$V_{\\ce{O2}}$ ($\\unit{\\micro\\litre}$)"],
    ["0", "$\\num{1,000(5)}$", "$\\num{0,0000}$", "$\\num{0,0}$"],
    ["10", "$\\num{0,741(5)}$", "$\\num{-0,2998}$", "$\\num{3.168,2}$"],
    ["20", "$\\num{0,549(4)}$", "$\\num{-0,5997}$", "$\\num{5.516,9}$"],
    ["30", "$\\num{0,407(4)}$", "$\\num{-0,8989}$", "$\\num{7.253,9}$"],
    ["40", "$\\num{0,301(3)}$", "$\\num{-1,2006}$", "$\\num{8.550,5}$"],
  ])),
  h(1, "Conclusão"),
  p("Reduzir $h$ de $\\qty{1}{\\minute}$ para $\\qty{0,1}{\\minute}$ divide o erro por cerca de 10, como esperado na equação @{eq-lei#}."),
];

const BEIRADAS: Bloco[] = [
  h(1, "A decomposição de $\\ce{H2O2}$ a $\\qty{25}{\\celsius}$"),
  p("A medida não se parte no fim da linha, mesmo comprida, e por isso a linha acaba antes dela: a constante de Planck reduzida é $\\hbar=\\qty{6,58e-16}{eV s}$, a de Boltzmann é $k_B=\\qty{1,380649e-23}{\\joule\\per\\kelvin}$, a carga do elétron é $\\qty{1,602176634e-19}{\\coulomb}$, e a massa dele, $\\qty{9,1093837(28)e-31}{\\kilo\\gram}$."),
  p("Lado a lado: $\\qty{5}{m}$ e $5\\,\\mathrm{m}$. A unidade e a variável: $m=\\qty{3}{m}$. Com o ponto: $\\qty{9.81}{m/s^2}$. As outras: $\\qty{54,8}{kJ.mol^{-1}}$, $\\qty{8,31}{\\joule\\per\\mol\\per\\kelvin}$, $\\qty{0,4}{\\percent}$, $\\qty{1,2+-0,1}{m}$, $\\num{1,2+-0,1}$, $\\num{e-3}$, $\\num{>5}$, $\\ang{30}$, $\\ang{12;34;56}$, $\\unit{\\per\\minute}$, $\\qty{5}{maçãs}$, $\\qty{10 000}{m}$, $\\qty{-5}{\\celsius}$, $\\qty{3}{\\micro\\metre}$, $\\qty{2}{\\ohm}$, $x^{\\qty{5}{m}}$."),
  eq("v=\\frac{\\qty{100}{m}}{\\qty{9,58}{s}}=\\qty{10,4}{m/s},\\qquad F=\\qty{1,2+-0,1}{\\newton},\\qquad\\theta=\\ang{45;30;}"),
  p("Uma reação comprida pode quebrar a linha na seta ou na soma: $\\ce{C6H12O6 + 6O2 -> 6CO2 + 6H2O}$, e a do permanganato, $\\ce{2KMnO4 + 5H2O2 + 3H2SO4 -> 2MnSO4 + K2SO4 + 8H2O + 5O2 ^}$."),
  p("Os íons: $\\ce{NO3-}$, $\\ce{Fe^{III}}$, $\\ce{Y^99+}$, $\\ce{OH^.}$, $\\ce{H3O+}$. As ligações: $\\ce{CH3-CH3}$, $\\ce{CH2=CH2}$, $\\ce{HC#CH}$. O coeficiente: $\\ce{1/2 O2}$, $\\ce{n H2O}$, $\\ce{x Na(NH4)HPO4}$, $\\ce{2 ^{4}_{2}He}$. O isótopo: $\\ce{^14C}$, $\\ce{^{227}_{90}Th+}$, $\\frac{\\ce{^{235}U}}{\\ce{^{238}U}}$."),
  eq("\\ce{A ->[\\Delta][Pt] B},\\quad\\ce{A <=>[k_1][k_{-1}] B},\\quad\\ce{A <=>> B},\\quad\\ce{A <<=> B},\\quad\\ce{A <--> B},\\quad\\ce{A <-> B},\\quad\\ce{A <- B}"),
  eq("\\ce{^{238}_{92}U -> ^{234}_{90}Th + ^{4}_{2}He},\\quad\\ce{Zn^2+ + 2e- -> Zn v},\\quad\\Delta H=\\qty{-285,8}{\\kilo\\joule\\per\\mol}"),
];

export type ProvaDeQuimica = "do LaTeX" | "beiradas";
export const trabalhoDeQuimica = (norma: Pick<NormaDoTrabalho, "modelo">, qual: ProvaDeQuimica = "do LaTeX", blocos: Bloco[] = qual === "do LaTeX" ? DO_LATEX : BEIRADAS): Documento => trabalhoDeCodigo(norma, "beiradas", blocos);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? join(PASTA_DA_PROVA, "saida");
  mkdirSync(pasta, { recursive: true });
  const compilador = criarCompiladorDeTeste();
  const agora = "2026-12-31T12:00:00.000Z";
  for (const [titulo, qual] of [["Prova de química e unidades", "do LaTeX"], ["Química e unidades, casos de beirada", "beiradas"]] as const) {
    const norma = normaDaProvaDeCodigo(qual === "do LaTeX" ? "Latin Modern Roman" : "Times New Roman", []);
    const doc = trabalhoDeQuimica(norma, qual);
    const typst = documentoParaTypstComLista(doc, norma.modelo, { titulo, csl: norma.csl });
    writeFileSync(join(pasta, `${titulo}.typ`), typst);
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      process.exit(1);
    }
    writeFileSync(join(pasta, `${titulo}.pdf`), compilador.pdf(r.result));
    if (!process.argv.includes("--so-pdf")) {
      const doWord = normaDaProvaDeCodigo("Times New Roman", []);
      writeFileSync(join(pasta, `${titulo}.docx`), await documentoParaWordComLista(trabalhoDeQuimica(doWord, qual), doWord.modelo, { titulo, csl: doWord.csl }));
      writeFileSync(join(pasta, `${titulo}.md`), documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl }).texto);
      writeFileSync(join(pasta, `${titulo}.apud`), escreverArquivo({ nome: titulo, modelo: carregarModelo("abnt.txt"), ajustes: {}, criadoEm: agora, modificadoEm: agora, documento: doc }));
    }
    console.log(join(pasta, titulo));
  }
}
