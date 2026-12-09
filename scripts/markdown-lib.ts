// O gabarito do Markdown (6d): o que o conversor escreve para uma lista de
// trabalhos fica gravado em testes/prova/markdown/<caso>.md, e o teste
// (src/markdown/gabarito.test.ts) confere que continua igual. Qualquer mudança
// no .md aparece como a primeira linha diferente.
//
// Cada arquivo guarda o .md como a pessoa o recebe, seguido, depois de uma
// linha de marca, dos arquivos que vão com ele (os caminhos das imagens e o
// .bib) e dos avisos que o conversor deu.

import { join } from "node:path";
import { strFromU8 } from "fflate";
import { documentoParaMarkdownComLista, pacoteDoMarkdownComLista } from "../src/markdown/com-lista";
import type { CitacoesNoMarkdown } from "../src/markdown/markdown";
import { primeiraDiferenca } from "./codigo-lib";
import { PASTA_PROVA } from "./prova-lib";
import { pedidoDaProva, pedidoDoArtigo, type Pedido } from "./word-lib";
import { readFileSync } from "node:fs";

export const PASTA_DO_MARKDOWN = join(PASTA_PROVA, "markdown");

export interface CasoDoMarkdown {
  nome: string;
  descricao: string;
  gabarito: () => Promise<string>;
}

async function gabaritoDo(p: Pedido, citacoesComo: CitacoesNoMarkdown): Promise<string> {
  const avisos: string[] = [];
  const { csl, listas, citacoes } = p.opcoes;
  const pedido = { csl, listas, citacoes, citacoesComo, avisar: (a: { mensagem: string }) => avisos.push(a.mensagem) };
  const { texto, imagens, obras } = documentoParaMarkdownComLista(p.doc, p.modelo, { ...pedido, arquivoBib: "trabalho.bib" });
  // O .bib como o pacote o escreve, para o gabarito pegar também a mudança nele.
  const pacote = await pacoteDoMarkdownComLista(p.doc, p.modelo, { nomeBase: "trabalho", arquivos: "pasta", ...pedido });
  const bib = pacote.tipo === "pasta" ? pacote.arquivos.find((a) => a.caminho === "trabalho.bib") : undefined;
  return [
    texto,
    "<!-- ===== arquivos que vão junto ===== -->",
    `<!-- imagens: ${imagens.length ? imagens.map((i) => `${i.caminho} (${i.dados.length} bytes)`).join(", ") : "nenhuma"} -->`,
    `<!-- obras do .bib: ${obras.length ? obras.map((o) => o.chave).join(", ") : "nenhuma"} -->`,
    `<!-- .bib -->`,
    bib ? strFromU8(bib.dados) : "(não há)",
    `<!-- avisos: ${avisos.length ? avisos.join(" | ") : "nenhum"} -->`,
    "",
  ].join("\n");
}

export const CASOS_DO_MARKDOWN: CasoDoMarkdown[] = [
  {
    nome: "prova-abnt",
    descricao: "o documento de prova na ABNT, as citações como texto pronto",
    gabarito: () => gabaritoDo(pedidoDaProva("abnt.txt", {}), "pronto"),
  },
  {
    nome: "prova-abnt-pandoc",
    descricao: "o documento de prova na ABNT, as citações no jeito do Pandoc ([@chave, p. 15]) e o .bib",
    gabarito: () => gabaritoDo(pedidoDaProva("abnt.txt", {}), "pandoc"),
  },
  {
    nome: "prova-apa",
    descricao: "o documento de prova na APA (títulos sem número, identificação das figuras em duas linhas)",
    gabarito: () => gabaritoDo(pedidoDaProva("apa.txt", {}), "pronto"),
  },
  {
    nome: "prova-abnt-notas",
    descricao: "o documento de prova na ABNT com o sistema de notas: a citação vira nota de rodapé, com as expressões latinas por extenso",
    gabarito: () => gabaritoDo(pedidoDaProva("abnt.txt", { "sistema de chamada": "notas", "expressões latinas": "só em notas de referência" }), "pronto"),
  },
  {
    nome: "prova-abnt-numerica",
    descricao: "o documento de prova na ABNT numérica: a chamada é o número, e a lista, na ordem do número",
    gabarito: () => gabaritoDo(pedidoDaProva("abnt.txt", { "sistema de chamada": "numérico" }), "pronto"),
  },
  {
    nome: "artigo-tcc-saude-vancouver",
    descricao: "o TCC de saúde em ABNT com o estilo Vancouver, no jeito do Pandoc",
    gabarito: () => gabaritoDo(pedidoDoArtigo("tcc-saude-vancouver"), "pandoc"),
  },
  {
    nome: "artigo-revista-apa",
    descricao: "o artigo de revista em APA, as citações como texto pronto",
    gabarito: () => gabaritoDo(pedidoDoArtigo("revista-apa"), "pronto"),
  },
];

/** O gabarito gravado de um caso, ou undefined se ainda não foi gravado. */
export function lerMarkdownGravado(nome: string): string | undefined {
  try {
    return readFileSync(join(PASTA_DO_MARKDOWN, `${nome}.md`), "utf8");
  } catch {
    return undefined;
  }
}

export { primeiraDiferenca };
