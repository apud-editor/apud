// A prova das listas no Word (R27p): o sumário e as listas de ilustrações, de uma espécie só (fotografias, códigos e algoritmos) e de
// tabelas, com um apêndice e um anexo, para atualizar no Word de verdade ("Atualizar o índice inteiro") num Windows com vírgula e num
// com ponto e vírgula de separador de lista. Nada pode sumir. Texto próprio e dados fictícios.
//
// Uso: npx tsx scripts/prova-das-listas-do-word.ts [pasta]   grava o Word de cada forma

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { aberturaDe, comAbertura, ehFimDaAbertura, textoDe } from "../src/documento/lista";
import { FIM_DA_ABERTURA, type Bloco, type Documento } from "../src/documento/modelo";
import { comOTituloQueSaia } from "../src/forma/titulo-do-comeco";
import { h, ref, TABELAS } from "./figuras-e-tabelas-de-prova";
import { algoritmo, METODO_DE_EULER } from "./prova-de-algoritmo";
import { codigo, CONSULTA, EULER } from "./prova-de-codigo";
import { artigoDaHorta } from "./prova-das-figuras-e-tabelas";
import { carregarNorma } from "./prova-lib";
import { documentoParaWordNoNode } from "./word-lib";

const par = (texto: string): Bloco => ({ tipo: "paragrafo", trechos: [{ texto }] });
const figura = (especie: string, titulo: string, imagem = "fluxo"): Bloco => ({ tipo: "figura", imagem, largura: 45, especie, titulo: [{ texto: titulo }], fonte: [], fontePropria: true }) as Bloco;
/** Cada lista na página dela, como o programa as põe. */
const listas = (...especies: string[]) =>
  [{ tipo: "listaDeIlustracoes" }, ...especies.map((especie) => ({ tipo: "listaDeIlustracoes", especie })), { tipo: "listaDeTabelas" }].flatMap((lista) => [lista, { tipo: "quebra" }]) as unknown as Bloco[];

/** O artigo da horta como um trabalho com sumário, com mais espécies de ilustração e partes depois do texto. */
export function trabalhoComListas(): Documento {
  const d = artigoDaHorta();
  const texto = textoDe(d);
  const fim = texto.findIndex((b) => b.tipo === "referencias");
  const mais: Bloco[] = [
    h("O que se guardou"),
    par("O caderno tem fotografias, um mapa do pátio, e as contas que a turma fez no computador."),
    { ...figura("Fotografia", "O canteiro no primeiro dia", "atendimentos"), id: "foto-canteiro" } as Bloco,
    figura("Mapa", "O pátio de baixo"),
    figura("Fotografia", "A primeira colheita, em maio", "atendimentos"),
    {
      tipo: "paragrafo",
      trechos: [{ texto: "Referências para conferir: " }, ref("fig-caminho"), { texto: "; " }, ref("foto-canteiro"), { texto: "; " }, ref("tab-colheita"), { texto: "; e a " }, ref("as-contas"), { texto: "." }],
    },
    { ...h("As contas", 2), id: "as-contas" } as Bloco,
    { ...codigo(EULER, "A conta do crescimento em Python"), linguagem: "python" },
    { ...codigo(CONSULTA, "A busca no caderno"), linguagem: "sql" },
    algoritmo(METODO_DE_EULER, "O método de Euler"),
  ];
  const depois: Bloco[] = [
    ...texto.slice(fim),
    ...([1, 2, 3, 4, 5] as const).flatMap((nivel) => [h(`Dentro do apêndice, nível ${nivel}`, nivel), par("Este título não entra no sumário.")]),
    figura("Figura", "O roteiro em desenho"),
    { tipo: "anexo", trechos: [{ texto: "Autorização da escola" }] } as Bloco,
    par("A escola autoriza a horta no pátio de baixo."),
  ];
  const abertura = aberturaDe(d).filter((b) => b.tipo !== "listaDeIlustracoes" && b.tipo !== "listaDeTabelas" && !ehFimDaAbertura(b));
  return comAbertura({ ...d, dados: { ...d.dados, tipo: "tcc" }, blocos: [FIM_DA_ABERTURA, ...texto.slice(0, fim), ...mais, ...depois] }, [...abertura, ...listas("Fotografia", "Código", "Algoritmo"), { tipo: "sumario" } as never, FIM_DA_ABERTURA] as never);
}

const CORRIDA = {
  "Ilustrações › Identificação › separador": "barra",
  "Ilustrações › Fonte e nota › lugar da nota": "na linha do título",
  "Ilustrações › Fonte e nota › rótulo da nota": "nenhum",
  "Ilustrações › Tabela › forma do número": "romanos",
  "Ilustrações › Figura › forma do número": "letras",
};

const FORMAS: [nome: string, arquivo: string, ajustes: Record<string, string>, comTitulo?: boolean][] = [
  ["1 - ABNT, todas as listas", "abnt.txt", {}],
  ["2 - nota na linha do título, romanos e letras", "abnt.txt", CORRIDA],
  ["3 - APA, título na linha de baixo", "apa.txt", {}],
  ["4 - tabelas no fim do trabalho", "abnt.txt", { [TABELAS]: "no fim do trabalho" }],
  ["5 - APA, o título do trabalho no alto do texto", "apa.txt", {}, true],
];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pasta = process.argv[2] ?? join("testes", "prova", "saida");
  mkdirSync(pasta, { recursive: true });
  for (const [nome, arquivo, ajustes, comTitulo] of FORMAS) {
    const norma = carregarNorma(arquivo, ajustes);
    const doc = comTitulo ? comOTituloQueSaia(trabalhoComListas(), norma.modelo, undefined) : trabalhoComListas();
    writeFileSync(join(pasta, `${nome}.docx`), await documentoParaWordNoNode(doc, norma, doc.dados.titulo));
    console.log(join(pasta, nome));
  }
}
