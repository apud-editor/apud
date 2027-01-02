// O artigo de prova da R27o-7: três figuras (uma na folha deitada, outra com partes) e duas tabelas, nas três formas ("no texto", "no
// fim do trabalho" e "só as legendas no fim") e com a legenda corrida e os romanos. Texto próprio e dados fictícios. O artigo também é
// a prova no Windows (testes/figuras/figuras-e-tabelas.apud, gravado com --gravar).
//
// Uso: npx tsx scripts/prova-das-figuras-e-tabelas.ts [pasta]   grava o .apud, o PDF, o Word e o Markdown de cada forma
//      npx tsx scripts/prova-das-figuras-e-tabelas.ts --gravar  regrava o arquivo da prova no Windows

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { escreverArquivo } from "../src/arquivos/formato";
import { documentoParaTypstComLista } from "../src/conversor/com-lista";
import { comOsLugares } from "../src/conversor/lugar-das-figuras";
import { documentoVazio, FIM_DA_ABERTURA, type Bloco, type Documento, type Trecho } from "../src/documento/modelo";
import { documentoParaMarkdownComLista } from "../src/markdown/com-lista";
import { criarCompiladorDeTeste, lugaresNoCompilador } from "./compilador-de-teste";
import { FIGURAS, h, NO_FIM, nota, ref, TABELAS } from "./figuras-e-tabelas-de-prova";
import { carregarModelo, carregarNorma, documentoDeProva, imagemDoDisco, mapearImagens } from "./prova-lib";
import { figuraDeProva } from "./prova-de-tabelas";
import { documentoParaWordNoNode } from "./word-lib";

const t = (texto: string): Trecho => ({ texto });
const citar = (referencia: string): Trecho => ({ citacao: { tipo: "parenteses", obras: [{ referencia }] } }) as Trecho;
const par = (...trechos: (string | Trecho)[]): Bloco => ({ tipo: "paragrafo", trechos: trechos.map((x) => (typeof x === "string" ? t(x) : x)) });
const celulas = (linhas: (string | Trecho[])[][]) => linhas.map((l) => l.map((c) => (typeof c === "string" ? [t(c)] : c)));

const fluxo = { ...imagemDoDisco(join("testes", "trabalho-de-teste", "fluxo-acolhimento.png"), "fluxo.png"), id: "fluxo" };
const grafico = { ...imagemDoDisco(join("testes", "trabalho-de-teste", "grafico-atendimentos.png"), "atendimentos.png"), id: "atendimentos" };
const TITULO = "A horta da escola e o lanche das turmas";

const CORPO: Bloco[] = [
  h("Introdução"),
  par("A horta começou num canteiro atrás da cozinha e hoje ocupa o pátio de baixo. Este artigo de prova conta dois anos dela, com dados fictícios. O caminho de uma muda até o prato está na ", ref("fig-caminho"), ", e o que cada turma colheu, na ", ref("tab-colheita"), "."),
  par("A conversa com as famílias seguiu um roteiro curto, aplicado na entrada e na saída das aulas ", citar("silva2019"), ". Quem cuida do canteiro escreve o que viu num caderno, que fica na cozinha e serve de memória para a turma do ano seguinte."),
  { tipo: "figura", id: "fig-caminho", imagem: "fluxo", largura: 90, titulo: [t("O caminho da muda até o prato")], fonte: [], fontePropria: true, nota: [t("As setas mostram a ordem da semana.")] } as Bloco,
  {
    tipo: "tabela", id: "tab-colheita", cabecalho: 1, titulo: [t("Colheita de cada turma, em quilos")], fonte: [t("as cadernetas da horta.")],
    nota: [t("O terceiro ano entrou em maio.")],
    linhas: celulas([["Turma", "Alface", "Cenoura"], [[t("Primeiro ano "), citar("lima2018")], "12,5", "8,0"], [[t("Segundo ano"), nota("A turma da tarde.")], "9,8", "11,2"], ["Terceiro ano", "4,1", "6,7"], ["Quarto ano", "10,3", "9,9"], ["Quinto ano", "13,0", "12,4"]]),
  } as Bloco,
  h("O que mudou no lanche"),
  par("Nos meses de chuva, a procura pelo lanche da escola caiu e voltou a subir, como se vê na ", ref("fig-partes"), ". A ", ref("tab-lanche"), " compara o que as turmas diziam comer antes e depois ", citar("alves2022"), "."),
  {
    tipo: "figura", id: "fig-partes", porLinha: 2, titulo: [t("A procura pelo lanche")], fonte: [], fontePropria: true,
    partes: [{ imagem: "energia", legenda: [t("no primeiro ano da horta")] }, { imagem: "ajuste", legenda: [t("no segundo ano")] }],
  } as Bloco,
  {
    tipo: "tabela", id: "tab-lanche", cabecalho: 1, titulo: [t("O que as turmas comem no lanche, antes e depois da horta")], fonte: [], fontePropria: true,
    linhas: celulas([["Comida", "Antes", "Depois"], ["Fruta", "31%", "52%"], ["Verdura crua", "8%", "27%"], ["Biscoito", "64%", "40%"], ["Nada", "12%", "7%"]]),
  } as Bloco,
  par("Os atendimentos da enfermaria no período estão na ", ref("fig-deitada"), ", que precisa da folha deitada para caber com os nomes dos meses."),
  { tipo: "figura", id: "fig-deitada", imagem: "atendimentos", largura: 100, deitada: true, titulo: [t("Atendimentos da enfermaria, mês a mês")], fonte: [t("o livro da enfermaria.")] } as Bloco,
  h("Considerações finais"),
  par("A horta mudou o lanche e, aos poucos, a conversa sobre ele. Falta saber se o hábito continua quando a turma muda de escola, e é isso que o caderno do próximo ano vai anotar."),
  { tipo: "referencias" } as Bloco,
  { tipo: "apendice", trechos: [t("Roteiro da conversa")] } as Bloco,
  par("1. O que você comeu hoje no lanche? 2. Você plantou alguma coisa nesta semana? 3. O que gostaria de colher?"),
];

const imagens = [fluxo, grafico, figuraDeProva("energia", "energia.pdf", 245, 173), figuraDeProva("ajuste", "ajuste.pdf", 245, 173)];

export function artigoDaHorta(): Documento {
  const vazio = documentoVazio();
  const usadas = new Set(["silva2019", "lima2018", "alves2022"]);
  return {
    ...vazio,
    dados: { ...vazio.dados, tipo: "artigo", titulo: TITULO, autores: ["Lia Campos Nery", "Davi Rocha Pinto"], ano: 2027 },
    blocos: [{ tipo: "listaDeIlustracoes" } as unknown as Bloco, { tipo: "listaDeTabelas" } as unknown as Bloco, FIM_DA_ABERTURA, ...CORPO],
    imagens,
    referencias: documentoDeProva().documento.referencias.filter((r) => usadas.has(r.id)),
  };
}

const FORMAS: [string, Record<string, string>][] = [
  ["1 - no texto", {}],
  ["2 - no fim do trabalho", NO_FIM],
  ["3 - so as legendas no fim", { [FIGURAS]: "só as legendas no fim", [TABELAS]: "no fim do trabalho" }],
  [
    "4 - legenda corrida e romanos",
    {
      "Ilustrações › Identificação › separador": "barra",
      "Ilustrações › Fonte e nota › lugar da nota": "na linha do título",
      "Ilustrações › Fonte e nota › rótulo da nota": "nenhum",
      "Ilustrações › Tabela › forma do número": "romanos",
      "Ilustrações › Figura › lugar da identificação": "embaixo",
    },
  ],
];

const agora = "2027-01-02T12:00:00.000Z";
const arquivoDe = (nome: string, ajustes: Record<string, string>) => escreverArquivo({ nome, modelo: carregarModelo("abnt.txt"), ajustes: Object.keys(ajustes).length ? { ABNT: ajustes } : {}, criadoEm: agora, modificadoEm: agora, documento: artigoDaHorta() });

if (!process.argv[1] || import.meta.url !== pathToFileURL(process.argv[1]).href) {
  // Só os blocos, para outra prova.
} else if (process.argv[2] === "--gravar") {
  writeFileSync(join("testes", "figuras", "figuras-e-tabelas.apud"), arquivoDe("Figuras e tabelas", {}));
} else {
  const pasta = process.argv[2] ?? join("testes", "prova", "saida");
  mkdirSync(pasta, { recursive: true });
  const compilador = criarCompiladorDeTeste();
  for (const [nome, ajustes] of FORMAS) {
    const norma = carregarNorma("abnt.txt", ajustes);
    const doc = artigoDaHorta();
    mapearImagens(compilador, doc, process.cwd(), norma.modelo);
    const typst = comOsLugares(documentoParaTypstComLista(doc, norma.modelo, { titulo: TITULO, csl: norma.csl }), (texto) => lugaresNoCompilador(compilador, texto));
    const r = compilador.compile({ mainFileContent: typst });
    if (!r.result) {
      r.printDiagnostics();
      process.exit(1);
    }
    writeFileSync(join(pasta, `${nome}.pdf`), compilador.pdf(r.result));
    writeFileSync(join(pasta, `${nome}.docx`), await documentoParaWordNoNode(doc, norma, TITULO));
    writeFileSync(join(pasta, `${nome}.md`), documentoParaMarkdownComLista(doc, norma.modelo, { csl: norma.csl }).texto);
    writeFileSync(join(pasta, `${nome}.apud`), arquivoDe(nome, ajustes));
    console.log(join(pasta, nome));
  }
}
