// Uma página de anotações em Markdown (R15f). O que sai volta igual pelo "Importar…" (ler.ts), e se lê em qualquer editor: os
// títulos, as listas e as tarefas são os do Markdown; cada trecho é uma citação (`>`) que termina dizendo de onde é
// (de-quem.ts), e o comentário vem embaixo dela, com "Comentário:" na frente.

import type { BlocoDaAnotacao, CitacaoAnotada, ConteudoDoBloco, NomeDaObra, ObraDaAnotacao, PaginaDeAnotacoes, TextoDaAnotacao } from "../modelo";
import { blocoVazio } from "../somar";
import { corridoEmMarkdown, textoArrumado } from "./corrido";
import { deOndeVem, lerDeOndeVem } from "./de-quem";

export interface NomesParaExportar {
  titulo: string;
  /** A referência da obra, na norma. */
  referencia?: TextoDaAnotacao;
  /** A obra de que a página é. */
  daPagina?: NomeDaObra;
  nomeDaObra: (o: ObraDaAnotacao) => NomeDaObra;
}

/** O que abre um parágrafo que não é da pessoa. Escrito por ela, leva a barra nos dois-pontos. */
export const COMENTARIO = "Comentário:";
export const REFERENCIA = "Referência:";

const comecaCom = (rotulo: string, t: TextoDaAnotacao) => t[0]?.texto.trimStart().startsWith(rotulo) && !t[0].marcas?.length && !t[0].marcaTexto;

/** Um parágrafo da pessoa: o que parece um rótulo daqui, no começo dele, não é. */
const paragrafo = (t: TextoDaAnotacao) => corridoEmMarkdown(t, { rotulo: [COMENTARIO, REFERENCIA].some((r) => comecaCom(r, t)) });

/** O texto de um título, numa linha só: o que ele tem no fim (`#`, `{…}`) não é dele para o Markdown. */
const emTitulo = (t: TextoDaAnotacao, quebra: string) => corridoEmMarkdown(t, { quebra, noMeio: true }).replace(/(?<!\\)([#}])$/, "\\$1");

/** O trecho, os parágrafos dele separados por uma linha em branco, com o que diz de onde ele é no fim. */
function citacao(trecho: TextoDaAnotacao, onde: TextoDaAnotacao): string {
  const certo = textoArrumado(trecho);
  const texto = certo.map((t) => t.texto).join("");
  // Uma linha em branco dentro do trecho só se guarda como quebra; sem nenhuma, cada linha é um parágrafo.
  const emParagrafos = !texto.includes("\n\n");
  let escrito: string;
  if (emParagrafos) escrito = partesPorLinha(certo).map((p) => corridoEmMarkdown(p)).join("\n\n");
  else escrito = corridoEmMarkdown(certo);
  if (onde.length) escrito += `${escrito ? " " : ""}${corridoEmMarkdown(onde, { noMeio: true })}`;
  // O trecho termina com algo que se leria como a página dele: é texto.
  else if (lerDeOndeVem(certo).onde) escrito = escrito.replace(/(?<=(?:^|[^\\])(?:\\\\)*)\)(\.?)$/, "\\)$1").replace(/(pp?)\.(\s*\d[\d\s–-]*\.?)$/, "$1\\.$2");
  return escrito
    .split("\n")
    .map((l) => (l ? `> ${l}` : ">"))
    .join("\n");
}

function partesPorLinha(t: TextoDaAnotacao): TextoDaAnotacao[] {
  const saida: TextoDaAnotacao[] = [[]];
  for (const x of t)
    x.texto.split("\n").forEach((linha, i) => {
      if (i) saida.push([]);
      if (linha) saida[saida.length - 1].push({ ...x, texto: linha });
    });
  return saida;
}

const item = (sinal: string, t: TextoDaAnotacao) => sinal + corridoEmMarkdown(t).split("\n").join(`\n${" ".repeat(sinal.replace(/\[.\] $/, "").length)}`);

/** De onde é o trecho de um bloco: o que vai entre parênteses no fim dele. */
export const ondeDoBloco = (b: BlocoDaAnotacao, c: CitacaoAnotada, { daPagina, nomeDaObra }: NomesParaExportar): TextoDaAnotacao =>
  deOndeVem({
    ...(c.localizador ? { localizador: c.localizador } : {}),
    ...(b.tipo !== "divisoria" && b.obra ? { obra: nomeDaObra(b.obra) } : {}),
    ...(c.original?.trim() ? { original: c.original.trim() } : {}),
    ...(c.referenciaOriginal ? { referenciaOriginal: nomeDaObra({ codigo: c.referenciaOriginal, nome: { autores: "", ano: "", titulo: "" } }) } : {}),
    ...(daPagina ? { daPagina } : {}),
  });

export function paginaEmMarkdown(p: PaginaDeAnotacoes, nomes: NomesParaExportar): string {
  const { titulo, referencia } = nomes;
  const partes: Array<{ texto: string; lista?: "item" | "item-numerado" }> = [];
  if (titulo) partes.push({ texto: `# ${emTitulo([{ texto: titulo }], " ")}` });
  if (referencia?.length) partes.push({ texto: `${REFERENCIA} ${corridoEmMarkdown(referencia, { noMeio: true })}` });
  let numero = 0;
  for (const b of p.blocos) {
    if (b.tipo === "divisoria") {
      // Uma linha `---` no alto do arquivo abriria um cabeçalho de dados.
      partes.push({ texto: partes.length ? "---" : "***" });
      continue;
    }
    if (blocoVazio(b)) continue;
    const c: ConteudoDoBloco = b.tipo === "aparece" ? b.copia : b;
    if (c.tipo === "citacao") {
      const onde = ondeDoBloco(b, c, nomes);
      partes.push({ texto: citacao(c.trecho, onde) });
      const comentario = c.comentario && corridoEmMarkdown(c.comentario, { noMeio: true });
      if (comentario) partes.push({ texto: `${COMENTARIO} ${comentario}` });
    } else if (c.tipo === "titulo" || c.tipo === "subtitulo") partes.push({ texto: `${c.tipo === "titulo" ? "##" : "###"} ${emTitulo(c.texto, "<br>")}` });
    else if (c.tipo === "tarefa") partes.push({ texto: item(`- [${c.feita ? "x" : " "}] `, c.texto), lista: "item" });
    else if (c.tipo === "item") partes.push({ texto: item("- ", c.texto), lista: "item" });
    else if (c.tipo === "item-numerado") {
      numero = partes.at(-1)?.lista === "item-numerado" ? numero + 1 : 1;
      partes.push({ texto: item(`${numero}. `, c.texto), lista: "item-numerado" });
    } else partes.push({ texto: paragrafo(c.texto) });
  }
  // Os itens de uma lista vêm um embaixo do outro; o resto, separado por uma linha em branco.
  return partes.map((x, i) => (i ? (x.lista && x.lista === partes[i - 1].lista ? "\n" : "\n\n") : "") + x.texto).join("") + (partes.length ? "\n" : "");
}
